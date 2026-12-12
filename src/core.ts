import { z } from 'zod'

const money = z.number().int().min(0).max(999999999)
const iso = z.iso.date().refine((x) => x >= '1900-01-01' && x <= '2100-12-31')
export const account = z
  .object({
    value: money.positive(),
    due: iso,
    receipts: z.array(z.object({ id: z.string().min(1), amount: money.positive(), date: iso })).max(100),
  })
  .refine((a) => paid(a) <= a.value, { message: 'Receipts cannot exceed the contract amount.' })
export const contract = z
  .object({
    id: z.string().min(1),
    client: z.string().trim().min(1).max(75),
    title: z.string().trim().min(1).max(100),
    text: z.string().trim().min(15).max(30000),
    created: iso,
    logo: z.number().int().optional(),
    ...account.shape,
  })
  .refine(
    (a) => paid(a) <= a.value && a.receipts.every((r) => r.date >= a.created) && a.due >= a.created,
  )
export const workspace = z.object({
  name: z.string().trim().min(1).max(60),
  demo: z.boolean(),
  items: z.array(contract).max(150),
})
export type Account = z.infer<typeof account>
export type Contract = z.infer<typeof contract>
export type Workspace = z.infer<typeof workspace>
export function paid(c: { receipts: { amount: number }[] }) {
  return c.receipts.reduce((n, r) => n + r.amount, 0)
}
export const balance = (c: Account) => c.value - paid(c)
export const rupee = (v: number) =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(v)
export function day(d = new Date()) {
  return new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Kolkata' }).format(d)
}
export const offset = (d: string, n: number) =>
  new Date(Date.parse(d) + n * 86400000).toISOString().slice(0, 10)
export const gap = (a: string, b: string) => Math.round((Date.parse(b) - Date.parse(a)) / 86400000)
export const date = (d: string, year = true) =>
  new Date(d).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: year ? 'numeric' : undefined,
    timeZone: 'UTC',
  })
export const status = (c: Account, today = day()) =>
  !balance(c) ? 'Paid' : c.due < today ? 'Overdue' : paid(c) > 0 ? 'Part paid' : 'Pending'
export function totals(list: Contract[], today = day()) {
  const sums = { value: 0, received: 0, outstanding: 0, overdue: 0 }
  for (const c of list) {
    sums.value += c.value
    for (const r of c.receipts) if (r.date <= today) sums.received += r.amount
    if (c.due < today)
      sums.overdue += c.value - paid({ receipts: c.receipts.filter((r) => r.date <= today) })
  }
  sums.outstanding = sums.value - sums.received
  return sums
}
export function scenario(c: Account, delay: number, spend: number, reserve: number, today = day()) {
  const start = c.due < today ? today : c.due,
    end = offset(start, delay)
  const atStart = reserve - (spend * gap(today, start)) / 30
  const atEnd = reserve - (spend * gap(today, end)) / 30
  return {
    start,
    end,
    atStart,
    atEnd,
    shortfall: Math.max(0, -atEnd),
    after: atEnd + balance(c),
    extra: Math.max(0, -atEnd) - Math.max(0, -atStart),
    burn: (spend * delay) / 30,
  }
}
export function series(items: Contract[], months: number, today = day()) {
  return Array.from({ length: months }, (_, i) => {
    const d = new Date(today.slice(0, 7) + '-01')
    d.setUTCMonth(d.getUTCMonth() + i - months + 1)
    const key = d.toISOString().slice(0, 7),
      end = offset(
        new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 1)).toISOString().slice(0, 10),
        -1,
      )
    const active = items.filter((c) => c.created <= end)
    const booked = active.filter((c) => c.created.startsWith(key)).reduce((n, c) => n + c.value, 0)
    const received = items
      .flatMap((c) => c.receipts)
      .filter((r) => r.date.startsWith(key))
      .reduce((n, r) => n + r.amount, 0)
    return {
      key,
      label: d.toLocaleDateString('en-GB', { month: 'short', timeZone: 'UTC' }),
      booked,
      received,
      sums: totals(active, end),
    }
  })
}

// Shift part of the outstanding balance to today. It must be subtracted
// from the eventual collection so that the proposal cannot create money.
export function counteroffer(
  c: Account,
  delay: number,
  spend: number,
  reserve: number,
  percent: number,
  today = day(),
) {
  if (!Number.isFinite(percent) || percent < 0 || percent > 100) throw RangeError('Invalid percentage')
  const base = scenario(c, delay, spend, reserve, today)
  const early = Math.round((balance(c) * percent) / 100)
  const remaining = balance(c) - early
  const before = base.atEnd + early
  const gap = Math.max(0, -before)
  return { early, remaining, before, after: before + remaining, gap, saved: base.shortfall - gap }
}
