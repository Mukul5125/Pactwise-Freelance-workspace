import { test } from 'node:test'
import assert from 'node:assert/strict'
import api from '../api/advisor.js'
import { demo } from '../src/demo.js'
import { answer } from '../server/retrieve.js'
import { scan, classify, split } from '../server/model.js'
import { offset, day } from '../src/core.js'

const [c, simple] = demo().items
const post = (data: unknown, auth = '') =>
  api.fetch(
    new Request('https://example.test/api/advisor', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: auth },
      body: JSON.stringify(data),
    }),
  )
test('trained categories cover the example and abstain on unseen words', () => {
  assert.deepEqual(
    split(c.text).map((x) => x.topic),
    ['payment', 'ownership', 'scope', 'cancellation', 'liability'],
  )
  assert.equal(classify('xyzzy qrstuv'), 'other')
})
test('flags are tied to exact passages, with basic negation handling', () => {
  assert.equal(scan(c.text).length, 6)
  assert.ok(scan(c.text).every((x) => c.text.includes(x.quote)))
  assert.deepEqual(scan(simple.text), [])
  assert.deepEqual(scan('The client may not terminate without notice.'), [])
})
test('guided answers cite only the selected contract and returned sources', () => {
  for (const [q, expected] of [
    ['Who owns this?', 'C2'],
    ['How many revisions?', 'C3'],
    ['Can they terminate?', 'C4'],
    ['Any liability?', 'C5'],
    ['Does the MSME rule apply?', 'L2'],
    ['How much is unpaid?', 'F1'],
  ]) {
    const a = answer(c, q)
    assert.ok(a.answer.includes('[' + expected + ']'), q)
    for (const m of a.answer.matchAll(/\[([CLF]\d+)\]/g))
      assert.ok(a.evidence.some((x) => x.id === m[1]))
    assert.ok(a.evidence.filter((x) => x.id.startsWith('C')).every((x) => c.text.includes(x.quote)))
  }
  assert.match(answer(simple, 'How many revisions are included?').answer, /Two rounds/)
})
test('missing and out-of-domain evidence is disclosed', () => {
  assert.equal(answer(c, 'What is the weather?').evidence.length, 0)
  const reply = answer({ ...c, text: 'All meetings are online.' }, 'Who owns the copyright?')
  assert.match(reply.answer, /couldn’t find/)
  assert.ok(!reply.evidence.some((x) => x.id.startsWith('C')))
})
test('review endpoint reports passages and disables caching', async () => {
  const r = await post({ action: 'review', contract: c })
  assert.equal(r.status, 200)
  assert.equal(r.headers.get('cache-control'), 'no-store')
  assert.equal((await r.json()).flags.length, 6)
})
test('rejects bad dates, oversize text, missing questions and future receipts', async () => {
  for (const body of [
    {},
    { action: 'ask', contract: c },
    { action: 'review', contract: { ...c, due: 'never' } },
    { action: 'review', contract: { ...c, text: 'a'.repeat(30001) } },
    {
      action: 'review',
      contract: { ...c, receipts: [{ amount: 1, id: 'test', date: offset(day(), 1) }] },
    },
  ]) {
    assert.equal((await post(body)).status, 400)
  }
})
test('the provider is opt-in and a forged citation falls back to the guided answer', async () => {
  process.env.OPENAI_API_KEY = 'test-only'
  process.env.ADVISOR_ACCESS_CODE = 'unit-test'
  const original = globalThis.fetch
  let count = 0
  globalThis.fetch = async (_url, options) => {
    count++
    assert.ok(!String(options?.body).includes(c.client))
    return Response.json({
      status: 'completed',
      output: [
        {
          type: 'message',
          content: [{ type: 'output_text', text: count === 1 ? 'Claim [L999]' : 'See the clause [C2]' }],
        },
      ],
    })
  }
  try {
    const body = { action: 'ask', contract: c, question: 'Who owns the copyright?' }
    assert.equal((await (await post(body)).json()).mode, 'Guided')
    assert.equal((await post({ ...body, useAI: true })).status, 403)
    assert.equal(count, 0)
    const ask = async () => (await post({ ...body, useAI: true }, 'Bearer unit-test')).json()
    assert.equal((await ask()).mode, 'Guided fallback')
    assert.equal((await ask()).mode, 'AI assisted')
  } finally {
    globalThis.fetch = original
    delete process.env.OPENAI_API_KEY
    delete process.env.ADVISOR_ACCESS_CODE
  }
})
test('does not treat long cancellation notice or a copyright transfer as an invoice term', () => {
  assert.equal(scan('Either party shall give notice within 60 days of cancellation.').length, 0)
  const a = answer(
    { ...c, text: 'Copyright in final deliverables transfers after full payment.' },
    'When is the invoice due?',
  )
  assert.match(a.answer, /couldn’t find/)
})
