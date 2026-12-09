import { Router } from "express";
import mongoose from "mongoose";
import User from "../models/User.js";
import Recipe from "../models/Recipe.js";
import requireAuth from "../middleware/auth.js";
import { normalize } from "../lib/match.js";
import { addToPantry, readName, sortedPantry } from "./pantry.js";

const router = Router();
router.use(requireAuth);

const MAX_ITEMS = 200;

const loadUser = async (req, res) => {
  const user = await User.findById(req.userId);
  if (!user) res.status(401).json({ error: "Please log in again." });
  return user;
};

const findItem = (user, itemId) =>
  mongoose.isValidObjectId(itemId) ? user.shoppingList.id(itemId) : null;

router.get("/", async (req, res) => {
  const user = await loadUser(req, res);
  if (user) res.json(user.shoppingList);
});

// Body: { items: ["milk", "butter"], recipeId? } or { name }
router.post("/", async (req, res) => {
  const raw = Array.isArray(req.body?.items) ? req.body.items : [req.body?.name];
  const names = [...new Set(raw.slice(0, 60).map(readName).filter(Boolean))];
  if (names.length === 0) return res.status(400).json({ error: "Please enter an item." });

  const user = await loadUser(req, res);
  if (!user) return;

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
    const already = user.shoppingList.some(
      (item) => !item.checked && normalize(item.name) === normalize(name),
    );
    if (!already && user.shoppingList.length < MAX_ITEMS) {
      user.shoppingList.push({ name, recipe, recipeTitle });
      added += 1;
    }
  }
  await user.save();
  res.status(201).json({ added, shoppingList: user.shoppingList });
});

// Tick or untick an item
router.patch("/:itemId", async (req, res) => {
  if (typeof req.body?.checked !== "boolean") {
    return res.status(400).json({ error: "checked must be true or false." });
  }
  const user = await loadUser(req, res);
  if (!user) return;
  const item = findItem(user, req.params.itemId);
  if (!item) return res.status(404).json({ error: "That item isn't on your list." });

  item.checked = req.body.checked;
  await user.save();
  res.json(user.shoppingList);
});

router.delete("/:itemId", async (req, res) => {
  const user = await loadUser(req, res);
  if (!user) return;
  const item = findItem(user, req.params.itemId);
  if (!item) return res.status(404).json({ error: "That item isn't on your list." });

  item.deleteOne();
  await user.save();
  res.json(user.shoppingList);
});

// Moves every ticked item into the pantry and off the list
router.post("/checkout", async (req, res) => {
  const user = await loadUser(req, res);
  if (!user) return;

  const bought = user.shoppingList.filter((item) => item.checked);
  if (bought.length === 0) {
    return res.status(400).json({ error: "Tick the items you bought first." });
  }
  addToPantry(
    user,
    bought.map((item) => ({ name: item.name, expiresOn: null })),
  );
  user.shoppingList = user.shoppingList.filter((item) => !item.checked);
  await user.save();
  res.json({
    moved: bought.length,
    shoppingList: user.shoppingList,
    pantry: sortedPantry(user),
  });
});

export default router;
