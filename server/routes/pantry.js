import { Router } from "express";
import mongoose from "mongoose";
import requireAuth from "../middleware/auth.js";
import { isExpiring, normalize } from "../lib/match.js";
import {
  MAX_ITEMS,
  firstName,
  log,
  logFood,
  memberNames,
  pantryView,
  withKitchen,
} from "../lib/household.js";

const router = Router();
router.use(requireAuth, withKitchen);

export const readName = (value) =>
  typeof value === "string" ? value.trim().toLowerCase().slice(0, 80) : "";

// Accepts "YYYY-MM-DD" or nothing. Returns undefined when the value is invalid.
export const readDate = (value) => {
  if (value === undefined || value === null || value === "") return null;
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return undefined;
  const date = new Date(`${value}T00:00:00Z`);
  return Number.isNaN(date.getTime()) ? undefined : date;
};

// Adds items owned by `owner`. If they already have that item, its date is updated instead.
export function addToPantry(household, owner, items) {
  for (const { name, expiresOn, shared = false } of items) {
    const existing = household.pantry.find(
      (item) => item.owner.equals(owner) && normalize(item.name) === normalize(name),
    );
    if (existing) {
      if (expiresOn) existing.expiresOn = expiresOn;
    } else if (household.pantry.length < MAX_ITEMS) {
      household.pantry.push({ name, expiresOn, owner, shared });
    }
  }
}

const send = async (req, res, status = 200) => {
  const names = await memberNames(req.household);
  res.status(status).json(pantryView(req.household, req.me._id, names, req.me.diet));
};

const findItem = (req) =>
  mongoose.isValidObjectId(req.params.itemId) ? req.household.pantry.id(req.params.itemId) : null;

router.get("/", (req, res) => send(req, res));

// Body: { name, expiresOn, shared } for one item, or { items: [...] } for several
router.post("/", async (req, res) => {
  const raw = Array.isArray(req.body?.items) ? req.body.items : [req.body ?? {}];
  const items = [];
  for (const entry of raw.slice(0, 50)) {
    const name = readName(entry?.name);
    const expiresOn = readDate(entry?.expiresOn);
    if (!name) return res.status(400).json({ error: "Please enter an ingredient name." });
    if (expiresOn === undefined) {
      return res.status(400).json({ error: "The expiry date doesn't look right." });
    }
    items.push({ name, expiresOn, shared: entry?.shared === true });
  }
  if (items.length === 0) return res.status(400).json({ error: "Nothing to add." });
  if (req.household.pantry.length >= MAX_ITEMS) {
    return res.status(400).json({ error: `The fridge can hold up to ${MAX_ITEMS} items.` });
  }

  addToPantry(req.household, req.me._id, items);
  const free = items.filter((i) => i.shared).map((i) => i.name);
  if (free.length > 0) log(req.household, `${firstName(req.me)} added ${free.join(", ")} — free for anyone`);
  await req.household.save();
  await send(req, res, 201);
});

// Owner only: change the date or whether roommates can use it
router.patch("/:itemId", async (req, res) => {
  const item = findItem(req);
  if (!item) return res.status(404).json({ error: "That item isn't in the fridge any more." });
  if (!item.owner.equals(req.me._id)) {
    return res.status(403).json({ error: "Only the person who added it can change it." });
  }

  if ("expiresOn" in (req.body ?? {})) {
    const expiresOn = readDate(req.body.expiresOn);
    if (expiresOn === undefined) {
      return res.status(400).json({ error: "The expiry date doesn't look right." });
    }
    item.expiresOn = expiresOn;
  }
  if (typeof req.body?.shared === "boolean" && req.body.shared !== item.shared) {
    item.shared = req.body.shared;
    log(
      req.household,
      item.shared
        ? `${firstName(req.me)} marked ${item.name} as free for anyone`
        : `${firstName(req.me)} took ${item.name} back`,
    );
  }
  await req.household.save();
  await send(req, res);
});

// "I'll have that": take a roommate's free item
router.post("/:itemId/claim", async (req, res) => {
  const item = findItem(req);
  if (!item) return res.status(404).json({ error: "Someone already took that." });
  if (item.owner.equals(req.me._id)) return res.status(400).json({ error: "That's already yours." });
  if (!item.shared) {
    return res.status(403).json({ error: "That isn't marked as free. Ask its owner first." });
  }

  const names = await memberNames(req.household);
  log(req.household, `${firstName(req.me)} took ${names.get(String(item.owner)) ?? "a roommate"}'s ${item.name}`);
  item.owner = req.me._id;
  item.shared = false;
  await req.household.save();
  await send(req, res);
});

// Owner only
router.delete("/:itemId", async (req, res) => {
  const item = findItem(req);
  if (!item) return res.status(404).json({ error: "That item isn't in the fridge any more." });
  if (!item.owner.equals(req.me._id)) {
    return res.status(403).json({ error: "Only the person who added it can remove it." });
  }

  // ?reason=used (ate it / finished it) or ?reason=wasted (threw it out). No reason = added by mistake.
  const { reason } = req.query;
  if (reason === "used") {
    logFood(req.household, "used", [item], req.me._id);
    req.me.stats.itemsUsed += 1;
    if (isExpiring(item)) req.me.stats.itemsSaved += 1;
    await req.me.save();
  } else if (reason === "wasted") {
    logFood(req.household, "wasted", [item], req.me._id);
    log(req.household, `${firstName(req.me)} had to throw out ${item.name}`);
  }

  item.deleteOne();
  await req.household.save();
  await send(req, res);
});

export default router;
