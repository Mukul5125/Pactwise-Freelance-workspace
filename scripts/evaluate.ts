import { classify } from '../server/model.js'
import { training, type Topic } from '../server/training.js'
import { answer } from '../server/retrieve.js'
import { demo } from '../src/demo.js'

// Small author-written sanity check. Do not use these examples in the fit.
const check: Record<Topic, string[]> = {
  payment: [
    'The last instalment falls due after acceptance.',
    'Invoices must be settled within a week.',
    'An advance of 25 percent is required.',
    'Wire the remainder in seven business days.',
    'Pay for each milestone before starting the next.',
  ],
  ownership: [
    'Who owns the final source files?',
    'Transfer of rights requires settlement of the invoice.',
    'The artist grants an exclusive licence.',
    'All copyright remains with the author.',
    'We can display the completed design in our portfolio.',
  ],
  cancellation: [
    'Cancellation requires a week of notice.',
    'Both parties may terminate early.',
    'If the customer withdraws the agreement ends.',
    'Termination will be effective in writing.',
    'The buyer may end this engagement.',
  ],
  scope: [
    'We include three edits at no extra cost.',
    'Requested revisions must stay within scope.',
    'Design changes require approval by email.',
    'Each new page is a separate quotation.',
    'The attached list specifies the deliverables.',
  ],
  liability: [
    'The agency is liable for indirect losses.',
    'A fixed penalty applies to late delivery.',
    'The indemnity includes third party claims.',
    'Damages cannot exceed the contract sum.',
    'The consultant bears the cost of remediation.',
  ],
  other: [
    'Customer records remain confidential.',
    'All disputes go to arbitration in Delhi.',
    'The team uses email for correspondence.',
    'The designer lives in Mumbai.',
    'Indian law governs the relationship.',
  ],
}
const labels = Object.keys(check) as Topic[]
let n = 0,
  hits = 0
const matrix = labels.map(() => labels.map(() => 0))
for (const [i, label] of labels.entries())
  for (const sentence of check[label]) {
    if (Object.values(training).flat().includes(sentence)) throw Error('Evaluation overlaps training')
    const predicted = classify(sentence)
    n++
    hits += Number(label === predicted)
    matrix[i][labels.indexOf(predicted)]++
  }
const f1 = labels.map(
  (_, i) => (2 * matrix[i][i]) / (check[labels[i]].length + matrix.reduce((s, r) => s + r[i], 0)),
)
console.log('Rows = gold. Columns = predicted. Order:', labels.join(', '))
console.log(matrix.map((row) => row.join(' ')).join('\n'))
console.log(
  'Accuracy',
  hits + '/' + n,
  '• Macro F1',
  (f1.reduce((a, b) => a + b, 0) / labels.length).toFixed(3),
)
const items = demo('2026-12-12').items
const queries: [number, string, string][] = [
  [0, 'How long until the invoice is due?', 'C1'],
  [0, 'Who owns my work?', 'C2'],
  [0, 'Can they require unlimited edits?', 'C3'],
  [0, 'Can they cancel without notice?', 'C4'],
  [0, 'What liability do I have?', 'C5'],
  [1, 'Are revisions included?', 'C2'],
  [1, 'When do rights transfer?', 'C4'],
  [1, 'Can we change the scope?', 'C3'],
  [1, 'Is liability capped?', 'C7'],
  [1, 'How long is the notice period?', 'C5'],
]
const retrieved = queries.filter(
  ([index, q, expected]) =>
    answer(items[index], q).evidence.find((e) => e.id.startsWith('C'))?.id === expected,
)
console.log('Top passage match on demo queries', retrieved.length + '/' + queries.length)
