import { Router } from "express";
import mongoose from "mongoose";
import Recipe, { CATEGORIES, TAGS } from "../models/Recipe.js";
import User from "../models/User.js";
import requireAuth from "../middleware/auth.js";
import { analyzeRecipe, byBestMatch, isExpiring } from "../lib/match.js";
import {
  firstName,
  log,
  memberNames,
  pantryView,
  privateToOthers,
  usableBy,
  withKitchen,
} from "../lib/household.js";

const router = Router();

const text = (value, max) =>
  typeof value === "string" ? value.trim().slice(0, max) : "";

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const csv = (value) =>
  typeof value === "string"
    ? value
        .split(",")
        .map((item) => item.trim().toLowerCase())
        .filter(Boolean)
        .slice(0, 30)
    : [];

function readRecipe(body = {}) {
  const title = text(body.title, 100);
  if (!title) return { error: "Please give your recipe a title." };

  const cookTime = Number(body.cookTime);
  if (!Number.isInteger(cookTime) || cookTime < 1 || cookTime > 1440) {
    return {
      error: "Cook time must be a whole number of minutes (1 to 1440).",
    };
  }

  const category = text(body.category, 20).toLowerCase();
  if (!CATEGORIES.includes(category)) {
    return { error: `Category must be one of: ${CATEGORIES.join(", ")}.` };
  }

  const imageUrl = text(body.imageUrl, 500);
  if (imageUrl && !/^https?:\/\//i.test(imageUrl)) {
    return { error: "The photo link must start with http:// or https://" };
  }

  const ingredients = (Array.isArray(body.ingredients) ? body.ingredients : [])
    .slice(0, 60)
    .map((item) => ({
      amount: text(item?.amount, 40),
      name: text(item?.name, 80).toLowerCase(),
    }))
    .filter((item) => item.name);
  if (ingredients.length === 0)
    return { error: "Add at least one ingredient." };

  const steps = (Array.isArray(body.steps) ? body.steps : [])
    .slice(0, 50)
    .map((step) => text(step, 1000))
    .filter(Boolean);
  if (steps.length === 0) return { error: "Add at least one step." };

  const tags = [
    ...new Set(
      (Array.isArray(body.tags) ? body.tags : [])
        .map((tag) => text(tag, 20).toLowerCase())
        .filter((tag) => TAGS.includes(tag)),
    ),
  ];

  return {
    data: {
      title,
      description: text(body.description, 300),
      imageUrl,
      category,
      cookTime,
      ingredients,
      steps,
      tags,
    },
  };
}

router.get("/", async (req, res) => {
  const { q, category, tags, maxTime, have, almost } = req.query;
  const filter = {};

  const search = text(q, 100);
  if (search) {
    const pattern = new RegExp(escapeRegex(search), "i");
    filter.$or = [{ title: pattern }, { "ingredients.name": pattern }];
  }

  const wantedCategory = text(category, 20).toLowerCase();
  if (CATEGORIES.includes(wantedCategory)) filter.category = wantedCategory;

  const wantedTags = csv(tags);
  if (wantedTags.length > 0) filter.tags = { $all: wantedTags };

  const longest = Number(maxTime);
  if (Number.isFinite(longest) && longest > 0)
    filter.cookTime = { $lte: longest };

  const recipes = await Recipe.find(filter)
    .sort({ createdAt: -1 })
    .limit(200)
    .populate("author", "name");

  const haveList = csv(have);
  if (haveList.length === 0) {
    return res.json(recipes);
  }

  const pantry = haveList.map((name) => ({ name }));
  const allowedMissing = almost === "true" ? 2 : 0;

  const matches = recipes
    .map((recipe) => ({ ...recipe.toObject(), ...analyzeRecipe(recipe, pantry) }))
    .filter((recipe) => recipe.missing.length <= allowedMissing)
    .sort(byBestMatch);

  res.json(matches);
});

