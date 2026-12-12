import { useEffect, useRef, useState, type ReactNode } from 'react'
import {
  X,
  ChevronDown,
  ChevronRight,
  FileText,
  Wallet,
  Clock3,
  CircleAlert,
  Sparkles,
  ScanText,
  MessageSquareText,
  CalendarDays,
  SlidersHorizontal,
  Layers,
  Orbit,
  Hexagon,
  Box,
  AudioLines,
} from 'lucide-react'
import { rupee, series, totals, status, paid, balance, date, day, type Contract } from './core'
import { scan } from '../server/model'

export function Modal({
  title,
  children,
  close,
  wide = false,
}: {
  title: string
  children: ReactNode
  close: () => void
  wide?: boolean
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const d = ref.current!
    d.showModal()
    const before = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      d.close()
      document.body.style.overflow = before
    }
  }, [])
  return (
    <dialog
      ref={ref}
      aria-label={title}
      className={wide ? 'wide' : ''}
      onCancel={(e) => {
        e.preventDefault()
        close()
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) close()
      }}
    >
      <div>
        <div className="modalhead">
          <h2>{title}</h2>
          <button className="icon" onClick={close} aria-label="Close">
            <X />
          </button>
        </div>
        <div className="modalbody">{children}</div>
      </div>
    </dialog>
  )
}
export function Select({
  children,
  value,
  onChange,
  label,
}: {
  children: ReactNode
  value: string
  onChange: (v: string) => void
  label: string
}) {
  return (
    <span className="select">
      <select aria-label={label} value={value} onChange={(e) => onChange(e.target.value)}>
        {children}
      </select>
      <ChevronDown size={15} />
    </span>
  )
}
export function Logo({ c }: { c: Contract }) {
  const Icon = [Layers, Orbit, Hexagon, Box, AudioLines][c.logo ?? -1]
  return (
    <span className={'brandmark logo' + (c.logo ?? 5)}>
      {Icon ? <Icon size={22} strokeWidth={2.4} /> : c.client.slice(0, 2).toUpperCase()}
    </span>
  )
}
export function Status({ c }: { c: Contract }) {
  const s = status(c)
  return <span className={'badge b' + s.replace(' ', '')}>{s}</span>
}
export function Empty({ action }: { action: () => void }) {
  return (
    <div className="empty">
      <FileText />
      <h3>Add your first contract</h3>
      <p>Start with a fee, a due date and the clauses you want to review.</p>
      <button className="primary" onClick={action}>
        Add contract
      </button>
    </div>
  )
}
function line(values: number[], width: number, height: number, cap = 0) {
  const low = cap ? 0 : Math.min(...values),
    high = cap || Math.max(...values)
  const y = (v: number) => height - ((v - low) / (high - low || 1)) * height
  const step = width / (values.length - 1)
  // Cubic Hermite interpolation with bounded tangents at local extrema.
  const slopes = values.map((v, i) => {
    const l = y(v) - y(values[i - 1] ?? v),
      r = y(values[i + 1] ?? v) - y(v)
    if (i === 0) return r
    if (i === values.length - 1) return l
    return l * r <= 0 ? 0 : (2 * l * r) / (l + r)
  })
  return values
    .map((v, i) =>
      i === 0
        ? 'M0 ' + y(v)
        : 'C' +
          (i - 2 / 3) * step +
          ' ' +
          (y(values[i - 1]) + slopes[i - 1] / 3) +
          ' ' +
          (i - 1 / 3) * step +
          ' ' +
          (y(v) - slopes[i] / 3) +
          ' ' +
          i * step +
          ' ' +
          y(v),
    )
    .join(' ')
}
const stats = [
  ['value', 'Contract value', FileText, '#7657e8'],
  ['received', 'Received', Wallet, '#13a57c'],
  ['outstanding', 'Outstanding', Clock3, '#df9220'],
  ['overdue', 'Overdue', CircleAlert, '#e56066'],
] as const
export function Metrics({ items, open }: { items: Contract[]; open: (i: number) => void }) {
  const total = totals(items),
    history = series(items, 8)
  const n = items.length,
    p = items.filter((c) => paid(c) > 0).length,
    due = items.filter((c) => balance(c)).length,
    late = items.filter((c) => status(c) === 'Overdue').length
  const detail = [
    n + ' contract' + (n === 1 ? '' : 's'),
    'From ' + p + ' contract' + (p === 1 ? '' : 's'),
    due + ' open balance' + (due === 1 ? '' : 's'),
    late + ' past due',
  ]
  return (
    <div className="metrics">
      {stats.map(([key, title, Icon, color], i) => {
        const trend = line(
          history.map((d, index) => (index === history.length - 1 ? total[key] : d.sums[key])),
          84,
          28,
        )
        return (
          <button
            className="card metric"
            key={key}
            onClick={() => open(i)}
            style={{ '--tint': color } as React.CSSProperties}
          >
            <span className="metriclabel">
              <i>
                <Icon size={18} />
              </i>
              {title}
            </span>
            <strong className={total[key] >= 10000000 ? 'largevalue' : ''}>{rupee(total[key])}</strong>
            <span className="micro">{detail[i]}</span>
            <svg aria-hidden="true" className="spark" viewBox="0 0 88 38">
              <defs>
                <linearGradient id={key} x1="0" x2="0" y1="0" y2="1">
                  <stop stopColor={color} stopOpacity=".22" />
                  <stop offset="1" stopColor={color} stopOpacity=".01" />
                </linearGradient>
              </defs>
              <g transform="translate(2,3)">
                <path d={trend + 'L84 35H0Z'} fill={'url(#' + key + ')'} />
                <path d={trend} stroke={color} strokeWidth="2" strokeLinecap="round" fill="none" />
              </g>
            </svg>
          </button>
        )
      })}
    </div>
  )
}
const compact = (v: number) =>
  v >= 10000000
    ? '₹' + +(v / 1e7).toFixed(2) + 'Cr'
    : v >= 100000
      ? '₹' + +(v / 1e5).toFixed(2) + 'L'
      : v >= 1000
        ? '₹' + +(v / 1000).toFixed(2) + 'k'
        : rupee(v)
