import { BookOpen, Download, FlaskConical, LayoutGrid, MessageCircle, WifiOff } from 'lucide-react'
import { Component, lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { Dashboard } from '../learn/Dashboard'
import { findLesson } from '../learn/content'
import type { Learning } from '../learn/progress'
import type { MentorContext, MentorHistory, Topic } from '../mentor/scripts'
import { Offline } from '../offline/Offline'
import { useOffline } from '../offline/useOffline'
import type { OfflineState } from '../offline/useOffline'
import { credits, example, scenario } from '../scenario'
import { settleBusiness } from '../simulate/engine'
import type { Business } from '../simulate/engine'
import type { SimForm } from '../simulate/Simulate'
import { openProfile, readRecord } from '../storage/profile'
import type { ProfileDatabase } from '../storage/profile'
import { useDrafts, useRecord } from './state'
import { Issue } from './ui'
import { htmlPreview } from './environment'

const Learn = lazy(() => import('../learn/Learn'))
const Mentor = lazy(() => import('../mentor/Mentor'))
const Simulate = lazy(() => import('../simulate/Simulate'))

const pages = [
  { id: '', href: '#/', title: 'Dashboard', icon: LayoutGrid },
  { id: 'learn', href: '#/learn', title: 'Learn', icon: BookOpen },
  { id: 'mentor', href: '#/mentor', title: 'Business Mentor', icon: MessageCircle },
  { id: 'simulate', href: '#/simulate', title: 'Simulate', icon: FlaskConical },
]

function readLocation() {
  return window.location.hash.replace(/^#\/?/, '').split('/')
}

class RouteBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  render() {
    if (!this.state.failed) return this.props.children
    return <Issue retry={() => location.reload()}>
      This page could not be loaded. Reconnect and try again, or check your offline download.
    </Issue>
  }
}

function Shell({ active, offline, children }: {
  active: string; offline: OfflineState; children: React.ReactNode
}) {
  const main = useRef<HTMLElement>(null)
  const previous = useRef(window.location.hash)
  useEffect(() => {
    if (previous.current !== window.location.hash) {
      previous.current = window.location.hash
      window.scrollTo(0, 0)
      main.current?.focus({ preventScroll: true })
    }
  })

  return <>
    <a className="skip-link" href="#main-content" onClick={(event) => {
      event.preventDefault()
      main.current?.focus()
    }}>Skip to content</a>
    <header className="topbar">
      <div className="topbar-inner">
        <a href="#/" className="brand"><img src="/icons/venture-192.png" width="36" height="36" alt="" /> Venture<span>Lab</span></a>
        <nav className="navigation" aria-label="Main navigation">
          {pages.map(({ id, href, title, icon: Icon }) => <a key={id} href={href}
            aria-current={active === id ? 'page' : undefined}>
            <Icon size={19} aria-hidden="true" /> <span>{title}</span>
          </a>)}
        </nav>
        {!htmlPreview && <a href="#/offline" className="offline-link" aria-label="Offline access" aria-current={active === 'offline' ? 'page' : undefined}>
          {offline.online ? <Download size={18} aria-hidden="true" /> : <WifiOff size={18} aria-hidden="true" />}
          <span>{offline.online ? 'Offline access' : 'Offline'}</span>
        </a>}
      </div>
    </header>
    <main className="container" id="main-content" tabIndex={-1} ref={main}>
      {htmlPreview && <p className="connection-status">HTML preview. Progress lasts until you reload or close this page.</p>}
      {children}
    </main>
    <footer className="footer">
      <span>Venture Lab</span>
      {!htmlPreview && <span>Progress is saved in this browser. Clearing browser storage can erase your work.</span>}
    </footer>
  </>
}

interface Initial {
  db: ProfileDatabase
  learning: Learning
  mentor: MentorHistory
  business: Business
}

function Loaded({ initial, offline, route }: { initial: Initial; offline: OfflineState; route: string[] }) {
  const learning = useRecord(initial.db, 'learning', initial.learning)
  const mentor = useRecord(initial.db, 'mentor', initial.mentor)
  const business = useRecord(initial.db, 'business', initial.business)
  const drafts = useDrafts()
  const [clockError, setClockError] = useState(false)
  const [chatDrafts, setChatDrafts] = useState<Record<string, string>>({})
  const [form, setForm] = useState<SimForm>({
    order: String(example.quantity), quantity: '', price: String(scenario.referencePrice),
    marketing: '0', comparison: String(example.price),
  })
  const [area, view, id] = route
  const chatKey = route.join('/')
  const nextDeadline = Math.min(...business.record.pending.map(({ finishesAt }) => finishesAt))
  const updateBusiness = business.update

  const reconcile = useCallback(async () => {
    if (document.hidden) return
    try {
      await updateBusiness((stored) => settleBusiness(stored, Date.now()))
      setClockError(false)
    } catch {
      setClockError(true)
    }
  }, [updateBusiness])

  useEffect(() => {
    if (!Number.isFinite(nextDeadline)) return
    const timer = window.setTimeout(() => { void reconcile() }, Math.min(2_147_483_647, Math.max(0, nextDeadline - Date.now())))
    return () => window.clearTimeout(timer)
  }, [nextDeadline, reconcile])

  useEffect(() => {
    const resume = () => { void reconcile() }
    window.addEventListener('focus', resume)
    window.addEventListener('pageshow', resume)
    document.addEventListener('visibilitychange', resume)
    return () => {
      window.removeEventListener('focus', resume)
      window.removeEventListener('pageshow', resume)
      document.removeEventListener('visibilitychange', resume)
    }
  }, [reconcile])

  let context: MentorContext | undefined
  let suggested: Topic | undefined
  if (area === 'mentor' && view === 'lesson' && id) {
    const lesson = findLesson(id)
    if (lesson) {
      context = { type: 'lesson', title: lesson.title, detail: lesson.activity.label }
      suggested = lesson.topic
    }
  }
  if (area === 'mentor' && view === 'result' && id) {
    const result = business.record.history.find((item) => item.id === id)
    if (result?.kind === 'delivery') {
      context = { type: 'result', title: 'Stock delivery', detail: result.quantity + ' shirts ordered for ' + credits(result.cost) + '.' }
      suggested = 'stock'
    } else if (result) {
      context = { type: 'result', title: 'Sales session', detail: result.outcome.sold + ' shirts sold at ' + credits(result.inputs.price)
        + ' each with ' + credits(result.inputs.marketing) + ' in marketing. Session profit was ' + credits(result.outcome.profit) + '.' }
      suggested = 'marketing'
    }
  }

  let page
  switch (area) {
    case 'learn':
      page = <Learn segments={route.slice(1)} learning={learning.record} update={learning.update}
        drafts={drafts} offlineReady={offline.download === 'ready'} />
      break
    case 'mentor':
      page = <Mentor key={chatKey} history={mentor.record} update={mentor.update}
        selectedId={view === 'chat' ? id : undefined} missingContext={(view === 'lesson' || view === 'result') && !context}
        context={context} suggested={suggested} input={chatDrafts[chatKey] ?? ''}
        changeInput={(text) => setChatDrafts((previous) => ({ ...previous, [chatKey]: text }))} />
      break
    case 'simulate':
      page = <Simulate resultId={view === 'result' ? id : undefined} business={business.record} update={business.update}
        {...{ drafts, form }} change={(key, value) => setForm((previous) => ({ ...previous, [key]: value }))} />
      break
    case 'offline':
      page = htmlPreview ? <Dashboard learning={learning.record} business={business.record} /> : <Offline offline={offline} />
      break
    default:
      page = <Dashboard learning={learning.record} business={business.record} />
  }

  return <Shell active={area} offline={offline}>
    {!htmlPreview && !offline.online && <p className="connection-status" role="status"><WifiOff size={17} aria-hidden="true" />
      {offline.download === 'ready' ? 'You’re offline. The core experience is available.' : 'You’re offline. Download the core experience when you reconnect.'}
    </p>}
    {offline.waiting && <div className="update-banner" role="status">
      <span>An update is ready. Save and reload when you’re ready.</span>
      <button type="button" className="button button-secondary" disabled={offline.updating}
        onClick={() => void offline.applyUpdate(drafts.flush)}>{offline.updating ? 'Updating…' : 'Save and reload'}</button>
    </div>}
    {offline.updateError && <Issue>{offline.updateError}</Issue>}
    {clockError && <Issue retry={() => void reconcile()}>Due activities could not be saved.</Issue>}
    {(learning.readError || mentor.readError || business.readError) && <Issue>Saved records could not be refreshed. Try reloading the page.</Issue>}
    <RouteBoundary key={route.join('/')}>
      <Suspense fallback={<p role="status" className="card info-card">Loading this part of Venture Lab…</p>}>{page}</Suspense>
    </RouteBoundary>
  </Shell>
}

export function App() {
  const [route, setRoute] = useState(readLocation)
  const [initial, setInitial] = useState<Initial>()
  const [loadError, setLoadError] = useState(false)
  const [versionChange, setVersionChange] = useState(false)
  const [attempt, setAttempt] = useState(0)
  const offline = useOffline()

  useEffect(() => {
    function navigate() { setRoute(readLocation()) }
    window.addEventListener('hashchange', navigate)
    return () => window.removeEventListener('hashchange', navigate)
  }, [])

  useEffect(() => {
    let cancelled = false
    let connection: ProfileDatabase | undefined
    void openProfile(undefined, () => setVersionChange(true)).then(async (db) => {
      connection = db
      if (cancelled) { db.close(); return }
      const [learning, mentor, business] = await Promise.all([
        readRecord(db, 'learning'), readRecord(db, 'mentor'), readRecord(db, 'business'),
      ])
      if (!cancelled) setInitial({ db, learning, mentor, business })
    }).catch(() => { if (!cancelled) setLoadError(true) })
    return () => { cancelled = true; connection?.close() }
  }, [attempt])

  if (versionChange) return <Shell active={route[0]} offline={offline}>
    <Issue retry={() => location.reload()}>The local data format was updated in another tab. Reload to keep using your saved work.</Issue>
  </Shell>

  if (initial) return <Loaded initial={initial} route={route} offline={offline} />
  return <Shell active={route[0]} offline={offline}>
    {loadError ? <Issue retry={() => { setLoadError(false); setAttempt((value) => value + 1) }}>
      Venture Lab could not open its local storage. Check your browser storage settings and try again.
    </Issue> : <p className="card info-card" role="status">Opening your local workspace…</p>}
  </Shell>
}
