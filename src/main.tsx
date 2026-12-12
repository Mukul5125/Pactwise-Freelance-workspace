import { createRoot } from 'react-dom/client'
import { useEffect, useState } from 'react'
import {
  LayoutDashboard,
  FileText,
  Wallet,
  ChartSpline,
  MessagesSquare,
  LibraryBig,
  Settings,
  PanelLeft,
  Search,
  Bell,
  ChevronRight,
  Plus,
  Info,
  CalendarDays,
  Download,
  Check,
  Database,
  Menu,
  ShieldCheck,
} from 'lucide-react'
import { demo } from './demo'
import type { Review } from './dialogs'
import {
  workspace,
  day,
  date,
  balance,
  paid,
  status,
  rupee,
  offset,
  totals,
  type Contract,
  type Workspace,
} from './core'
import { Metrics, Chart, Brief, Table, Modal, Logo, Empty, Select } from './ui'
import { Editor, Detail, download } from './dialogs'
import { Advisor, Simulator, Library } from './pages'
import './style.css'

const nav = [
  ['Overview', LayoutDashboard],
  ['Contracts', FileText],
  ['Payments', Wallet],
  ['Cash simulator', ChartSpline],
  ['Ask advisor', MessagesSquare],
  ['Source library', LibraryBig],
] as const
const pages = nav.map((x) => x[0])
type Page = (typeof pages)[number]
const descriptions = [
  '',
  'Manage agreements and check clauses that need a closer look.',
  'Track receipts, due dates and unpaid balances.',
  'See how a delayed payment changes your cash balance.',
  'Get answers with references to your contract and Indian law.',
  'Check the material used in guided answers.',
]
const filters = [
  'All statuses',
  'Overdue',
  'Pending',
  'Part paid',
  'Paid',
  'Outstanding',
  'With receipts',
]
const key = 'pactwise-v1'
function read() {
  try {
    const raw = localStorage.getItem(key)
    if (raw) return workspace.parse(JSON.parse(raw))
  } catch {
    return null
  }
  return demo()
}
const initial = read()
let writable = !!initial
const match = (c: Contract, q: string) =>
  (c.client + ' ' + c.title).toLowerCase().includes(q.trim().toLowerCase())