// Every recipe ranked against what this user can use: their own food plus roommates' free food
router.get("/for-me", requireAuth, withKitchen, async (req, res) => {
  const { household, me } = req;
  const names = await memberNames(household);
  const usable = usableBy(household, me._id);
  const othersPrivate = privateToOthers(household, me._id).map((item) => ({
    name: item.name,
    ownerName: names.get(String(item.owner)) ?? "A roommate",
  }));

  const filter = {};
  const wantedTags = csv(req.query.tags);
  if (wantedTags.length > 0) filter.tags = { $all: wantedTags };

  const recipes = await Recipe.find(filter).limit(300).populate("author", "name");
  const ranked = recipes
    .map((recipe) => ({ ...recipe.toObject(), ...analyzeRecipe(recipe, usable, Date.now(), othersPrivate) }))
    .filter((recipe) => recipe.have.length > 0)
    .sort(byBestMatch);

  const view = pantryView(household, me._id, names);
  res.json({
    household: { name: household.name, members: household.members.length },
    usableCount: usable.length,
    expiring: view.filter((item) => (item.mine || item.shared) && isExpiring(item)),
    freeFromOthers: view.filter((item) => item.shared && !item.mine),
    stats: me.stats,
    recipes: ranked,
  });
});

router.get("/mine", requireAuth, async (req, res) => {
  const recipes = await Recipe.find({ author: req.userId })
    .sort({ createdAt: -1 })
    .populate("author", "name");
  res.json(recipes);
});

router.get("/daily", async (req, res) => {
  const count = await Recipe.countDocuments();
  if (count === 0) return res.json(null);

  const day = Math.floor(Date.now() / 86_400_000);
  const recipe = await Recipe.findOne()
    .sort({ _id: 1 })
    .skip(day % count)
    .populate("author", "name");
  res.json(recipe);
});

router.get("/:id", async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(404).json({ error: "Recipe not found." });
  }
  const recipe = await Recipe.findById(req.params.id).populate(
    "author",
    "name",
  );
  if (!recipe) {
    return res.status(404).json({ error: "Recipe not found." });
  }
  res.json(recipe);
});

router.post("/", requireAuth, async (req, res) => {
  const { data, error } = readRecipe(req.body);
  if (error) return res.status(400).json({ error });

  const recipe = await Recipe.create({ ...data, author: req.userId });
  await recipe.populate("author", "name");
  res.status(201).json(recipe);
});

// "I cooked this": takes the chosen items out of the fridge and updates the cook's stats.
// You can use your own food and anything a roommate marked free. Body: { used: [pantryItemId, ...] }
router.post("/:id/cook", requireAuth, withKitchen, async (req, res) => {
  const recipe = mongoose.isValidObjectId(req.params.id) ? await Recipe.findById(req.params.id, "title") : null;
  if (!recipe) return res.status(404).json({ error: "Recipe not found." });

  const { household, me } = req;
  const ids = new Set((Array.isArray(req.body?.used) ? req.body.used : []).map(String).slice(0, 100));
  const allowed = new Set(usableBy(household, me._id).map((item) => String(item._id)));
  const used = household.pantry.filter((item) => ids.has(String(item._id)) && allowed.has(String(item._id)));
  const saved = used.filter((item) => isExpiring(item)).length;

  const names = await memberNames(household);
  const borrowed = used.filter((item) => !item.owner.equals(me._id));
  const usedIds = new Set(used.map((item) => String(item._id)));
  household.pantry = household.pantry.filter((item) => !usedIds.has(String(item._id)));

  const thanks = borrowed.length
    ? ` using ${borrowed.map((item) => `${names.get(String(item.owner)) ?? "a roommate"}'s ${item.name}`).join(", ")}`
    : "";
  log(household, `${firstName(me)} cooked ${recipe.title}${thanks}`);

  me.stats.mealsCooked += 1;
  me.stats.itemsUsed += used.length;
  me.stats.itemsSaved += saved;
  await Promise.all([household.save(), me.save()]);

  res.json({ removed: used.length, saved, stats: me.stats, pantry: pantryView(household, me._id, names) });
});

router.delete("/:id", requireAuth, async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(404).json({ error: "Recipe not found." });
  }

  const recipe = await Recipe.findOneAndDelete({
    _id: req.params.id,
    author: req.userId,
  });
  if (!recipe) {
    return res
      .status(404)
      .json({ error: "Recipe not found, or it is not yours." });
  }

  await User.updateMany(
    { bookmarks: recipe._id },
    { $pull: { bookmarks: recipe._id } },
  );
  res.json({ ok: true });
});

export default router;
