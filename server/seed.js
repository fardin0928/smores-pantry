import "dotenv/config";
import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import User from "./models/User.js";
import Recipe from "./models/Recipe.js";
import Household from "./models/Household.js";

if (process.env.NODE_ENV === "production") {
  console.error("Refusing to seed a production database.");
  process.exit(1);
}
if (!process.env.MONGO_URI) {
  console.error("Missing MONGO_URI. Copy .env.example to .env and fill it in.");
  process.exit(1);
}

//Demo Account
const DEMO_EMAIL = "demo@smores.test";
const DEMO_PASSWORD = "campfire123";

const recipe = (
  title,
  category,
  cookTime,
  tags,
  description,
  ingredients,
  steps,
) => ({
  title,
  category,
  cookTime,
  tags,
  description,
  ingredients: ingredients.map(([amount, name]) => ({ amount, name })),
  steps,
});

//Recipes just to see what it would look like
const samples = [
  recipe(
    "Fluffy Pancakes",
    "breakfast",
    20,
    ["vegetarian"],
    "Tall, soft pancakes for slow mornings.",
    [
      ["2 cups", "flour"],
      ["2", "eggs"],
      ["1 1/2 cups", "milk"],
      ["2 tbsp", "butter"],
      ["2 tbsp", "sugar"],
    ],
    [
      "Whisk the flour and sugar together.",
      "Beat in the eggs, milk and melted butter until just combined.",
      "Cook ladlefuls on a buttered pan until golden on both sides.",
    ],
  ),
  recipe(
    "Skillet S'mores Dip",
    "dessert",
    15,
    ["vegetarian"],
    "Melted chocolate under toasted marshmallows, with graham crackers for dipping.",
    [
      ["1 1/2 cups", "chocolate"],
      ["2 cups", "marshmallows"],
      ["8", "graham crackers"],
    ],
    [
      "Heat the oven to 450F (230C).",
      "Spread the chocolate in an oven-safe skillet and cover with marshmallows.",
      "Bake for 5 to 7 minutes until golden, then dip.",
    ],
  ),
  recipe(
    "Scrambled Eggs",
    "breakfast",
    10,
    ["vegetarian", "gluten-free"],
    "Soft, creamy eggs in ten minutes.",
    [
      ["3", "eggs"],
      ["1 tbsp", "butter"],
    ],
    [
      "Beat the eggs with a pinch of salt.",
      "Melt the butter over low heat.",
      "Stir gently until just set and serve right away.",
    ],
  ),
  recipe(
    "Thin Crepes",
    "breakfast",
    35,
    ["vegetarian"],
    "Paper-thin crepes for sweet or savory fillings.",
    [
      ["1 cup", "flour"],
      ["2", "eggs"],
      ["1 1/2 cups", "milk"],
      ["2 tbsp", "butter"],
    ],
    [
      "Blend everything into a thin batter and rest it for 15 minutes.",
      "Swirl a thin layer into a hot buttered pan.",
      "Flip when the edges lift, about a minute per side.",
    ],
  ),
  recipe(
    "Classic S'mores",
    "dessert",
    10,
    ["vegetarian"],
    "The campfire favorite.",
    [
      ["8", "graham crackers"],
      ["4 bars", "chocolate"],
      ["8", "marshmallows"],
    ],
    [
      "Toast the marshmallows over the fire until golden.",
      "Sandwich a marshmallow and some chocolate between two crackers.",
      "Squish and eat.",
    ],
  ),
  recipe(
    "Chocolate Brownies",
    "dessert",
    40,
    ["vegetarian"],
    "Rich, fudgy brownies.",
    [
      ["1/2 cup", "butter"],
      ["1 cup", "sugar"],
      ["2", "eggs"],
      ["1/3 cup", "cocoa"],
      ["1/2 cup", "flour"],
    ],
    [
      "Melt the butter and stir in the sugar, eggs and cocoa.",
      "Fold in the flour.",
      "Bake at 350F (175C) for 25 minutes.",
    ],
  ),
  recipe(
    "Tomato Garlic Pasta",
    "dinner",
    25,
    ["vegan"],
    "A simple weeknight pasta.",
    [
      ["200 g", "pasta"],
      ["4", "tomatoes"],
      ["3 cloves", "garlic"],
      ["2 tbsp", "olive oil"],
    ],
    [
      "Boil the pasta until tender.",
      "Fry the garlic in olive oil, then add chopped tomatoes and simmer.",
      "Toss the pasta in the sauce.",
    ],
  ),
  recipe(
    "Veggie Fried Rice",
    "dinner",
    20,
    ["vegetarian"],
    "Great with leftover rice.",
    [
      ["3 cups", "rice"],
      ["2", "eggs"],
      ["1 cup", "peas"],
      ["1", "carrots"],
      ["2 tbsp", "soy sauce"],
    ],
    [
      "Scramble the eggs in a hot pan and set aside.",
      "Fry the carrots and peas, then add the rice.",
      "Stir in the eggs and soy sauce.",
    ],
  ),
  recipe(
    "Caprese Sandwich",
    "lunch",
    10,
    ["vegetarian"],
    "Fresh, no cooking needed.",
    [
      ["2 slices", "bread"],
      ["4 slices", "mozzarella"],
      ["1", "tomatoes"],
      ["4 leaves", "basil"],
    ],
    [
      "Layer the mozzarella, tomato and basil on the bread.",
      "Season, close the sandwich and slice.",
    ],
  ),

  // Everyday meals that use up common leftovers
  recipe(
    "Spinach & Cheese Omelette",
    "breakfast",
    10,
    ["vegetarian", "gluten-free"],
    "A fast way to rescue a bag of spinach before it wilts.",
    [
      ["3", "eggs"],
      ["1 handful", "spinach"],
      ["1/4 cup", "cheese"],
      ["1 tsp", "butter"],
    ],
    [
      "Beat the eggs with a pinch of salt and pepper.",
      "Melt the butter in a pan and wilt the spinach.",
      "Pour in the eggs, scatter the cheese and fold once set.",
    ],
  ),
  recipe(
    "Overripe Banana Bread",
    "snack",
    60,
    ["vegetarian"],
    "Brown bananas are the best bananas for this.",
    [
      ["3", "bananas"],
      ["1/3 cup", "butter"],
      ["3/4 cup", "sugar"],
      ["1", "eggs"],
      ["1 1/2 cups", "flour"],
      ["1 tsp", "baking soda"],
    ],
    [
      "Heat the oven to 350F (175C) and grease a loaf tin.",
      "Mash the bananas and stir in the melted butter, sugar and egg.",
      "Fold in the flour and baking soda, pour into the tin and bake 55 minutes.",
    ],
  ),
  recipe(
    "Banana Oat Pancakes",
    "breakfast",
    15,
    ["vegetarian", "gluten-free"],
    "Three ingredients, no flour, no waste.",
    [
      ["2", "bananas"],
      ["2", "eggs"],
      ["1/2 cup", "oats"],
    ],
    [
      "Blend everything until smooth.",
      "Cook small pancakes on a hot oiled pan, 2 minutes each side.",
    ],
  ),
  recipe(
    "Clear-the-Fridge Veggie Soup",
    "dinner",
    35,
    ["vegan", "vegetarian", "gluten-free"],
    "Whatever vegetables are going soft, this soup takes them.",
    [
      ["2", "carrots"],
      ["2", "potatoes"],
      ["1", "onion"],
      ["2 stalks", "celery"],
      ["4 cups", "vegetable stock"],
    ],
    [
      "Chop all the vegetables into small pieces.",
      "Soften the onion in a little oil, then add the rest of the vegetables.",
      "Cover with stock and simmer for 25 minutes. Blend if you like it smooth.",
    ],
  ),
  recipe(
    "Chicken & Veg Stir-Fry",
    "dinner",
    20,
    [],
    "Quick weeknight dinner that works with almost any vegetable.",
    [
      ["2", "chicken breast"],
      ["1", "bell pepper"],
      ["1", "onion"],
      ["2 cloves", "garlic"],
      ["3 tbsp", "soy sauce"],
      ["2 cups", "rice"],
    ],
    [
      "Cook the rice.",
      "Slice the chicken and fry until golden.",
      "Add the pepper, onion and garlic, then the soy sauce. Serve over rice.",
    ],
  ),
  recipe(
    "Bean & Cheese Quesadillas",
    "lunch",
    15,
    ["vegetarian"],
    "Cheap, filling and ready in minutes.",
    [
      ["4", "tortillas"],
      ["1 can", "beans"],
      ["1 cup", "cheese"],
      ["1/2", "onion"],
    ],
    [
      "Mash the beans and spread over two tortillas.",
      "Top with cheese and chopped onion, then the other tortillas.",
      "Toast in a dry pan until crisp and melted.",
    ],
  ),
  recipe(
    "Chickpea Coconut Curry",
    "dinner",
    30,
    ["vegan", "vegetarian", "gluten-free"],
    "Mostly cupboard staples, so it's always within reach.",
    [
      ["1 can", "chickpeas"],
      ["1 can", "coconut milk"],
      ["1", "onion"],
      ["2 cloves", "garlic"],
      ["2", "tomatoes"],
      ["2 tsp", "curry powder"],
      ["2 cups", "rice"],
    ],
    [
      "Fry the onion and garlic until soft, then stir in the curry powder.",
      "Add the tomatoes, chickpeas and coconut milk and simmer 15 minutes.",
      "Serve with rice.",
    ],
  ),
  recipe(
    "Potato & Egg Hash",
    "breakfast",
    25,
    ["vegetarian", "gluten-free"],
    "Turns leftover potatoes into a proper breakfast.",
    [
      ["3", "potatoes"],
      ["1", "onion"],
      ["1", "bell pepper"],
      ["2", "eggs"],
    ],
    [
      "Dice the potatoes and fry until crisp.",
      "Add the onion and pepper and cook until soft.",
      "Make two wells, crack in the eggs, cover and cook until set.",
    ],
  ),
  recipe(
    "Shakshuka",
    "lunch",
    25,
    ["vegetarian"],
    "Eggs poached in spiced tomatoes. Great for tomatoes past their best.",
    [
      ["4", "tomatoes"],
      ["1", "onion"],
      ["1", "bell pepper"],
      ["2 cloves", "garlic"],
      ["4", "eggs"],
      ["2 slices", "bread"],
    ],
    [
      "Soften the onion, pepper and garlic in a pan.",
      "Add the chopped tomatoes and simmer until thick.",
      "Crack in the eggs, cover and cook 6 minutes. Serve with bread.",
    ],
  ),
  recipe(
    "Peanut Noodles",
    "dinner",
    15,
    ["vegan", "vegetarian"],
    "Pantry noodles with a creamy peanut sauce.",
    [
      ["200 g", "noodles"],
      ["3 tbsp", "peanut butter"],
      ["2 tbsp", "soy sauce"],
      ["1 clove", "garlic"],
      ["1", "carrots"],
    ],
    [
      "Cook the noodles.",
      "Whisk the peanut butter, soy sauce, garlic and a splash of hot water.",
      "Toss with the noodles and grated carrot.",
    ],
  ),
  recipe(
    "Yogurt Berry Parfait",
    "snack",
    5,
    ["vegetarian", "gluten-free"],
    "Use up berries before they turn.",
    [
      ["1 cup", "yogurt"],
      ["1/2 cup", "berries"],
      ["1/4 cup", "oats"],
      ["1 tbsp", "honey"],
    ],
    [
      "Layer the yogurt, berries and oats in a glass.",
      "Drizzle with honey.",
    ],
  ),
];

