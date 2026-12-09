import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import Recipes from './Recipes'
import Button from './Button'
import { api } from '../api'
import { useAuth } from '../context/useAuth'
import { useKitchen } from '../context/useKitchen'
import { useToast } from '../context/useToast'
import { expiryLabel, expiryTone } from '../match'

const Stat = ({ value, label }) => (
  <div className="rounded-3xl bg-white p-5 text-center shadow-md">
    <p className="font-title text-4xl font-bold">{value}</p>
    <p className="mt-1">{label}</p>
  </div>
)

// The logged-in home screen: what's in the shared fridge and what you can cook from it
const Dashboard = () => {
  const { user } = useAuth()
  const { pantry, household, claimPantryItem } = useKitchen()
  const showToast = useToast()
  const [data, setData] = useState(null)
  const [error, setError] = useState('')
  const [forEveryone, setForEveryone] = useState(false)

  // Re-rank whenever the fridge changes (items added, taken, cooked or bought)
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

  const take = async (item) => {
    try {
      await claimPantryItem(item._id)
      showToast(`${item.name} is yours now. Thanks, ${item.ownerName}!`)
    } catch (err) {
      showToast(err.message, 'error')
    }
  }

  const firstName = user.name.split(' ')[0]
  // Never suggest meals the user can't eat; optionally only ones the whole house can eat
  const suitable = (data?.recipes ?? []).filter((r) => r.myProblems.length === 0 && (!forEveryone || r.house.everyone))
  const hiddenForMe = (data?.recipes ?? []).filter((r) => r.myProblems.length > 0).length
  const ready = suitable.filter((r) => r.missing.length === 0)
  const almost = suitable.filter((r) => r.missing.length > 0 && r.missing.length <= 2)
  const stats = data?.stats ?? user.stats ?? { mealsCooked: 0, itemsUsed: 0, itemsSaved: 0 }
  const roommates = (household?.members.length ?? 1) - 1

  return (
    <section className="mx-auto mt-8 max-w-6xl px-4">
      <p className="font-bold uppercase tracking-wide">
        <Link to="/household" className="hover:text-toast">
          🏠 {household?.name ?? 'Your kitchen'}
          {household && ` · ${roommates === 0 ? 'just you' : `you + ${roommates} ${roommates === 1 ? 'roommate' : 'roommates'}`}`}
        </Link>
      </p>
      <h1 className="mt-2 font-title text-4xl font-bold">Hi {firstName}, what's for dinner?</h1>
      <p className="mt-2 text-lg">
        {data
          ? `You can cook with ${data.usableCount} ${data.usableCount === 1 ? 'thing' : 'things'} in the fridge: yours, plus anything marked free.`
          : 'Checking the fridge...'}{' '}
        <Link to="/pantry" className="font-bold underline hover:text-toast">
          Open the fridge
        </Link>
      </p>

      {household && roommates === 0 && (
        <div className="mt-6 flex flex-wrap items-center justify-between gap-4 rounded-3xl bg-chocolate p-6 text-cream">
          <p className="text-lg">
            <strong>Live with other people?</strong> Invite them with code{' '}
            <span className="rounded-lg bg-cream px-2 py-1 font-mono font-bold text-chocolate">{household.inviteCode}</span> so
            you can share food instead of wasting it.
          </p>
          <Link to="/household" className="rounded-full bg-graham px-5 py-2 font-bold text-chocolate hover:bg-toast">
            Invite roommates
          </Link>
        </div>
      )}

      <div className="mt-6 grid gap-4 sm:grid-cols-3">
        <Stat value={stats.itemsSaved} label="items you saved from the bin" />
        <Stat value={stats.mealsCooked} label="meals you cooked from the fridge" />
        <Stat value={household?.totals.saved ?? '–'} label="saved by the whole house" />
      </div>

      {error && <p className="mt-8 text-center text-lg">{error}</p>}

      {data?.freeFromOthers.length > 0 && (
        <section className="mt-10" aria-labelledby="free-food">
          <h2 id="free-food" className="font-title text-3xl font-bold">
            Free in the fridge
          </h2>
          <p className="mt-1 text-lg">Your roommates said anyone can have these. Take them before they go off.</p>
          <ul className="mt-4 grid gap-3 sm:grid-cols-2 md:grid-cols-3">
            {data.freeFromOthers.map((item) => (
              <li key={item._id} className="flex items-center gap-3 rounded-2xl bg-white p-4 shadow-sm">
                <div className="flex-1">
                  <p className="text-lg font-bold capitalize">
                    {item.leftover && <span aria-hidden="true">🍲 </span>}
                    {item.name}
                  </p>
                  <p className="text-sm">
                    from {item.ownerName}
                    {item.warnings.length > 0 && (
                      <strong className="ml-1 text-berry">⚠ {item.warnings.join(', ')}</strong>
                    )}
                  </p>
                </div>
                <span className={`rounded-full px-2 py-0.5 text-xs font-bold ${expiryTone(item.expiresOn)}`}>
                  {expiryLabel(item.expiresOn)}
                </span>
                <Button variant="accent" onClick={() => take(item)}>
                  Take
                </Button>
              </li>
            ))}
          </ul>
        </section>
      )}

      {data?.expiring.length > 0 && (
        <div className="mt-8 rounded-3xl bg-toast-dark p-6 text-white" role="note">
          <p className="text-lg font-bold">Going off soon (that you can use):</p>
          <ul className="mt-2 flex flex-wrap gap-2">
            {data.expiring.map((item) => (
              <li key={item._id} className="rounded-full bg-white px-3 py-1 font-bold capitalize text-chocolate">
                {item.name}
                {!item.mine && <span className="font-normal normal-case"> ({item.ownerName}'s)</span>}
              </li>
            ))}
          </ul>
          <p className="mt-3">Recipes that use them are marked “Uses up” below.</p>
        </div>
      )}

      {pantry?.length === 0 && (
        <div className="mt-8 rounded-3xl bg-white px-8 py-12 text-center shadow-md">
          <p className="text-5xl" aria-hidden="true">🧊</p>
          <h2 className="mt-4 font-title text-3xl font-bold">The fridge is empty</h2>
          <p className="mx-auto mt-3 max-w-md text-lg">
            Add what you have and we'll show you meals you can make without going to the shop.
          </p>
          <Link to="/pantry" className="mt-6 inline-block rounded-full bg-toast-dark px-6 py-3 font-bold text-white hover:bg-chocolate">
            Add food
          </Link>
        </div>
      )}

      {pantry?.length > 0 && data && (
        <>
          {(data.hasDiets || roommates > 0) && (
            <div className="mt-10 flex flex-wrap items-center gap-4 rounded-3xl bg-white p-5 shadow-sm">
              <label className="flex cursor-pointer items-center gap-3 font-bold">
                <input
                  type="checkbox"
                  checked={forEveryone}
                  onChange={(e) => setForEveryone(e.target.checked)}
                  className="h-5 w-5 accent-leaf"
                />
                Cook for everyone: only meals the whole house can eat
              </label>
              <span className="text-sm">
                {hiddenForMe > 0 && `${hiddenForMe} ${hiddenForMe === 1 ? 'recipe' : 'recipes'} hidden because of your diet. `}
                <Link to="/household?tab=diets" className="font-bold underline">
                  Diets & allergies
                </Link>
              </span>
            </div>
          )}
          <Recipes
            title="Ready to cook"
            subtitle="Everything you need is yours or free to use."
            recipes={ready.slice(0, 6)}
            message={ready.length === 0 ? 'Nothing you can make right now. Check "Almost there" below.' : ''}
          />
          <Recipes
            title="Almost there"
            subtitle="Missing one or two things. A roommate might have them, or add them to the house list."
            recipes={almost.slice(0, 6)}
            message={almost.length === 0 ? 'No close matches. Try adding a few more things to the fridge.' : ''}
          />
        </>
      )}

      {household?.activity.length > 0 && (
        <section className="mt-12" aria-labelledby="recent">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 id="recent" className="font-title text-3xl font-bold">
              In the house lately
            </h2>
            <Link to="/household" className="font-bold underline hover:text-toast">
              See everything
            </Link>
          </div>
          <ul className="mt-3 flex flex-col gap-2">
            {household.activity.slice(0, 4).map((entry, index) => (
              <li key={index} className="rounded-2xl bg-white px-5 py-3 shadow-sm">
                {entry.text}
              </li>
            ))}
          </ul>
        </section>
      )}
    </section>
  )
}

export default Dashboard