export function Chart({ items }: { items: Contract[] }) {
  const [months, setMonths] = useState('6'),
    [over, setOver] = useState<number | null>(null)
  const data = series(items, +months)
  const high = Math.max(1, ...data.flatMap((x) => [x.booked, x.received]))
  const base = 10 ** Math.floor(Math.log10(high / 4))
  const cap = Math.max(4, Math.ceil(high / 4 / base) * base * 4)
  const a = line(
      data.map((d) => d.booked),
      600,
      200,
      cap,
    ),
    b = line(
      data.map((d) => d.received),
      600,
      200,
      cap,
    )
  return (
    <section className="card graph">
      <div className="between">
        <h2>Cash flow</h2>
        <Select
          label="Chart range"
          value={months}
          onChange={(v) => {
            setOver(null)
            setMonths(v)
          }}
        >
          {[3, 6, 12].map((n) => (
            <option value={n} key={n}>
              Last {n} months
            </option>
          ))}
        </Select>
      </div>
      <div className="legend">
        <span>Contracted</span>
        <span>Received</span>
      </div>
      <div className="plot" onMouseLeave={() => setOver(null)}>
        {[0, 1, 2, 3, 4].map((n) => (
          <div className="gridline" style={{ top: n * 25 + '%' }} key={n}>
            <span>{compact((cap * (4 - n)) / 4)}</span>
          </div>
        ))}
        <svg viewBox="0 0 600 200" preserveAspectRatio="none" aria-hidden="true">
          <defs>
            <linearGradient id="area" x1="0" x2="0" y1="0" y2="1">
              <stop stopColor="#8063ff" stopOpacity=".21" />
              <stop offset="1" stopColor="#8769ff" stopOpacity=".012" />
            </linearGradient>
          </defs>
          <path d={a + 'L600 200H0Z'} fill="url(#area)" />
          <path d={a} fill="none" stroke="#7252ec" strokeWidth="2.8" vectorEffect="non-scaling-stroke" />
          <path d={b} fill="none" stroke="#1fb597" strokeWidth="2.6" vectorEffect="non-scaling-stroke" />
        </svg>
        {data.map((d, i) => {
          const x = (i * 100) / (data.length - 1)
          return (
            <button
              aria-label={d.key + ', contracted ' + rupee(d.booked) + ', received ' + rupee(d.received)}
              key={d.key}
              style={{ left: x + '%', width: 88 / (data.length - 1) + '%' }}
              className={'point ' + (over === i ? 'focus' : '')}
              onFocus={() => setOver(i)}
              onBlur={() => setOver(null)}
              onMouseEnter={() => setOver(i)}
              onClick={() => setOver(i)}
            >
              <span className={+months === 12 && i % 2 === 1 ? 'skip' : ''}>{d.label}</span>
              <i style={{ top: (1 - d.booked / cap) * 100 + '%' }} />
              <i style={{ top: (1 - d.received / cap) * 100 + '%' }} />
              {over === i && (
                <span className={'tooltip ' + (x > 55 ? 'left' : '')}>
                  <b>
                    {d.label} {d.key.slice(0, 4)}
                  </b>
                  <span>Contracted {rupee(d.booked)}</span>
                  <span>Received {rupee(d.received)}</span>
                </span>
              )}
            </button>
          )
        })}
      </div>
    </section>
  )
}
export function Brief({
  items,
  open,
  ask,
  late,
}: {
  items: Contract[]
  open: (c: Contract) => void
  ask: () => void
  late: () => void
}) {
  const flag =
    items.find((c) => scan(c.text).length && balance(c)) ?? items.find((c) => scan(c.text).length)
  const count = items.filter((c) => status(c) === 'Overdue').length
  const upcoming = items
    .filter((c) => balance(c) && c.due >= day())
    .sort((a, b) => a.due.localeCompare(b.due))[0]
  return (
    <section className="card brief">
      <div className="intro">
        <img src="/brief.svg" alt="" />
        <span className="kicker">
          <Sparkles size={16} /> Advisor brief
        </span>
        <h2>{count || flag ? 'Worth a look' : 'You’re up to date'}</h2>
      </div>
      <div className="insights">
        <button onClick={late}>
          <i className={count ? 'red' : 'green'}>
            <CalendarDays size={18} />
          </i>
          <span>
            <b>{count ? rupee(totals(items).overdue) + ' overdue' : 'No overdue payments'}</b>
            <small>
              {count
                ? 'Across ' + count + ' contract' + (count === 1 ? '' : 's')
                : 'View payment history'}
            </small>
          </span>
          <ChevronRight size={16} />
        </button>
        <button onClick={() => (flag ? open(flag) : upcoming ? open(upcoming) : ask())}>
          <i className="purple">
            <ScanText size={18} />
          </i>
          <span>
            <b>{flag ? scan(flag.text)[0].name : upcoming ? 'Next payment due' : 'Review a clause'}</b>
            <small>
              {flag
                ? flag.client + ' · Review clause'
                : upcoming
                  ? upcoming.client + ' · ' + date(upcoming.due, false)
                  : 'Ask about your terms'}
            </small>
          </span>
          <ChevronRight size={16} />
        </button>
      </div>
      <button className="askbutton" onClick={ask}>
        <MessageSquareText size={17} />
        Ask advisor
      </button>
    </section>
  )
}
export function Table({
  items,
  open,
  all,
  pay = false,
}: {
  items: Contract[]
  open: (c: Contract) => void
  all?: () => void
  pay?: boolean
}) {
  const [sort, setSort] = useState('Recent')
  const list =
    sort === 'Recent'
      ? items
      : [...items].sort((a, b) => (sort === 'Due date' ? a.due.localeCompare(b.due) : b.value - a.value))
  return (
    <section className="card tablecard">
      <div className="between">
        <h2>{all ? 'Recent contracts' : pay ? 'Payment tracker' : 'All contracts'}</h2>
        {all ? (
          <button className="link" onClick={all}>
            View all <ChevronRight size={15} />
          </button>
        ) : (
          <span className="row sorting">
            <SlidersHorizontal size={16} />
            <Select label="Sort by" value={sort} onChange={setSort}>
              {['Recent', 'Due date', 'Highest fee'].map((o) => (
                <option key={o}>{o}</option>
              ))}
            </Select>
          </span>
        )}
      </div>
      {!items.length ? (
        <p className="sub padded">No matching contracts.</p>
      ) : (
        <div className="scroll">
          <table>
            <thead>
              <tr>
                <th>Client</th>
                <th>{pay ? 'Received' : 'Contract value'}</th>
                <th>Due date</th>
                <th>Status</th>
                <th>{pay ? 'Balance' : 'Review'}</th>
                <th aria-label="Open" />
              </tr>
            </thead>
            <tbody>
              {(all ? list.slice(0, 5) : list).map((c) => {
                const flags = scan(c.text).length
                return (
                  <tr key={c.id} onClick={() => open(c)}>
                    <td>
                      <button className="client">
                        <Logo c={c} />
                        <span>
                          <b>{c.client}</b>
                          <small>{c.title}</small>
                        </span>
                      </button>
                    </td>
                    <td className="amount">{rupee(pay ? paid(c) : c.value)}</td>
                    <td>{date(c.due)}</td>
                    <td>
                      <Status c={c} />
                    </td>
                    <td>
                      {pay ? (
                        rupee(balance(c))
                      ) : (
                        <span className={flags ? 'flag' : 'sub'}>
                          {flags ? flags + ' flag' + (flags === 1 ? '' : 's') : 'No flags'}
                        </span>
                      )}
                    </td>
                    <td>
                      <ChevronRight size={16} />
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  )
}
