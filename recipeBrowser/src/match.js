// Ingredient matching and expiry dates for the browser.
// The matching rules mirror server/lib/match.js — keep them in step.

const DAY = 86_400_000;
export const EXPIRING_DAYS = 3;

const ALWAYS_HAVE = new Set(['salt', 'pepper', 'water', 'ice'])

const singular = (word) => {
  if (word.length <= 3) return word
  if (word.endsWith('ies')) return `${word.slice(0, -3)}y`
  if (/(oes|ches|shes|sses|xes)$/.test(word)) return word.slice(0, -2)
  if (word.endsWith('s') && !word.endsWith('ss')) return word.slice(0, -1)
  return word
}

export const normalize = (name) =>
  String(name ?? '')
    .toLowerCase()
    .replace(/[^a-z\s-]/g, ' ')
    .split(/[\s-]+/)
    .filter(Boolean)
    .map(singular)
    .join(' ')

export const sameIngredient = (a, b) => {
  const left = normalize(a)
  const right = normalize(b)
  if (!left || !right) return false
  if (left === right) return true
  const leftWords = left.split(' ')
  const rightWords = right.split(' ')
  const [short, long] =
    leftWords.length <= rightWords.length ? [leftWords, rightWords] : [rightWords, leftWords]
  return short.every((word) => long.includes(word))
}

export const isStaple = (name) => ALWAYS_HAVE.has(normalize(name))

export const findInPantry = (pantry, ingredientName) =>
  pantry.find((item) => sameIngredient(item.name, ingredientName)) ?? null

// ---- Dates ----
// Expiry dates are stored as midnight UTC of the day the user picked,
// so they are compared against today's date written the same way.

const pad = (n) => String(n).padStart(2, '0')

export const todayKey = () => {
  const now = new Date()
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`
}

export const toDateInput = (expiresOn) => (expiresOn ? String(expiresOn).slice(0, 10) : '')

export const daysLeft = (expiresOn) =>
  expiresOn
    ? Math.round((Date.parse(toDateInput(expiresOn)) - Date.parse(todayKey())) / DAY)
    : null

export const isExpiring = (item) => {
  const days = daysLeft(item.expiresOn)
  return days !== null && days <= EXPIRING_DAYS
}

export const expiryLabel = (expiresOn) => {
  const days = daysLeft(expiresOn)
  if (days === null) return 'No date'
  if (days < 0) return days === -1 ? 'Expired yesterday' : `Expired ${-days} days ago`
  if (days === 0) return 'Use today'
  if (days === 1) return 'Use by tomorrow'
  return `${days} days left`
}

// Tailwind classes for the expiry badge
export const expiryTone = (expiresOn) => {
  const days = daysLeft(expiresOn)
  if (days === null) return 'bg-cream text-chocolate'
  if (days < 0) return 'bg-berry text-white'
  if (days <= EXPIRING_DAYS) return 'bg-toast-dark text-white'
  return 'bg-leaf text-white'
}
