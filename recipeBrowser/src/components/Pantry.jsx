import { useState } from 'react'
import { Link } from 'react-router'
import Navbar from './Navbar'
import Button from './Button'
import PageHeader from './PageHeader'
import { useKitchen } from '../context/useKitchen'
import { useToast } from '../context/useToast'
import { canUse, daysLeft, expiryLabel, expiryTone, normalize, toDateInput, todayKey } from '../match'

// One-tap buttons for things most kitchens have
const QUICK_ADD = ['eggs', 'milk', 'bread', 'rice', 'pasta', 'onion', 'garlic', 'potatoes', 'tomatoes', 'cheese', 'butter', 'chicken breast']

const TABS = [
  ['all', 'Everything'],
  ['mine', 'Mine'],
  ['free', 'Free to take'],
  ['others', "Roommates'"],
]

const inputClass =
  'min-w-0 rounded-full border-2 border-graham bg-white px-4 py-2 focus:outline-none focus:ring-2 focus:ring-toast'

const OwnerTag = ({ item }) => (
  <span
    className={`rounded-full px-3 py-1 text-sm font-bold ${
      item.mine ? 'bg-chocolate text-cream' : 'border-2 border-chocolate bg-white text-chocolate'
    }`}
  >
    {item.mine ? 'Yours' : `${item.ownerName}'s`}
  </span>
)

