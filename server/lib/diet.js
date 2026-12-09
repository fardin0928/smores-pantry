// Works out whether a recipe or food item suits someone's diet and allergies,
// based on ingredient names. It can't see labels, so the app always says "check the packet".
import { normalize } from "./match.js";

export const DIETS = ["vegetarian", "vegan", "gluten-free"];
export const ALLERGIES = ["dairy", "eggs", "gluten", "nuts", "soy", "fish", "shellfish", "sesame"];

// Words (singular, lowercase) that mean an ingredient contains an allergen
const ALLERGEN_WORDS = {
  dairy: ["milk", "butter", "cheese", "mozzarella", "parmesan", "cheddar", "yogurt", "cream", "ghee", "chocolate"],
  eggs: ["egg", "mayonnaise", "mayo"],
  gluten: ["flour", "bread", "pasta", "noodle", "tortilla", "cracker", "graham", "soy sauce", "couscous", "barley"],
  nuts: ["peanut", "almond", "walnut", "cashew", "pecan", "hazelnut", "pistachio", "nut"],
  soy: ["soy", "tofu", "edamame", "miso"],
  fish: ["fish", "tuna", "salmon", "cod", "anchovy", "sardine"],
  shellfish: ["shrimp", "prawn", "crab", "lobster", "mussel", "clam", "oyster"],
  sesame: ["sesame", "tahini"],
};

// Exceptions: "coconut milk" and "peanut butter" aren't dairy, "nutmeg" isn't a nut
const NOT_ALLERGEN = {
  dairy: ["coconut milk", "oat milk", "almond milk", "soy milk", "peanut butter", "cocoa butter", "dark chocolate"],
  nuts: ["nutmeg", "coconut"],
};

const MEAT = ["chicken", "beef", "pork", "bacon", "ham", "turkey", "sausage", "lamb", "gelatin", "marshmallow"];
const ANIMAL = ["honey"];

const hasWord = (name, words) => {
  const text = ` ${normalize(name)} `;
  return words.some((word) => text.includes(` ${normalize(word)} `));
};

// Which allergens one ingredient contains, e.g. "cheese" -> ["dairy"]
export function allergensIn(name) {
  return ALLERGIES.filter(
    (allergen) => hasWord(name, ALLERGEN_WORDS[allergen]) && !hasWord(name, NOT_ALLERGEN[allergen] ?? []),
  );
}

const breaksDiet = (diet, name) => {
  const allergens = allergensIn(name);
  if (diet === "gluten-free") return allergens.includes("gluten");
  const meaty = hasWord(name, MEAT) || allergens.includes("fish") || allergens.includes("shellfish");
  if (diet === "vegetarian") return meaty;
  if (diet === "vegan") {
    return meaty || allergens.includes("dairy") || allergens.includes("eggs") || hasWord(name, ANIMAL);
  }
  return false;
};

export const cleanDiet = (diet = {}) => ({
  tags: [...new Set((diet.tags ?? []).filter((tag) => DIETS.includes(tag)))],
  allergies: [...new Set((diet.allergies ?? []).filter((a) => ALLERGIES.includes(a)))],
});

// Reasons a recipe doesn't suit someone, e.g. ["vegan: eggs", "nuts: peanut butter"]. Empty = fine.
export function recipeProblems(recipe, diet) {
  const { tags, allergies } = cleanDiet(diet);
  const names = recipe.ingredients.map((item) => item.name);
  const problems = [];

  for (const tag of tags) {
    // A recipe its author tagged for this diet is trusted
    if (recipe.tags?.includes(tag)) continue;
    const bad = names.filter((name) => breaksDiet(tag, name));
    if (bad.length) problems.push(`${tag}: ${bad.join(", ")}`);
  }
  for (const allergy of allergies) {
    const bad = names.filter((name) => allergensIn(name).includes(allergy));
    if (bad.length) problems.push(`${allergy}: ${bad.join(", ")}`);
  }
  return problems;
}

// Warnings for one fridge item, e.g. ["dairy"] for cheese if you're allergic to dairy
export function itemWarnings(name, diet) {
  const { tags, allergies } = cleanDiet(diet);
  const warnings = allergensIn(name).filter((allergen) => allergies.includes(allergen));
  for (const tag of tags) if (breaksDiet(tag, name)) warnings.push(`not ${tag}`);
  return warnings;
}

// For a household: who can eat this recipe and who can't (and why)
export function houseFit(recipe, members) {
  const people = members.map((m) => ({
    _id: m._id,
    name: m.name.split(" ")[0],
    problems: recipeProblems(recipe, m.diet),
  }));
  return {
    everyone: people.every((p) => p.problems.length === 0),
    notFor: people.filter((p) => p.problems.length > 0),
  };
}