function App() {
  const [data, setData] = useState<Workspace>(initial ?? demo())
  const [page, setPage] = useState<Page>('Overview'),
    [compact, collapse] = useState(false),
    [mobile, showNav] = useState(false)
  const [modal, setModal] = useState(''),
    [id, pick] = useState(''),
    [filter, setFilter] = useState(filters[0]),
    [q, setQ] = useState('')
  const [problem, setProblem] = useState(
    initial ? '' : 'Could not read saved data. Changes are temporary until you reset this workspace.',
  )
  const [confirm, setConfirm] = useState(''),
    [toast, notify] = useState('')
  const [review, setReview] = useState<Review>()
  const items = data.items
  const c = items.find((x) => x.id === id) ?? items[0]
  const open = items.filter((x) => balance(x) > 0)
  const alerts = open.filter((x) => x.due <= offset(day(), 7)).sort((a, b) => a.due.localeCompare(b.due))
  const [search, setSearch] = useState('')
  function change(next: Workspace) {
    if (next.items.length > 150) {
      notify('This browser workspace holds 150 contracts.')
      return
    }
    setData(next)
    try {
      if (writable || confirm) {
        localStorage.setItem(key, JSON.stringify(next))
        writable = true
        setProblem('')
      } else if (!initial) setProblem('Storage could not be opened. Changes are temporary.')
    } catch {
      setProblem('Storage is unavailable or full. Changes will be lost when you leave this page.')
    }
  }
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (
        !document.querySelector('dialog[open]') &&
        (e.metaKey || e.ctrlKey) &&
        e.key.toLowerCase() === 'k'
      ) {
        e.preventDefault()
        setSearch('')
        setModal('search')
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])
  useEffect(() => {
    if (toast) {
      const h = setTimeout(() => notify(''), 3200)
      return () => clearTimeout(h)
    }
  }, [toast])
  function close() {
    setModal('')
    setConfirm('')
  }
  function go(next: Page, record?: Contract, statusFilter = filters[0]) {
    close()
    showNav(false)
    setPage(next)
    pick(record?.id ?? '')
    setFilter(statusFilter)
    setQ('')
    window.scrollTo(0, 0)
  }
  function detail(item: Contract, payment = false) {
    pick(item.id)
    setModal(payment ? 'payment' : 'detail')
  }
  function settings() {
    setConfirm('')
    setModal('settings')
    showNav(false)
  }
  function save(item: Contract, result?: Review) {
    if (result) setReview(result)
    const exists = items.some((x) => x.id === item.id)
    if (!exists && items.length >= 150) {
      notify('Workspace limit reached. Remove a contract first.')
      return
    }
    change({
      ...data,
      items: exists ? items.map((x) => (x.id === item.id ? item : x)) : [item, ...items],
    })
    if (!exists) {
      setFilter(filters[0])
      setQ('')
    }
    if (modal === 'add' || modal === 'edit') detail(item)
  }
  function reset(what: string) {
    if (what !== confirm) {
      setConfirm(what)
      return
    }
    change(what === 'demo' ? demo() : { name: data.name, demo: false, items: [] })
    go('Overview')
  }
  const list = items.filter(
    (x) =>
      match(x, q) &&
      (filter === filters[0] ||
        status(x) === filter ||
        (filter === 'Outstanding' && balance(x) > 0) ||
        (filter === 'With receipts' && paid(x) > 0)),
  )
  function exportCSV() {
    const cell = (s: string | number) =>
      '"' +
      String(s)
        .replace(/^[\s]*[=+@-]/, (m) => "'" + m)
        .replaceAll('"', '""') +
      '"'
    const lines = [
      ['Client', 'Project', 'Start', 'Due', 'Value INR', 'Received INR', 'Outstanding INR', 'Status'],
      ...list.map((x) => [x.client, x.title, x.created, x.due, x.value, paid(x), balance(x), status(x)]),
    ]
    download(
      lines.map((row) => row.map(cell).join(',')).join('\r\n'),
      'Pactwise-payments.csv',
      'text/csv;charset=utf-8',
    )
  }
  const add = () => setModal('add')
  function navButtons(start: number, end: number) {
    return nav.slice(start, end).map(([name, Icon]) => (
      <button
        key={name}
        title={name}
        className={'navitem ' + (page === name ? 'active' : '')}
        onClick={() => go(name)}
        aria-current={page === name ? 'page' : undefined}
      >
        <Icon size={19} />
        <span>{name}</span>
      </button>
    ))
  }
  return (
    <div className={'app ' + (compact ? 'compact ' : '') + (mobile ? 'mobileopen' : '')}>
      {mobile && (
        <button className="scrim" onClick={() => showNav(false)} aria-label="Close navigation" />
      )}
      <aside className="side">
        <button className="brand" onClick={() => go('Overview')} aria-label="Pactwise overview">
          <img src="/mark.svg" alt="" />
          <span>Pactwise</span>
        </button>
        <nav>
          <small>Workspace</small>
          {navButtons(0, 4)}
          <small>Resources</small>
          {navButtons(4, 6)}
        </nav>
        <div className="sidebottom">
          <div className="demo">
            <div className="row">
              <Database size={16} />
              <b>{data.demo ? 'Demo workspace' : 'Local workspace'}</b>
            </div>
            <p>
              {data.demo
                ? 'Explore with sample contracts and payments.'
                : 'Your records stay in this browser.'}
            </p>
            <button className="link" onClick={settings}>
              {data.demo ? 'Manage demo' : 'Manage data'}
            </button>
          </div>
          <button className="navitem" title="Settings" onClick={settings}>
            <Settings size={19} />
            <span>Settings</span>
          </button>
        </div>
      </aside>
      <div className="main">
        <header>
          <div className="row crumb">
            <button
              className="icon desktop"
              onClick={() => collapse(!compact)}
              aria-label="Toggle sidebar"
            >
              <PanelLeft size={19} />
            </button>
            <button className="icon phone" onClick={() => showNav(true)} aria-label="Open navigation">
              <Menu />
            </button>
            <span>Workspace</span>
            <ChevronRight size={15} />
            <b>{page}</b>
          </div>
          <div className="row toolbar">
            <button
              className="search"
              aria-label="Search contracts"
              onClick={() => {
                setSearch('')
                setModal('search')
              }}
            >
              <Search size={17} />
              <span>Search contracts</span>
              <kbd>Ctrl K</kbd>
            </button>
            <button
              className="icon bell"
              onClick={() => setModal('alerts')}
              aria-label="Payment reminders"
            >
              <Bell size={20} />
              {!!alerts.length && <i />}
            </button>
            <button className="avatar" aria-label="Profile settings" onClick={settings}>
              {data.name
                .split(/\s+/)
                .slice(0, 2)
                .map((x) => x[0])
                .join('')
                .toUpperCase()}
            </button>
          </div>
        </header>
        <main>
          {problem && <p role="alert">{problem}</p>}
          <div className="pagehead between">
            <div>
              <h1>{page === 'Overview' ? 'Welcome back, ' + data.name.split(' ')[0] : page}</h1>
              {page === 'Overview' ? (
                <p>
                  <CalendarDays size={15} />
                  {new Date().toLocaleDateString('en-GB', {
                    weekday: 'long',
                    day: 'numeric',
                    month: 'long',
                    year: 'numeric',
                    timeZone: 'Asia/Kolkata',
                  })}
                </p>
              ) : (
                <p>{descriptions[pages.indexOf(page)]}</p>
              )}
            </div>
            {['Overview', 'Contracts', 'Payments'].includes(page) && (
              <button className="primary" onClick={add}>
                <Plus size={18} />
                Add contract
              </button>
            )}
          </div>
          {page === 'Source library' ? (
            <Library />
          ) : !items.length ? (
            <Empty action={add} />
          ) : page === 'Overview' ? (
            <>
              <Metrics
                items={items}
                open={(i) =>
                  go(
                    i ? 'Payments' : 'Contracts',
                    undefined,
                    [filters[0], 'With receipts', 'Outstanding', 'Overdue'][i],
                  )
                }
              />
              <div className="middle">
                <Chart items={items} />
                <Brief
                  items={items}
                  open={(x) => detail(x)}
                  ask={() => go('Ask advisor')}
                  late={() => go('Payments', undefined, totals(items).overdue ? 'Overdue' : filters[0])}
                />
              </div>
              <Table items={items} open={(x) => detail(x)} all={() => go('Contracts')} />
            </>
          ) : page === 'Ask advisor' ? (
            <Advisor key={c.id} current={c} items={items} pick={pick} />
          ) : page === 'Cash simulator' ? (
            open.length ? (
              <Simulator items={open} current={open.find((x) => x.id === id) ?? open[0]} pick={pick} />
            ) : (
              <div className="empty">
                <Check />
                <h3>All balances are settled</h3>
                <p>Add an unpaid contract to model a delay.</p>
              </div>
            )
          ) : (
            <>
              <div className="between filters wrap">
                <div className="row">
                  <div className="find">
                    <Search size={17} />
                    <input
                      aria-label="Filter contracts"
                      type="search"
                      placeholder="Client or project"
                      value={q}
                      onChange={(e) => setQ(e.target.value)}
                    />
                  </div>
                  <Select label="Payment status" value={filter} onChange={setFilter}>
                    {filters.map((t) => (
                      <option key={t}>{t}</option>
                    ))}
                  </Select>
                </div>
                <button className="outline" onClick={exportCSV} disabled={!list.length}>
                  <Download size={16} />
                  Export CSV
                </button>
              </div>
              {page === 'Payments' && (
                <div className="summary card">
                  <div>
                    Received<b>{rupee(totals(list).received)}</b>
                  </div>
                  <div>
                    Outstanding<b>{rupee(totals(list).outstanding)}</b>
                  </div>
                  <div>
                    Overdue<b>{rupee(totals(list).overdue)}</b>
                  </div>
                </div>
              )}
              <Table
                items={list}
                open={(x) => detail(x, page === 'Payments')}
                pay={page === 'Payments'}
              />
            </>
          )}
          {page !== 'Source library' && (
            <footer>
              <ShieldCheck size={15} /> {data.demo ? 'Sample workspace · ' : ''}For educational use only.
              Verify important decisions with a professional.
            </footer>
          )}
        </main>
      </div>
      {(modal === 'add' || modal === 'edit') && (
        <Editor original={modal === 'edit' ? c : undefined} save={save} close={close} />
      )}
      {['payment', 'detail'].includes(modal) && c && (
        <Detail
          c={c}
          review={review?.id === c.id && review.text === c.text ? review : undefined}
          payment={modal === 'payment'}
          save={save}
          remove={() => {
            change({ ...data, items: items.filter((x) => x.id !== c.id) })
            close()
            pick('')
          }}
          edit={() => setModal('edit')}
          ask={() => go('Ask advisor', c)}
          simulate={() => go('Cash simulator', c)}
          close={close}
        />
      )}
      {modal === 'settings' && (
        <Modal title="Workspace settings" close={close}>
          <div className="stack">
            <form
              className="stack"
              onSubmit={(e) => {
                e.preventDefault()
                const name = String(new FormData(e.currentTarget).get('name')).trim()
                if (name) {
                  change({ ...data, name })
                  close()
                }
              }}
            >
              <label>
                Display name
                <input required maxLength={60} pattern=".*\S.*" defaultValue={data.name} name="name" />
              </label>
              <button className="primary">Save name</button>
            </form>
            <h3>Workspace data</h3>
            <p className="sub">
              {data.demo ? 'This workspace includes fictional examples. ' : ''}Records are stored
              unencrypted in this browser. Clearing browser storage removes them. Use redacted data on a
              trusted device.
            </p>
            <div className="note">
              <Info size={17} /> Both options below replace all current entries, including any contracts
              you added.
            </div>
            {['clear', 'demo'].map((t) => (
              <button
                key={t}
                className={confirm === t ? 'danger outline' : 'outline'}
                onClick={() => reset(t)}
              >
                {confirm === t
                  ? 'Confirm and replace all records'
                  : t === 'demo'
                    ? 'Restore demo data'
                    : 'Start empty workspace'}
              </button>
            ))}
          </div>
        </Modal>
      )}
      {['alerts', 'search'].includes(modal) && (
        <Modal title={modal === 'search' ? 'Search contracts' : 'Payment reminders'} close={close}>
          <div className="stack">
            {modal === 'search' ? (
              <input
                type="search"
                autoFocus
                placeholder="Search by client or project"
                aria-label="Client or project"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            ) : (
              <p className="sub">Overdue and due in the next 7 days</p>
            )}
            {(modal === 'search' ? items.filter((x) => match(x, search)) : alerts).map((x) => (
              <button
                key={x.id}
                className="between result"
                onClick={() => detail(x, modal === 'alerts')}
              >
                <span className="client">
                  <Logo c={x} />
                  <span>
                    <b>{x.client}</b>
                    <small>{modal === 'search' ? x.title : date(x.due) + ' · ' + status(x)}</small>
                  </span>
                </span>
                <b>{rupee(balance(x))}</b>
              </button>
            ))}
            {!(modal === 'search' ? items.some((x) => match(x, search)) : alerts.length) && (
              <small>{modal === 'search' ? 'No matching contracts.' : 'No reminders for now.'}</small>
            )}
          </div>
        </Modal>
      )}
      {toast && !modal && (
        <div className="toast" role="status">
          {toast}
        </div>
      )}
    </div>
  )
}
createRoot(document.getElementById('root')!).render(<App />)
