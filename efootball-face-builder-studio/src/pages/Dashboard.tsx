import { Link } from 'react-router-dom'
import { Logo } from '@/components/ui/Logo'
import { LinkButton } from '@/components/ui/Button'
import { EmptyState, ErrorNotice } from '@/components/ui/EmptyState'
import { FullPageSpinner } from '@/components/ui/Spinner'
import { Icon } from '@/components/ui/Icon'
import { ProjectThumb } from '@/components/photos/ProjectThumb'
import { useProjects } from '@/lib/projects-context'
import { formatRelative } from '@/lib/utils'

export default function Dashboard() {
  const { projects, loading, error, reload } = useProjects()
  const recent = projects.slice(0, 5)

  return (
    <div className="px-4 pb-6 pt-5">
      <div className="flex items-center gap-3">
        <Logo size={48} />
        <div className="min-w-0">
          <h1 className="text-xl font-bold leading-tight text-white">eFootball Face Builder Studio</h1>
          <p className="text-sm text-mute-500">3D heads from face photos</p>
        </div>
      </div>

      <div className="mt-6 grid grid-cols-[1fr_auto] items-stretch gap-3">
        <LinkButton to="/new" icon="plus" className="min-h-16 text-lg">
          Create New Project
        </LinkButton>
        <div className="hairline grid min-w-24 place-items-center rounded-lg bg-ink-800 px-4" aria-label={`${projects.length} projects`}>
          <span className="text-2xl font-bold leading-none text-white">{loading ? '–' : projects.length}</span>
          <span className="text-xs text-mute-500">{projects.length === 1 ? 'project' : 'projects'}</span>
        </div>
      </div>

      <section className="mt-8" aria-labelledby="recent-heading">
        <div className="mb-3 flex items-center justify-between">
          <h2 id="recent-heading" className="text-lg font-semibold text-white">
            Recent Projects
          </h2>
          {projects.length > 5 && (
            <Link to="/projects" className="text-sm font-semibold text-volt-400">
              See all
            </Link>
          )}
        </div>

        {error ? (
          <ErrorNotice message={error} onRetry={() => void reload()} />
        ) : loading ? (
          <FullPageSpinner label="Loading projects…" />
        ) : recent.length === 0 ? (
          <EmptyState
            icon="cube"
            title="No projects yet"
            text="Add a player name and one or more face photos to start your first project."
            action={<LinkButton to="/new" variant="secondary" block icon="plus">New Project</LinkButton>}
          />
        ) : (
          <ul className="space-y-3">
            {recent.map((p) => (
              <li key={p.id}>
                <Link to={`/project/${p.id}`} className="hairline flex items-center gap-3 rounded-xl bg-ink-800 p-3 active:bg-ink-700">
                  <ProjectThumb project={p} className="h-16 w-16" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-base font-semibold text-white">{p.name}</p>
                    <p className="text-sm text-mute-500">
                      {p.photos.length} photo{p.photos.length === 1 ? '' : 's'} · {formatRelative(p.updatedAt)}
                    </p>
                  </div>
                  <Icon name="back" size={18} className="rotate-180 text-mute-500" />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}
