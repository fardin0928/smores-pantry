import { Link } from 'react-router'
import BookmarkButton from './BookmarkButton'
import { capitalize, categoryIcon } from '../Filters'

// How much of the recipe the user already has
export const MatchBar = ({ have, total }) => {
  const percent = Math.round((have / total) * 100)
  return (
    <div>
      <p className="text-sm font-bold">
        You have {have} of {total} ingredients
      </p>
      <div
        className="mt-1 h-2 overflow-hidden rounded-full bg-cream"
        role="progressbar"
        aria-valuenow={percent}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label="Ingredients you have"
      >
        <div className={`h-full rounded-full ${percent === 100 ? 'bg-leaf' : 'bg-toast-dark'}`} style={{ width: `${percent}%` }} />
      </div>
    </div>
  )
}

//recipes:the list to show (comes from the server)
// message: shown instead of cards while loading, on errors, or when the list is empty
// onDelete:pass a function to show a Delete button on each card (used on the Posts page)
// showBookmark: set false to hide the Bookmark button
// Recipes from the pantry search also carry have / missing / usesExpiring, which add a match bar
const Recipes = ({ recipes = [], title = 'Recipes', subtitle, id, message = '', onDelete, showBookmark = true }) => {
  return (
    <section id={id} className="mx-auto mt-12 w-full max-w-6xl px-4">
      <h2 className="font-title text-3xl font-bold">{title}</h2>
      {subtitle && <p className="mt-1 text-lg">{subtitle}</p>}

      {message && <p className="mt-6 rounded-2xl bg-white p-6 text-center text-lg shadow-sm">{message}</p>}

      <div className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2 md:grid-cols-3">
        {recipes.map((recipe) => {
          const matched = Array.isArray(recipe.missing) && Array.isArray(recipe.have)
          return (
            <article
              key={recipe._id}
              className="flex flex-col overflow-hidden rounded-2xl bg-white shadow-md transition hover:-translate-y-1 hover:shadow-lg"
            >
              <Link to={`/recipes/${recipe._id}`} className="relative block" tabIndex={-1} aria-hidden="true">
                <div className="flex h-44 items-center justify-center bg-graham">
                  {recipe.imageUrl ? (
                    <img src={recipe.imageUrl} alt="" className="h-full w-full object-cover" />
                  ) : (
                    <span className="text-6xl">{categoryIcon[recipe.category] ?? '🍽️'}</span>
                  )}
                </div>
                {matched && recipe.usesExpiring?.length > 0 && (
                  <span className="absolute left-3 top-3 rounded-full bg-toast-dark px-3 py-1 text-sm font-bold text-white">
                    Uses up: {recipe.usesExpiring.join(', ')}
                  </span>
                )}
              </Link>

              <div className="flex flex-1 flex-col gap-2 p-5">
                <h3 className="font-title text-xl font-bold">
                  <Link to={`/recipes/${recipe._id}`} className="hover:text-toast">
                    {recipe.title}
                  </Link>
                </h3>

                <p>
                  {capitalize(recipe.category)} · {recipe.cookTime} min · {recipe.ingredientCount ?? recipe.ingredients?.length}{' '}
                  ingredients
                </p>

                {recipe.tags?.length > 0 && (
                  <ul className="flex flex-wrap gap-1" aria-label="Diet">
                    {recipe.tags.map((tag) => (
                      <li key={tag} className="rounded-full bg-cream px-2 py-0.5 text-sm">
                        {capitalize(tag)}
                      </li>
                    ))}
                  </ul>
                )}

                {recipe.author?.name && <p className="text-sm">by {recipe.author.name}</p>}

                {matched && <MatchBar have={recipe.have.length} total={recipe.have.length + recipe.missing.length} />}

                {recipe.missing?.length > 0 && (
                  <p className="text-sm">
                    <strong>Missing:</strong> {recipe.missing.join(', ')}
                  </p>
                )}

                {recipe.myProblems?.length > 0 && (
                  <p className="rounded-xl bg-berry px-3 py-1 text-sm font-bold text-white">
                    ⚠ Not for you: {recipe.myProblems.join(' · ')}
                  </p>
                )}

                {recipe.house?.notFor?.length > 0 && (
                  <p className="text-sm">
                    <span aria-hidden="true">⚠ </span>
                    Not for{' '}
                    {recipe.house.notFor
                      .map((p) => `${p.name} (${p.problems.map((x) => x.split(':')[0]).join(', ')})`)
                      .join(', ')}
                  </p>
                )}

                {recipe.roommateHas?.length > 0 && (
                  <p className="text-sm">
                    <span aria-hidden="true">🔒 </span>
                    {recipe.roommateHas.map((r) => `${r.ownerName} has ${r.ingredient}`).join(', ')}
                  </p>
                )}

                <div className="mt-auto flex gap-2 pt-2">
                  {showBookmark && <BookmarkButton recipeId={recipe._id} />}
                  {onDelete && (
                    <button
                      type="button"
                      onClick={() => onDelete(recipe)}
                      className="cursor-pointer rounded-full border-2 border-chocolate px-4 py-2 font-bold hover:bg-chocolate hover:text-cream"
                    >
                      Delete
                    </button>
                  )}
                </div>
              </div>
            </article>
          )
        })}
      </div>
    </section>
  )
}

export default Recipes
