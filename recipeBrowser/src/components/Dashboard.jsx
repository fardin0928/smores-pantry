import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import Recipes from './Recipes'
import { api } from '../api'
import { useAuth } from '../context/useAuth'
import { useKitchen } from '../context/useKitchen'

const Stat = ({ value, label }) => (
  <div className="rounded-3xl bg-white p-5 text-center shadow-md">
    <p className="font-title text-4xl font-bold">{value}</p>
    <p className="mt-1">{label}</p>
  </div>
)

// The logged-in home screen: what you can cook from your own pantry
const Dashboard = () => {
  const { user } = useAuth()
  const { pantry } = useKitchen()
  const [data, setData] = useState(null)
  const [error, setError] = useState('')

  // Re-rank whenever the pantry changes (items added, cooked or bought)
  useEffect(() => {
    if (pantry === null) return
    let ignore = false
    api('/recipes/for-me')
      .then((result) => {
        if (!ignore) {
          setData(result)
          setError('')
        }
      })
      .catch((err) => {
        if (!ignore) setError(err.message)
      })
    return () => {
      ignore = true
    }
  }, [pantry])

  const firstName = user.name.split(' ')[0]
  const ready = data?.recipes.filter((r) => r.missing.length === 0) ?? []
  const almost = data?.recipes.filter((r) => r.missing.length > 0 && r.missing.length <= 2) ?? []
  const stats = data?.stats ?? user.stats ?? { mealsCooked: 0, itemsUsed: 0, itemsSaved: 0 }

  return (
    <section className="mx-auto mt-8 max-w-6xl px-4">
      <h1 className="font-title text-4xl font-bold">Hi {firstName}, what can you cook tonight?</h1>
      <p className="mt-2 text-lg">
        {pantry === null
          ? 'Checking your pantry...'
          : `Based on the ${pantry.length} ${pantry.length === 1 ? 'item' : 'items'} in your pantry.`}{' '}
        <Link to="/pantry" className="font-bold underline hover:text-toast">
          Update pantry
        </Link>
      </p>

      <div className="mt-6 grid gap-4 sm:grid-cols-3">
        <Stat value={stats.mealsCooked} label="meals cooked from your pantry" />
        <Stat value={stats.itemsUsed} label="ingredients used up" />
        <Stat value={stats.itemsSaved} label="items saved before they expired" />
      </div>

      {data?.expiring.length > 0 && (
        <div className="mt-6 rounded-3xl bg-toast-dark p-6 text-white" role="note">
          <p className="text-lg font-bold">Use these soon:</p>
          <ul className="mt-2 flex flex-wrap gap-2">
            {data.expiring.map((name) => (
              <li key={name} className="rounded-full bg-white px-3 py-1 font-bold capitalize text-chocolate">
                {name}
              </li>
            ))}
          </ul>
          <p className="mt-3">Recipes that use them are marked “Uses up” below.</p>
        </div>
      )}

      {error && <p className="mt-8 text-center text-lg">{error}</p>}

      {pantry?.length === 0 && (
        <div className="mt-8 rounded-3xl bg-white px-8 py-12 text-center shadow-md">
          <p className="text-5xl" aria-hidden="true">🧺</p>
          <h2 className="mt-4 font-title text-3xl font-bold">Start by filling your pantry</h2>
          <p className="mx-auto mt-3 max-w-md text-lg">
            Add what you have at home and we'll show you meals you can make without going to the shop.
          </p>
          <Link to="/pantry" className="mt-6 inline-block rounded-full bg-toast-dark px-6 py-3 font-bold text-white hover:bg-chocolate">
            Add ingredients
          </Link>
        </div>
      )}

      {pantry?.length > 0 && data && (
        <>
          <Recipes
            title="Ready to cook"
            subtitle="You have every ingredient for these."
            recipes={ready.slice(0, 6)}
            message={ready.length === 0 ? 'Nothing you can make with only what you have yet. Check "Almost there" below.' : ''}
          />
          <Recipes
            title="Almost there"
            subtitle="Missing just one or two things. Add them to your shopping list from the recipe page."
            recipes={almost.slice(0, 6)}
            message={almost.length === 0 ? 'No close matches. Try adding a few more ingredients to your pantry.' : ''}
          />
        </>
      )}
    </section>
  )
}

export default Dashboard
