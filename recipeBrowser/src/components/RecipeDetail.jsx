import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router'
import Navbar from './Navbar'
import Button from './Button'
import BookmarkButton from './BookmarkButton'
import { MatchBar } from './Recipes'
import { api } from '../api'
import { capitalize, categoryIcon } from '../Filters'
import { useAuth } from '../context/useAuth'
import { useKitchen } from '../context/useKitchen'
import { useToast } from '../context/useToast'
import { expiryLabel, isExpiring, locate } from '../match'

// Asks which pantry items were used up, then removes them
const CookPanel = ({ recipe, matches, onClose }) => {
  const { cook } = useKitchen()
  const showToast = useToast()
  // Perishables (with a use-by date) are ticked by default; cupboard staples usually aren't finished in one go
  const [picked, setPicked] = useState(() => new Set(matches.filter((m) => m.item.expiresOn).map((m) => m.item._id)))
  const [busy, setBusy] = useState(false)
  const [keepLeftovers, setKeepLeftovers] = useState(false)
  const [shareLeftovers, setShareLeftovers] = useState(true)

  const toggle = (id) =>
    setPicked((current) => {
      const next = new Set(current)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })

  const confirm = async () => {
    setBusy(true)
    try {
      const result = await cook(recipe._id, [...picked], keepLeftovers ? { add: true, shared: shareLeftovers } : undefined)
      const saved = result.saved > 0 ? ` You used ${result.saved} before ${result.saved === 1 ? 'it' : 'they'} expired!` : ''
      const rest = keepLeftovers ? (shareLeftovers ? ' Leftovers are in the fridge for anyone.' : ' Leftovers are on your shelf.') : ''
      showToast(`Enjoy your ${recipe.title}! Took ${result.removed} out of the fridge.${saved}${rest}`)
      onClose()
    } catch (err) {
      showToast(err.message, 'error')
      setBusy(false)
    }
  }

  return (
    <section className="mt-6 rounded-3xl border-2 border-leaf bg-cream p-6" aria-labelledby="cook-title">
      <h2 id="cook-title" className="font-title text-2xl font-bold">
        Nice! What did you use up?
      </h2>
      <p className="mt-1">Ticked items come out of the fridge. Untick anything there's still some of.</p>

      {matches.length === 0 ? (
        <p className="mt-4">None of this recipe's ingredients are in the fridge for you to use, so there's nothing to remove.</p>
      ) : (
        <ul className="mt-4 flex flex-col gap-2">
          {matches.map(({ item }) => (
            <li key={item._id}>
              <label className="flex cursor-pointer items-center gap-3">
                <input
                  type="checkbox"
                  checked={picked.has(item._id)}
                  onChange={() => toggle(item._id)}
                  className="h-5 w-5 accent-chocolate"
                />
                <span className="font-bold capitalize">{item.name}</span>
                <span className="text-sm">
                  ({item.mine ? 'yours' : `${item.ownerName}'s, free`} · {expiryLabel(item.expiresOn)})
                </span>
              </label>
            </li>
          ))}
        </ul>
      )}

      <fieldset className="mt-5 rounded-2xl bg-white p-4">
        <legend className="sr-only">Leftovers</legend>
        <label className="flex cursor-pointer items-center gap-3 font-bold">
          <input
            type="checkbox"
            checked={keepLeftovers}
            onChange={(e) => setKeepLeftovers(e.target.checked)}
            className="h-5 w-5 accent-chocolate"
          />
          🍲 There are leftovers: put them in the fridge (good for 3 days)
        </label>
        {keepLeftovers && (
          <label className="ml-8 mt-2 flex cursor-pointer items-center gap-3">
            <input
              type="checkbox"
              checked={shareLeftovers}
              onChange={(e) => setShareLeftovers(e.target.checked)}
              className="h-5 w-5 accent-leaf"
            />
            Free for anyone in the house
          </label>
        )}
      </fieldset>

      <div className="mt-5 flex flex-wrap gap-3">
        <Button variant="accent" onClick={confirm} disabled={busy}>
          {busy ? 'Saving...' : 'Update the fridge'}
        </Button>
        <Button variant="outline" onClick={onClose} disabled={busy}>
          Cancel
        </Button>
      </div>
    </section>
  )
}

