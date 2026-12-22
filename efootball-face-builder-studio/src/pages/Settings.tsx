import { useEffect, useState } from 'react'
import { PageHeader } from '@/components/layout/PageHeader'
import { TemplateCard } from '@/components/settings/TemplateCard'
import { Button } from '@/components/ui/Button'
import { ConfirmSheet } from '@/components/ui/Sheet'
import { Logo } from '@/components/ui/Logo'
import { useToast } from '@/components/ui/Toast'
import { useInstallPrompt } from '@/hooks/useInstallPrompt'
import { useProjects } from '@/lib/projects-context'
import { errorMessage, formatBytes } from '@/lib/utils'
import { ROADMAP } from '@/modules'

export default function Settings() {
  const toast = useToast()
  const { projects, clearAll } = useProjects()
  const { canInstall, installed, install } = useInstallPrompt()
  const [usage, setUsage] = useState<{ used: number; quota: number } | null>(null)
  const [confirmClear, setConfirmClear] = useState(false)

  useEffect(() => {
    void navigator.storage?.estimate?.().then((e) => {
      if (e.usage !== undefined && e.quota !== undefined) setUsage({ used: e.usage, quota: e.quota })
    })
  }, [projects])

  return (
    <>
      <PageHeader title="Settings" />
      <div className="space-y-6 px-4 pb-8 pt-5">
        <Card title="Appearance">
          <Row k="Theme" v="Dark (only)" />
          <p className="px-4 pb-3 text-xs text-mute-500">Dark mode is the only theme. It suits 3D work and saves battery on OLED screens.</p>
        </Card>

        <Card title="Application">
          <div className="flex items-center gap-3 px-4 py-3">
            <Logo size={44} />
            <div>
              <p className="font-semibold text-white">eFootball Face Builder Studio</p>
              <p className="text-xs text-mute-500">Player head builder for eFootball Mobile modding</p>
            </div>
          </div>
          <Row k="Version" v={__APP_VERSION__} />
          <Row k="Phase" v="02 — Face from photo (in progress)" />
          <Row k="Build date" v={__BUILD_DATE__} />
          <Row k="Install status" v={installed ? 'Installed' : canInstall ? 'Can be installed' : 'Open in browser'} />
          {canInstall && (
            <div className="p-4">
              <Button block icon="download" onClick={() => void install()}>Install app</Button>
            </div>
          )}
        </Card>

        <TemplateCard />

        <Card title="Storage">
          <Row k="Projects" v={String(projects.length)} />
          {usage && <Row k="Used by this app" v={`${formatBytes(usage.used)} of ${formatBytes(usage.quota)}`} />}
          <p className="px-4 pb-3 text-xs text-mute-500">Everything is stored on this device in IndexedDB. Nothing is uploaded.</p>
          <div className="p-4 pt-1">
            <Button block variant="danger" icon="trash" disabled={projects.length === 0} onClick={() => setConfirmClear(true)}>
              Delete all projects
            </Button>
          </div>
        </Card>

        <Card title="Roadmap">
          <p className="px-4 pt-3 text-xs text-mute-500">Not built yet. These are planned for later phases, not working features.</p>
          <ul className="divide-y divide-ink-600">
            {ROADMAP.map((m) => (
              <li key={m.id} className="flex items-start justify-between gap-3 px-4 py-3">
                <div>
                  <p className="text-sm font-medium text-white">{m.name}</p>
                  <p className="text-xs text-mute-500">{m.description}</p>
                </div>
                <span className="shrink-0 rounded-full bg-ink-600 px-2.5 py-1 text-xs text-mute-400">Phase {String(m.phase).padStart(2, '0')}</span>
              </li>
            ))}
          </ul>
        </Card>
      </div>

      <ConfirmSheet
        open={confirmClear}
        danger
        title="Delete all projects?"
        text={`${projects.length} project${projects.length === 1 ? '' : 's'} and all their photos will be removed from this device. This cannot be undone.`}
        confirmLabel="Delete everything"
        onClose={() => setConfirmClear(false)}
        onConfirm={async () => {
          try {
            await clearAll()
            toast.show('All projects deleted')
          } catch (err) {
            toast.show(errorMessage(err), 'error')
          } finally {
            setConfirmClear(false)
          }
        }}
      />
    </>
  )
}

function Card({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section>
      <h2 className="mb-2 px-1 text-sm font-semibold text-mute-400">{title}</h2>
      <div className="hairline divide-y divide-ink-600 overflow-hidden rounded-xl bg-ink-800">{children}</div>
    </section>
  )
}

function Row({ k, v }: { k: string; v: string }) {
  return (
    <div className="flex justify-between gap-4 px-4 py-3 text-sm">
      <span className="text-mute-500">{k}</span>
      <span className="text-right font-medium text-white">{v}</span>
    </div>
  )
}
