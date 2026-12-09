import mongoose from "mongoose";

// One thing the user has at home. expiresOn is optional.
const pantryItemSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, lowercase: true, maxlength: 80 },
  expiresOn: { type: Date, default: null },
  addedAt: { type: Date, default: Date.now },
});

// One thing the user needs to buy, optionally for a specific recipe
const shoppingItemSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, lowercase: true, maxlength: 80 },
  recipe: { type: mongoose.Schema.Types.ObjectId, ref: "Recipe", default: null },
  recipeTitle: { type: String, trim: true, maxlength: 100, default: "" },
  checked: { type: Boolean, default: false },
});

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

    pantry: { type: [pantryItemSchema], default: [] },
    shoppingList: { type: [shoppingItemSchema], default: [] },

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
