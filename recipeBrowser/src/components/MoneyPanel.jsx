import { useState } from 'react'
import Button from './Button'
import { money } from '../Filters'
import { useKitchen } from '../context/useKitchen'
import { useToast } from '../context/useToast'

const when = (date) => new Date(date).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })

// Shared costs: who owes whom, settling up, and adding a cost that wasn't on the list
export default function MoneyPanel() {
  const { household, addExpense, settleUp } = useKitchen()
  const showToast = useToast()
  const [amount, setAmount] = useState('')
  const [note, setNote] = useState('')
  const [formError, setFormError] = useState('')
  const [busy, setBusy] = useState(false)

  const me = household.members.find((m) => m.me)
  const balance = me?.balanceCents ?? 0
  const alone = household.members.length < 2
  const { debts, recent } = household.money

  const handleAdd = async (e) => {
    e.preventDefault()
    if (!note.trim() || !amount.trim()) {
      setFormError('Enter what it was and how much it cost.')
      return
    }
    setBusy(true)
    setFormError('')
    try {
      await addExpense(amount.trim(), note.trim())
      showToast(`Split ${money(Math.round(Number(amount) * 100))} for ${note.trim()} with the house.`)
      setAmount('')
      setNote('')
    } catch (err) {
      setFormError(err.message)
    } finally {
      setBusy(false)
    }
  }

  const handleSettle = async (debt) => {
    try {
      await settleUp(debt.to)
      showToast(`Marked ${money(debt.amountCents)} as paid back to ${debt.toName}.`)
    } catch (err) {
      showToast(err.message, 'error')
    }
  }

  return (
    <div className="mt-8">
      <h2 className="font-title text-2xl font-bold">Money</h2>
      <p className="mt-1">
        When someone pays for house food and splits it, everyone's share is worked out here. No more spreadsheets or
        "I'll pay you back later".
      </p>

      <div
        className={`mt-4 rounded-3xl p-6 text-white ${balance < 0 ? 'bg-berry' : balance > 0 ? 'bg-leaf' : 'bg-chocolate'}`}
      >
        <p className="text-sm font-bold uppercase tracking-wide">Your balance</p>
        <p className="mt-1 text-4xl font-semibold">
          {balance === 0 ? 'All square' : balance > 0 ? `You're owed ${money(balance)}` : `You owe ${money(balance)}`}
        </p>
      </div>

      {alone ? (
        <p className="mt-6 rounded-2xl bg-white p-6 text-center shadow-sm">
          Invite a roommate first. Then you can split shopping and shared costs.
        </p>
      ) : (
        <>
          <section className="mt-6" aria-labelledby="who-owes">
            <h3 id="who-owes" className="font-title text-xl font-bold">
              Who owes whom
            </h3>
            {debts.length === 0 ? (
              <p className="mt-2 rounded-2xl bg-white p-5 shadow-sm">Everyone's square. 🎉</p>
            ) : (
              <ul className="mt-3 flex flex-col gap-2">
                {debts.map((debt) => (
                  <li key={`${debt.from}-${debt.to}`} className="flex flex-wrap items-center gap-3 rounded-2xl bg-white px-5 py-3 shadow-sm">
                    <span className="flex-1 text-lg">
                      <strong>{debt.fromMe ? 'You' : debt.fromName}</strong> {debt.fromMe ? 'owe' : 'owes'}{' '}
                      <strong>{debt.toMe ? 'you' : debt.toName}</strong>
                    </span>
                    <span className="text-xl font-semibold">{money(debt.amountCents)}</span>
                    {debt.fromMe && (
                      <Button variant="accent" onClick={() => handleSettle(debt)}>
                        I paid {debt.toName} back
                      </Button>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </section>

          <form onSubmit={handleAdd} className="mt-6 rounded-3xl bg-white p-6 shadow-md" noValidate>
            <h3 className="font-title text-xl font-bold">Add a shared cost</h3>
            <p className="mt-1">Bought something for everyone that wasn't on the list? Split it here.</p>
            <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-end">
              <label className="flex flex-1 flex-col gap-1">
                <span className="font-bold">What was it?</span>
                <input
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="e.g. dish soap"
                  maxLength={120}
                  className="rounded-full border-2 border-graham px-4 py-2 focus:outline-none focus:ring-2 focus:ring-toast"
                />
              </label>
              <label className="flex flex-col gap-1">
                <span className="font-bold">Cost</span>
                <span className="flex items-center gap-1">
                  <span aria-hidden="true">$</span>
                  <input
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    inputMode="decimal"
                    placeholder="0.00"
                    className="w-28 rounded-full border-2 border-graham px-4 py-2 focus:outline-none focus:ring-2 focus:ring-toast"
                  />
                </span>
              </label>
              <Button type="submit" variant="accent" disabled={busy}>
                Split it
              </Button>
            </div>
            <p className="mt-2 text-sm">Split equally between all {household.members.length} people in the house.</p>
            {formError && (
              <p role="alert" className="mt-2 font-bold text-berry">
                {formError}
              </p>
            )}
          </form>
        </>
      )}

      {recent.length > 0 && (
        <section className="mt-6" aria-labelledby="history">
          <h3 id="history" className="font-title text-xl font-bold">
            History
          </h3>
          <ul className="mt-3 flex flex-col gap-2">
            {recent.map((entry) => (
              <li key={entry._id} className="flex flex-wrap justify-between gap-2 rounded-2xl bg-white px-5 py-3 shadow-sm">
                <span>
                  {entry.kind === 'settlement'
                    ? `${entry.paidByName} paid ${entry.toName} back`
                    : `${entry.paidByName} paid for ${entry.note || 'shopping'} (split ${entry.people} ways)`}
                </span>
                <span>
                  <strong>{money(entry.amountCents)}</strong> · {when(entry.at)}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  )
}
