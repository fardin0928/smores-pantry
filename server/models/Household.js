import mongoose from "mongoose";

const { ObjectId } = mongoose.Schema.Types;

// Food in the shared fridge. Every item belongs to someone;
// "shared" means the owner says any roommate can use it.
const pantryItemSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, lowercase: true, maxlength: 80 },
  expiresOn: { type: Date, default: null },
  addedAt: { type: Date, default: Date.now },
  owner: { type: ObjectId, ref: "User", required: true },
  shared: { type: Boolean, default: false },
  leftover: { type: Boolean, default: false }, // cooked food put back in the fridge
});

// The household's shopping list. claimedBy = the roommate who said "I'll get it".
const shoppingItemSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, lowercase: true, maxlength: 80 },
  recipe: { type: ObjectId, ref: "Recipe", default: null },
  recipeTitle: { type: String, trim: true, maxlength: 100, default: "" },
  addedBy: { type: ObjectId, ref: "User", default: null },
  claimedBy: { type: ObjectId, ref: "User", default: null },
  checked: { type: Boolean, default: false },
  checkedBy: { type: ObjectId, ref: "User", default: null },
});

// "Maya marked spinach as free for anyone"
const activitySchema = new mongoose.Schema(
  {
    text: { type: String, required: true, maxlength: 200 },
    at: { type: Date, default: Date.now },
  },
  { _id: false },
);

// Money: a purchase split between people, or one person paying another back
const ledgerEntrySchema = new mongoose.Schema({
  kind: { type: String, enum: ["purchase", "settlement"], required: true },
  paidBy: { type: ObjectId, ref: "User", required: true },
  to: { type: ObjectId, ref: "User", default: null }, // settlements only
  amountCents: { type: Number, required: true, min: 1 },
  note: { type: String, trim: true, maxlength: 120, default: "" },
  splitAmong: [{ type: ObjectId, ref: "User" }], // purchases only
  at: { type: Date, default: Date.now },
});

// Every item that left the fridge, for the waste report
const foodEventSchema = new mongoose.Schema(
  {
    kind: { type: String, enum: ["used", "wasted"], required: true },
    name: { type: String, maxlength: 80 },
    by: { type: ObjectId, ref: "User" },
    at: { type: Date, default: Date.now },
  },
  { _id: false },
);

const householdSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 60 },
    inviteCode: { type: String, required: true, unique: true, uppercase: true },
    members: [{ type: ObjectId, ref: "User" }],
    pantry: { type: [pantryItemSchema], default: [] },
    shoppingList: { type: [shoppingItemSchema], default: [] },
    activity: { type: [activitySchema], default: [] },
    ledger: { type: [ledgerEntrySchema], default: [] },
    foodLog: { type: [foodEventSchema], default: [] },
  },
  { timestamps: true, versionKey: false },
);

export default mongoose.model("Household", householdSchema);
