import { Router } from "express";
import mongoose from "mongoose";
import Recipe from "../models/Recipe.js";
import requireAuth from "../middleware/auth.js";
import { normalize } from "../lib/match.js";
import { MAX_ITEMS, firstName, log, memberNames, pantryView, shoppingView, withKitchen } from "../lib/household.js";
import { addToPantry, readName } from "./pantry.js";
import { toCents } from "../lib/money.js";

const router = Router();
router.use(requireAuth, withKitchen);

const send = async (req, res, status = 200, extra = {}) => {
  const names = await memberNames(req.household);
  res.status(status).json({ ...extra, shoppingList: shoppingView(req.household, req.me._id, names) });
};

const findItem = (req) =>
  mongoose.isValidObjectId(req.params.itemId) ? req.household.shoppingList.id(req.params.itemId) : null;

router.get("/", (req, res) => send(req, res));

// Body: { items: ["milk", "butter"], recipeId? } or { name }
router.post("/", async (req, res) => {
  const raw = Array.isArray(req.body?.items) ? req.body.items : [req.body?.name];
  const names = [...new Set(raw.slice(0, 60).map(readName).filter(Boolean))];
  if (names.length === 0) return res.status(400).json({ error: "Please enter an item." });

  let recipe = null;
  let recipeTitle = "";
  const { recipeId } = req.body ?? {};
  if (recipeId && mongoose.isValidObjectId(recipeId)) {
    const found = await Recipe.findById(recipeId, "title");
    if (found) {
      recipe = found._id;
      recipeTitle = found.title;
    }
  }

  let added = 0;
  for (const name of names) {
    const already = req.household.shoppingList.some(
      (item) => !item.checked && normalize(item.name) === normalize(name),
    );
    if (!already && req.household.shoppingList.length < MAX_ITEMS) {
      req.household.shoppingList.push({ name, recipe, recipeTitle, addedBy: req.me._id });
      added += 1;
    }
  }
  await req.household.save();
  await send(req, res, 201, { added });
});

// "I'll get it" / "Never mind"
router.post("/:itemId/claim", async (req, res) => {
  const item = findItem(req);
  if (!item) return res.status(404).json({ error: "That item isn't on the list any more." });

  if (item.claimedBy?.equals(req.me._id)) {
    item.claimedBy = null;
  } else if (item.claimedBy) {
    const names = await memberNames(req.household);
    return res
      .status(409)
      .json({ error: `${names.get(String(item.claimedBy)) ?? "Someone"} is already getting that.` });
  } else {
    item.claimedBy = req.me._id;
    log(req.household, `${firstName(req.me)} is picking up ${item.name}`);
  }
  await req.household.save();
  await send(req, res);
});

// Tick or untick: "it's in my basket"
router.patch("/:itemId", async (req, res) => {
  if (typeof req.body?.checked !== "boolean") {
    return res.status(400).json({ error: "checked must be true or false." });
  }
  const item = findItem(req);
  if (!item) return res.status(404).json({ error: "That item isn't on the list any more." });

  item.checked = req.body.checked;
  item.checkedBy = item.checked ? req.me._id : null;
  if (item.checked && !item.claimedBy) item.claimedBy = req.me._id;
  await req.household.save();
  await send(req, res);
});

router.delete("/:itemId", async (req, res) => {
  const item = findItem(req);
  if (!item) return res.status(404).json({ error: "That item isn't on the list any more." });
  item.deleteOne();
  await req.household.save();
  await send(req, res);
});

// Everything *I* ticked goes into the fridge as mine.
// Body (optional): { paid: 12.5, split: true } — split the cost with the house. Food the house paid for is free for anyone.
router.post("/checkout", async (req, res) => {
  const bought = req.household.shoppingList.filter((item) => item.checked && item.checkedBy?.equals(req.me._id));
  if (bought.length === 0) {
    return res.status(400).json({ error: "Tick the items you bought first." });
  }

  const wantsSplit = req.body?.split === true && req.household.members.length > 1;
  let amountCents = null;
  if (req.body?.paid !== undefined && req.body?.paid !== null && req.body?.paid !== "") {
    amountCents = toCents(req.body.paid);
    if (amountCents === null) {
      return res.status(400).json({ error: "Enter what you paid, like 12.50 (up to $10,000)." });
    }
  }
  if (wantsSplit && amountCents === null) {
    return res.status(400).json({ error: "Enter what you paid so it can be split." });
  }

  addToPantry(
    req.household,
    req.me._id,
    bought.map((item) => ({ name: item.name, expiresOn: null, shared: wantsSplit })),
  );
  if (wantsSplit) {
    req.household.ledger.push({
      kind: "purchase",
      paidBy: req.me._id,
      amountCents,
      note: bought.map((i) => i.name).join(", ").slice(0, 120),
      splitAmong: req.household.members,
    });
  }
  const boughtIds = new Set(bought.map((item) => String(item._id)));
  req.household.shoppingList = req.household.shoppingList.filter((item) => !boughtIds.has(String(item._id)));
  log(
    req.household,
    `${firstName(req.me)} brought home ${bought.map((i) => i.name).join(", ")}` +
      (wantsSplit ? ` ($${(amountCents / 100).toFixed(2)}, split with the house)` : ""),
  );
  await req.household.save();

  const names = await memberNames(req.household);
  await send(req, res, 200, {
    moved: bought.length,
    pantry: pantryView(req.household, req.me._id, names, req.me.diet),
  });
});

export default router;
