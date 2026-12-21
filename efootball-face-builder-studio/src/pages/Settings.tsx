import { useEffect, useRef, useState } from 'react'
import { PageHeader } from '@/components/layout/PageHeader'
import { Button } from '@/components/ui/Button'
import { ConfirmSheet } from '@/components/ui/Sheet'
import { Logo } from '@/components/ui/Logo'
import { useToast } from '@/components/ui/Toast'
import { useInstallPrompt } from '@/hooks/useInstallPrompt'
import { deleteTemplate, getTemplate, saveTemplate } from '@/lib/db'
import { useProjects } from '@/lib/projects-context'
import { errorMessage, formatBytes } from '@/lib/utils'
import { ROADMAP } from '@/modules'
import { inspectTemplate, type TemplateRecord } from '@/modules/template'

export default function Settings() {
  const toast = useToast()
  const { projects, clearAll } = useProjects()
  const { canInstall, installed, install } = useInstallPrompt()
  const [usage, setUsage] = useState<{ used: number; quota: number } | null>(null)
  const [confirmClear, setConfirmClear] = useState(false)
  const [template, setTemplate] = useState<TemplateRecord | null | undefined>(undefined)
  const [importing, setImporting] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    void navigator.storage?.estimate?.().then((e) => {
      if (e.usage !== undefined && e.quota !== undefined) setUsage({ used: e.usage, quota: e.quota })
    })
  }, [projects, template])

  useEffect(() => {
    getTemplate()
      .then((t) => setTemplate(t ?? null))
      .catch(() => setTemplate(null))
  }, [])

  const onPick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    setImporting(true)
    try {
      const info = await inspectTemplate(file)
      const record: TemplateRecord = { id: 'active', name: file.name, blob: file, info, importedAt: Date.now() }
      await saveTemplate(record)
      setTemplate(record)
      toast.show('Template imported')
    } catch (err) {
      toast.show(errorMessage(err), 'error')
    } finally {
      setImporting(false)
    }
  }

  const info = template?.info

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

        <Card title="Face template">
          <p className="px-4 pt-3 text-xs text-mute-500">
            A template defines the structure of the exported head (skeleton, face bones, UV atlas, material). It is kept on this device only and is never uploaded.
          </p>
          {template === undefined && <Row k="Status" v="Loading…" />}
          {template === null && <Row k="Status" v="No template imported" />}
          {template && info && (
            <>
              <Row k="File" v={template.name} />
              <Row k="Size" v={formatBytes(info.fileSize)} />
              <Row k="Generator" v={info.generator} />
              <Row k="Vertices" v={info.vertexCount.toLocaleString()} />
              <Row k="Triangles" v={info.triangleCount.toLocaleString()} />
              <Row k="Bones" v={`${info.jointCount} (${info.faceBones.length} face, ${info.hairBoneCount} hair)`} />
              <Row k="Materials" v={String(info.materialCount)} />
              <Row
                k="Textures"
                v={info.textures.length === 0 ? 'None' : info.textures.map((t) => (t.width ? `${t.name} ${t.width}×${t.height}` : t.name)).join(', ')}
              />
              {info.warnings.map((w) => (
                <p key={w} className="px-4 py-3 text-xs text-amber-300">{w}</p>
              ))}
              {info.warnings.length === 0 && <p className="px-4 py-3 text-xs text-emerald-300">Structure looks complete.</p>}
            </>
          )}
          <div className="space-y-2 p-4">
            <input ref={fileRef} type="file" accept=".glb,model/gltf-binary" className="hidden" onChange={(e) => void onPick(e)} />
            <Button block icon="cube" loading={importing} onClick={() => fileRef.current?.click()}>
              {template ? 'Replace template (.glb)' : 'Import template (.glb)'}
            </Button>
            {template && (
              <Button
                block
                variant="danger"
                icon="trash"
                onClick={async () => {
                  try {
                    await deleteTemplate()
                    setTemplate(null)
                    toast.show('Template removed')
                  } catch (err) {
                    toast.show(errorMessage(err), 'error')
                  }
                }}
              >
                Remove template
              </Button>
            )}
          </div>
        </Card>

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
