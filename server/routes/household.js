import { Router } from "express";
import rateLimit from "express-rate-limit";
import User from "../models/User.js";
import Household from "../models/Household.js";
import requireAuth from "../middleware/auth.js";
import mongoose from "mongoose";
import { isExpiring } from "../lib/match.js";
import { balances, toCents, whoOwesWhom } from "../lib/money.js";
import {
  MAX_MEMBERS,
  createHousehold,
  firstName,
  log,
  moveMember,
  withKitchen,
} from "../lib/household.js";

const router = Router();
router.use(requireAuth, withKitchen);

// Stops people guessing invite codes
const joinLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "Too many tries. Please wait a few minutes." },
});

export const dollars = (cents) => `$${(cents / 100).toFixed(2)}`;

async function describe(household, me) {
  const members = await User.find({ _id: { $in: household.members } }, "name stats diet");
  // Names for everyone in the money history too, including people who moved out
  const ledgerIds = household.ledger.flatMap((e) => [e.paidBy, e.to].filter(Boolean));
  const everyone = await User.find({ _id: { $in: [...household.members, ...ledgerIds] } }, "name");
  const nameOf = new Map(everyone.map((u) => [String(u._id), u.name.split(" ")[0]]));
  const who = (id) => nameOf.get(String(id)) ?? "A past roommate";
  const net = balances(household.ledger);
  const owned = (id) => household.pantry.filter((item) => item.owner.equals(id));
  return {
    _id: household._id,
    name: household.name,
    inviteCode: household.inviteCode,
    members: members
      .map((m) => ({
        _id: m._id,
        name: m.name,
        me: m._id.equals(me._id),
        stats: m.stats,
        diet: { tags: m.diet?.tags ?? [], allergies: m.diet?.allergies ?? [] },
        balanceCents: net.get(String(m._id)) ?? 0,
        items: owned(m._id).length,
        expiring: owned(m._id).filter((item) => isExpiring(item)).length,
      }))
      .sort((a, b) => b.stats.itemsSaved - a.stats.itemsSaved),
    activity: [...household.activity].reverse().slice(0, 20),
    money: {
      debts: whoOwesWhom(net).map((d) => ({
        ...d,
        fromName: who(d.from),
        toName: who(d.to),
        fromMe: d.from === String(me._id),
        toMe: d.to === String(me._id),
      })),
      recent: [...household.ledger]
        .reverse()
        .slice(0, 15)
        .map((e) => ({
          _id: e._id,
          kind: e.kind,
          amountCents: e.amountCents,
          note: e.note,
          at: e.at,
          paidByName: who(e.paidBy),
          toName: e.to ? who(e.to) : null,
          people: e.splitAmong.length,
        })),
    },
    totals: {
      items: household.pantry.length,
      free: household.pantry.filter((item) => item.shared).length,
      expiring: household.pantry.filter((item) => isExpiring(item)).length,
      saved: members.reduce((sum, m) => sum + (m.stats?.itemsSaved ?? 0), 0),
      meals: members.reduce((sum, m) => sum + (m.stats?.mealsCooked ?? 0), 0),
    },
  };
}

router.get("/", async (req, res) => {
  res.json(await describe(req.household, req.me));
});

router.patch("/", async (req, res) => {
  const name = typeof req.body?.name === "string" ? req.body.name.trim().slice(0, 60) : "";
  if (!name) return res.status(400).json({ error: "Give your household a name." });
  req.household.name = name;
  log(req.household, `${firstName(req.me)} renamed the household to "${name}"`);
  await req.household.save();
  res.json(await describe(req.household, req.me));
});

// Weekly food used vs thrown out, for the last 8 weeks (oldest first)
router.get("/report", (req, res) => {
  const WEEK = 7 * 86_400_000;
  const now = Date.now();
  const weeks = Array.from({ length: 8 }, (_, i) => ({
    start: new Date(now - (8 - i) * WEEK),
    used: 0,
    wasted: 0,
  }));
  for (const event of req.household.foodLog) {
    const age = now - new Date(event.at).getTime();
    const index = 7 - Math.floor(age / WEEK);
    if (index >= 0 && index < 8) weeks[index][event.kind] += 1;
  }

  const last30 = req.household.foodLog.filter((e) => now - new Date(e.at).getTime() <= 30 * 86_400_000);
  const used = last30.filter((e) => e.kind === "used").length;
  const wasted = last30.length - used;
  const thrown = new Map();
  for (const e of last30) if (e.kind === "wasted") thrown.set(e.name, (thrown.get(e.name) ?? 0) + 1);

  res.json({
    weeks,
    last30: { used, wasted, wasteRate: last30.length ? Math.round((wasted / last30.length) * 100) : 0 },
    mostWasted: [...thrown].sort((a, b) => b[1] - a[1]).slice(0, 3).map(([name, count]) => ({ name, count })),
    expiredInFridge: req.household.pantry.filter((i) => i.expiresOn && i.expiresOn.getTime() < now).length,
  });
});

