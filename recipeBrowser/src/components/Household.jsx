import { useState } from 'react'
import { useSearchParams } from 'react-router'
import MoneyPanel from './MoneyPanel'
import WasteReport from './WasteReport'
import DietPanel from './DietPanel'
import Navbar from './Navbar'
import Button from './Button'
import PageHeader from './PageHeader'
import { useKitchen } from '../context/useKitchen'
import { useToast } from '../context/useToast'

// "3 hours ago"
const timeAgo = (date) => {
  const minutes = Math.round((Date.now() - new Date(date).getTime()) / 60_000)
  if (minutes < 1) return 'just now'
  if (minutes < 60) return `${minutes} min ago`
  const hours = Math.round(minutes / 60)
  if (hours < 24) return `${hours} ${hours === 1 ? 'hour' : 'hours'} ago`
  const days = Math.round(hours / 24)
  return `${days} ${days === 1 ? 'day' : 'days'} ago`
}

const TABS = [
  ['overview', 'Overview'],
  ['money', 'Money'],
  ['waste', 'Waste report'],
  ['diets', 'Diets & allergies'],
]

const inputClass =
  'min-w-0 flex-1 rounded-full border-2 border-graham bg-white px-4 py-2 focus:outline-none focus:ring-2 focus:ring-toast'

