import type { ReactNode } from 'react'

export function Card({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section>
      <h2 className="mb-2 px-1 text-sm font-semibold text-mute-400">{title}</h2>
      <div className="hairline divide-y divide-ink-600 overflow-hidden rounded-xl bg-ink-800">{children}</div>
    </section>
  )
}

export function Row({ k, v }: { k: string; v: string }) {
  return (
    <div className="flex justify-between gap-4 px-4 py-3 text-sm">
      <span className="text-mute-500">{k}</span>
      <span className="text-right font-medium text-white">{v}</span>
    </div>
  )
}