// A shared cost that wasn't on the list, e.g. "dish soap $4.50". Body: { amount, note }
router.post("/expenses", async (req, res) => {
  const amountCents = toCents(req.body?.amount);
  if (amountCents === null) return res.status(400).json({ error: "Enter an amount, like 4.50 (up to $10,000)." });
  const note = typeof req.body?.note === "string" ? req.body.note.trim().slice(0, 120) : "";
  if (!note) return res.status(400).json({ error: "Say what it was for." });
  if (req.household.members.length < 2) {
    return res.status(400).json({ error: "Invite a roommate first. There's nobody to split with yet." });
  }

  req.household.ledger.push({
    kind: "purchase",
    paidBy: req.me._id,
    amountCents,
    note,
    splitAmong: req.household.members,
  });
  log(req.household, `${firstName(req.me)} paid ${dollars(amountCents)} for ${note}, split with the house`);
  await req.household.save();
  res.status(201).json(await describe(req.household, req.me));
});

// Pay a roommate back. Body: { to: userId, amount? } — amount defaults to everything you owe them.
router.post("/settle", async (req, res) => {
  const to = req.body?.to;
  if (!mongoose.isValidObjectId(to) || req.me._id.equals(to)) {
    return res.status(400).json({ error: "Choose who you're paying back." });
  }
  const owed = whoOwesWhom(balances(req.household.ledger)).find(
    (d) => d.from === String(req.me._id) && d.to === String(to),
  );
  if (!owed) return res.status(400).json({ error: "You don't owe them anything right now." });

  let amountCents = owed.amountCents;
  if (req.body?.amount !== undefined && req.body?.amount !== null && req.body?.amount !== "") {
    amountCents = toCents(req.body.amount);
    if (amountCents === null || amountCents > owed.amountCents) {
      return res.status(400).json({ error: `Enter an amount up to ${dollars(owed.amountCents)}.` });
    }
  }

  req.household.ledger.push({ kind: "settlement", paidBy: req.me._id, to, amountCents, splitAmong: [] });
  const toUser = await User.findById(to, "name");
  log(req.household, `${firstName(req.me)} paid ${firstName(toUser)} back ${dollars(amountCents)}`);
  await req.household.save();
  res.json(await describe(req.household, req.me));
});

// Join roommates with their invite code. Your food comes with you.
router.post("/join", joinLimiter, async (req, res) => {
  const code = typeof req.body?.code === "string" ? req.body.code.trim().toUpperCase() : "";
  if (!/^[A-Z0-9]{6}$/.test(code)) {
    return res.status(400).json({ error: "Invite codes are 6 letters and numbers." });
  }
  const target = await Household.findOne({ inviteCode: code });
  if (!target) return res.status(404).json({ error: "No household has that code. Check it with your roommate." });
  if (target._id.equals(req.household._id)) {
    return res.status(400).json({ error: "You're already in this household." });
  }
  if (target.members.length >= MAX_MEMBERS) {
    return res.status(400).json({ error: `That household is full (${MAX_MEMBERS} people).` });
  }

  log(target, `${firstName(req.me)} joined the household`);
  await moveMember(req.me, req.household, target);
  res.json(await describe(target, req.me));
});

// Leave and start a kitchen of your own. Your food comes with you.
router.post("/leave", async (req, res) => {
  if (req.household.members.length <= 1) {
    return res.status(400).json({ error: "You're the only one here, so there's nothing to leave." });
  }
  log(req.household, `${firstName(req.me)} moved out`);
  const fresh = await createHousehold(req.me);
  fresh.members = [];
  await moveMember(req.me, req.household, fresh);
  res.json(await describe(fresh, req.me));
});

export default router;