function Household() {
  const { household, error, joinHousehold, leaveHousehold, renameHousehold } = useKitchen()
  const showToast = useToast()
  const [code, setCode] = useState('')
  const [joinError, setJoinError] = useState('')
  const [newName, setNewName] = useState(null) // null = not editing
  const [confirmLeave, setConfirmLeave] = useState(false)
  const [busy, setBusy] = useState(false)
  const [params, setParams] = useSearchParams()
  const tab = TABS.some(([key]) => key === params.get('tab')) ? params.get('tab') : 'overview'

  const alone = household?.members.length === 1

  const copyCode = async () => {
    try {
      await navigator.clipboard.writeText(household.inviteCode)
      showToast('Invite code copied. Send it to your roommates!')
    } catch {
      showToast(`Your invite code is ${household.inviteCode}`)
    }
  }

  const handleJoin = async (e) => {
    e.preventDefault()
    const clean = code.trim().toUpperCase()
    if (!/^[A-Z0-9]{6}$/.test(clean)) {
      setJoinError('Invite codes are 6 letters and numbers, like APT4BX.')
      return
    }
    setBusy(true)
    setJoinError('')
    try {
      const joined = await joinHousehold(clean)
      setCode('')
      showToast(`Welcome to ${joined.name}! Your food came with you.`)
    } catch (err) {
      setJoinError(err.message)
    } finally {
      setBusy(false)
    }
  }

  const handleRename = async (e) => {
    e.preventDefault()
    try {
      await renameHousehold(newName)
      setNewName(null)
      showToast('Household renamed.')
    } catch (err) {
      showToast(err.message, 'error')
    }
  }

  const handleLeave = async () => {
    setBusy(true)
    try {
      await leaveHousehold()
      setConfirmLeave(false)
      showToast('You moved out. Your food came with you to your own kitchen.')
    } catch (err) {
      showToast(err.message, 'error')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="pb-24">
      <Navbar />
      <PageHeader
        icon="🏠"
        title={household?.name ?? 'Household'}
        subtitle="The people you share a fridge with. Everyone sees the same fridge and shopping list."
      >
        {household && newName === null && (
          <Button variant="outline" onClick={() => setNewName(household.name)}>
            Rename
          </Button>
        )}
      </PageHeader>

      <main className="mx-auto max-w-4xl px-4">
        {error && <p className="mt-8 text-center text-lg">{error}</p>}
        {!error && !household && <p className="mt-8 text-center text-lg">Loading your household...</p>}

        {household && (
          <>
            {newName !== null && (
              <form onSubmit={handleRename} className="mt-6 flex flex-wrap gap-2 rounded-3xl bg-white p-5 shadow-md">
                <label htmlFor="household-name" className="sr-only">
                  Household name
                </label>
                <input
                  id="household-name"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  maxLength={60}
                  className={inputClass}
                />
                <Button type="submit" variant="accent">
                  Save
                </Button>
                <Button variant="outline" onClick={() => setNewName(null)}>
                  Cancel
                </Button>
              </form>
            )}

            <div className="mt-8 flex flex-wrap gap-2" role="tablist" aria-label="Household sections">
              {TABS.map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  role="tab"
                  aria-selected={tab === key}
                  onClick={() => setParams(key === 'overview' ? {} : { tab: key })}
                  className={`cursor-pointer rounded-full border-2 border-chocolate px-4 py-1 font-bold ${
                    tab === key ? 'bg-chocolate text-cream' : 'bg-white hover:bg-graham'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            {tab === 'overview' && (
              <>
            <div className="mt-8 grid gap-6 md:grid-cols-2">
              <section className="rounded-3xl bg-chocolate p-6 text-cream">
                <h2 className="font-title text-2xl font-bold">{alone ? 'Invite your roommates' : 'Invite code'}</h2>
                <p className="mt-1">
                  {alone
                    ? "It's just you so far. Share this code and your roommates' food will show up in the fridge."
                    : 'New roommate? Send them this code.'}
                </p>
                <div className="mt-4 flex flex-wrap items-center gap-3">
                  <span className="rounded-2xl bg-cream px-5 py-3 font-mono text-3xl font-bold tracking-widest text-chocolate">
                    {household.inviteCode}
                  </span>
                  <button
                    type="button"
                    onClick={copyCode}
                    className="cursor-pointer rounded-full bg-graham px-5 py-2 font-bold text-chocolate hover:bg-toast"
                  >
                    Copy code
                  </button>
                </div>
              </section>

              <section className="rounded-3xl bg-white p-6 shadow-md">
                <h2 className="font-title text-2xl font-bold">Join roommates</h2>
                <p className="mt-1">Got a code from someone? Your food moves into their fridge with you.</p>
                <form onSubmit={handleJoin} className="mt-4 flex gap-2" noValidate>
                  <label htmlFor="join-code" className="sr-only">
                    Invite code
                  </label>
                  <input
                    id="join-code"
                    value={code}
                    onChange={(e) => setCode(e.target.value.toUpperCase())}
                    placeholder="e.g. APT4BX"
                    maxLength={6}
                    autoCapitalize="characters"
                    aria-invalid={Boolean(joinError)}
                    className={`${inputClass} font-mono uppercase tracking-widest`}
                  />
                  <Button type="submit" variant="accent" disabled={busy}>
                    Join
                  </Button>
                </form>
                {joinError && (
                  <p role="alert" className="mt-2 font-bold text-berry">
                    {joinError}
                  </p>
                )}
              </section>
            </div>

            <section className="mt-8">
              <h2 className="font-title text-2xl font-bold">Together you've saved</h2>
              <div className="mt-3 grid gap-4 sm:grid-cols-3">
                {[
                  [household.totals.saved, 'items used before they expired'],
                  [household.totals.meals, 'meals cooked from the fridge'],
                  [household.totals.free, 'items free for anyone right now'],
                ].map(([value, label]) => (
                  <div key={label} className="rounded-3xl bg-white p-5 text-center shadow-md">
                    <p className="font-title text-4xl font-bold">{value}</p>
                    <p className="mt-1">{label}</p>
                  </div>
                ))}
              </div>
            </section>

            <section className="mt-8">
              <h2 className="font-title text-2xl font-bold">Roommates ({household.members.length})</h2>
              <p className="mt-1">Ranked by food saved from the bin.</p>
              <ol className="mt-3 flex flex-col gap-2">
                {household.members.map((member, index) => (
                  <li key={member._id} className="flex flex-wrap items-center gap-4 rounded-2xl bg-white px-5 py-4 shadow-sm">
                    <span className="font-title text-2xl font-bold" aria-hidden="true">
                      {index === 0 && household.members.length > 1 ? '🏆' : `${index + 1}.`}
                    </span>
                    <span className="flex-1 text-lg font-bold">
                      {member.name}
                      {member.me && ' (you)'}
                    </span>
                    <span>{member.stats.itemsSaved} saved</span>
                    <span>{member.stats.mealsCooked} meals</span>
                    <span>{member.items} in the fridge</span>
                    {member.expiring > 0 && (
                      <span className="rounded-full bg-toast-dark px-3 py-1 text-sm font-bold text-white">
                        {member.expiring} going off soon
                      </span>
                    )}
                  </li>
                ))}
              </ol>
            </section>

            <section className="mt-8">
              <h2 className="font-title text-2xl font-bold">What's been happening</h2>
              {household.activity.length === 0 ? (
                <p className="mt-3 rounded-2xl bg-white p-6 text-center shadow-sm">
                  Nothing yet. Things like "Maya marked spinach as free" will show up here.
                </p>
              ) : (
                <ul className="mt-3 flex flex-col gap-2">
                  {household.activity.map((entry, index) => (
                    <li key={index} className="flex flex-wrap justify-between gap-2 rounded-2xl bg-white px-5 py-3 shadow-sm">
                      <span>{entry.text}</span>
                      <span className="text-sm">{timeAgo(entry.at)}</span>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            {!alone && (
              <section className="mt-12 rounded-3xl border-2 border-berry p-6">
                <h2 className="font-title text-xl font-bold">Moving out?</h2>
                <p className="mt-1">You'll get your own kitchen again, and the food on your shelf comes with you.</p>
                {confirmLeave ? (
                  <div className="mt-4 flex flex-wrap items-center gap-3">
                    <span className="font-bold">Leave {household.name}?</span>
                    <button
                      type="button"
                      onClick={handleLeave}
                      disabled={busy}
                      className="cursor-pointer rounded-full bg-berry px-4 py-2 font-bold text-white hover:bg-chocolate disabled:opacity-60"
                    >
                      Yes, leave
                    </button>
                    <Button variant="outline" onClick={() => setConfirmLeave(false)}>
                      Stay
                    </Button>
                  </div>
                ) : (
                  <Button variant="outline" className="mt-4" onClick={() => setConfirmLeave(true)}>
                    Leave household
                  </Button>
                )}
              </section>
            )}
              </>
            )}

            {tab === 'money' && <MoneyPanel />}
            {tab === 'waste' && <WasteReport />}
            {tab === 'diets' && <DietPanel />}
          </>
        )}
      </main>
    </div>
  )
}

export default Household