// Midnight (UTC) a number of days from today, like a date picked in the app
const daysFromNow = (days) => {
  const date = new Date();
  date.setUTCHours(0, 0, 0, 0);
  date.setUTCDate(date.getUTCDate() + days);
  return date;
};

// Three roommates sharing one fridge. Everyone uses the demo password.
const ROOMMATES = [
  {
    email: DEMO_EMAIL,
    name: "Alex Rivera",
    stats: { mealsCooked: 4, itemsUsed: 11, itemsSaved: 5 },
    diet: { tags: [], allergies: [] },
    // [name, days until it expires (null = no date), free for anyone?]
    food: [
      ["milk", 1, false],
      ["eggs", 3, false],
      ["tomatoes", 3, true],
      ["butter", 20, false],
      ["rice", null, true],
      ["pasta", null, false],
      ["flour", null, true],
      ["sugar", null, true],
      ["soy sauce", null, true],
      ["olive oil", null, true],
      ["garlic", null, true],
      ["peanut butter", null, false],
    ],
  },
  {
    email: "maya@smores.test",
    name: "Maya Chen",
    stats: { mealsCooked: 7, itemsUsed: 19, itemsSaved: 9 },
    diet: { tags: ["vegetarian"], allergies: [] },
    food: [
      ["spinach", 1, true],
      ["bananas", 2, true],
      ["bell pepper", 2, true],
      ["bread", 3, false],
      ["yogurt", 4, false],
      ["cheese", 12, false],
    ],
  },
  {
    email: "jordan@smores.test",
    name: "Jordan Lee",
    stats: { mealsCooked: 2, itemsUsed: 5, itemsSaved: 1 },
    diet: { tags: [], allergies: ["nuts"] },
    food: [
      ["chicken breast", 1, false],
      ["carrots", 6, true],
      ["onion", null, true],
      ["potatoes", null, true],
      ["oats", null, false],
      ["noodles", null, false],
    ],
  },
];

