import crypto from "node:crypto";
import User from "../models/User.js";
import Household from "../models/Household.js";
import { itemWarnings } from "./diet.js";

export const MAX_MEMBERS = 8;
export const MAX_ITEMS = 300;

// No 0/O or 1/I so codes are easy to read out to a roommate
const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

export async function makeInviteCode() {
  for (let attempt = 0; attempt < 10; attempt += 1) {
    const code = Array.from(crypto.randomBytes(6), (b) => ALPHABET[b % ALPHABET.length]).join("");
    if (!(await Household.exists({ inviteCode: code }))) return code;
  }
  throw new Error("Could not create an invite code.");
}

export const firstName = (user) => String(user?.name ?? "Someone").split(" ")[0];

export async function createHousehold(user, items = []) {
  return Household.create({
    name: `${firstName(user)}'s kitchen`,
    inviteCode: await makeInviteCode(),
    members: [user._id],
    pantry: items,
  });
}

// Returns the logged-in user and their household, creating one the first time.
// Accounts made before households existed kept their pantry on the user document; it moves over here.
export async function loadKitchen(userId) {
  const user = await User.findById(userId);
  if (!user) return {};

  let household = user.household ? await Household.findById(user.household) : null;
  if (household && !household.members.some((id) => id.equals(user._id))) household = null;

  if (!household) {
    const legacy = await User.collection.findOne({ _id: user._id }, { projection: { pantry: 1 } });
    const items = (legacy?.pantry ?? []).map((item) => ({
      name: item.name,
      expiresOn: item.expiresOn ?? null,
      owner: user._id,
    }));
    household = await createHousehold(user, items);
    user.household = household._id;
    await user.save();
    await User.collection.updateOne({ _id: user._id }, { $unset: { pantry: "", shoppingList: "" } });
  }
  return { user, household };
}

// Middleware: puts req.me and req.household on the request
export async function withKitchen(req, res, next) {
  const { user, household } = await loadKitchen(req.userId);
  if (!user) return res.status(401).json({ error: "Please log in again." });
  req.me = user;
  req.household = household;
  next();
}

export function log(household, text) {
  household.activity.push({ text: text.slice(0, 200) });
  if (household.activity.length > 50) household.activity = household.activity.slice(-50);
}

// id -> first name, for every member
export async function memberNames(household) {
  const members = await User.find({ _id: { $in: household.members } }, "name");
  return new Map(members.map((m) => [String(m._id), firstName(m)]));
}

const idOf = (value) => (value ? String(value) : null);

// Items this user may cook with: their own plus anything marked free
export const usableBy = (household, userId) =>
  household.pantry.filter((item) => idOf(item.owner) === String(userId) || item.shared);

// Other people's private ingredients, for "Maya has this — ask her" (leftover meals don't count)
export const privateToOthers = (household, userId) =>
  household.pantry.filter((item) => idOf(item.owner) !== String(userId) && !item.shared && !item.leftover);

// Records food leaving the fridge, for the waste report
export function logFood(household, kind, items, by) {
  for (const item of items) household.foodLog.push({ kind, name: item.name, by });
  if (household.foodLog.length > 2000) household.foodLog = household.foodLog.slice(-2000);
}

// diet: the viewer's diet, so roommates' food that doesn't suit them gets a warning
export function pantryView(household, userId, names, diet) {
  return [...household.pantry]
    .sort((a, b) => {
      const left = a.expiresOn ? a.expiresOn.getTime() : Infinity;
      const right = b.expiresOn ? b.expiresOn.getTime() : Infinity;
      return left - right || a.name.localeCompare(b.name);
    })
    .map((item) => ({
      _id: item._id,
      name: item.name,
      expiresOn: item.expiresOn,
      addedAt: item.addedAt,
      shared: item.shared,
      leftover: item.leftover,
      owner: idOf(item.owner),
      ownerName: names.get(idOf(item.owner)) ?? "A past roommate",
      mine: idOf(item.owner) === String(userId),
      warnings: idOf(item.owner) === String(userId) ? [] : itemWarnings(item.name, diet),
    }));
}

export function shoppingView(household, userId, names) {
  return household.shoppingList.map((item) => ({
    _id: item._id,
    name: item.name,
    recipe: item.recipe,
    recipeTitle: item.recipeTitle,
    checked: item.checked,
    addedByName: names.get(idOf(item.addedBy)) ?? null,
    claimedBy: idOf(item.claimedBy),
    claimedByName: names.get(idOf(item.claimedBy)) ?? null,
    claimedByMe: idOf(item.claimedBy) === String(userId),
    checkedByMe: idOf(item.checkedBy) === String(userId),
  }));
}

// Moves a user and the food they own from one household to another
export async function moveMember(user, from, to) {
  const theirs = from.pantry.filter((item) => idOf(item.owner) === String(user._id));
  from.pantry = from.pantry.filter((item) => idOf(item.owner) !== String(user._id));
  from.members = from.members.filter((id) => !id.equals(user._id));
  for (const item of from.shoppingList) {
    if (idOf(item.claimedBy) === String(user._id)) item.claimedBy = null;
  }

  to.members.push(user._id);
  for (const item of theirs) {
    to.pantry.push({ name: item.name, expiresOn: item.expiresOn, owner: user._id, shared: item.shared, leftover: item.leftover });
  }

  user.household = to._id;
  if (from.members.length === 0) await from.deleteOne();
  else await from.save();
  await to.save();
  await user.save();
}
