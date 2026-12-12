import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  contract,
  workspace,
  offset,
  series,
  totals,
  status,
  scenario,
  counteroffer,
  paid,
  balance,
} from '../src/core.js'
import { demo } from '../src/demo.js'

const now = '2026-12-12',
  items = demo(now).items,
  c = items[0]
test('all sample months have valid start, due and receipt dates', () => {
  for (let m = 1; m <= 12; m++)
    for (const d of ['01', '28']) {
      const today = '2026-' + ('0' + m).slice(-2) + '-' + d
      const w = workspace.parse(demo(today))
      assert.ok(w.items.every((c) => c.receipts.every((r) => r.date <= today)))
    }
})
test('paid amounts and overdue balances reconcile without double counting', () => {
  assert.deepEqual(totals(items, now), {
    value: 793000,
    received: 586000,
    outstanding: 207000,
    overdue: 65000,
  })
  assert.equal(paid(c), 30000)
  assert.equal(balance(c), 45000)
})
test('due today is not overdue and full payment takes priority', () => {
  assert.equal(status(c, c.due), 'Part paid')
  assert.equal(status(c, now), 'Overdue')
  assert.equal(status({ ...c, value: 30000 }, now), 'Paid')
  assert.equal(status({ ...c, receipts: [] }, c.due), 'Pending')
})
test('rejects overpayment, invalid dates and non-integer amounts', () => {
  for (const change of [{ value: 20000 }, { value: 75000.5 }, { created: now }, { due: '2026-02-30' }])
    assert.equal(contract.safeParse({ ...c, ...change }).success, false)
})
test('chart amounts reconcile, including year and leap boundaries', () => {
  const hist = series(items, 6, now)
  assert.equal(
    hist.reduce((s, m) => s + m.booked, 0),
    totals(items, now).value,
  )
  assert.equal(
    hist.reduce((s, m) => s + m.received, 0),
    totals(items, now).received,
  )
  assert.equal(series([], 3, '2024-02-29')[0].key, '2023-12')
  assert.equal(offset('2024-02-28', 1), '2024-02-29')
})
test('past-due comparison starts today and subtracts the correct daily spending', () => {
  const r = scenario(c, 30, 45000, 30000, now)
  assert.equal(r.start, now)
  assert.equal(r.end, '2027-01-11')
  assert.equal(r.shortfall, 15000)
  assert.equal(r.after, 30000)
})
test('a future payment includes the wait to the due date', () => {
  const r = scenario({ ...c, due: offset(now, 30) }, 15, 45000, 30000, now)
  assert.equal(r.shortfall, 37500)
  assert.equal(r.extra, 22500)
})
test('the split proposal conserves money and never claims a negative gap', () => {
  for (const pct of [0, 25, 30, 90, 100])
    for (const delay of [0, 30, 120]) {
      const s = counteroffer(c, delay, 45000, 30000, pct, now)
      const baseline = scenario(c, delay, 45000, 30000, now)
      assert.equal(s.early + s.remaining, balance(c))
      assert.equal(s.after, baseline.after)
      assert.ok(s.gap >= 0 && s.saved <= s.early)
    }
  assert.equal(counteroffer(c, 30, 45000, 30000, 30, now).gap, 1500)
  assert.throws(() => counteroffer(c, 30, 45000, 30000, 101, now))
})
