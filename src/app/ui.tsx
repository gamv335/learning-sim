import { ArrowRight, CircleAlert, RotateCw } from 'lucide-react'
import type { ReactNode } from 'react'
import type { Drafts } from './state'

export function ActionLink({ href, children, secondary = false }: {
  href: string; children: ReactNode; secondary?: boolean
}) {
  return <a className={'button ' + (secondary ? 'button-secondary' : 'button-primary')} href={href}>
    {children}<ArrowRight size={17} aria-hidden="true" />
  </a>
}

export function ProgressBar({ count, total, label }: { count: number; total: number; label: string }) {
  return <progress aria-label={label} max={total} value={count}>{count} of {total}</progress>
}

export function Heading({ eyebrow, title, children }: { eyebrow?: string; title: string; children?: ReactNode }) {
  return <header className="page-heading">
    {eyebrow && <p className="eyebrow">{eyebrow}</p>}
    <h1>{title}</h1>
    {children && <p className="page-summary">{children}</p>}
  </header>
}

export function Issue({ children, retry }: { children: ReactNode; retry?: () => void }) {
  return <div className="issue" role="alert">
    <CircleAlert size={19} aria-hidden="true" />
    <span>{children}</span>
    {retry && <button type="button" className="quiet-button" onClick={retry}>
      <RotateCw size={15} aria-hidden="true" /> Retry
    </button>}
  </div>
}

export function Reflection({ id, label, draft, onChange }: {
  id: string; label: string; draft: ReturnType<Drafts['get']>; onChange: (value: string) => void
}) {
  return <div className="reflection">
    <label htmlFor={id}>{label}</label>
    <textarea id={id} rows={4} maxLength={3000} value={draft.value}
      placeholder="Write a few thoughts…" onChange={(event) => onChange(event.currentTarget.value)} />
    <div className="save-line">
      <span className={draft.retry ? 'error-text' : ''} role="status">{draft.status}</span>
      {draft.retry && <button type="button" className="quiet-button" onClick={draft.retry}>Retry save</button>}
    </div>
  </div>
}
