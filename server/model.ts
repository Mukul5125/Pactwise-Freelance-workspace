import { training, type Topic } from './training.js'
const stop = new Set(
  'the this from a an in is have be it we for all can on our are shall to by and will of at or must your if may i my what how do does that me there when with about under who which'.split(
    ' ',
  ),
)
export function words(text: string) {
  return (text.toLowerCase().match(/[a-z0-9]+/g) ?? [])
    .filter((x) => !stop.has(x))
    .map((x) => (x.length > 4 ? x.replace(/s$/, '') : x))
}

// Multinomial naive Bayes in log space. Unknown terms contribute no evidence.
export function fit(data: Record<Topic, string[]>) {
  const vocab = new Set<string>()
  const docs = Object.values(data).flat().length
  const models = (Object.keys(data) as Topic[]).map((topic) => {
    const counts = new Map<string, number>()
    const tokens = data[topic].flatMap(words)
    for (const t of tokens) {
      vocab.add(t)
      counts.set(t, 1 + (counts.get(t) ?? 0))
    }
    return { topic, counts, n: tokens.length, prior: Math.log(data[topic].length / docs) }
  })
  return (text: string): Topic => {
    const tokens = words(text).filter((t) => vocab.has(t))
    if (!tokens.length) return 'other'
    const rank = models
      .map((m) => ({
        topic: m.topic,
        score: tokens.reduce(
          (s, t) => s + Math.log(((m.counts.get(t) ?? 0) + 0.35) / (m.n + 0.35 * vocab.size)),
          m.prior,
        ),
      }))
      .sort((a, b) => b.score - a.score)
    return rank[0].score - rank[1].score < 0.24 ? 'other' : rank[0].topic
  }
}
export const classify = fit(training)

export function split(text: string) {
  const parts = text
    .split(/\n+|(?<=[.!?;])\s+(?=[A-Z0-9])/)
    .map((x) => x.trim())
    .filter(Boolean)
  return parts
    .flatMap((p) => p.match(/[\s\S]{1,650}(?:\s|$)|[\s\S]{1,650}/g) ?? [])
    .map((quote, i) => ({ id: 'C' + (i + 1), quote: quote.trim(), topic: classify(quote) }))
}

const checks = [
  {
    name: 'Long payment window',
    pattern:
      /^(?=.*\b(?:net|pay(?:ment|able|ments)?|fees?|invoices?|balance)\b).*\b(?:net\s*|within\s+|after\s+|due\s+(?:in\s+)?)(?:4[6-9]|[5-9]\d|\d{3,})\s*(?:days?\b|$|[.,;])/i,
    ask: 'Can the client pay a deposit and settle the balance within a shorter, fixed window?',
  },
  {
    name: 'Approval controls payment',
    pattern: /(pay|invoice|fee|balance).{0,90}(approval|sole discretion)/i,
    ask: 'Who signs off, and how long can the review take before the invoice is due?',
  },
  {
    name: 'Early transfer of rights',
    pattern:
      /(copyright|ownership|intellectual property|\bip\b|all rights).{0,110}(upon (?:creation|signing|delivery)|immediate|before (?:full )?payment)/i,
    ask: 'Could rights transfer after the final payment clears? Confirm the scope of any licence before then.',
  },
  {
    name: 'Open-ended revisions',
    pattern:
      /(?:unlimited|any number of|no limit on).{0,25}(?:revision|change|edit|correction)|until (?:the )?client is satisfied/i,
    ask: 'How many rounds are included, and what will each extra round cost?',
  },
  {
    name: 'Cancellation terms',
    pattern:
      /(?:terminat|cancel).{0,100}(?:without (?:notice|payment|compensation)|at will|immediate|no notice)/i,
    ask: 'If work stops today, which completed milestones and expenses will the client cover?',
  },
  {
    name: 'Potentially uncapped liability',
    pattern:
      /(?:unlimited|uncapped|no cap on) (?:liability|indemnity)|liability (?:is |shall be )?(?:unlimited|uncapped)/i,
    ask: 'Ask a lawyer to review the scope of indemnity and whether a liability cap could be negotiated.',
  },
]
export function scan(text: string) {
  const chunks = split(text)
  return checks.flatMap(({ name, pattern, ask }) => {
    const match = chunks.find(
      (c) =>
        pattern.test(c.quote) &&
        !/\b(?:not|never|no)\s+(?:unlimited|uncapped|transfer|terminate|cancel|assign)/i.test(c.quote),
    )
    return match ? [{ ...match, name, ask }] : []
  })
}