const hoursAgo = (hours) => new Date(Date.now() - hours * 3_600_000);

// 8 weeks of food leaving the fridge: the house wastes less as it gets used to the app
const FOOD = ["milk", "spinach", "bread", "bananas", "yogurt", "eggs", "tomatoes", "cheese", "carrots", "rice", "chicken breast", "pasta"];
function foodHistory(people) {
  const usedPerWeek = [6, 7, 8, 9, 11, 12, 13, 14];
  const wastedPerWeek = [7, 6, 5, 4, 3, 3, 2, 1];
  const events = [];
  for (let week = 0; week < 8; week += 1) {
    const weeksAgo = 7 - week;
    for (const [kind, count] of [["used", usedPerWeek[week]], ["wasted", wastedPerWeek[week]]]) {
      for (let i = 0; i < count; i += 1) {
        events.push({
          kind,
          name: FOOD[(week * 5 + i * 3 + (kind === "wasted" ? 1 : 0)) % FOOD.length],
          by: people[(i + week) % people.length]._id,
          at: hoursAgo(weeksAgo * 168 + 6 + ((i * 29) % 150)),
        });
      }
    }
  }
  return events.sort((a, b) => a.at - b.at);
}

try {
  await mongoose.connect(process.env.MONGO_URI);

  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 10);
  const people = [];
  for (const mate of ROOMMATES) {
    let user = await User.findOne({ email: mate.email });
    if (!user) user = new User({ email: mate.email, passwordHash });
    user.name = mate.name;
    user.stats = mate.stats;
    user.diet = mate.diet;
    people.push(user);
  }
  const [alex, maya, jordan] = people;

  // Start the demo household from scratch
  await Household.deleteMany({ members: { $in: people.map((p) => p._id) } });
  const household = new Household({
    name: "Apt 4B",
    inviteCode: "APT4BX",
    members: people.map((p) => p._id),
    pantry: ROOMMATES.flatMap((mate, i) =>
      mate.food.map(([name, days, shared]) => ({
        name,
        expiresOn: days === null ? null : daysFromNow(days),
        owner: people[i]._id,
        shared,
      })),
    ),
    shoppingList: [
      { name: "coconut milk", recipeTitle: "Chickpea Coconut Curry", addedBy: alex._id, claimedBy: jordan._id },
      { name: "chickpeas", recipeTitle: "Chickpea Coconut Curry", addedBy: alex._id },
      { name: "berries", addedBy: maya._id, claimedBy: maya._id },
      { name: "lemons", addedBy: jordan._id },
    ],
    ledger: [
      { kind: "purchase", paidBy: alex._id, amountCents: 2350, note: "eggs, milk, rice, pasta", splitAmong: people.map((p) => p._id), at: hoursAgo(120) },
      { kind: "purchase", paidBy: maya._id, amountCents: 1200, note: "spinach, bananas, bell pepper", splitAmong: people.map((p) => p._id), at: hoursAgo(30) },
      { kind: "settlement", paidBy: jordan._id, to: alex._id, amountCents: 500, splitAmong: [], at: hoursAgo(8) },
      { kind: "purchase", paidBy: jordan._id, amountCents: 450, note: "dish soap", splitAmong: people.map((p) => p._id), at: hoursAgo(4) },
    ],
    foodLog: foodHistory(people),
    activity: [
      { text: "Alex paid $23.50 for eggs, milk, rice, pasta, split with the house", at: hoursAgo(120) },
      { text: "Maya brought home spinach, bananas, bell pepper ($12.00, split with the house)", at: hoursAgo(30) },
      { text: "Maya added spinach, bananas, bell pepper — free for anyone", at: hoursAgo(26) },
      { text: "Jordan cooked Potato & Egg Hash using Alex's eggs", at: hoursAgo(20) },
      { text: "Alex marked tomatoes as free for anyone", at: hoursAgo(9) },
      { text: "Jordan is picking up coconut milk", at: hoursAgo(3) },
      { text: "Jordan paid Alex back $5.00", at: hoursAgo(8) },
      { text: "Jordan paid $4.50 for dish soap, split with the house", at: hoursAgo(4) },
      { text: "Maya cooked Chickpea Coconut Curry", at: hoursAgo(2) },
      { text: "Maya left some Chickpea Coconut Curry in the fridge — free for anyone", at: hoursAgo(2) },
    ],
  });
  household.pantry.push({
    name: "leftover chickpea coconut curry",
    expiresOn: daysFromNow(2),
    owner: maya._id,
    shared: true,
    leftover: true,
  });
  await Household.collection.deleteMany({ inviteCode: "APT4BX" });
  await household.save();

  for (const person of people) {
    person.household = household._id;
    await person.save();
  }

  // Add any sample recipes that aren't in the database yet (keeps existing ones, so bookmarks still work)
  let added = 0;
  for (const sample of samples) {
    if (!(await Recipe.exists({ title: sample.title }))) {
      await Recipe.create({ ...sample, author: alex._id });
      added += 1;
    }
  }

  console.log(`Recipes: ${added} added, ${samples.length - added} already there.`);
  console.log(`Household "Apt 4B" (invite code APT4BX) with ${people.map((p) => p.name).join(", ")}`);
  console.log(`Logins (password ${DEMO_PASSWORD}): ${people.map((p) => p.email).join(", ")}`);
} catch (err) {
  console.error("Seeding failed:", err.message);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