// Who in the household can eat this, based on everyone's diet and allergies
const WhoCanEat = ({ recipeId }) => {
  const [people, setPeople] = useState(null)

  useEffect(() => {
    let ignore = false
    api(`/recipes/${recipeId}/house`)
      .then((data) => !ignore && setPeople(data.members))
      .catch(() => !ignore && setPeople([]))
    return () => {
      ignore = true
    }
  }, [recipeId])

  if (!people?.length) return null
  const anyDiets = people.some((p) => p.hasDiet)

  return (
    <section className="mt-6 rounded-3xl border-2 border-graham p-5" aria-labelledby="who-can-eat">
      <h2 id="who-can-eat" className="font-title text-xl font-bold">
        Who can eat this?
      </h2>
      {anyDiets ? (
        <>
          <ul className="mt-3 flex flex-col gap-2">
            {people.map((person) => (
              <li key={person._id} className="flex flex-wrap items-center gap-2">
                <span
                  className={`rounded-full px-3 py-1 text-sm font-bold text-white ${person.problems.length ? 'bg-berry' : 'bg-leaf'}`}
                >
                  {person.problems.length ? '⚠ Not for' : '✓ Fine for'} {person.me ? 'you' : person.name}
                </span>
                {person.problems.length > 0 && <span className="text-sm">{person.problems.join(' · ')}</span>}
              </li>
            ))}
          </ul>
          <p className="mt-3 text-sm">
            Based on ingredient names only. Always check the packet if someone has an allergy.
          </p>
        </>
      ) : (
        <p className="mt-2">
          Nobody in the house has set a diet or allergies yet.{' '}
          <Link to="/household?tab=diets" className="font-bold underline">
            Add yours
          </Link>
        </p>
      )}
    </section>
  )
}

