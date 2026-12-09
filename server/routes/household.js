import { Router } from "express";
import rateLimit from "express-rate-limit";
import User from "../models/User.js";
import Household from "../models/Household.js";
import requireAuth from "../middleware/auth.js";
import { isExpiring } from "../lib/match.js";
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

async function describe(household, me) {
  const members = await User.find({ _id: { $in: household.members } }, "name stats");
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
        items: owned(m._id).length,
        expiring: owned(m._id).filter((item) => isExpiring(item)).length,
      }))
      .sort((a, b) => b.stats.itemsSaved - a.stats.itemsSaved),
    activity: [...household.activity].reverse().slice(0, 20),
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
