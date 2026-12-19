import { useEffect, useId, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { Button } from './Button'

/** Bottom sheet — reachable with one thumb on tall phones. */
export function Sheet({ open, title, onClose, children }: { open: boolean; title: string; onClose: () => void; children: ReactNode }) {
  const titleId = useId()
  const panelRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    panelRef.current?.focus()
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = prev
    }
  }, [open, onClose])

  if (!open) return null
  return (
    <div className="fixed inset-0 z-50 flex items-end bg-black/70" onClick={onClose}>
      <div
        ref={panelRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        onClick={(e) => e.stopPropagation()}
        className="hairline w-full rounded-t-2xl border-b-0 bg-ink-800 px-5 pt-3 shadow-2xl"
        style={{ paddingBottom: 'calc(1.25rem + var(--safe-bottom))' }}
      >
        <div className="mx-auto mb-4 h-1 w-10 rounded-full bg-ink-500" />
        <h2 id={titleId} className="mb-3 text-lg font-semibold text-white">
          {title}
        </h2>
        {children}
      </div>
    </div>
  )
}

export function ConfirmSheet({
  open,
  title,
  text,
  confirmLabel,
  danger,
  onConfirm,
  onClose,
}: {
  open: boolean
  title: string
  text: string
  confirmLabel: string
  danger?: boolean
  onConfirm: () => Promise<void> | void
  onClose: () => void
}) {
  const [busy, setBusy] = useState(false)
  const run = async () => {
    setBusy(true)
    try {
      await onConfirm()
    } finally {
      setBusy(false)
    }
  }
  return (
    <Sheet open={open} title={title} onClose={busy ? () => undefined : onClose}>
      <p className="mb-5 text-sm leading-relaxed text-mute-400">{text}</p>
      <div className="grid grid-cols-2 gap-3">
        <Button variant="secondary" onClick={onClose} disabled={busy}>
          Cancel
        </Button>
        <Button variant={danger ? 'danger' : 'primary'} onClick={run} loading={busy}>
          {confirmLabel}
        </Button>
      </div>
    </Sheet>
  )
}

export function RenameSheet({
  open,
  initial,
  onSave,
  onClose,
}: {
  open: boolean
  initial: string
  onSave: (name: string) => Promise<void>
  onClose: () => void
}) {
  const [value, setValue] = useState(initial)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (open) {
      setValue(initial)
      setError(null)
    }
  }, [open, initial])

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    const name = value.trim()
    if (!name) return setError('Enter a name.')
    setBusy(true)
    try {
      await onSave(name)
      onClose()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not rename.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <Sheet open={open} title="Rename project" onClose={onClose}>
      <form onSubmit={submit} className="space-y-3">
        <input
          className="field"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          maxLength={60}
          autoFocus
          aria-label="Project name"
          aria-invalid={error ? true : undefined}
        />
        {error && <p role="alert" className="text-sm text-red-300">{error}</p>}
        <div className="grid grid-cols-2 gap-3">
          <Button variant="secondary" onClick={onClose} disabled={busy}>
            Cancel
          </Button>
          <Button type="submit" loading={busy}>
            Save name
          </Button>
        </div>
      </form>
    </Sheet>
  )
}
