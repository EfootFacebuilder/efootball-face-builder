import { lazy, Suspense, useEffect, useMemo, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { PageHeader } from '@/components/layout/PageHeader'
import { PhotoEditor } from '@/components/photos/PhotoEditor'
import { Button } from '@/components/ui/Button'
import { EmptyState, ErrorNotice } from '@/components/ui/EmptyState'
import { Icon, type IconName } from '@/components/ui/Icon'
import { ConfirmSheet, RenameSheet, Sheet } from '@/components/ui/Sheet'
import { FullPageSpinner } from '@/components/ui/Spinner'
import { useToast } from '@/components/ui/Toast'
import { getProject } from '@/lib/db'
import { useProjects } from '@/lib/projects-context'
import type { PhotoEntry, PhotoMode, Project } from '@/lib/types'
import { cn, errorMessage, formatBytes } from '@/lib/utils'

const HeadViewer = lazy(() => import('@/components/viewer/HeadViewer'))

type Tab = 'viewer' | 'photos' | 'details'
const TABS: Array<{ id: Tab; label: string; icon: IconName }> = [
  { id: 'viewer', label: '3D Viewer', icon: 'cube' },
  { id: 'photos', label: 'Photos', icon: 'image' },
  { id: 'details', label: 'Details', icon: 'info' },
]

export default function ProjectPage() {
  const { id = '' } = useParams()
  const navigate = useNavigate()
  const toast = useToast()
  const { updateProject, renameProject, removeProject } = useProjects()

  const [project, setProject] = useState<Project | null | undefined>(undefined)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [tab, setTab] = useState<Tab>('viewer')
  const [menu, setMenu] = useState(false)
  const [renaming, setRenaming] = useState(false)
  const [deleting, setDeleting] = useState(false)

  useEffect(() => {
    let cancelled = false
    setProject(undefined)
    getProject(id)
      .then((p) => !cancelled && setProject(p ?? null))
      .catch((err) => !cancelled && setLoadError(errorMessage(err)))
    return () => {
      cancelled = true
    }
  }, [id])

  if (loadError) {
    return (
      <>
        <PageHeader title="Project" back="/projects" />
        <div className="p-4"><ErrorNotice message={loadError} /></div>
      </>
    )
  }
  if (project === undefined) return <FullPageSpinner label="Opening project…" />
  if (project === null) {
    return (
      <>
        <PageHeader title="Project" back="/projects" />
        <div className="p-4">
          <EmptyState icon="alert" title="Project not found" text="It may have been deleted from this device." action={<Button block onClick={() => navigate('/projects')}>Back to projects</Button>} />
        </div>
      </>
    )
  }

  return (
    <div className="flex h-full flex-col">
      <PageHeader
        title={project.name}
        subtitle={project.mode === 'single' ? 'Single photo' : 'Multiple photos'}
        back="/projects"
        right={
          <button type="button" onClick={() => setMenu(true)} aria-label="Project actions" className="grid h-11 w-11 place-items-center rounded-full text-white active:bg-ink-700">
            <Icon name="dots" size={24} strokeWidth={3} />
          </button>
        }
      />

      <div className="relative min-h-0 flex-1 overflow-y-auto">
        {tab === 'viewer' && (
          <div className="h-full">
            <Suspense fallback={<FullPageSpinner label="Loading 3D viewer…" />}>
              <HeadViewer project={project} />
            </Suspense>
          </div>
        )}
        {tab === 'photos' && (
          <PhotosTab
            key={project.updatedAt}
            project={project}
            onSave={async (mode, photos) => {
              const next = await updateProject(project.id, { mode, photos })
              setProject(next)
              toast.show('Photos saved')
            }}
          />
        )}
        {tab === 'details' && <DetailsTab project={project} />}
      </div>

      <nav aria-label="Project sections" className="border-t border-ink-600 bg-ink-900" style={{ paddingBottom: 'var(--safe-bottom)' }}>
        <ul className="grid grid-cols-3">
          {TABS.map((t) => (
            <li key={t.id}>
              <button
                type="button"
                onClick={() => setTab(t.id)}
                aria-current={tab === t.id ? 'page' : undefined}
                className={cn('flex h-16 w-full flex-col items-center justify-center gap-1 text-xs font-medium', tab === t.id ? 'text-volt-400' : 'text-mute-500 active:text-mute-300')}
              >
                <Icon name={t.icon} />
                {t.label}
              </button>
            </li>
          ))}
        </ul>
      </nav>

      <Sheet open={menu} title={project.name} onClose={() => setMenu(false)}>
        <div className="space-y-2">
          <Button block variant="secondary" icon="edit" onClick={() => { setMenu(false); setRenaming(true) }}>Rename</Button>
          <Button block variant="danger" icon="trash" onClick={() => { setMenu(false); setDeleting(true) }}>Delete</Button>
        </div>
      </Sheet>
      <RenameSheet
        open={renaming}
        initial={project.name}
        onClose={() => setRenaming(false)}
        onSave={async (name) => {
          await renameProject(project.id, name)
          setProject({ ...project, name, updatedAt: Date.now() })
          toast.show('Project renamed')
        }}
      />
      <ConfirmSheet
        open={deleting}
        danger
        title={`Delete “${project.name}”?`}
        text="The project and its photos are removed from this device. This cannot be undone."
        confirmLabel="Delete project"
        onClose={() => setDeleting(false)}
        onConfirm={async () => {
          try {
            await removeProject(project.id)
            toast.show('Project deleted')
            navigate('/projects', { replace: true })
          } catch (err) {
            toast.show(errorMessage(err), 'error')
            setDeleting(false)
          }
        }}
      />
    </div>
  )
}

function PhotosTab({ project, onSave }: { project: Project; onSave: (mode: PhotoMode, photos: PhotoEntry[]) => Promise<void> }) {
  const [mode, setMode] = useState<PhotoMode>(project.mode)
  const [photos, setPhotos] = useState<PhotoEntry[]>(project.photos)
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  const dirty = useMemo(
    () => mode !== project.mode || photos.length !== project.photos.length || photos.some((p, i) => p.id !== project.photos[i]?.id),
    [mode, photos, project],
  )
  const hasFront = photos.some((p) => p.view === 'front')

  return (
    <div className="space-y-5 px-4 pb-8 pt-5">
      <PhotoEditor mode={mode} photos={photos} onModeChange={setMode} onChange={setPhotos} onError={setError} />
      {error && <p role="alert" className="rounded-lg border border-red-500/40 bg-red-600/10 px-4 py-3 text-sm text-red-200">{error}</p>}
      {!hasFront && <p className="text-sm text-amber-300">A front view photo is required.</p>}
      <Button
        block
        icon="check"
        loading={saving}
        disabled={!dirty || !hasFront}
        onClick={async () => {
          setSaving(true)
          setError(null)
          try {
            await onSave(mode, photos)
          } catch (err) {
            setError(errorMessage(err))
            setSaving(false)
          }
        }}
      >
        Save changes
      </Button>
    </div>
  )
}

function DetailsTab({ project }: { project: Project }) {
  const total = project.photos.reduce((s, p) => s + p.size, 0)
  const rows: Array<[string, string]> = [
    ['Mode', project.mode === 'single' ? 'Single photo' : 'Multiple photos'],
    ['Photos', String(project.photos.length)],
    ['Photo storage', formatBytes(total)],
    ['Created', new Date(project.createdAt).toLocaleString()],
    ['Last saved', new Date(project.updatedAt).toLocaleString()],
  ]
  return (
    <div className="space-y-4 px-4 pb-8 pt-5">
      <dl className="hairline divide-y divide-ink-600 rounded-xl bg-ink-800">
        {rows.map(([k, v]) => (
          <div key={k} className="flex justify-between gap-4 px-4 py-3 text-sm">
            <dt className="text-mute-500">{k}</dt>
            <dd className="text-right font-medium text-white">{v}</dd>
          </div>
        ))}
      </dl>
      <p className="rounded-xl border border-amber-400/40 bg-amber-400/5 p-4 text-sm leading-relaxed text-mute-300">
        The 3D viewer currently shows a <strong className="text-amber-300">DEMO</strong> placeholder head. Reconstruction from photos is not built yet, so this project has no generated model.
      </p>
    </div>
  )
}
