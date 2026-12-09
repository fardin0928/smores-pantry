import "dotenv/config";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import mongoose from "mongoose";
import authRoutes from "./routes/auth.js";
import recipeRoutes from "./routes/recipes.js";
import bookmarkRoutes from "./routes/bookmarks.js";
import pantryRoutes from "./routes/pantry.js";
import shoppingRoutes from "./routes/shopping.js";
import householdRoutes from "./routes/household.js";

const {
  MONGO_URI,
  JWT_SECRET,
  PORT = 5000,
  CLIENT_ORIGIN = "http://localhost:5173",
} = process.env;

if (!MONGO_URI || !JWT_SECRET) {
  console.error(
    "Missing MONGO_URI or JWT_SECRET. Copy .env.example to .env and fill them in.",
  );
  process.exit(1);
}

const app = express();

// Hosts like Render sit behind one proxy; this lets the login rate limit see each visitor's real IP
app.set("trust proxy", 1);

app.use(helmet());
app.use(
  cors({ origin: CLIENT_ORIGIN.split(",").map((origin) => origin.trim()) }),
);
app.use(express.json({ limit: "100kb" }));

app.get("/api/health", (req, res) => {
  res.json({
    ok: true,
    database:
      mongoose.connection.readyState === 1 ? "connected" : "not connected",
  });
});

app.use("/api/auth", authRoutes);
app.use("/api/recipes", recipeRoutes);
app.use("/api/bookmarks", bookmarkRoutes);
app.use("/api/pantry", pantryRoutes);
app.use("/api/shopping", shoppingRoutes);
app.use("/api/household", householdRoutes);

app.use("/api", (req, res) => {
  res.status(404).json({ error: "Not found." });
});

app.use((err, req, res, next) => {
  if (err.type === "entity.parse.failed") {
    return res
      .status(400)
      .json({ error: "The request body is not valid JSON." });
  }
  console.error(err);
  res.status(500).json({ error: "Something went wrong on the server." });
});

try {
  await mongoose.connect(MONGO_URI);
  console.log("Connected to MongoDB");
  app.listen(PORT, () =>
    console.log(`Server listening on http://localhost:${PORT}`),
  );
} catch (err) {
  console.error("Could not connect to MongoDB:", err.message);
  console.error(
    "Check MONGO_URI in .env and the Network Access list in Atlas.",
  );
  process.exit(1);
}
