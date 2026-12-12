import { build } from 'esbuild'
import assert from 'node:assert/strict'

const { outputFiles } = await build({
  entryPoints: ['api/advisor.ts'],
  platform: 'node',
  target: 'node22',
  format: 'esm',
  bundle: true,
  write: false,
})
const code = Buffer.from(outputFiles[0].contents).toString('base64')
const { default: api } = await import('data:text/javascript;base64,' + code)
const body = {
  action: 'ask',
  question: 'How much money is still unpaid?',
  contract: {
    id: 'example',
    title: 'Design',
    client: 'Example',
    text: 'The invoice is payable in 30 days after delivery.',
    value: 75000,
    created: '2025-01-10',
    due: '2025-02-10',
    receipts: [{ id: 'one', amount: 30000, date: '2025-01-15' }],
  },
}
const request = new Request('https://example.test/api/advisor', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(body),
})
const res = await api.fetch(request)
assert.equal(res.status, 200)
const response = await res.json()
assert.equal(response.mode, 'Guided')
assert.match(response.answer, /₹45,000/)
assert.ok(response.evidence.some((entry) => entry.id === 'F1'))
console.log('Bundled Node function passed the payment and citation smoke test.')
