import { useEffect, useState } from 'react'
import WasteChart from './WasteChart'
import { api } from '../api'
import { useKitchen } from '../context/useKitchen'

// Stat tile: label, then the value in the same sans as the rest (no serif on figures)
const Tile = ({ label, value, note }) => (
  <div className="rounded-3xl bg-white p-5 shadow-md">
    <p className="text-sm font-bold">{label}</p>
    <p className="mt-1 text-4xl font-semibold">{value}</p>
    {note && <p className="mt-1 text-sm">{note}</p>}
  </div>
)

const weekLabel = (start) => new Date(start).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })

// How much food the house uses vs throws out
export default function WasteReport() {
  const { household } = useKitchen()
  const [report, setReport] = useState(null)
  const [error, setError] = useState('')

  // Refresh when the household changes (something used, thrown out or cooked)
  useEffect(() => {
    let ignore = false
    api('/household/report')
      .then((data) => !ignore && setReport(data))
      .catch((err) => !ignore && setError(err.message))
    return () => {
      ignore = true
    }
  }, [household])

  if (error) return <p className="mt-8 text-center text-lg">{error}</p>
  if (!report) return <p className="mt-8 text-center text-lg">Adding up the numbers...</p>

  const { last30, weeks, mostWasted } = report
  const nothingYet = weeks.every((w) => w.used + w.wasted === 0)

  return (
    <div className="mt-8">
      <h2 className="font-title text-2xl font-bold">Waste report</h2>
      <p className="mt-1">
        Every time someone presses <strong>Used it</strong>, <strong>Threw out</strong> or <strong>I cooked this</strong>, it
        counts here.
      </p>

      <div className="mt-4 grid gap-4 sm:grid-cols-3">
        <Tile label="Used, last 30 days" value={last30.used} />
        <Tile label="Thrown out, last 30 days" value={last30.wasted} />
        <Tile
          label="Waste rate"
          value={`${last30.wasteRate}%`}
          note={last30.used + last30.wasted > 0 ? 'of food that left the fridge was thrown out' : 'nothing logged yet'}
        />
      </div>

      {report.expiredInFridge > 0 && (
        <p className="mt-4 rounded-2xl bg-toast-dark px-5 py-3 font-bold text-white">
          {report.expiredInFridge} {report.expiredInFridge === 1 ? 'thing in the fridge has' : 'things in the fridge have'} already
          expired. Check them and log them as used or thrown out.
        </p>
      )}

      <section className="mt-6 rounded-3xl bg-white p-5 shadow-md" aria-labelledby="weekly">
        <h3 id="weekly" className="font-title text-xl font-bold">
          Used vs thrown out, week by week
        </h3>
        {nothingYet ? (
          <p className="mt-4">
            Nothing logged in the last 8 weeks. Use the buttons in the fridge and this chart fills itself in.
          </p>
        ) : (
          <>
            <div className="mt-3">
              <WasteChart weeks={weeks} />
            </div>
            <details className="mt-3">
              <summary className="cursor-pointer font-bold">Show as a table</summary>
              <table className="mt-2 w-full text-left text-sm" style={{ fontVariantNumeric: 'tabular-nums' }}>
                <thead>
                  <tr className="border-b border-graham">
                    <th className="py-1 font-bold">Week of</th>
                    <th className="py-1 text-right font-bold">Used</th>
                    <th className="py-1 text-right font-bold">Thrown out</th>
                  </tr>
                </thead>
                <tbody>
                  {weeks.map((week) => (
                    <tr key={week.start} className="border-b border-cream">
                      <td className="py-1">{weekLabel(week.start)}</td>
                      <td className="py-1 text-right">{week.used}</td>
                      <td className="py-1 text-right">{week.wasted}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </details>
          </>
        )}
      </section>

      {mostWasted.length > 0 && (
        <section className="mt-6" aria-labelledby="most-wasted">
          <h3 id="most-wasted" className="font-title text-xl font-bold">
            Most thrown out this month
          </h3>
          <p className="mt-1">Buy less of these, or mark them free sooner so a roommate can use them.</p>
          <ol className="mt-3 flex flex-wrap gap-2">
            {mostWasted.map((item) => (
              <li key={item.name} className="rounded-full bg-white px-4 py-2 font-bold capitalize shadow-sm">
                {item.name} <span className="font-normal">× {item.count}</span>
              </li>
            ))}
          </ol>
        </section>
      )}
    </div>
  )
}
