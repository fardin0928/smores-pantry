export const categories = ['breakfast', 'lunch', 'dinner', 'dessert', 'snack']
export const dietTags = ['vegetarian', 'vegan', 'gluten-free']

export const defaultFilters = {
  q: '',
  category: 'all',
  have: [],
  tags: [],
  maxTime: null,
  almost: false,
}

export const capitalize = (word) => word.charAt(0).toUpperCase() + word.slice(1)

// Shown when a recipe has no photo, so cards are still easy to tell apart
export const categoryIcon = {
  breakfast: '🍳',
  lunch: '🥪',
  dinner: '🍲',
  dessert: '🍫',
  snack: '🍌',
}
