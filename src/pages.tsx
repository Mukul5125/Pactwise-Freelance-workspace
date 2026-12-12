import { useEffect, useState, type FormEvent } from 'react'
import {
  BookOpen,
  Sparkles,
  Send,
  SlidersHorizontal,
  Scale,
  Info,
  CalendarClock,
  Download,
  Landmark,
} from 'lucide-react'
import { type Contract, scenario, day, date, rupee, balance, counteroffer } from './core'
import { split } from '../server/model'
import { sources } from '../server/sources'
import type { Answer } from '../server/retrieve'
import { Select } from './ui'
import { request, download } from './dialogs'

type PageProps = { items: Contract[]; current: Contract; pick: (v: string) => void }
function Picker({ items, current, pick }: PageProps) {
  return (
    <label>
      Contract
      <Select value={current.id} label="Contract" onChange={pick}>
        {items.map((c) => (
          <option key={c.id} value={c.id}>
            {c.client} · {c.title}
          </option>
        ))}
      </Select>
    </label>
  )
}
const prompts = [
  'What should I review before signing?',
  'How much is still unpaid?',
  'Who owns the final work?',
  'Can the client cancel without notice?',
  'How many revisions are included?',
  'What does the MSME 45-day rule cover?',
]
export function Advisor(props: PageProps) {
  const [q, setQ] = useState(''),
    [last, setLast] = useState(''),
    [result, setResult] = useState<Answer>(),
    [busy, setBusy] = useState(false),
    [error, setError] = useState('')
  const [enabled, setEnabled] = useState(false),
    [ai, setAi] = useState(false),
    [code, setCode] = useState('')
  useEffect(() => {
    fetch('/api/advisor')
      .then((r) => r.json())
      .then((j) => setEnabled(j.ai))
      .catch(() => {})
  }, [])
  async function ask(question: string) {
    if (busy || question.trim().length < 2) return
    setBusy(true)
    setError('')
    setLast(question)
    setResult(undefined)
    setQ('')
    try {
      setResult(
        await request(
          { action: 'ask', question, contract: props.current, useAI: ai },
          ai ? code : undefined,
        ),
      )
    } catch (e) {
      setError((e as Error).message)
      setQ(question)
    } finally {
      setBusy(false)
    }
  }
  function submit(e: FormEvent) {
    e.preventDefault()
    ask(q)
  }
  function save() {
    if (!result) return
    download(
      [
        props.current.client + ' · ' + props.current.title,
        date(day()),
        last,
        result.answer,
        ...result.evidence.map(
          (x) => '[' + x.id + '] ' + (x.label ?? x.topic) + '\n' + x.quote + '\n' + (x.url ?? ''),
        ),
        result.mode + ' · Educational use only. Verify with a qualified professional.',
      ].join('\n\n'),
      'Pactwise-brief.txt',
    )
  }
  return (
    <div className="columns">
      <section className="card panel stack">
        <Picker {...props} />
        {!last ? (
          <div className="welcome">
            <img src="/brief.svg" alt="" />
            <h2>What would you like to check?</h2>
            <p>Ask about a clause, or start with a review of the agreement.</p>
          </div>
        ) : (
          <>
            <div className="question">{last}</div>
            <div className="row">
              <Sparkles size={19} color="#7456de" />
              <b>Pactwise advisor</b>
              <small>{result?.mode}</small>
            </div>
            <div aria-live="polite">
              {busy ? (
                <p>Checking the contract and sources…</p>
              ) : error ? (
                <p role="alert">{error}</p>
              ) : (
                result && <p className="answer">{result.answer}</p>
              )}
            </div>
            {result && result.evidence.length > 0 && (
              <>
                <div className="between">
                  <h3>Evidence</h3>
                  <button onClick={save} className="link">
                    <Download size={15} />
                    Download brief
                  </button>
                </div>
                {result.evidence.map((e) => (
                  <details key={e.id}>
                    <summary>
                      [{e.id}] {e.label ?? 'Agreement · ' + e.topic}
                    </summary>
                    <p>{e.quote}</p>
                    {e.url && (
                      <a href={e.url} target="_blank" rel="noreferrer">
                        Read original source
                      </a>
                    )}
                  </details>
                ))}
              </>
            )}
          </>
        )}
        <form className="stack" onSubmit={submit}>
          {enabled && (
            <>
              <label className="check">
                <input type="checkbox" checked={ai} onChange={(e) => setAi(e.target.checked)} />
                Send my question and retrieved excerpts to OpenAI
              </label>
              {ai && (
                <input
                  type="password"
                  aria-label="Access code"
                  placeholder="Private advisor access code"
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  required
                />
              )}
            </>
          )}
          <div className="compose">
            <textarea
              rows={2}
              placeholder="Ask about this contract…"
              aria-label="Question"
              minLength={2}
              maxLength={450}
              required
              value={q}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault()
                  ask(q)
                }
              }}
              onChange={(e) => setQ(e.target.value)}
            />
            <button aria-label="Ask" className="primary" disabled={busy || q.trim().length < 2}>
              <Send size={18} />
            </button>
          </div>
        </form>
        <small>
          Each question uses only the selected record and a small set of Indian legal sources. Check
          every answer against the signed contract. This is educational guidance.
        </small>
      </section>
      <aside className="stack">
        <section className="card panel stack">
          <h3>Try a question</h3>
          {prompts.map((p) => (
            <button className="suggestion" key={p} disabled={busy} onClick={() => ask(p)}>
              {p}
            </button>
          ))}
        </section>
        <section className="card panel stack">
          <h3>
            <Scale size={18} />
            How answers work
          </h3>
          <p className="sub">
            A classifier labels each passage. Search ranks those passages alongside source notes. Guided
            answers use templates and quote the closest evidence.
          </p>
        </section>
      </aside>
    </div>
  )
}
export function Simulator(props: PageProps) {
  const [delay, setDelay] = useState(30),
    [spend, setSpend] = useState('45000'),
    [reserve, setReserve] = useState('30000')
  const c = props.current,
    amt = balance(c)
  const s = scenario(c, delay, Number(spend), Number(reserve))
  const [advance, setAdvance] = useState(30)
  const alternative = counteroffer(c, delay, Number(spend), Number(reserve), advance)
  const clause = split(c.text).find((x) => x.topic === 'payment')
  const rows = [
    ['Today', day(), Number(reserve)],
    ['Before expected payment', s.start, s.atStart],
    ['Before delayed payment', s.end, s.atEnd],
    ['After collecting ' + rupee(amt), s.end, s.after],
  ] as const
  function amountField(name: string, v: string, update: (v: string) => void) {
    return (
      <label>
        {name}
        <input
          type="number"
          min={0}
          max={999999999}
          required
          value={v}
          onChange={(e) => {
            if (/^\d{0,9}$/.test(e.target.value)) update(e.target.value)
          }}
          onBlur={() => {
            if (!v) update('0')
          }}
        />
      </label>
    )
  }
  return (
    <div className="columns reverse">
      <section className="card panel stack">
        <h2>
          <SlidersHorizontal size={19} />
          Scenario inputs
        </h2>
        <Picker {...props} />
        {amountField('Available cash today (₹)', reserve, setReserve)}
        {amountField('Expenses per 30 days (₹)', spend, setSpend)}
        <label>
          <span className="between">
            Payment delay <b>{delay} days</b>
          </span>
          <input
            type="range"
            min={0}
            max={120}
            value={delay}
            onChange={(e) => setDelay(+e.target.value)}
          />
        </label>
        <div className="tabs">
          {[0, 15, 30, 60, 90].map((n) => (
            <button className={delay === n ? 'chosen' : ''} key={n} onClick={() => setDelay(n)}>
              {n}d
            </button>
          ))}
        </div>
        <small>This scenario leaves your actual payment records unchanged.</small>
        {clause && (
          <div className="finding">
            <b>{clause.id} · Payment clause</b>
            <blockquote>{clause.quote}</blockquote>
            <small>Check the trigger in this clause. The simulator uses your entered due date.</small>
          </div>
        )}
      </section>
      <section className="card panel stack">
        <h2>
          <CalendarClock size={20} />
          Cash impact
        </h2>
        <div className="scenario">
          <small>Cash shortfall before collection</small>
          <strong>{rupee(s.shortfall)}</strong>
          <p>
            {s.extra > 0
              ? 'The delay adds ' + rupee(s.extra) + ' to your funding gap.'
              : 'No additional funding gap in this scenario.'}
          </p>
        </div>
        {rows.map(([name, d, val]) => (
          <div className="between timeline" key={name}>
            <span>
              {name}
              <small>{date(d)}</small>
            </span>
            <b className={val < 0 ? 'negative' : ''}>{rupee(val)}</b>
          </div>
        ))}
        <div className="proposal stack">
          <h3>Compare a split payment</h3>
          <label>
            <span className="between">
              Collect today <b>{advance}% of the balance</b>
            </span>
            <input
              type="range"
              min={0}
              max={100}
              step={5}
              value={advance}
              onChange={(e) => setAdvance(+e.target.value)}
            />
          </label>
          <div className="between">
            <span>New cash shortfall</span>
            <b>{rupee(alternative.gap)}</b>
          </div>
          <p>
            {rupee(alternative.early)} today and {rupee(alternative.remaining)} on {date(s.end)} would
            reduce the shortfall by <b>{rupee(alternative.saved)}</b>. The total fee stays the same.
          </p>
          {advance > 0 && (
            <button
              className="outline"
              onClick={() =>
                download(
                  [
                    'Payment proposal for ' + c.title,
                    '',
                    'Hello ' + c.client + ',',
                    '',
                    'Could we adjust the payment schedule for the remaining ' +
                      rupee(amt) +
                      '? I propose ' +
                      rupee(alternative.early) +
                      ' today, ' +
                      date(day()) +
                      (alternative.remaining
                        ? ', and ' + rupee(alternative.remaining) + ' on ' + date(s.end)
                        : '') +
                      '. The total project fee would stay at ' +
                      rupee(c.value) +
                      '.',
                    '',
                    'Please let me know whether this works for you so we can document any agreed change.',
                    '',
                  ].join('\n'),
                  'Pactwise-proposal.txt',
                )
              }
            >
              <Download size={16} />
              Download proposal
            </button>
          )}
        </div>
        <p className="note">
          Assumes only this balance arrives, in full, and daily spending equals monthly expenses divided
          by 30.{' '}
          {c.due < day()
            ? 'The payment is already overdue, so the comparison starts today.'
            : 'The comparison starts from the due date.'}{' '}
          No penalties, tax or borrowing costs are assumed.
        </p>
      </section>
    </div>
  )
}
export function Library() {
  return (
    <>
      <section className="card panel stack">
        <h2>
          <Landmark size={20} />
          Indian legal references
        </h2>
        <p className="sub">
          These short summaries support the advisor. Read the official text for exceptions and
          amendments. Eligibility and enforceability depend on your circumstances.
        </p>
        {sources.map((x) => (
          <article key={x.id} className="source">
            <small>
              {x.id} · {x.topic}
            </small>
            <h3>{x.label}</h3>
            <p>{x.quote}</p>
            <a href={x.url} target="_blank" rel="noreferrer">
              <BookOpen size={16} /> Open official reference
            </a>
          </article>
        ))}
      </section>
      <p className="foot">
        <Info size={15} /> Educational use only. Consult an Indian lawyer or financial professional for
        individual advice.
      </p>
    </>
  )
}