const PantryRow = ({ item, onRemove, onChange, onClaim }) => (
  <li className="rounded-2xl bg-white px-5 py-3 shadow-sm">
    <div className="flex flex-wrap items-center gap-3">
      <span className="min-w-32 flex-1 text-lg font-bold capitalize">
        {item.leftover && <span aria-hidden="true">🍲 </span>}
        {item.name}
      </span>

      <OwnerTag item={item} />

      {item.warnings?.length > 0 && (
        <span className="rounded-full bg-berry px-3 py-1 text-sm font-bold text-white">
          ⚠ {item.warnings.join(', ')}
        </span>
      )}

      <span className={`rounded-full px-3 py-1 text-sm font-bold ${expiryTone(item.expiresOn)}`}>
        {expiryLabel(item.expiresOn)}
      </span>

      {!item.mine &&
        (item.shared ? (
          <>
            <span className="rounded-full bg-leaf px-3 py-1 text-sm font-bold text-white">Free</span>
            <Button variant="accent" onClick={() => onClaim(item)}>
              Take it
            </Button>
          </>
        ) : (
          <span className="text-sm">
            <span aria-hidden="true">🔒</span> Ask {item.ownerName} first
          </span>
        ))}
    </div>

    {item.mine && (
      <div className="mt-3 flex flex-wrap items-center gap-3 border-t border-cream pt-3">
        <label className="flex cursor-pointer items-center gap-2 text-sm font-bold">
          <input
            type="checkbox"
            checked={item.shared}
            onChange={(e) => onChange(item, { shared: e.target.checked })}
            className="h-5 w-5 accent-leaf"
          />
          Free for anyone
        </label>
        <label className="flex items-center gap-2 text-sm">
          <span className="font-bold">Use by</span>
          <span className="sr-only">for {item.name}</span>
          <input
            type="date"
            value={toDateInput(item.expiresOn)}
            onChange={(e) => onChange(item, { expiresOn: e.target.value })}
            className="rounded-full border-2 border-graham px-3 py-1"
          />
        </label>
        <div className="ml-auto flex items-center gap-2">
          <Button variant="outline" onClick={() => onRemove(item, 'used')} aria-label={`Used up ${item.name}`}>
            Used it
          </Button>
          <Button variant="outline" onClick={() => onRemove(item, 'wasted')} aria-label={`Threw out ${item.name}`}>
            Threw out
          </Button>
          <button
            type="button"
            onClick={() => onRemove(item)}
            aria-label={`Remove ${item.name} (added by mistake)`}
            title="Added by mistake"
            className="cursor-pointer rounded-full px-2 text-2xl leading-none hover:bg-cream"
          >
            ×
          </button>
        </div>
      </div>
    )}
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
  const { pantry, household, error, addPantryItems, removePantryItem, updatePantryItem, claimPantryItem } = useKitchen()
  const showToast = useToast()
  const [name, setName] = useState('')
  const [date, setDate] = useState('')
  const [shared, setShared] = useState(false)
  const [tab, setTab] = useState('all')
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
    const message = shared ? `Added ${clean} — your roommates can use it.` : `Added ${clean} to your shelf.`
    if (await add([{ name: clean, expiresOn: date, shared }], message)) {
      setName('')
      setDate('')
      setShared(false)
    }
  }

  // Wraps an action so failures show as a red message
  const attempt = (action, success) => async (item, ...args) => {
    try {
      await action(item, ...args)
      const message = success?.(item, ...args)
      if (message) showToast(message)
    } catch (err) {
      showToast(err.message, 'error')
    }
  }

  const handlers = {
    onRemove: attempt(
      (item, reason) => removePantryItem(item._id, reason),
      (item, reason) =>
        reason === 'used'
          ? `Nice, ${item.name} got used. That counts towards the house total.`
          : reason === 'wasted'
            ? `Logged ${item.name} as thrown out. It'll show in the waste report.`
            : `Removed ${item.name}.`,
    ),
    onChange: attempt(
      (item, changes) => updatePantryItem(item._id, changes),
      (item, changes) =>
        'shared' in changes
          ? changes.shared
            ? `${item.name} is now free for your roommates.`
            : `${item.name} is just yours again.`
          : null,
    ),
    onClaim: attempt((item) => claimPantryItem(item._id), (item) => `${item.name} is yours now. Thanks, ${item.ownerName}!`),
  }

  const all = pantry ?? []
  const mineNames = new Set(all.filter((item) => item.mine).map((item) => normalize(item.name)))
  const suggestions = QUICK_ADD.filter((item) => !mineNames.has(normalize(item)))

  const visible = all.filter(
    (item) =>
      tab === 'all' ||
      (tab === 'mine' && item.mine) ||
      (tab === 'free' && item.shared && !item.mine) ||
      (tab === 'others' && !item.mine),
  )
  const soon = (item) => daysLeft(item.expiresOn) !== null && daysLeft(item.expiresOn) <= 3
  const useSoon = visible.filter(soon)
  const fresh = visible.filter((item) => daysLeft(item.expiresOn) > 3)
  const undated = visible.filter((item) => !item.expiresOn)
  const usableSoon = all.filter((item) => canUse(item) && soon(item))

  return (
    <div className="pb-24">
      <Navbar />
      <PageHeader
        icon="🧊"
        title="Shared Fridge"
        subtitle={`Everything in ${household?.name ?? 'your kitchen'}, and whose it is. Mark your food "free for anyone" so it gets eaten instead of thrown out.`}
      />

      <main className="mx-auto max-w-4xl px-4">
        <form onSubmit={handleSubmit} className="mt-8 rounded-3xl bg-white p-6 shadow-md" noValidate>
          <h2 className="font-title text-2xl font-bold">Add your food</h2>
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
          <label className="mt-3 flex cursor-pointer items-center gap-2">
            <input type="checkbox" checked={shared} onChange={(e) => setShared(e.target.checked)} className="h-5 w-5 accent-leaf" />
            Free for anyone in the house
          </label>
          {formError && (
            <p id="pantry-error" role="alert" className="mt-3 font-bold text-berry">
              {formError}
            </p>
          )}

          {suggestions.length > 0 && (
            <div className="mt-5">
              <p className="font-bold">Quick add to your shelf</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {suggestions.map((item) => (
                  <button
                    key={item}
                    type="button"
                    disabled={busy}
                    onClick={() => add([{ name: item }], `Added ${item} to your shelf.`)}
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
        {!error && pantry === null && <p className="mt-8 text-center text-lg">Opening the fridge...</p>}

        {pantry?.length === 0 && (
          <div className="mt-8 rounded-3xl bg-white px-8 py-12 text-center shadow-md">
            <p className="text-5xl" aria-hidden="true">🧊</p>
            <h2 className="mt-4 font-title text-3xl font-bold">The fridge is empty</h2>
            <p className="mx-auto mt-3 max-w-md text-lg">
              Add what you have, or tap the quick-add buttons above. Living with others?{' '}
              <Link to="/household" className="font-bold underline">
                Invite your roommates
              </Link>{' '}
              so their food shows up too.
            </p>
          </div>
        )}

        {usableSoon.length > 0 && (
          <div className="mt-8 flex flex-wrap items-center justify-between gap-4 rounded-3xl bg-toast-dark p-6 text-white">
            <p className="text-lg">
              <strong>
                {usableSoon.length} {usableSoon.length === 1 ? 'thing you can use is' : 'things you can use are'} about to go
                off.
              </strong>{' '}
              Cook them before they're wasted.
            </p>
            <Link to="/" className="rounded-full bg-white px-5 py-2 font-bold text-chocolate hover:bg-graham">
              See recipes that use them
            </Link>
          </div>
        )}

        {all.length > 0 && (
          <div className="mt-8 flex flex-wrap gap-2" role="group" aria-label="Show">
            {TABS.map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setTab(key)}
                aria-pressed={tab === key}
                className={`cursor-pointer rounded-full border-2 border-chocolate px-4 py-1 font-bold ${
                  tab === key ? 'bg-chocolate text-cream' : 'bg-white'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        )}

        {all.length > 0 && visible.length === 0 && (
          <p className="mt-6 rounded-2xl bg-white p-6 text-center text-lg shadow-sm">
            {tab === 'free' ? 'Nobody has marked anything as free right now.' : 'Nothing here.'}
          </p>
        )}

        <Section title="Use soon" hint="Expired or going off in the next 3 days." items={useSoon} {...handlers} />
        <Section title="Fresh" items={fresh} {...handlers} />
        <Section title="Cupboard staples" hint="No use-by date set." items={undated} {...handlers} />
      </main>
    </div>
  )
}

export default Pantry
