import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { PageHeader } from '@/components/layout/PageHeader'
import { ProjectThumb } from '@/components/photos/ProjectThumb'
import { LinkButton } from '@/components/ui/Button'
import { EmptyState, ErrorNotice } from '@/components/ui/EmptyState'
import { Icon } from '@/components/ui/Icon'
import { ConfirmSheet, RenameSheet, Sheet } from '@/components/ui/Sheet'
import { FullPageSpinner } from '@/components/ui/Spinner'
import { Button } from '@/components/ui/Button'
import { useToast } from '@/components/ui/Toast'
import { useProjects } from '@/lib/projects-context'
import type { Project } from '@/lib/types'
import { errorMessage, formatRelative } from '@/lib/utils'

export default function Projects() {
  const { projects, loading, error, reload, renameProject, removeProject } = useProjects()
  const toast = useToast()
  const navigate = useNavigate()
  const [menu, setMenu] = useState<Project | null>(null)
  const [renaming, setRenaming] = useState<Project | null>(null)
  const [deleting, setDeleting] = useState<Project | null>(null)

  return (
    <>
      <PageHeader title="Projects" subtitle={loading ? undefined : `${projects.length} saved on this device`} />
      <div className="px-4 pb-6 pt-4">
        {error ? (
          <ErrorNotice message={error} onRetry={() => void reload()} />
        ) : loading ? (
          <FullPageSpinner label="Loading projects…" />
        ) : projects.length === 0 ? (
          <EmptyState
            icon="folder"
            title="Nothing saved yet"
            text="Projects you create are stored on this device and show up here."
            action={<LinkButton to="/new" block icon="plus">Create New Project</LinkButton>}
          />
        ) : (
          <ul className="space-y-3">
            {projects.map((p) => (
              <li key={p.id} className="hairline flex items-center rounded-xl bg-ink-800">
                <Link to={`/project/${p.id}`} className="flex min-w-0 flex-1 items-center gap-3 p-3 active:bg-ink-700">
                  <ProjectThumb project={p} className="h-16 w-16" />
                  <div className="min-w-0">
                    <p className="truncate text-base font-semibold text-white">{p.name}</p>
                    <p className="text-sm text-mute-500">
                      {p.mode === 'single' ? 'Single photo' : 'Multiple photos'} · {p.photos.length} file{p.photos.length === 1 ? '' : 's'}
                    </p>
                    <p className="text-xs text-mute-500">Updated {formatRelative(p.updatedAt)}</p>
                  </div>
                </Link>
                <button
                  type="button"
                  onClick={() => setMenu(p)}
                  aria-label={`Actions for ${p.name}`}
                  className="grid h-14 w-12 shrink-0 place-items-center text-mute-400 active:text-white"
                >
                  <Icon name="dots" size={24} strokeWidth={3} />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      <Sheet open={menu !== null} title={menu?.name ?? ''} onClose={() => setMenu(null)}>
        <div className="space-y-2">
          <Button block variant="secondary" icon="cube" onClick={() => menu && navigate(`/project/${menu.id}`)}>Open</Button>
          <Button block variant="secondary" icon="edit" onClick={() => { setRenaming(menu); setMenu(null) }}>Rename</Button>
          <Button block variant="danger" icon="trash" onClick={() => { setDeleting(menu); setMenu(null) }}>Delete</Button>
        </div>
      </Sheet>

      <RenameSheet
        open={renaming !== null}
        initial={renaming?.name ?? ''}
        onClose={() => setRenaming(null)}
        onSave={async (name) => {
          if (!renaming) return
          await renameProject(renaming.id, name)
          toast.show('Project renamed')
        }}
      />

      <ConfirmSheet
        open={deleting !== null}
        danger
        title={`Delete “${deleting?.name ?? ''}”?`}
        text="The project and its photos are removed from this device. This cannot be undone."
        confirmLabel="Delete project"
        onClose={() => setDeleting(null)}
        onConfirm={async () => {
          if (!deleting) return
          try {
            await removeProject(deleting.id)
            toast.show('Project deleted')
          } catch (err) {
            toast.show(errorMessage(err), 'error')
          } finally {
            setDeleting(null)
          }
        }}
      />
    </>
  )
}
