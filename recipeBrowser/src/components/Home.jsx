import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router'
import Navbar from './Navbar'
import Landing from './Landing'
import Dashboard from './Dashboard'
import Search from './Search'
import DailyPick from './DailyPick'
import Recipes from './Recipes'
import SurpriseButton from './SurpriseButton'
import { api } from '../api'
import { defaultFilters } from '../Filters'
import { useAuth } from '../context/useAuth'

function Home() {
  const { user, loading } = useAuth()
  const [filters, setFilters] = useState(defaultFilters)
  const [recipes, setRecipes] = useState(null) // Still loading
  const [error, setError] = useState('')

  const navigate = useNavigate()

  // Ask the server for recipes whenever the filters change
  useEffect(() => {
    let ignore = false // skips results that arrive after the filters changed again

    api('/recipes', {
      params: {
        q: filters.q,
        category: filters.category === 'all' ? '' : filters.category,
        tags: filters.tags,
        maxTime: filters.maxTime,
        have: filters.have,
        almost: filters.almost ? 'true' : '',
      },
    })
      .then((data) => {
        if (ignore) return
        setRecipes(data)
        setError('')
      })
      .catch((err) => {
        if (!ignore) setError(err.message)
      })

    return () => {
      ignore = true
    }
  }, [filters])

  const surprise = () => {
    if (!recipes?.length) return
    const pick = recipes[Math.floor(Math.random() * recipes.length)]
    navigate(`/recipes/${pick._id}`)
  }

  let message = ''
  if (error) message = error
  else if (recipes === null) message = 'Loading recipes...'
  else if (recipes.length === 0) message = 'No recipes match those filters. Try removing one.'

  return (
    <div className="pb-24">
      <Navbar />

      {/* Logged-in users get their personal dashboard, everyone else sees what the app is for */}
      {loading ? null : user ? <Dashboard /> : <Landing />}

      <DailyPick />

      <section className="mx-auto mt-16 max-w-6xl px-4" aria-labelledby="browse">
        <h2 id="browse" className="text-center font-title text-3xl font-bold">
          Browse all recipes
        </h2>
        <p className="mt-1 text-center text-lg">Search by name or ingredient, or filter by diet and cooking time.</p>
      </section>
      <Search filters={filters} onChange={setFilters} />
      <Recipes id="recipes" title="Results" recipes={recipes ?? []} message={message} />

      <div className="fixed bottom-6 right-6">
        <SurpriseButton onClick={surprise} disabled={!recipes?.length} />
      </div>
    </div>
  )
}

export default Home
