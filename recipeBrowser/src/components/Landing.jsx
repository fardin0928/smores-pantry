import { useState } from 'react'
import { Link } from 'react-router'
import { useAuth } from '../context/useAuth'
import { useToast } from '../context/useToast'

const steps = [
  ['🏠', 'Set up your household', 'Create one and share the 6-letter invite code. Your roommates join and everyone sees the same fridge.'],
  ['🧊', 'Add food and mark what is free', "Everything has an owner. Tick \"free for anyone\" on food you won't finish, and roommates can take it."],
  ['🍳', 'Cook from the whole fridge', "Recipes use your food plus anything free, warn you before things go off, and tell you if a roommate has what you're missing."],
  ['🛒', 'Shop as a house', 'One shared list. Say "I\'ll get it" so nobody buys the same thing twice, then put it straight in the fridge.'],
]

const problems = [
  ['"Whose milk is this?"', "Nobody knows what's theirs, so food sits untouched until it goes off."],
  ['Three bottles of ketchup', 'Two people buy the same thing because nobody said they were going to.'],
  ['"Who ate my leftovers?"', 'Using food without asking causes arguments, so people stop sharing at all.'],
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
      showToast("You're Alex in Apt 4B, living with Maya and Jordan. Have a look around!")
    } catch (err) {
      showToast(err.message, 'error')
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <section className="mx-4 mt-8 rounded-3xl bg-chocolate px-6 py-14 text-center text-cream sm:px-12 xl:mx-auto xl:max-w-6xl">
        <p className="font-bold uppercase tracking-wide text-graham">For roommates, shared apartments and dorm floors</p>
        <h1 className="mx-auto mt-4 max-w-3xl font-title text-4xl font-bold sm:text-5xl">
          The shared fridge, sorted.
        </h1>
        <p className="mx-auto mt-5 max-w-2xl text-lg sm:text-xl">
          In a shared kitchen, food gets wasted because nobody knows whose it is or whether they can use it.
          S'mores shows everyone what's in the fridge, who it belongs to and what's free to take, then suggests meals
          that use it up before it goes off.
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-4">
          <Link to="/signup" className="rounded-full bg-graham px-6 py-3 text-lg font-bold text-chocolate hover:bg-toast">
            Start a household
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
        <ol className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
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
          Sound familiar?
        </h2>
        <p className="mt-2 text-center text-lg">The problems every shared kitchen has, and the ones S'mores fixes.</p>
        <ul className="mt-6 grid gap-4 md:grid-cols-3">
          {problems.map(([who, why]) => (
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
