import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { api } from '../api'
import { categoryIcon } from '../Filters'

// One featured recipe a day, shown above the full list
const DailyPick = () => {
  const [recipe, setRecipe] = useState(null)

  useEffect(() => {
    api('/recipes/daily')
      .then(setRecipe)
      .catch(() => setRecipe(null))
  }, [])

  if (!recipe) return null

  return (
    <section className="mx-auto mt-8 max-w-6xl px-4" aria-labelledby="daily-pick">
      <div className="flex flex-col overflow-hidden rounded-3xl bg-chocolate text-cream shadow-lg md:flex-row">
        <div className="flex min-h-40 items-center justify-center bg-darker-graham md:min-h-64 md:w-2/5">
          {recipe.imageUrl ? (
            <img src={recipe.imageUrl} alt="" className="h-full w-full object-cover" />
          ) : (
            <span className="text-7xl md:text-8xl" aria-hidden="true">
              {categoryIcon[recipe.category] ?? '🍽️'}
            </span>
          )}
        </div>

        <div className="flex flex-col items-start justify-center gap-3 p-6 md:w-3/5 md:p-10">
          <p className="font-bold text-toast">Tonight's Campfire Pick</p>
          <h2 id="daily-pick" className="font-title text-3xl font-bold md:text-4xl">
            {recipe.title}
          </h2>
          {recipe.description && <p className="text-lg leading-relaxed">{recipe.description}</p>}
          <p>
            {recipe.cookTime} min · {recipe.ingredientCount} ingredients
          </p>
          <Link
            to={`/recipes/${recipe._id}`}
            className="rounded-full bg-toast-dark px-5 py-2 font-bold text-white transition hover:bg-graham hover:text-chocolate"
          >
            View recipe
          </Link>
        </div>
      </div>
    </section>
  )
}

export default DailyPick
