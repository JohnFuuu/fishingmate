import type { ReactNode } from 'react'
import { useNavigate } from 'react-router'
import { Icon } from './Icon'
import type { IconName } from './icons'

export function FishTag({ children }: { children: ReactNode }) {
  return <span className="fish-tag">{children}</span>
}

/** `back` is a path, `true` for browser history back, or a handler. */
export function PageHeader({ title, subtitle, back, action }: { title: string; subtitle?: string; back?: string | true | (() => void); action?: ReactNode }) {
  const navigate = useNavigate()
  return (
    <header className="page-header">
      <div className="flex min-w-0 items-center gap-3">
        {back && <button aria-label="Back" onClick={() => (typeof back === 'function' ? back() : back === true ? navigate(-1) : navigate(back))} className="icon-btn"><Icon name="arrow" /></button>}
        <div><h1>{title}</h1>{subtitle && <p>{subtitle}</p>}</div>
      </div>
      {action}
    </header>
  )
}

export function PrimaryButton({ children, onClick, className = '', type = 'button', disabled = false }: { children: ReactNode; onClick?: () => void; className?: string; type?: 'button' | 'submit'; disabled?: boolean }) {
  return <button type={type} disabled={disabled} onClick={onClick} className={`primary-btn ${className}`}>{children}</button>
}

export function Field({ label, error, children }: { label: string; error?: string; children: ReactNode }) {
  return <label className="field"><span>{label}</span>{children}{error && <small className="field-error" role="alert">{error}</small>}</label>
}

export function EmptyState({ title, text, icon = 'search', action }: { title: string; text: string; icon?: IconName; action?: ReactNode }) {
  return <div className="empty-state"><span><Icon name={icon} size={25} /></span><h3>{title}</h3><p>{text}</p>{action}</div>
}

export function Modal({ title, close, children }: { title: string; close: () => void; children: ReactNode }) {
  return (
    <div className="modal-backdrop" onMouseDown={close}>
      <div className="modal" role="dialog" aria-modal="true" aria-label={title} onMouseDown={e => e.stopPropagation()}>
        <div className="flex items-center justify-between"><h2>{title}</h2><button aria-label="Close" onClick={close} className="icon-btn"><Icon name="close" /></button></div>
        <div className="mt-5">{children}</div>
      </div>
    </div>
  )
}
