// Matches a user's pantry against recipe ingredients.
// The frontend has a copy of this logic in recipeBrowser/src/match.js — keep them in step.

const DAY = 86_400_000;

// How close to its expiry date an item must be to count as "use it up soon"
export const EXPIRING_DAYS = 3;

// Things almost every kitchen has, so they never count as missing
const ALWAYS_HAVE = new Set(["salt", "pepper", "water", "ice"]);

// "Tomatoes" -> "tomato", "Cherries" -> "cherry", "Eggs" -> "egg"
const singular = (word) => {
  if (word.length <= 3) return word;
  if (word.endsWith("ies")) return `${word.slice(0, -3)}y`;
  if (/(oes|ches|shes|sses|xes)$/.test(word)) return word.slice(0, -2);
  if (word.endsWith("s") && !word.endsWith("ss")) return word.slice(0, -1);
  return word;
};

export const normalize = (name) =>
  String(name ?? "")
    .toLowerCase()
    .replace(/[^a-z\s-]/g, " ")
    .split(/[\s-]+/)
    .filter(Boolean)
    .map(singular)
    .join(" ");

// "chicken" matches "chicken breast" and the other way round,
// so users don't have to type ingredient names exactly.
export const sameIngredient = (a, b) => {
  const left = normalize(a);
  const right = normalize(b);
  if (!left || !right) return false;
  if (left === right) return true;
  const leftWords = left.split(" ");
  const rightWords = new Set(right.split(" "));
  const [short, long] =
    leftWords.length <= rightWords.size
      ? [leftWords, rightWords]
      : [right.split(" "), new Set(leftWords)];
  return short.every((word) => long.has(word));
};

export const isExpiring = (item, now = Date.now()) =>
  Boolean(item.expiresOn) &&
  new Date(item.expiresOn).getTime() <= now + EXPIRING_DAYS * DAY;

// Works out what a user has and is missing for one recipe.
// pantry: items they may use. othersPrivate: roommates' items they'd have to ask for ({ name, ownerName }).
export function analyzeRecipe(recipe, pantry = [], now = Date.now(), othersPrivate = []) {
  const have = [];
  const missing = [];
  const usesExpiring = [];
  const roommateHas = [];

  for (const ingredient of recipe.ingredients) {
    if (ALWAYS_HAVE.has(normalize(ingredient.name))) {
      have.push(ingredient.name);
      continue;
    }
    const found = pantry.find((item) => sameIngredient(item.name, ingredient.name));
    if (found) {
      have.push(ingredient.name);
      if (isExpiring(found, now)) usesExpiring.push(ingredient.name);
    } else {
      missing.push(ingredient.name);
      const holder = othersPrivate.find((item) => sameIngredient(item.name, ingredient.name));
      if (holder) roommateHas.push({ ingredient: ingredient.name, ownerName: holder.ownerName });
    }
  }

  const total = recipe.ingredients.length || 1;
  return {
    have,
    missing,
    usesExpiring,
    roommateHas,
    matchPercent: Math.round((have.length / total) * 100),
  };
}

// Best first: fewest missing, then the ones that use up expiring food, then highest match
export const byBestMatch = (a, b) =>
  a.missing.length - b.missing.length ||
  b.usesExpiring.length - a.usesExpiring.length ||
  b.matchPercent - a.matchPercent;
