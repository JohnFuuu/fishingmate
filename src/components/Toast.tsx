import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from 'react'
import { Icon } from './Icon'

const ToastContext = createContext<(message: string) => void>(() => {})

export function ToastProvider({ children }: { children: ReactNode }) {
  const [message, setMessage] = useState('')
  const timer = useRef<number | undefined>(undefined)
  const show = useCallback((m: string) => {
    setMessage(m)
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => setMessage(''), 2600)
  }, [])
  return (
    <ToastContext.Provider value={show}>
      {children}
      <div aria-live="polite">
        {message && <div className="toast" role="status"><span className="grid h-6 w-6 place-items-center rounded-full bg-[#dff4ed] text-[#157566]"><Icon name="check" size={15} /></span>{message}</div>}
      </div>
    </ToastContext.Provider>
  )
}

export const useToast = () => useContext(ToastContext)
