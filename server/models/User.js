import mongoose from "mongoose";

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 60 },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    passwordHash: { type: String, required: true },

    bookmarks: [{ type: mongoose.Schema.Types.ObjectId, ref: "Recipe" }],

    // The shared kitchen this user lives in. Created automatically the first time it's needed.
    household: { type: mongoose.Schema.Types.ObjectId, ref: "Household", default: null },

    // Shown on the dashboard so users can see the difference they make
    stats: {
      mealsCooked: { type: Number, default: 0 },
      itemsUsed: { type: Number, default: 0 },
      itemsSaved: { type: Number, default: 0 }, // used before they expired
    },
  },
  { timestamps: true },
);

export default mongoose.model("User", userSchema);
