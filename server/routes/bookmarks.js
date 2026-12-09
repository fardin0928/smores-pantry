import { Router } from "express";
import mongoose from "mongoose";
import User from "../models/User.js";
import Recipe from "../models/Recipe.js";
import requireAuth from "../middleware/auth.js";

const router = Router();

router.use(requireAuth);

const bookmarkIds = (user) => user.bookmarks.map(String);

router.get("/", async (req, res) => {
  const user = await User.findById(req.userId).populate({
    path: "bookmarks",
    populate: { path: "author", select: "name" },
  });
  if (!user) return res.status(401).json({ error: "Please log in again." });

  res.json([...user.bookmarks].reverse());
});

router.post("/:recipeId", async (req, res) => {
  const { recipeId } = req.params;
  if (
    !mongoose.isValidObjectId(recipeId) ||
    !(await Recipe.exists({ _id: recipeId }))
  ) {
    return res.status(404).json({ error: "Recipe not found." });
  }

  const user = await User.findByIdAndUpdate(
    req.userId,
    { $addToSet: { bookmarks: recipeId } },
    { new: true },
  );
  if (!user) return res.status(401).json({ error: "Please log in again." });

  res.json({ bookmarks: bookmarkIds(user) });
});

router.delete("/:recipeId", async (req, res) => {
  const { recipeId } = req.params;
  if (!mongoose.isValidObjectId(recipeId)) {
    return res.status(404).json({ error: "Recipe not found." });
  }

  const user = await User.findByIdAndUpdate(
    req.userId,
    { $pull: { bookmarks: recipeId } },
    { new: true },
  );
  if (!user) return res.status(401).json({ error: "Please log in again." });

  res.json({ bookmarks: bookmarkIds(user) });
});

export default router;
