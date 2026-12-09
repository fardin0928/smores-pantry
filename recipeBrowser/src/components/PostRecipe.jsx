import { useState } from "react";
import { Link, useNavigate } from "react-router";
import { api } from '../api'
import { capitalize, categories, dietTags } from '../Filters'

const inputClass =
  "rounded-full border-2 border-graham bg-white px-4 py-3 focus:outline-none focus:ring-2 focus:ring-toast";

function PostRecipe() {
  const navigate = useNavigate();

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState('')
  const [imageUrl, setImageUrl] = useState("");
  const [category, setCategory] = useState('dinner')
  const [cookTime, setCookTime] = useState("");
  const [ingredients, setIngredients] = useState([
    { amount: "", name: "" },
    { amount: "", name: "" },
  ]);
  const [steps, setSteps] = useState(["", ""]);
  const [tags, setTags] = useState([]);
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  // ingredients
  const updateIngredient = (index, field, value) =>
    setIngredients(
      ingredients.map((item, i) =>
        (i === index ? { ...item, [field]: value } : item)
      ),
    );
  const addIngredient = () =>
    setIngredients([...ingredients, { amount: "", name: "" }]);
  const removeIngredient = (index) =>
    setIngredients(ingredients.filter((_, i) => i !== index));

  // steps
  const updateStep = (index, value) =>
    setSteps(steps.map((s, i) => (i === index ? value : s)));
  const addStep = () => setSteps([...steps, ""]);
  const removeStep = (index) => setSteps(steps.filter((_, i) => i !== index));

  // tags
  const toggleTag = (tag) =>
    setTags(
      tags.includes(tag) ? tags.filter((t) => t !== tag) : [...tags, tag]
    );

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('')

    // Blank rows are dropped before sending
    const cleanIngredients = ingredients
      .map((item) => ({ amount: item.amount.trim(), name: item.name.trim() }))
      .filter((item) => item.name)
    const cleanSteps = steps.map((step) => step.trim()).filter(Boolean)

    if (cleanIngredients.length === 0) {
      setError('Add at least one ingredient.')
      return
    }
    if (cleanSteps.length === 0) {
      setError('Add at least one step.')
      return
    }

    setSubmitting(true)
    try {
      await api('/recipes', {
        method: 'POST',
        body: {
          title: title.trim(),
          description: description.trim(),
          imageUrl: imageUrl.trim(),
          category,
          cookTime: Number(cookTime),
          ingredients: cleanIngredients,
          steps: cleanSteps,
          tags,
        },
      })
      navigate('/posts')
    } catch (err) {
      setError(err.message)
    } finally {
      setSubmitting(false)
    }
  } 

  const smallButton =
    "cursor-pointer rounded-full bg-graham px-5 py-2 font-bold text-chocolate hover:bg-toast";

  return (
    <div className="min-h-screen bg-cream">
      <nav className="flex items-center justify-between bg-chocolate px-9 py-5 text-cream">
        <h1 className="title">S'mores</h1>
        <Link to="/posts" className="hover:text-toast">
          Back to My Posts
        </Link>
      </nav>

      <main className="mx-auto max-w-2xl px-5 py-12">
        <h2 className="font-title text-4xl font-bold">Share a recipe</h2>

        <form
          onSubmit={handleSubmit}
          className="mt-6 flex flex-col gap-6 rounded-3xl bg-white p-7 shadow-lg"
        >
          <label className="flex flex-col gap-1.5 font-bold">
            Recipe title
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="S'mores"
              maxLength={100}
              required
              className={`${inputClass} w-full font-normal`}
            />
          </label>
  
          <label className="flex flex-col gap-1.5 font-bold">
            Short description (optional)
            <input
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Melted chocolate under toasted marshmallows"
              maxLength={300}
              className={`${inputClass} w-full font-normal`}
            />
          </label>

          <label className="flex flex-col gap-1.5 font-bold">
            Photo link (optional)
            <input
              type="url"
              value={imageUrl}
              onChange={(e) => setImageUrl(e.target.value)} //Change this to file upload later once we figure that out or have time to
              placeholder="https://..."                     //Else we just keep it as is for now
              className={`${inputClass} w-full font-normal`}
            />
          </label>

          <div className="flex flex-wrap gap-6">
            <label className="flex flex-col gap-1.5 font-bold">
              Meal type
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className={`${inputClass} w-44 cursor-pointer font-normal`}
              >
                {categories.map((item) => (
                  <option key={item} value={item}>
                    {capitalize(item)}
                  </option>
                ))}
              </select>
            </label>

          <label className="flex flex-col gap-1.5 font-bold">
            Cook time (minutes)
            <input
              type="number"
              min="1"
              max="1440"
              step="1"
              value={cookTime}
              onChange={(e) => setCookTime(e.target.value)}
              placeholder="15"
              required
              className={`${inputClass} w-44 font-normal`}
            />
          </label>
        </div>

          {/* Ingredients */}
          <fieldset className="flex flex-col gap-3">
            <legend className="mb-1 font-bold">Ingredients</legend>
            {ingredients.map((item, index) => (
              <div key={index} className="flex gap-2">
                <input
                  value={item.amount}
                  onChange={(e) =>
                    updateIngredient(index, "amount", e.target.value)
                  }
                  placeholder="Amount"
                  aria-label={`Ingredient ${index + 1} amount`}
                  className={`${inputClass} w-24 shrink-0 sm:w-32`}
                />
                <input
                  value={item.name}
                  onChange={(e) =>
                    updateIngredient(index, "name", e.target.value)
                  }
                  placeholder="Ingredient"
                  aria-label={`Ingredient ${index + 1} name`}
                  className={`${inputClass} w-full min-w-0 flex-1`}
                />
                {ingredients.length > 1 && (
                  <button
                    type="button"
                    onClick={() => removeIngredient(index)}
                    aria-label={`Remove ingredient ${index + 1}`}
                    className="cursor-pointer px-3 text-xl font-bold hover:text-toast"
                  >
                    ×
                  </button>
                )}
              </div>
            ))}
            <button
              type="button"
              onClick={addIngredient}
              className={`${smallButton} self-start`}
            >
              + Add ingredient
            </button>
          </fieldset>

          {/* Steps */}
          <fieldset className="flex flex-col gap-3">
            <legend className="mb-1 font-bold">Steps</legend>
            {steps.map((step, index) => (
              <div key={index} className="flex gap-2">
                <textarea
                  value={step}
                  onChange={(e) => updateStep(index, e.target.value)}
                  placeholder={`Step ${index + 1}`}
                  aria-label={`Step ${index + 1}`}
                  rows={2}
                  className="w-full resize-y rounded-2xl border-2 border-graham bg-white px-4 py-3 focus:outline-none focus:ring-2 focus:ring-toast"
                />
                {steps.length > 1 && (
                  <button
                    type="button"
                    onClick={() => removeStep(index)}
                    aria-label={`Remove step ${index + 1}`}
                    className="px-3 text-xl font-bold hover:text-toast"
                  >
                    ×
                  </button>
                )}
              </div>
            ))}
            <button
              type="button"
              onClick={addStep}
              className={`${smallButton} self-start`}
            >
              + Add step
            </button>
          </fieldset>

          {/* Tags */}
          <fieldset>
            <legend className="mb-2 font-bold">Tags</legend>
            <div className="flex flex-wrap gap-2">
              {dietTags.map((tag) => (
                <button
                  key={tag}
                  type="button"
                  onClick={() => toggleTag(tag)}
                  aria-pressed={tags.includes(tag)}
                  className={`rounded-full border-2 border-chocolate px-5 py-2 ${
                    tags.includes(tag) ? "bg-chocolate text-cream" : "bg-white"
                  }`}
                >
                  {capitalize(tag)}
                </button>
              ))}
            </div>
          </fieldset>

          {error && (
            <p role="alert" className="text-center font-bold text-red-700">
              {error}
            </p>
          )}         

          <button
            type="submit"
            disabled={submitting}
            className="cursor-pointer rounded-full bg-toast-dark py-3 text-lg font-bold text-white transition hover:bg-chocolate disabled:cursor-not-allowed disabled:opacity-60"
          >
            {submitting ? 'Posting...' : 'Post recipe'}
          </button>
        </form>
      </main>
    </div>
  );
}

export default PostRecipe;