// One recipe: photo, ingredients and steps. Opens from a recipe card, the daily pick or Surprise Me.
const RecipeDetail = () => {
  //getting recipe ID from the URL
  const { id } = useParams()
  const { user } = useAuth()
  const { pantry, addToShopping } = useKitchen()
  const showToast = useToast()
  const [recipe, setRecipe] = useState(null)
  const [error, setError] = useState('')
  const [cooking, setCooking] = useState(false)
  const [adding, setAdding] = useState(false)

  //fetching the recipe with useEffect
  useEffect(() => {
    let ignore = false
    api(`/recipes/${id}`)
      .then((data) => {
        if (!ignore) setRecipe(data)
      })
      .catch((err) => {
        if (!ignore) setError(err.message)
      })
    return () => {
      ignore = true
    }
  }, [id])

  // For each ingredient: where it would come from in the shared fridge
  const rows =
    recipe?.ingredients.map((ingredient) => ({
      ingredient,
      ...(pantry ? locate(pantry, ingredient.name) : { status: 'unknown', item: null }),
    })) ?? []
  const canMatch = Boolean(user && pantry)
  const haveIt = (r) => ['mine', 'free', 'staple'].includes(r.status)
  const missing = rows.filter((r) => r.status === 'missing')
  const askFor = rows.filter((r) => r.status === 'ask')
  const usable = rows.filter((r) => r.status === 'mine' || r.status === 'free')
  // The same fridge item can cover two ingredients; list it once
  const uniqueMatches = usable.filter((r, i) => usable.findIndex((m) => m.item._id === r.item._id) === i)

  const addMissing = async () => {
    setAdding(true)
    try {
      const names = missing.map((r) => r.ingredient.name)
      const added = await addToShopping(names, recipe._id)
      showToast(
        added === 0
          ? 'Those items are already on the house list.'
          : `Added ${added} ${added === 1 ? 'item' : 'items'} to the house shopping list.`,
      )
    } catch (err) {
      showToast(err.message, 'error')
    } finally {
      setAdding(false)
    }
  }

  return (
    <div className="pb-16">
      <Navbar />

      <main className="mx-auto mt-10 max-w-4xl px-4">
        <Link to="/recipes" className="font-bold underline hover:text-toast">
          ← Back to recipes
        </Link>

        {error && <p className="mt-10 text-center text-xl">{error}</p>}
        {!error && !recipe && <p className="mt-10 text-center text-xl">Loading...</p>}

        {recipe && (
          <article className="mt-6 overflow-hidden rounded-3xl bg-white shadow-lg">
            <div className="flex h-48 items-center justify-center bg-graham sm:h-64">
              {recipe.imageUrl ? (
                <img src={recipe.imageUrl} alt={recipe.title} className="h-full w-full object-cover" />
              ) : (
                <span className="text-8xl" aria-hidden="true">
                  {categoryIcon[recipe.category] ?? '🍽️'}
                </span>
              )}
            </div>

            <div className="p-6 sm:p-8">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <h1 className="font-title text-3xl font-bold sm:text-4xl">{recipe.title}</h1>
                  <p className="mt-2">
                    {capitalize(recipe.category)} · {recipe.cookTime} min
                    {recipe.author?.name && ` · by ${recipe.author.name}`}
                  </p>
                </div>
                <BookmarkButton recipeId={recipe._id} />
              </div>

              {recipe.description && <p className="mt-4 text-lg">{recipe.description}</p>}

              {recipe.tags.length > 0 && (
                <div className="mt-4 flex flex-wrap gap-2">
                  {recipe.tags.map((tag) => (
                    <span key={tag} className="rounded-full bg-graham px-3 py-1 text-sm font-bold">
                      {capitalize(tag)}
                    </span>
                  ))}
                </div>
              )}

              {/* Pantry check */}
              {canMatch ? (
                <div className="mt-6 rounded-3xl bg-cream p-5">
                  <MatchBar have={rows.filter(haveIt).length} total={rows.length} />
                  {askFor.length > 0 && (
                    <p className="mt-3">
                      <span aria-hidden="true">🔒 </span>
                      {askFor.map((r) => `${r.item.ownerName} has ${r.ingredient.name}`).join(', ')}. Ask before you use it,
                      or they can mark it free in the fridge.
                    </p>
                  )}
                  <div className="mt-4 flex flex-wrap gap-3">
                    {missing.length > 0 && (
                      <Button variant="outline" onClick={addMissing} disabled={adding}>
                        {adding ? 'Adding...' : `Add ${missing.length} missing to the house list`}
                      </Button>
                    )}
                    {!cooking && (
                      <Button variant="accent" onClick={() => setCooking(true)}>
                        I cooked this
                      </Button>
                    )}
                  </div>
                </div>
              ) : (
                !user && (
                  <p className="mt-6 rounded-3xl bg-cream p-5">
                    <Link to="/login" className="font-bold underline">
                      Log in
                    </Link>{' '}
                    to see which of these ingredients you and your roommates already have.
                  </p>
                )
              )}

              {cooking && <CookPanel recipe={recipe} matches={uniqueMatches} onClose={() => setCooking(false)} />}

              {user && <WhoCanEat recipeId={recipe._id} />}

              <div className="mt-8 grid gap-8 md:grid-cols-2">
                <section>
                  <h2 className="font-title text-2xl font-bold">Ingredients</h2>
                  <ul className="mt-3 flex flex-col gap-2">
                    {rows.map(({ ingredient, item, status }, index) => {
                      const label = {
                        mine: 'Yours',
                        free: item && `${item.ownerName}'s · free`,
                        staple: 'Kitchen basic',
                        ask: item && `${item.ownerName} has it, ask first`,
                        missing: 'Nobody has it',
                      }[status]
                      const tone = {
                        mine: 'bg-leaf text-white',
                        free: 'bg-leaf text-white',
                        staple: 'bg-cream',
                        ask: 'border-2 border-chocolate bg-white',
                        missing: 'bg-berry text-white',
                      }[status]
                      return (
                        <li key={index} className="flex flex-wrap items-center gap-2">
                          <span>
                            {ingredient.amount} {ingredient.name}
                          </span>
                          {canMatch && label && (
                            <span className={`rounded-full px-2 py-0.5 text-xs font-bold ${tone}`}>{label}</span>
                          )}
                          {item && status !== 'ask' && isExpiring(item) && (
                            <span className="rounded-full bg-toast-dark px-2 py-0.5 text-xs font-bold text-white">
                              {expiryLabel(item.expiresOn)}
                            </span>
                          )}
                        </li>
                      )
                    })}
                  </ul>
                </section>

                <section>
                  <h2 className="font-title text-2xl font-bold">Steps</h2>
                  <ol className="mt-3 flex list-decimal flex-col gap-2 pl-6">
                    {recipe.steps.map((step, index) => (
                      <li key={index}>{step}</li>
                    ))}
                  </ol>
                </section>
              </div>
            </div>
          </article>
        )}
      </main>
    </div>
  )
}

export default RecipeDetail
