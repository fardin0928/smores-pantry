import { useState } from 'react'
import { Link } from 'react-router'
import Navbar from './Navbar'
import Button from './Button'
import PageHeader from './PageHeader'
import { useKitchen } from '../context/useKitchen'
import { useToast } from '../context/useToast'

function ShoppingList() {
  const { shopping, household, error, addToShopping, claimShopping, toggleShopping, removeShopping, checkout } = useKitchen()
  const showToast = useToast()
  const [name, setName] = useState('')
  const [formError, setFormError] = useState('')
  const [busy, setBusy] = useState(false)
  const [paid, setPaid] = useState('')
  const [split, setSplit] = useState(true)
  const [payError, setPayError] = useState('')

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
      setFormError('Type what the house needs.')
      return
    }
    setBusy(true)
    setFormError('')
    try {
      const added = await addToShopping([clean])
      showToast(added ? `Added ${clean} to the house list.` : `${clean} is already on the list.`)
      setName('')
    } catch (err) {
      setFormError(err.message)
    } finally {
      setBusy(false)
    }
  }

  const list = shopping ?? []
  const sharedHouse = (household?.members.length ?? 1) > 1
  const unclaimed = list.filter((item) => !item.checked && !item.claimedBy)
  const mineToGet = list.filter((item) => !item.checked && item.claimedByMe)
  const othersGetting = list.filter((item) => !item.checked && item.claimedBy && !item.claimedByMe)
  const inMyBasket = list.filter((item) => item.checked && item.checkedByMe)
  const inOtherBaskets = list.filter((item) => item.checked && !item.checkedByMe)

  const row = (item) => (
    <li key={item._id} className="flex flex-wrap items-center gap-3 rounded-2xl bg-white px-5 py-3 shadow-sm">
      <input
        id={`item-${item._id}`}
        type="checkbox"
        checked={item.checked}
        onChange={(e) => run(() => toggleShopping(item._id, e.target.checked))}
        className="h-5 w-5 accent-chocolate"
        aria-describedby={`item-${item._id}-note`}
      />
      <label htmlFor={`item-${item._id}`} className="min-w-40 flex-1 cursor-pointer">
        <span className={`text-lg font-bold capitalize ${item.checked ? 'line-through' : ''}`}>{item.name}</span>
        <span id={`item-${item._id}-note`} className="block text-sm">
          {[item.recipeTitle && `for ${item.recipeTitle}`, item.addedByName && `added by ${item.addedByName}`]
            .filter(Boolean)
            .join(' · ')}
        </span>
      </label>

      {!item.checked &&
        (item.claimedByMe ? (
          <Button variant="outline" onClick={() => run(() => claimShopping(item._id))}>
            Never mind
          </Button>
        ) : item.claimedBy ? (
          <span className="rounded-full bg-cream px-3 py-1 text-sm font-bold">{item.claimedByName} is getting it</span>
        ) : (
          <Button variant="accent" onClick={() => run(() => claimShopping(item._id), `Thanks! You're picking up ${item.name}.`)}>
            I'll get it
          </Button>
        ))}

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

  const group = (title, items, extra) =>
    items.length > 0 && (
      <section className="mt-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-title text-2xl font-bold">
            {title} ({items.length})
          </h2>
          {extra}
        </div>
        <ul className="mt-3 flex flex-col gap-2">{items.map(row)}</ul>
      </section>
    )

  return (
    <div className="pb-24">
      <Navbar />
      <PageHeader
        icon="🛒"
        title="House Shopping List"
        subtitle={`One list for everyone in ${household?.name ?? 'the house'}. Say "I'll get it" so two people don't buy the same thing.`}
      />

      <main className="mx-auto max-w-3xl px-4">
        <form onSubmit={handleAdd} className="mt-8 flex flex-col gap-2 rounded-3xl bg-white p-6 shadow-md" noValidate>
          <label htmlFor="shopping-name" className="font-bold">
            Add something the house needs
          </label>
          <div className="flex gap-2">
            <input
              id="shopping-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. dish soap"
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
        {!error && shopping === null && <p className="mt-8 text-center text-lg">Loading the list...</p>}

        {shopping?.length === 0 && (
          <div className="mt-8 rounded-3xl bg-white px-8 py-12 text-center shadow-md">
            <p className="text-5xl" aria-hidden="true">📝</p>
            <h2 className="mt-4 font-title text-3xl font-bold">Nothing to buy</h2>
            <p className="mx-auto mt-3 max-w-md text-lg">
              Open a recipe and press <strong>Add missing to the house list</strong>. Only things nobody in the house has
              will land here.
            </p>
            <Link to="/recipes" className="mt-6 inline-block rounded-full bg-toast-dark px-6 py-3 font-bold text-white hover:bg-chocolate">
              Find a recipe
            </Link>
          </div>
        )}

        {group('In my basket', inMyBasket)}
        {inMyBasket.length > 0 && (
          <form
            onSubmit={async (e) => {
              e.preventDefault()
              const splitting = split && sharedHouse
              if (splitting && !paid.trim()) {
                setPayError('Enter what you paid so it can be split, or untick "Split with the house".')
                return
              }
              setPayError('')
              try {
                const moved = await checkout({ paid: paid.trim() || null, split: splitting })
                showToast(
                  splitting
                    ? `Put ${moved} ${moved === 1 ? 'item' : 'items'} in the fridge for everyone and split ${Number(paid).toFixed(2)} with the house.`
                    : `Put ${moved} ${moved === 1 ? 'item' : 'items'} on your shelf in the fridge.`,
                )
                setPaid('')
              } catch (err) {
                setPayError(err.message)
              }
            }}
            className="mt-3 flex flex-col gap-3 rounded-3xl bg-white p-5 shadow-md"
            noValidate
          >
            <p className="font-title text-xl font-bold">Back from the shop?</p>
            <div className="flex flex-wrap items-end gap-3">
              <label className="flex flex-col gap-1">
                <span className="font-bold">
                  What did you pay? <span className="font-normal">(optional)</span>
                </span>
                <span className="flex items-center gap-1">
                  <span aria-hidden="true">$</span>
                  <input
                    value={paid}
                    onChange={(e) => setPaid(e.target.value)}
                    inputMode="decimal"
                    placeholder="0.00"
                    aria-invalid={Boolean(payError)}
                    className="w-32 rounded-full border-2 border-graham px-4 py-2 focus:outline-none focus:ring-2 focus:ring-toast"
                  />
                </span>
              </label>
              {sharedHouse && (
                <label className="flex cursor-pointer items-center gap-2 pb-2">
                  <input type="checkbox" checked={split} onChange={(e) => setSplit(e.target.checked)} className="h-5 w-5 accent-leaf" />
                  Split with the house (the food becomes free for everyone)
                </label>
              )}
            </div>
            {payError && (
              <p role="alert" className="font-bold text-berry">
                {payError}
              </p>
            )}
            <Button type="submit" variant="accent" className="self-start">
              I'm home: put it in the fridge
            </Button>
          </form>
        )}
        {group("I'm getting", mineToGet)}
        {group('Nobody has said yet', unclaimed)}
        {group('Roommates are getting', othersGetting)}
        {group("In a roommate's basket", inOtherBaskets)}
      </main>
    </div>
  )
}

export default ShoppingList
