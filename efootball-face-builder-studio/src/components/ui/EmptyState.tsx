import type { ReactNode } from 'react'
import { Icon, type IconName } from './Icon'

export function EmptyState({
  icon,
  title,
  text,
  action,
}: {
  icon: IconName
  title: string
  text: string
  action?: ReactNode
}) {
  return (
    <div className="hairline flex flex-col items-center gap-3 rounded-xl border-dashed px-6 py-10 text-center">
      <span className="grid h-14 w-14 place-items-center rounded-full bg-ink-700 text-volt-400">
        <Icon name={icon} size={26} />
      </span>
      <h3 className="text-lg font-semibold text-white">{title}</h3>
      <p className="max-w-xs text-sm leading-relaxed text-mute-400">{text}</p>
      {action && <div className="mt-2 w-full max-w-xs">{action}</div>}
    </div>
  )
}

export function ErrorNotice({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div role="alert" className="flex items-start gap-3 rounded-xl border border-red-500/40 bg-red-600/10 p-4 text-sm text-red-200">
      <Icon name="alert" size={20} className="mt-0.5 shrink-0" />
      <div className="flex-1">
        <p>{message}</p>
        {onRetry && (
          <button type="button" onClick={onRetry} className="mt-2 font-semibold text-white underline underline-offset-2">
            Try again
          </button>
        )}
      </div>
    </div>
  )
}
