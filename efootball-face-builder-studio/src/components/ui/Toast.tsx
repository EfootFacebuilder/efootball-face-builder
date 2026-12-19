import { createContext, useCallback, useContext, useMemo, useRef, useState, type ReactNode } from 'react'
import { cn, uid } from '@/lib/utils'
import { Icon } from './Icon'

type ToastKind = 'success' | 'error'
interface ToastItem {
  id: string
  kind: ToastKind
  text: string
}

const ToastCtx = createContext<{ show: (text: string, kind?: ToastKind) => void } | null>(null)

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([])
  const timers = useRef(new Map<string, number>())

  const show = useCallback((text: string, kind: ToastKind = 'success') => {
    const id = uid()
    setItems((prev) => [...prev.slice(-2), { id, kind, text }])
    timers.current.set(
      id,
      window.setTimeout(() => setItems((prev) => prev.filter((t) => t.id !== id)), 3500),
    )
  }, [])

  const value = useMemo(() => ({ show }), [show])

  return (
    <ToastCtx.Provider value={value}>
      {children}
      <div
        className="pointer-events-none fixed inset-x-0 z-[60] flex flex-col items-center gap-2 px-4"
        style={{ bottom: 'calc(5.75rem + var(--safe-bottom))' }}
        aria-live="polite"
      >
        {items.map((t) => (
          <div
            key={t.id}
            className={cn(
              'pointer-events-auto flex max-w-md items-center gap-2 rounded-lg border px-4 py-3 text-sm font-medium shadow-xl',
              t.kind === 'success' ? 'border-volt-500/50 bg-ink-800 text-white' : 'border-red-500/50 bg-ink-800 text-red-200',
            )}
          >
            <Icon name={t.kind === 'success' ? 'check' : 'alert'} size={18} className={t.kind === 'success' ? 'text-volt-400' : 'text-red-300'} />
            {t.text}
          </div>
        ))}
      </div>
    </ToastCtx.Provider>
  )
}

export function useToast() {
  const ctx = useContext(ToastCtx)
  if (!ctx) throw new Error('useToast must be used inside <ToastProvider>')
  return ctx
}
