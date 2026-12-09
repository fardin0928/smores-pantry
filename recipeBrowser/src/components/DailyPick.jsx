import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { api } from '../api'

const DailyPick = () => {
    const [recipe, setRecipe] = useState(null)

    useEffect(() => {
        api('/recipes/daily')
        .then(setRecipe)
        .catch(() => setRecipe(null))
  }, [])

  if (!recipe){
    return null
  }
    
    return (
        <section className="mx-auto mt-10 max-w-6xl px-4">
            <div className="flex flex-col overflow-hidden rounded-3xl bg-chocolate text-cream shadow-lg md:flex-row">
                <div className="flex min-h-72 items-center justify-center bg-darker-graham text-chocolate md:w-1/2">
                    {recipe.imageUrl ? (
                        <img src={recipe.imageUrl} alt={recipe.title} className="h-full w-full object-cover" />
                    ) : (
                        <p className="text-white px-4 py-2 mb-4">Image not available</p>
                    )}
                </div>

                <div className="flex flex-col items-start justify-center gap-4 p-8 md:w-1/2 md:p-11">
                    <p className="font-bold text-toast">Tonight's Campfire Pick</p>
                    <h2 className="font-title text-4xl font-bold">{recipe.title}</h2>
                    {recipe.description && <p className="text-lg leading-relaxed">{recipe.description}</p>}
                    
                    <p>
                        {recipe.cookTime} min · {recipe.ingredientCount} ingredients
                    </p>

                    {/* Recipe Link */}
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