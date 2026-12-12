import { classify, words, split, scan } from './model.js'
import { sources, type Evidence } from './sources.js'
import type { Topic } from './training.js'
import { type Contract, paid, balance, rupee, status, date } from '../src/core.js'

const hints: [Topic, RegExp, string, string][] = [
  [
    'ownership',
    /\b(owns?|ownership|copyright|ip|rights?|licen[cs]e|portfolio|intellectual property)\b/i,
    'copyright ownership rights',
    'Ask when the rights transfer and whether you can show the work in your portfolio.',
  ],
  [
    'cancellation',
    /\b(cancel\w*|terminat\w*|quit|exit|notice|stop work|end the contract)\b/i,
    'cancel terminate notice',
    'Check the notice period and ask how completed work will be valued at exit.',
  ],
  [
    'liability',
    /\b(penalt\w*|liabilit\w*|liable|damage\w*|indemni\w*|late fees?|breach)\b/i,
    'liability damages penalty',
    'Ask which events trigger a claim and whether a cap or an exception applies.',
  ],
  [
    'scope',
    /\b(scope|revision\w*|changes?|edits?|extra|rounds?|deliverables?)\b/i,
    'revisions changes scope',
    'Confirm the number of included rounds and the price for any extra work.',
  ],
  [
    'payment',
    /\b(msme\w*|mse|owes?|owed|money|advance|payment\w*|pay\w*|paid|unpaid|overdue|outstanding|due|balance|invoice\w*|deposit|cash|late|delay\w*|fee\w*|receiv\w*)\b/i,
    'payment invoice payable',
    'Check the invoice, delivery record and acceptance date before following up.',
  ],
]

// BM25 scores local evidence only. Topic hints also recall paraphrases.
function rank(docs: Evidence[], q: string, topic: Topic, original = '') {
  const exact = new Set(words(original))
  const text = docs.map((x) => words(x.quote + ' ' + (x.terms ?? '')))
  const terms = [...new Set(words(q))]
  const avg = text.reduce((n, t) => n + t.length, 0) / text.length || 1
  const idf = terms.map((t) =>
    Math.log(
      1 +
        (text.length - text.filter((w) => w.includes(t)).length + 0.5) /
          (text.filter((w) => w.includes(t)).length + 0.5),
    ),
  )
  return docs
    .map((e, i) => {
      const score = terms.reduce(
        (n, t, j) => {
          const count = text[i].filter((w) => w === t).length
          return (
            n +
            ((exact.has(t) ? 2.5 : 1) * idf[j] * count * 2.2) /
              (count + 1.2 * (0.25 + (0.75 * text[i].length) / avg))
          )
        },
        e.topic === topic ? 2 : 0,
      )
      return { e, score }
    })
    .sort((a, b) => b.score - a.score)
}

export type Answer = {
  answer: string
  evidence: Evidence[]
  mode: 'Guided' | 'AI assisted' | 'Guided fallback'
}
export function answer(c: Contract, q: string): Answer {
  const flags = scan(c.text)
  const chunks = split(c.text)
  const hint = hints.find(([, rule]) => rule.test(q))
  const topic = hint?.[0] ?? classify(q)
  const overview = /\b(review|risk\w*|red flags?|watch out|summar\w*|concerns?|negotiate)\b/i.test(q)
  const ledger: Evidence = {
    id: 'F1',
    topic: 'payment',
    label: 'Payment ledger · entered amounts',
    quote:
      rupee(c.value) +
      ' agreed less ' +
      rupee(paid(c)) +
      ' received = ' +
      rupee(balance(c)) +
      ' outstanding. Due ' +
      date(c.due) +
      ' · ' +
      status(c) +
      '.',
  }
  const guided = (answer: string, evidence: Evidence[]): Answer => ({ answer, evidence, mode: 'Guided' })
  if (overview && !hint) {
    const picked = flags.slice(0, 3)
    const cites = chunks.filter((t) => picked.some((f) => f.id === t.id))
    return guided(
      [
        ledger.quote + ' [F1]',
        picked.length
          ? flags.length + ' review point' + (flags.length === 1 ? '' : 's') + ' found. Start here.'
          : 'The pattern checks did not flag any listed terms. They can miss issues. Confirm scope, payment dates and cancellation terms with a qualified reviewer.',
        ...picked.map((f) => f.name + ' [' + f.id + '] — ' + f.ask),
      ].join('\n\n'),
      [ledger, ...cites],
    )
  }
  if (!hint || topic === 'other')
    return guided(
      'I couldn’t ground that question in the available material. Try asking about payment, revisions, cancellation, liability or ownership. For other issues, consult a qualified professional.',
      [],
    )
  const query = q + ' ' + hint[2]
  const matches = rank(chunks, query, topic, q).filter(
    (x) => x.e.topic === topic || (x.e.topic === 'other' && hint[1].test(x.e.quote)),
  )
  const best = matches[0]?.e
  const laws = rank(
    sources.filter((d) => d.topic === topic),
    query,
    topic,
  )
  const law =
    topic === 'payment'
      ? sources[/msme|\bmse\b|45.days|micro|small enterprise/i.test(q) ? 1 : 0]
      : laws[0].e
  const evidence: Evidence[] = []
  const parts = []
  if (topic === 'payment') {
    evidence.push(ledger)
    parts.push(ledger.quote + ' [F1]')
  }
  if (best) {
    evidence.push(best)
    parts.push('The closest passage says “' + best.quote + '” [' + best.id + ']')
    if (matches[1] && matches[1].score > matches[0].score * 0.55) evidence.push(matches[1].e)
  } else
    parts.push(
      'I couldn’t find an explicit clause on this point. Check the signed version and any addenda.',
    )
  evidence.push(law)
  parts.push(
    law.quote + ' [' + law.id + ']',
    flags.find((f) => f.id === best?.id && f.topic === topic)?.ask ?? hint[3],
  )
  return guided(parts.join('\n\n'), evidence)
}
