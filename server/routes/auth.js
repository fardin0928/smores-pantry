import { Router } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import rateLimit from "express-rate-limit";
import User from "../models/User.js";
import requireAuth from "../middleware/auth.js";
import { cleanDiet } from "../lib/diet.js";

const router = Router();

const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 50,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    error: "Too many attempts. Please wait a few minutes and try again.",
  },
});

//Email stuff
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const makeToken = (user) =>
  jwt.sign({ id: user._id }, process.env.JWT_SECRET, { expiresIn: "7d" });

// User Data (no password hash)
const publicUser = (user) => ({
  id: String(user._id),
  name: user.name,
  email: user.email,
  bookmarks: user.bookmarks.map(String),
  stats: user.stats,
  diet: cleanDiet(user.diet),
});

// Routes
router.post("/signup", limiter, async (req, res) => {
  const { name, email, password } = req.body ?? {};

  if (typeof name !== "string" || !name.trim() || name.trim().length > 60) {
    return res
      .status(400)
      .json({ error: "Please enter your name (up to 60 characters)." }); //Enter name
  }

  if (typeof email !== "string" || !EMAIL_PATTERN.test(email.trim())) {
    return res
      .status(400)
      .json({ error: "Please enter a valid email address." }); //Enter email
  }

  if (
    typeof password !== "string" ||
    password.length < 8 ||
    password.length > 72
  ) {
    return res
      .status(400)
      .json({ error: "Your password must be 8 to 72 characters long." }); //Enter password can't be too long or too short
  }

  const cleanEmail = email.trim().toLowerCase(); // Lowercase the email helps avoid duplicates apparently

  if (await User.exists({ email: cleanEmail })) {
    return res.status(409).json({ error: "That email is already registered." }); //Email already registered
  }

  // Create Account
  try {
    const user = await User.create({
      name: name.trim(),
      email: cleanEmail,
      passwordHash: await bcrypt.hash(password, 10),
    });
    res.status(201).json({ token: makeToken(user), user: publicUser(user) });
  } catch (err) {
    if (err.code === 11000) {
      return res
        .status(409)
        .json({ error: "That email is already registered." });
    }
    throw err;
  }
});

// Login
router.post("/login", limiter, async (req, res) => {
  const { email, password } = req.body ?? {};

  if (typeof email !== "string" || typeof password !== "string") {
    return res
      .status(400)
      .json({ error: "Please enter your email and password." });
  }

  const user = await User.findOne({ email: email.trim().toLowerCase() });
  const passwordMatches =
    user && (await bcrypt.compare(password, user.passwordHash));

  if (!passwordMatches) {
    return res.status(401).json({ error: "Incorrect email or password." });
  }

  res.json({ token: makeToken(user), user: publicUser(user) });
});

// Get current user
router.get("/me", requireAuth, async (req, res) => {
  const user = await User.findById(req.userId);
  if (!user) {
    return res.status(401).json({ error: "Please log in again." });
  }
  res.json(publicUser(user));
});

// Save diet and allergies. Body: { tags: ["vegan"], allergies: ["nuts"] }
router.patch("/me/diet", requireAuth, async (req, res) => {
  const user = await User.findById(req.userId);
  if (!user) return res.status(401).json({ error: "Please log in again." });
  user.diet = cleanDiet({
    tags: Array.isArray(req.body?.tags) ? req.body.tags : [],
    allergies: Array.isArray(req.body?.allergies) ? req.body.allergies : [],
  });
  await user.save();
  res.json(publicUser(user));
});

export default router;
