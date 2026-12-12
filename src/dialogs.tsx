import { useState, type FormEvent } from 'react'
import {
  Download,
  Upload,
  Trash2,
  Pencil,
  MessageSquareText,
  Check,
  FileText,
  Plus,
  ShieldAlert,
  ChartNoAxesCombined,
} from 'lucide-react'
import { contract, rupee, day, offset, date, paid, balance, type Contract } from './core'
import { scan, split } from '../server/model'
import { Modal, Logo, Status } from './ui'
import { example } from './demo'

export function download(content: string, name: string, type = 'text/plain') {
  const url = URL.createObjectURL(new Blob([content], { type }))
  const a = document.createElement('a')
  a.href = url
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 3000)
}
async function extract(file: File) {
  if (file.size > 8 * 1024 * 1024) throw Error('Choose a file under 8 MB.')
  if (file.name.toLowerCase().endsWith('.txt')) return file.text()
  if (!file.name.toLowerCase().endsWith('.pdf')) throw Error('Choose a PDF or plain text file.')
  const pdf = await import('pdfjs-dist')
  const worker = await import('pdfjs-dist/build/pdf.worker.min.mjs?url')
  pdf.GlobalWorkerOptions.workerSrc = worker.default
  const task = pdf.getDocument({ data: await file.arrayBuffer(), isEvalSupported: false })
  try {
    const doc = await task.promise
    if (doc.numPages > 35) throw Error('Please choose up to 35 pages.')
    const lines: string[] = []
    for (let i = 1; i <= doc.numPages; i++) {
      const page = await doc.getPage(i)
      const text = await page.getTextContent()
      lines.push(
        text.items
          .map((x) => ('str' in x ? x.str : ''))
          .join(' ')
          .replace(/\s+/g, ' '),
      )
    }
    return lines.join('\n')
  } finally {
    await task.destroy()
  }
}
export async function request(payload: object, code?: string) {
  const res = await fetch('/api/advisor', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(code ? { Authorization: 'Bearer ' + code } : {}),
    },
    body: JSON.stringify(payload),
    signal: AbortSignal.timeout(22000),
  })
  const json = await res.json().catch(() => null)
  if (!res.ok || !json) throw Error(json?.error || 'The advisor is unavailable. Please try again.')
  return json
}
export type Review = {
  id: string
  text: string
  flags: ReturnType<typeof scan>
  passages: ReturnType<typeof split>
}
export function Editor({
  original,
  save,
  close,
}: {
  original?: Contract
  save: (c: Contract, r: Review) => void
  close: () => void
}) {
  const [text, setText] = useState(original?.text ?? ''),
    [error, setError] = useState(''),
    [busy, setBusy] = useState('')
  const [min, setMin] = useState(original?.created ?? day())
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const f = new FormData(e.currentTarget)
    const parsed = contract.safeParse({
      ...original,
      id: original?.id ?? crypto.randomUUID(),
      client: f.get('client'),
      title: f.get('title'),
      text,
      value: Number(f.get('value')),
      created: f.get('created'),
      due: f.get('due'),
      receipts: original?.receipts ?? [],
    })
    if (!parsed.success) {
      setError(
        'Check dates, amounts and text. The start must precede or match all receipts and the due date.',
      )
      return
    }
    setBusy('Reviewing…')
    setError('')
    try {
      const result = await request({ action: 'review', contract: parsed.data })
      save(parsed.data, { ...result, id: parsed.data.id, text: parsed.data.text })
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setBusy('')
    }
  }
  async function upload(file: File) {
    setError('')
    setBusy('Reading document…')
    try {
      const content = (await extract(file)).trim()
      if (content.length < 15)
        throw Error('No readable text. Paste a typed excerpt or use a text-based PDF.')
      if (content.length > 30000) throw Error('Please paste an excerpt of up to 30,000 characters.')
      setText(content)
    } catch (e) {
      setError('Could not import. ' + (e as Error).message)
    } finally {
      setBusy('')
    }
  }
  return (
    <Modal title={original ? 'Edit contract' : 'Add contract'} close={close} wide>
      <form onSubmit={submit} className="stack">
        <div className="fields">
          <label>
            Client name
            <input
              name="client"
              required
              maxLength={75}
              placeholder="e.g. Paper Studio"
              defaultValue={original?.client}
            />
          </label>
          <label>
            Project
            <input
              name="title"
              required
              maxLength={100}
              placeholder="e.g. Website redesign"
              defaultValue={original?.title}
            />
          </label>
        </div>
        <div className="fields three">
          <label>
            Contract value (₹)
            <input
              name="value"
              required
              type="number"
              min={original ? Math.max(1, paid(original)) : 1}
              max={999999999}
              placeholder="50000"
              defaultValue={original?.value}
            />
          </label>
          <label>
            Start date
            <input
              name="created"
              type="date"
              required
              min="1900-01-01"
              max={day()}
              defaultValue={min}
              onChange={(e) => setMin(e.target.value)}
            />
          </label>
          <label>
            Payment due
            <input
              name="due"
              type="date"
              required
              min={min}
              max="2100-12-31"
              defaultValue={original?.due ?? offset(day(), 30)}
            />
          </label>
        </div>
        <div>
          <div className="between">
            <label htmlFor="terms">Contract text</label>
            <div className="row">
              {!text && (
                <button type="button" className="link" onClick={() => setText(example)}>
                  Try example
                </button>
              )}
              <label className="link upload">
                <Upload size={15} />
                Import PDF or TXT
                <input
                  type="file"
                  accept=".pdf,.txt"
                  disabled={!!busy}
                  onChange={(e) => {
                    const f = e.target.files?.[0]
                    if (f) upload(f)
                    e.target.value = ''
                  }}
                />
              </label>
            </div>
          </div>
          <textarea
            id="terms"
            rows={7}
            minLength={15}
            maxLength={30000}
            required
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Paste the clauses you want to review. Remove personal or confidential details first."
          />
          <small>
            {text.length.toLocaleString()} / 30,000 characters · Check imported text against the
            original.
          </small>
        </div>
        <p className="note">
          Files are read in your browser. Saving sends the extracted text and payment details to this app
          for review. Records stay in this browser’s local storage. Use redacted examples.
        </p>
        {error && <p role="alert">{error}</p>}
        <div className="actions">
          <button type="button" className="outline" onClick={close}>
            Cancel
          </button>
          <button className="primary" disabled={!!busy}>
            {busy || 'Save & review'}
          </button>
        </div>
      </form>
    </Modal>
  )
}
type Props = {
  c: Contract
  review?: Review
  save: (c: Contract) => void
  remove: () => void
  edit: () => void
  ask: () => void
  simulate: () => void
  close: () => void
  payment: boolean
}
export function Detail({ c, review, save, remove, edit, ask, simulate, close, payment }: Props) {
  const [tab, setTab] = useState(payment ? 'Payments' : 'Review')
  const [confirm, setConfirm] = useState('')
  const [error, setError] = useState('')
  const amount = balance(c),
    flags = review?.flags ?? scan(c.text),
    chunks = review?.passages ?? split(c.text)
  function add(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const f = new FormData(e.currentTarget)
    const result = contract.safeParse({
      ...c,
      receipts: [
        ...c.receipts,
        { id: crypto.randomUUID(), amount: Number(f.get('amount')), date: f.get('date') },
      ],
    })
    if (!result.success) {
      setError('Check the receipt amount and date. Up to 100 receipts are supported.')
      return
    }
    setError('')
    save(result.data)
    e.currentTarget.reset()
  }
  function report() {
    download(
      [
        c.client + ' — ' + c.title,
        'Contract review • ' + date(day()),
        '',
        'Contract value ' + rupee(c.value),
        'Received ' + rupee(paid(c)),
        'Open balance ' + rupee(amount) + ' • Due ' + date(c.due),
        ...c.receipts.map((r) => date(r.date) + ' • Received ' + rupee(r.amount)),
        '',
        'Review prompts',
        ...(flags.length
          ? flags.map((f) => f.name + ' [' + f.id + ']\n“' + f.quote + '”\n' + f.ask + '\n')
          : ['No listed patterns found. Other risks may exist.']),
        'Model topics and passages',
        ...chunks.map((x) => x.id + ' · ' + x.topic + ' — ' + x.quote),
        '',
        'Educational review only. Verify terms with a qualified professional.',
      ].join('\n'),
      'Pactwise-review.txt',
    )
  }
  return (
    <Modal title="Contract details" close={close} wide>
      <div className="stack">
        <div className="between">
          <div className="client">
            <Logo c={c} />
            <span>
              <b>{c.client}</b>
              <small>{c.title}</small>
            </span>
          </div>
          <Status c={c} />
        </div>
        <div className="summary">
          <div>
            Contract value<b>{rupee(c.value)}</b>
          </div>
          <div>
            Received<b>{rupee(paid(c))}</b>
          </div>
          <div>
            Outstanding<b>{rupee(amount)}</b>
          </div>
        </div>
        <div className="between">
          <span className="micro">Due {date(c.due)}</span>
          <button className="link" onClick={edit}>
            <Pencil size={15} /> Edit contract
          </button>
        </div>
        <div className="tabs">
          {['Review', 'Payments', 'Clauses'].map((t) => (
            <button
              key={t}
              onClick={() => {
                setTab(t)
                setConfirm('')
              }}
              className={tab === t ? 'chosen' : ''}
            >
              {t}
            </button>
          ))}
        </div>
        {tab === 'Review' && (
          <>
            <div className="between wrap">
              <h3>
                {flags.length} review point{flags.length === 1 ? '' : 's'}
              </h3>
              <button className="link" onClick={report}>
                <Download size={15} /> Download review
              </button>
            </div>
            <small>
              Pattern checks can miss context. The balance reflects unpaid fees. It cannot establish
              legal damages.
            </small>
            {!flags.length && (
              <div className="note">
                No listed patterns found. Check for missing terms, exceptions and addenda before relying
                on this agreement.
              </div>
            )}
            {flags.map((f) => (
              <div key={f.name} className="finding">
                <h4>
                  <ShieldAlert size={17} />
                  {f.name} <small>{f.id}</small>
                </h4>
                <blockquote>{f.quote}</blockquote>
                <p>{f.ask}</p>
              </div>
            ))}
          </>
        )}
        {tab === 'Clauses' && (
          <>
            <p className="sub">
              The trained model assigns one topic to each passage. Read the wording before relying on the
              label.
            </p>
            {chunks.map((x) => (
              <div key={x.id} className="finding">
                <b>
                  {x.id} · {x.topic}
                </b>
                <p>{x.quote}</p>
              </div>
            ))}
          </>
        )}
        {tab === 'Payments' && (
          <>
            {amount > 0 ? (
              <form onSubmit={add} className="stack">
                <div className="fields">
                  <label>
                    Payment received (₹)
                    <input
                      key={amount}
                      name="amount"
                      required
                      type="number"
                      min="1"
                      max={amount}
                      defaultValue={amount}
                    />
                  </label>
                  <label>
                    Received on
                    <input
                      name="date"
                      required
                      type="date"
                      min={c.created}
                      max={day()}
                      defaultValue={day()}
                    />
                  </label>
                </div>
                <button className="primary">
                  <Plus size={17} />
                  Record payment
                </button>
                {error && <p role="alert">{error}</p>}
              </form>
            ) : (
              <p className="success">
                <Check size={18} />
                Paid in full
              </p>
            )}
            <h3>Payment history</h3>
            {!c.receipts.length && <small>No payments recorded yet.</small>}
            {c.receipts.map((r) => (
              <div key={r.id} className="between">
                <span>{date(r.date)}</span>
                <b>{rupee(r.amount)}</b>
                <button
                  className="danger"
                  onClick={() => {
                    if (confirm === r.id) {
                      save({ ...c, receipts: c.receipts.filter((x) => x.id !== r.id) })
                      setConfirm('')
                    } else setConfirm(r.id)
                  }}
                >
                  {confirm === r.id ? 'Confirm removal' : 'Remove'}
                </button>
              </div>
            ))}
          </>
        )}
        <div className="actions wrap">
          <button
            className="danger"
            onClick={() => (confirm === 'delete' ? remove() : setConfirm('delete'))}
          >
            <Trash2 size={15} />
            {confirm === 'delete' ? 'Confirm delete' : 'Delete'}
          </button>
          {!!amount && (
            <button className="outline" onClick={simulate}>
              <ChartNoAxesCombined size={16} />
              Test delay
            </button>
          )}
          <button className="primary" onClick={ask}>
            <MessageSquareText size={16} />
            Ask advisor
          </button>
        </div>
      </div>
    </Modal>
  )
}
