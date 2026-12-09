import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router'
import Navbar from './Navbar'
import PageHeader from './PageHeader'
import Search from './Search'
import DailyPick from './DailyPick'
import Recipes from './Recipes'
import SurpriseButton from './SurpriseButton'
import { api } from '../api'
import { defaultFilters } from '../Filters'

// Every recipe, with search and filters. Open to everyone, logged in or not.
function BrowseRecipes() {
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

  const count = recipes?.length

  return (
    <div className="pb-24">
      <Navbar />
      <PageHeader
        icon="📖"
        title="Recipes"
        subtitle="Search by name or ingredient, or filter by meal, diet and cooking time."
      />

      <Search filters={filters} onChange={setFilters} />
      <Recipes
        id="recipes"
        title={count === undefined ? 'Results' : `${count} ${count === 1 ? 'recipe' : 'recipes'}`}
        recipes={recipes ?? []}
        message={message}
      />

      <DailyPick />

      <div className="fixed bottom-6 right-6">
        <SurpriseButton onClick={surprise} disabled={!recipes?.length} />
      </div>
    </div>
  )
}

export default BrowseRecipes
