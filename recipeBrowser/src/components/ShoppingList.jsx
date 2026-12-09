import { useState } from 'react'
import { Link } from 'react-router'
import Navbar from './Navbar'
import Button from './Button'
import PageHeader from './PageHeader'
import { useKitchen } from '../context/useKitchen'
import { useToast } from '../context/useToast'

function ShoppingList() {
  const { shopping, error, addToShopping, toggleShopping, removeShopping, checkout } = useKitchen()
  const showToast = useToast()
  const [name, setName] = useState('')
  const [formError, setFormError] = useState('')
  const [busy, setBusy] = useState(false)

  const run = async (action, success) => {
    try {
      const result = await action()
      if (success) showToast(typeof success === 'function' ? success(result) : success)
    } catch (err) {
      showToast(err.message, 'error')
    }
  }

  const handleAdd = async (e) => {
    e.preventDefault()
    const clean = name.trim()
    if (!clean) {
      setFormError('Type what you need to buy.')
      return
    }
    setBusy(true)
    setFormError('')
    try {
      const added = await addToShopping([clean])
      showToast(added ? `Added ${clean} to your list.` : `${clean} is already on your list.`)
      setName('')
    } catch (err) {
      setFormError(err.message)
    } finally {
      setBusy(false)
    }
  }

  const toBuy = shopping?.filter((item) => !item.checked) ?? []
  const bought = shopping?.filter((item) => item.checked) ?? []

  const row = (item) => (
    <li key={item._id} className="flex items-center gap-3 rounded-2xl bg-white px-5 py-3 shadow-sm">
      <input
        id={`item-${item._id}`}
        type="checkbox"
        checked={item.checked}
        onChange={(e) => run(() => toggleShopping(item._id, e.target.checked))}
        className="h-5 w-5 accent-chocolate"
      />
      <label htmlFor={`item-${item._id}`} className="flex-1 cursor-pointer">
        <span className={`text-lg font-bold capitalize ${item.checked ? 'line-through' : ''}`}>{item.name}</span>
        {item.recipeTitle && <span className="block text-sm">for {item.recipeTitle}</span>}
      </label>
      <button
        type="button"
        onClick={() => run(() => removeShopping(item._id))}
        aria-label={`Remove ${item.name} from the list`}
        className="cursor-pointer rounded-full px-3 text-2xl hover:bg-cream"
      >
        ×
      </button>
    </li>
  )

  return (
    <div className="pb-24">
      <Navbar />
      <PageHeader
        icon="🛒"
        title="Shopping List"
        subtitle="Only buy what you're missing. Tick items as you shop, then move them into your pantry in one go."
      />

      <main className="mx-auto max-w-3xl px-4">
        <form onSubmit={handleAdd} className="mt-8 flex flex-col gap-2 rounded-3xl bg-white p-6 shadow-md" noValidate>
          <label htmlFor="shopping-name" className="font-bold">
            Add an item
          </label>
          <div className="flex gap-2">
            <input
              id="shopping-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. lemons"
              maxLength={80}
              aria-invalid={Boolean(formError)}
              className="min-w-0 flex-1 rounded-full border-2 border-graham px-4 py-2 focus:outline-none focus:ring-2 focus:ring-toast"
            />
            <Button type="submit" variant="accent" disabled={busy}>
              Add
            </Button>
          </div>
          {formError && (
            <p role="alert" className="font-bold text-berry">
              {formError}
            </p>
          )}
        </form>

        {error && <p className="mt-8 text-center text-lg">{error}</p>}
        {!error && shopping === null && <p className="mt-8 text-center text-lg">Loading your list...</p>}

        {shopping?.length === 0 && (
          <div className="mt-8 rounded-3xl bg-white px-8 py-12 text-center shadow-md">
            <p className="text-5xl" aria-hidden="true">📝</p>
            <h2 className="mt-4 font-title text-3xl font-bold">Nothing to buy</h2>
            <p className="mx-auto mt-3 max-w-md text-lg">
              Open a recipe and press <strong>Add missing to shopping list</strong>, and only the ingredients you don't
              already have will land here.
            </p>
            <Link to="/" className="mt-6 inline-block rounded-full bg-toast-dark px-6 py-3 font-bold text-white hover:bg-chocolate">
              Find a recipe
            </Link>
          </div>
        )}

        {toBuy.length > 0 && (
          <section className="mt-8">
            <h2 className="font-title text-2xl font-bold">To buy ({toBuy.length})</h2>
            <ul className="mt-3 flex flex-col gap-2">{toBuy.map(row)}</ul>
          </section>
        )}

        {bought.length > 0 && (
          <section className="mt-8">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="font-title text-2xl font-bold">In the basket ({bought.length})</h2>
              <Button
                variant="accent"
                onClick={() =>
                  run(checkout, (moved) => `Moved ${moved} ${moved === 1 ? 'item' : 'items'} into your pantry.`)
                }
              >
                Move to my pantry
              </Button>
            </div>
            <ul className="mt-3 flex flex-col gap-2">{bought.map(row)}</ul>
          </section>
        )}
      </main>
    </div>
  )
}

export default ShoppingList
