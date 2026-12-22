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
          <Row k="Phase" v="02 — Face from photo (in progress) v2" />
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
              {tem
