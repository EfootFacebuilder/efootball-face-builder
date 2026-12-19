import type { ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import { Icon } from '@/components/ui/Icon'

export function PageHeader({ title, subtitle, back, right }: { title: string; subtitle?: string; back?: boolean | string; right?: ReactNode }) {
  const navigate = useNavigate()
  return (
    <header className="sticky top-0 z-30 flex items-center gap-2 border-b border-ink-600 bg-ink-950/95 px-3 py-3 backdrop-blur">
      {back && (
        <button
          type="button"
          onClick={() => (typeof back === 'string' ? navigate(back) : navigate(-1))}
          className="grid h-11 w-11 shrink-0 place-items-center rounded-full text-white active:bg-ink-700"
          aria-label="Go back"
        >
          <Icon name="back" />
        </button>
      )}
      <div className="min-w-0 flex-1 px-1">
        <h1 className="truncate text-xl font-bold text-white">{title}</h1>
        {subtitle && <p className="truncate text-xs text-mute-500">{subtitle}</p>}
      </div>
      {right}
    </header>
  )
}
