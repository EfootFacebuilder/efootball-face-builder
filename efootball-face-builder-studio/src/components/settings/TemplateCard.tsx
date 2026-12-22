import { useEffect, useRef, useState } from 'react'
import { Button } from '@/components/ui/Button'
import { useToast } from '@/components/ui/Toast'
import { deleteTemplate, getTemplate, saveTemplate } from '@/lib/db'
import { errorMessage, formatBytes } from '@/lib/utils'
import { inspectTemplate, type TemplateRecord } from '@/modules/template'

function Row({ k, v }: { k: string; v: string }) {
  return (
    <div className="flex justify-between gap-4 px-4 py-3 text-sm">
      <span className="text-mute-500">{k}</span>
      <span className="text-right font-medium text-white">{v}</span>
    </div>
  )
}

export function TemplateCard() {
  const toast = useToast()
  const [template, setTemplate] = useState<TemplateRecord | null | undefined>(undefined)
  const [importing, setImporting] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)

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

  const remove = async () => {
    try {
      await deleteTemplate()
      setTemplate(null)
      toast.show('Template removed')
    } catch (err) {
      toast.show(errorMessage(err), 'error')
    }
  }

  const info = template?.info
  const textures = info?.textures ?? []

  return (
    <section>
      <h2 className="mb-2 px-1 text-sm font-semibold text-mute-400">Face template</h2>
      <div className="hairline divide-y divide-ink-600 overflow-hidden rounded-xl bg-ink-800">
        <p className="px-4 py-3 text-xs text-mute-500">
          A template defines the structure of the exported head (skeleton, face bones, UV atlas, material). It stays on this device and is never uploaded.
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
              v={textures.length === 0 ? 'None' : textures.map((t) => (t.width ? `${t.name} ${t.width}×${t.height}` : t.name)).join(', ')}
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
            <Button block variant="danger" icon="trash" onClick={() => void remove()}>
              Remove template
            </Button>
          )}
        </div>
      </div>
    </section>
  )
}
