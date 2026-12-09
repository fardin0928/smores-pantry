import { useState } from "react";
import Button from './Button'
import Filter from "./Filter";
import { capitalize, defaultFilters, dietTags } from '../Filters'
import { useKitchen } from '../context/useKitchen'

const chip = (active) =>
  `cursor-pointer rounded-full border-2 border-chocolate px-4 py-1 ${
    active ? 'bg-chocolate text-cream' : 'bg-white'
  }`

// The page owns the filters (so it can fetch recipes). This component just edits them.
const Search = ({ filters, onChange }) => {
  const [text, setText] = useState(filters.q)
  const [ingredient, setIngredient] = useState('')
  const { pantry } = useKitchen()

const update = (patch) => onChange({ ...filters, ...patch })

const handleSearch = (e) => {
  e.preventDefault()
  update({ q: text.trim() })
}

const addIngredient = (e) => {
  e.preventDefault()
  const item = ingredient.trim().toLowerCase()
  if (item && !filters.have.includes(item)) update({ have: [...filters.have, item] })
  setIngredient('')
}

// Copies everything in the user's pantry into the filter
const usable = (pantry ?? []).filter((item) => item.mine || item.shared)
const fillFromPantry = () => update({ have: [...new Set(usable.map((item) => item.name))], almost: true })

const removeIngredient = (item) => update({ have: filters.have.filter((i) => i !== item) })

const toggleTag = (tag) =>
  update({
    tags: filters.tags.includes(tag) ? filters.tags.filter((t) => t !== tag) : [...filters.tags, tag],
  })

const clearAll = () => {
  setText('')
  setIngredient('')
  onChange(defaultFilters)
}

const activeCount = filters.have.length + filters.tags.length + (filters.maxTime ? 1 : 0)


  return (
    <div className="max-w-xl mx-auto mt-6 px-4">
      <form
        onSubmit={handleSearch}
        className="flex flex-wrap items-center gap-1 rounded-3xl border-2 border-graham bg-white p-1 focus-within:ring-2 focus-within:ring-toast sm:flex-nowrap sm:rounded-full"
      >
        <input
          type="text"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Search for recipes..."
          aria-label="Search for recipes"
          className="min-w-0 flex-1 basis-full bg-transparent px-4 py-2 focus:outline-none sm:basis-0"
        />

        <Filter value={filters.category} onChange={(category) => update({ category })} />

        <button
          type="submit"
          className= "cursor-pointer rounded-full bg-toast px-4 py-2 font-bold hover:bg-graham"
        >
          Search
        </button>
      </form>

      <details className="mt-3 rounded-2xl bg-white p-4 shadow">
        <summary className="cursor-pointer font-bold">
          More filters{activeCount > 0 && ` (${activeCount})`}
        </summary>

        <div className="mt-4 flex flex-col gap-4">
          <div className="flex flex-col gap-2">
            <p className="font-bold">Ingredients you have</p>
            <form onSubmit={addIngredient} className="flex gap-2">
              <input
                value={ingredient}
                onChange={(e) => setIngredient(e.target.value)}
                placeholder="e.g. eggs"
                aria-label="Add an ingredient you have"
                className="min-w-0 flex-1 rounded-full border-2 border-graham px-4 py-2 focus:outline-none focus:ring-2 focus:ring-toast"
              />
              <Button type="submit">Add</Button>
            </form>
            {usable.length > 0 && (
              <button
                type="button"
                onClick={fillFromPantry}
                className="cursor-pointer self-start font-bold underline hover:text-toast"
              >
                Fill with what I can use from the fridge ({usable.length})
              </button>
            )}

            {filters.have.length > 0 && (
              <>
                <div className="flex flex-wrap gap-2">
                  {filters.have.map((item) => (
                    <button
                      key={item}
                      type="button"
                      onClick={() => removeIngredient(item)}
                      aria-label={`Remove ${item}`}
                      className={chip(true)}
                    >
                      {item} ×
                    </button>
                  ))}
                </div>
                <label className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={filters.almost}
                    onChange={(e) => update({ almost: e.target.checked })}
                  />
                  Also show recipes missing up to 2 ingredients
                </label>
              </>
            )}
          </div>

          <div className="flex flex-col gap-2">
            <p className="font-bold">Requirements</p>
            <div className="flex flex-wrap gap-2">
              {dietTags.map((tag) => (
                <button
                  key={tag}
                  type="button"
                  onClick={() => toggleTag(tag)}
                  aria-pressed={filters.tags.includes(tag)}
                  className={chip(filters.tags.includes(tag))}
                >
                  {capitalize(tag)}
                </button>
              ))}
              <button
                type="button"
                onClick={() => update({ maxTime: filters.maxTime ? null : 30 })}
                aria-pressed={Boolean(filters.maxTime)}
                className={chip(Boolean(filters.maxTime))}
              >
                30 min or less
              </button>
            </div>
          </div>

          <button
            type="button"
            onClick={clearAll}
            className="cursor-pointer self-start font-bold underline hover:text-toast"
          >
            Clear all filters
          </button>
        </div>
      </details>
    </div>
  );
};

export default Search;
