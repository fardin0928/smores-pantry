import mongoose from "mongoose";

export const CATEGORIES = ["breakfast", "lunch", "dinner", "dessert", "snack"];
export const TAGS = ["vegetarian", "vegan", "gluten-free"];

const recipeSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 100 },
    description: { type: String, trim: true, maxlength: 300, default: "" },
    imageUrl: { type: String, trim: true, maxlength: 500, default: "" },
    category: { type: String, enum: CATEGORIES, required: true },
    cookTime: { type: Number, required: true, min: 1, max: 1440 },
    ingredients: {
      type: [
        {
          _id: false,
          amount: { type: String, trim: true, default: "" },
          name: { type: String, required: true, trim: true, lowercase: true },
        },
      ],
      validate: [
        (list) => list.length > 0,
        "A recipe needs at least one ingredient.",
      ],
    },
    steps: {
      type: [String],
      validate: [
        (list) => list.length > 0,
        "A recipe needs at least one step.",
      ],
    },
    tags: { type: [{ type: String, enum: TAGS }], default: [] },

    author: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
  },
  {
    timestamps: true,
    versionKey: false,
    id: false,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  },
);

recipeSchema.virtual("ingredientCount").get(function () {
  return this.ingredients.length;
});

export default mongoose.model("Recipe", recipeSchema);
