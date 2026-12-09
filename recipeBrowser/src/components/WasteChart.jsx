import { useLayoutEffect, useRef, useState } from 'react'

// Validated pair (dataviz palette check: chroma, CVD separation, contrast on white all pass)
const SERIES = [
  { key: 'used', label: 'Used', color: '#1E7F5C' },
  { key: 'wasted', label: 'Thrown out', color: '#D04A1B' },
]

const GRID = '#EDE3D3' // one step off the white card
const INK = '#4A2C20' // text stays in the text colour, never the series colour
const HEIGHT = 240
const PAD = { top: 24, right: 12, bottom: 36, left: 32 }
const BAR = 18 // px, under the 24px cap; narrower on phones
const LABEL_ROOM = 56 // px a week needs for its own date label
const GAP = 2 // surface gap between the two bars in a week

const weekLabel = (start) =>
  new Date(start).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })

// Column: 4px rounded top, square at the baseline
const columnPath = (x, y, w, h) => {
  if (h <= 0) return ''
  const r = Math.min(4, h, w / 2)
  return `M${x},${y + h} V${y + r} Q${x},${y} ${x + r},${y} H${x + w - r} Q${x + w},${y} ${x + w},${y + r} V${y + h} Z`
}

const niceMax = (value) => {
  if (value <= 5) return 5
  const step = value <= 20 ? 5 : 10
  return Math.ceil(value / step) * step
}

// Weekly food used vs thrown out. weeks: [{ start, used, wasted }], oldest first.
export default function WasteChart({ weeks }) {
  const box = useRef(null)
  const [width, setWidth] = useState(600)
  const [hover, setHover] = useState(null) // { week, series }

  // Draw at the real pixel width so text stays readable on phones
  useLayoutEffect(() => {
    const el = box.current
    if (!el) return
    const observer = new ResizeObserver(([entry]) => setWidth(Math.max(280, entry.contentRect.width)))
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  const max = niceMax(Math.max(1, ...weeks.flatMap((w) => [w.used, w.wasted])))
  const ticks = [0, max / 2, max].map(Math.round)
  const plotW = width - PAD.left - PAD.right
  const plotH = HEIGHT - PAD.top - PAD.bottom
  const band = plotW / weeks.length
  const y = (v) => PAD.top + plotH - (v / max) * plotH
  const bar = Math.max(6, Math.min(BAR, Math.floor((band - 8 - GAP) / 2))) // keep 8px between weeks
  const barX = (i, s) => PAD.left + band * i + band / 2 - bar - GAP / 2 + s * (bar + GAP)
  const last = weeks.length - 1
  // On narrow screens label every other week, counting back from this week so it always has one
  const labelEvery = band < LABEL_ROOM ? 2 : 1
  const hovered = hover && weeks[hover.week]

  return (
    <div ref={box} className="relative">
      {/* Legend: a swatch beside each name, text in the text colour */}
      <ul className="mb-2 flex flex-wrap gap-4 text-sm" aria-label="Legend">
        {SERIES.map((series) => (
          <li key={series.key} className="flex items-center gap-2">
            <span className="inline-block h-3 w-3 rounded-sm" style={{ background: series.color }} aria-hidden="true" />
            {series.label}
          </li>
        ))}
      </ul>
      <svg
        width={width}
        height={HEIGHT}
        role="img"
        aria-label={`Food used and thrown out per week for the last ${weeks.length} weeks. Use the table below for exact numbers.`}
        className="block"
      >
        {ticks.map((t) => (
          <g key={t}>
            <line x1={PAD.left} x2={width - PAD.right} y1={y(t)} y2={y(t)} stroke={GRID} strokeWidth="1" />
            <text x={PAD.left - 8} y={y(t)} dy="0.32em" textAnchor="end" fontSize="12" fill={INK} style={{ fontVariantNumeric: 'tabular-nums' }}>
              {t}
            </text>
          </g>
        ))}

        {weeks.map((week, i) => (
          <g key={week.start}>
            {SERIES.map((series, s) => {
              const value = week[series.key]
              const top = y(value)
              const active = hover?.week === i && hover?.series === s
              return (
                <g key={series.key}>
                  <path
                    d={columnPath(barX(i, s), top, bar, PAD.top + plotH - top)}
                    fill={series.color}
                    opacity={hover && !active ? 0.55 : 1}
                  />
                  {/* Hit target bigger than the bar: the full column of the slot, plus keyboard focus */}
                  <rect
                    x={barX(i, s) - GAP / 2}
                    y={PAD.top}
                    width={bar + GAP}
                    height={plotH}
                    fill="transparent"
                    tabIndex={0}
                    aria-label={`Week of ${weekLabel(week.start)}: ${value} ${series.label.toLowerCase()}`}
                    onPointerEnter={() => setHover({ week: i, series: s })}
                    onPointerLeave={() => setHover(null)}
                    onFocus={() => setHover({ week: i, series: s })}
                    onBlur={() => setHover(null)}
                    style={{ outline: 'none', cursor: 'default' }}
                  />
                  {/* Label only the latest week, so the chart isn't a wall of numbers */}
                  {i === last && (
                    <text x={barX(i, s) + bar / 2} y={top - 6} textAnchor="middle" fontSize="12" fontWeight="700" fill={INK}>
                      {value}
                    </text>
                  )}
                </g>
              )
            })}
            {(last - i) % labelEvery === 0 && (
              <text x={PAD.left + band * i + band / 2} y={HEIGHT - PAD.bottom + 20} textAnchor="middle" fontSize="12" fill={INK}>
                {i === last ? 'This week' : weekLabel(week.start)}
              </text>
            )}
          </g>
        ))}

        <line x1={PAD.left} x2={width - PAD.right} y1={PAD.top + plotH} y2={PAD.top + plotH} stroke={GRID} strokeWidth="1" />
      </svg>

      {hovered && (
        <div
          className="pointer-events-none absolute rounded-xl bg-white px-3 py-2 text-sm shadow-lg ring-1 ring-graham"
          style={{
            left: Math.min(width - 150, Math.max(0, barX(hover.week, 0) - 40)),
            top: 28,
          }}
        >
          <p className="mb-1 font-bold">Week of {weekLabel(hovered.start)}</p>
          {SERIES.map((series) => (
            <p key={series.key} className="flex items-center gap-2">
              <span className="inline-block h-0.5 w-3" style={{ background: series.color }} aria-hidden="true" />
              <strong>{hovered[series.key]}</strong>
              <span>{series.label.toLowerCase()}</span>
            </p>
          ))}
        </div>
      )}
    </div>
  )
}
