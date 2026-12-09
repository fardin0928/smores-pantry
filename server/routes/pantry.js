import { Router } from "express";
import mongoose from "mongoose";
import User from "../models/User.js";
import requireAuth from "../middleware/auth.js";
import { normalize } from "../lib/match.js";

const router = Router();
router.use(requireAuth);

const MAX_ITEMS = 200;

export const readName = (value) =>
  typeof value === "string" ? value.trim().toLowerCase().slice(0, 80) : "";

// Accepts "YYYY-MM-DD" or nothing. Returns undefined when the value is invalid.
export const readDate = (value) => {
  if (value === undefined || value === null || value === "") return null;
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return undefined;
  const date = new Date(`${value}T00:00:00Z`);
  return Number.isNaN(date.getTime()) ? undefined : date;
};

// Soonest expiry first; items without a date go last
export const sortedPantry = (user) =>
  [...user.pantry].sort((a, b) => {
    const left = a.expiresOn ? a.expiresOn.getTime() : Infinity;
    const right = b.expiresOn ? b.expiresOn.getTime() : Infinity;
    return left - right || a.name.localeCompare(b.name);
  });

// Adds items to a user's pantry. An item already there gets the new date instead of a duplicate.
export function addToPantry(user, items) {
  for (const { name, expiresOn } of items) {
    const existing = user.pantry.find((item) => normalize(item.name) === normalize(name));
    if (existing) {
      if (expiresOn) existing.expiresOn = expiresOn;
    } else if (user.pantry.length < MAX_ITEMS) {
      user.pantry.push({ name, expiresOn });
    }
  }
}

const loadUser = async (req, res) => {
  const user = await User.findById(req.userId);
  if (!user) res.status(401).json({ error: "Please log in again." });
  return user;
};

router.get("/", async (req, res) => {
  const user = await loadUser(req, res);
  if (user) res.json(sortedPantry(user));
});

// Body: { name, expiresOn } for one item, or { items: [{ name, expiresOn }] } for several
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
    items.push({ name, expiresOn });
  }
  if (items.length === 0) return res.status(400).json({ error: "Nothing to add." });

  const user = await loadUser(req, res);
  if (!user) return;
  if (user.pantry.length >= MAX_ITEMS) {
    return res.status(400).json({ error: `Your pantry can hold up to ${MAX_ITEMS} items.` });
  }
  addToPantry(user, items);
  await user.save();
  res.status(201).json(sortedPantry(user));
});

// Change an item's expiry date
router.patch("/:itemId", async (req, res) => {
  const expiresOn = readDate(req.body?.expiresOn);
  if (expiresOn === undefined) {
    return res.status(400).json({ error: "The expiry date doesn't look right." });
  }
  const user = await loadUser(req, res);
  if (!user) return;
  const item = mongoose.isValidObjectId(req.params.itemId) && user.pantry.id(req.params.itemId);
  if (!item) return res.status(404).json({ error: "That item isn't in your pantry." });

  item.expiresOn = expiresOn;
  await user.save();
  res.json(sortedPantry(user));
});

router.delete("/:itemId", async (req, res) => {
  const user = await loadUser(req, res);
  if (!user) return;
  const item = mongoose.isValidObjectId(req.params.itemId) && user.pantry.id(req.params.itemId);
  if (!item) return res.status(404).json({ error: "That item isn't in your pantry." });

  item.deleteOne();
  await user.save();
  res.json(sortedPantry(user));
});

export default router;
