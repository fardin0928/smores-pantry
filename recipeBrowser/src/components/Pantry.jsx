import { useState } from 'react'
import { Link } from 'react-router'
import Navbar from './Navbar'
import Button from './Button'
import PageHeader from './PageHeader'
import { useKitchen } from '../context/useKitchen'
import { useToast } from '../context/useToast'
import { daysLeft, expiryLabel, expiryTone, normalize, toDateInput, todayKey } from '../match'

// One-tap buttons for things most kitchens have
const QUICK_ADD = ['eggs', 'milk', 'bread', 'rice', 'pasta', 'onion', 'garlic', 'potatoes', 'tomatoes', 'cheese', 'butter', 'chicken breast']

const inputClass =
  'min-w-0 rounded-full border-2 border-graham bg-white px-4 py-2 focus:outline-none focus:ring-2 focus:ring-toast'

const PantryRow = ({ item, onRemove, onDate }) => (
  <li className="flex flex-wrap items-center gap-3 rounded-2xl bg-white px-5 py-3 shadow-sm">
    <span className="flex-1 text-lg font-bold capitalize">{item.name}</span>

    <span className={`rounded-full px-3 py-1 text-sm font-bold ${expiryTone(item.expiresOn)}`}>
      {expiryLabel(item.expiresOn)}
    </span>

    <label className="flex items-center gap-2 text-sm">
      <span className="sr-only">Use-by date for {item.name}</span>
      <input
        type="date"
        value={toDateInput(item.expiresOn)}
        onChange={(e) => onDate(item, e.target.value)}
        className="rounded-full border-2 border-graham px-3 py-1"
      />
    </label>

    <Button variant="outline" onClick={() => onRemove(item)} aria-label={`Remove ${item.name}`}>
      Remove
    </Button>
  </li>
)

const Section = ({ title, hint, items, ...handlers }) =>
  items.length > 0 && (
    <section className="mt-8">
      <h2 className="font-title text-2xl font-bold">
        {title} <span className="text-lg font-normal">({items.length})</span>
      </h2>
      {hint && <p className="mt-1">{hint}</p>}
      <ul className="mt-3 flex flex-col gap-2">
        {items.map((item) => (
          <PantryRow key={item._id} item={item} {...handlers} />
        ))}
      </ul>
    </section>
  )

function Pantry() {
  const { pantry, error, addPantryItems, removePantryItem, updateExpiry } = useKitchen()
  const showToast = useToast()
  const [name, setName] = useState('')
  const [date, setDate] = useState('')
  const [formError, setFormError] = useState('')
  const [busy, setBusy] = useState(false)

  const add = async (items, message) => {
    setBusy(true)
    setFormError('')
    try {
      await addPantryItems(items)
      showToast(message)
      return true
    } catch (err) {
      setFormError(err.message)
      return false
    } finally {
      setBusy(false)
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    const clean = name.trim()
    if (!clean) {
      setFormError('Type what you want to add, for example "eggs".')
      return
    }
    if (await add([{ name: clean, expiresOn: date }], `Added ${clean} to your pantry.`)) {
      setName('')
      setDate('')
    }
  }

  const handleRemove = async (item) => {
    try {
      await removePantryItem(item._id)
      showToast(`Removed ${item.name}.`)
    } catch (err) {
      showToast(err.message, 'error')
    }
  }

  const handleDate = async (item, value) => {
    try {
      await updateExpiry(item._id, value)
    } catch (err) {
      showToast(err.message, 'error')
    }
  }

  const handlers = { onRemove: handleRemove, onDate: handleDate }
  const have = new Set((pantry ?? []).map((item) => normalize(item.name)))
  const suggestions = QUICK_ADD.filter((item) => !have.has(normalize(item)))

  const useSoon = (pantry ?? []).filter((item) => daysLeft(item.expiresOn) !== null && daysLeft(item.expiresOn) <= 3)
  const fresh = (pantry ?? []).filter((item) => daysLeft(item.expiresOn) > 3)
  const undated = (pantry ?? []).filter((item) => !item.expiresOn)

  return (
    <div className="pb-24">
      <Navbar />
      <PageHeader
        icon="🧺"
        title="My Pantry"
        subtitle="Add what's in your fridge and cupboards. We'll match it to recipes and warn you before things go off."
      />

      <main className="mx-auto max-w-3xl px-4">
        <form onSubmit={handleSubmit} className="mt-8 rounded-3xl bg-white p-6 shadow-md" noValidate>
          <h2 className="font-title text-2xl font-bold">Add an ingredient</h2>
          <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-end">
            <label className="flex flex-1 flex-col gap-1">
              <span className="font-bold">Ingredient</span>
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. spinach"
                maxLength={80}
                className={inputClass}
                aria-invalid={Boolean(formError)}
                aria-describedby={formError ? 'pantry-error' : undefined}
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="font-bold">
                Use-by date <span className="font-normal">(optional)</span>
              </span>
              <input type="date" value={date} min={todayKey()} onChange={(e) => setDate(e.target.value)} className={inputClass} />
            </label>
            <Button type="submit" variant="accent" disabled={busy}>
              {busy ? 'Adding...' : 'Add'}
            </Button>
          </div>
          {formError && (
            <p id="pantry-error" role="alert" className="mt-3 font-bold text-berry">
              {formError}
            </p>
          )}

          {suggestions.length > 0 && (
            <div className="mt-5">
              <p className="font-bold">Quick add</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {suggestions.map((item) => (
                  <button
                    key={item}
                    type="button"
                    disabled={busy}
                    onClick={() => add([{ name: item }], `Added ${item} to your pantry.`)}
                    className="cursor-pointer rounded-full border-2 border-chocolate bg-cream px-3 py-1 capitalize hover:bg-graham disabled:opacity-60"
                  >
                    + {item}
                  </button>
                ))}
              </div>
            </div>
          )}
        </form>

        {error && <p className="mt-8 text-center text-lg">{error}</p>}
        {!error && pantry === null && <p className="mt-8 text-center text-lg">Loading your pantry...</p>}

        {pantry?.length === 0 && (
          <div className="mt-8 rounded-3xl bg-white px-8 py-12 text-center shadow-md">
            <p className="text-5xl" aria-hidden="true">🥚</p>
            <h2 className="mt-4 font-title text-3xl font-bold">Your pantry is empty</h2>
            <p className="mx-auto mt-3 max-w-md text-lg">
              Add a few things you have at home, or tap the quick-add buttons above. Five or six items is enough to start
              getting recipe ideas.
            </p>
          </div>
        )}

        {useSoon.length > 0 && (
          <div className="mt-8 flex flex-wrap items-center justify-between gap-4 rounded-3xl bg-toast-dark p-6 text-white">
            <p className="text-lg">
              <strong>{useSoon.length} {useSoon.length === 1 ? 'item needs' : 'items need'} using soon.</strong> Cook them
              before they go to waste.
            </p>
            <Link to="/" className="rounded-full bg-white px-5 py-2 font-bold text-chocolate hover:bg-graham">
              See recipes that use them
            </Link>
          </div>
        )}

        <Section title="Use soon" hint="Expired or going off in the next 3 days." items={useSoon} {...handlers} />
        <Section title="Fresh" items={fresh} {...handlers} />
        <Section title="Cupboard staples" hint="No use-by date set." items={undated} {...handlers} />
      </main>
    </div>
  )
}

export default Pantry
