import { useState } from 'react'
import { Link } from 'react-router'
import { useAuth } from '../context/useAuth'
import { useToast } from '../context/useToast'

const steps = [
  ['🧺', 'Tell us what you have', 'Add the food in your fridge and cupboards, with use-by dates if you know them.'],
  ['🍳', 'See what you can cook', 'Recipes are ranked by how much you already have, and ones that use up food going off come first.'],
  ['🛒', 'Buy only what is missing', 'Send the missing ingredients to your shopping list, then move them to your pantry once bought.'],
]

const audiences = [
  ['Students', 'Cooking on a tight budget with a half-empty fridge.'],
  ['Busy people', 'No time to plan meals, and no idea what to make tonight.'],
  ['Anyone who hates waste', "Tired of throwing out food you forgot you'd bought."],
]

// What logged-out visitors see first: the problem, who it's for, and how it works
const Landing = () => {
  const { login } = useAuth()
  const showToast = useToast()
  const [busy, setBusy] = useState(false)

  const tryDemo = async () => {
    setBusy(true)
    try {
      await login('demo@smores.test', 'campfire123')
      showToast("You're using the demo account. Have a look around!")
    } catch (err) {
      showToast(err.message, 'error')
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <section className="mx-4 mt-8 rounded-3xl bg-chocolate px-6 py-14 text-center text-cream sm:px-12 xl:mx-auto xl:max-w-6xl">
        <p className="font-bold uppercase tracking-wide text-graham">Less waste. Less stress. Better meals.</p>
        <h1 className="mx-auto mt-4 max-w-3xl font-title text-4xl font-bold sm:text-5xl">
          Cook with what's already in your fridge.
        </h1>
        <p className="mx-auto mt-5 max-w-2xl text-lg sm:text-xl">
          A lot of the food we buy ends up in the bin because we forget it's there or don't know what to make with it.
          S'mores tracks what you have, tells you what to use first, and shows you meals you can cook right now.
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-4">
          <Link to="/signup" className="rounded-full bg-graham px-6 py-3 text-lg font-bold text-chocolate hover:bg-toast">
            Create a free account
          </Link>
          <button
            type="button"
            onClick={tryDemo}
            disabled={busy}
            className="cursor-pointer rounded-full border-2 border-cream px-6 py-3 text-lg font-bold hover:bg-cream hover:text-chocolate disabled:opacity-60"
          >
            {busy ? 'Opening demo...' : 'Try the demo'}
          </button>
        </div>
      </section>

      <section className="mx-auto mt-14 max-w-6xl px-4" aria-labelledby="how-it-works">
        <h2 id="how-it-works" className="text-center font-title text-3xl font-bold">
          How it works
        </h2>
        <ol className="mt-6 grid gap-6 md:grid-cols-3">
          {steps.map(([icon, title, text], index) => (
            <li key={title} className="rounded-3xl bg-white p-6 shadow-md">
              <span className="text-4xl" aria-hidden="true">{icon}</span>
              <h3 className="mt-3 font-title text-xl font-bold">
                {index + 1}. {title}
              </h3>
              <p className="mt-2">{text}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="mx-auto mt-14 max-w-6xl px-4" aria-labelledby="who-for">
        <h2 id="who-for" className="text-center font-title text-3xl font-bold">
          Who it's for
        </h2>
        <ul className="mt-6 grid gap-4 md:grid-cols-3">
          {audiences.map(([who, why]) => (
            <li key={who} className="rounded-3xl border-2 border-graham p-6">
              <h3 className="font-title text-xl font-bold">{who}</h3>
              <p className="mt-1">{why}</p>
            </li>
          ))}
        </ul>
      </section>
    </>
  )
}

export default Landing
