import { useObjectUrl } from '@/hooks/useObjectUrl'
import type { Project } from '@/lib/types'
import { Icon } from '@/components/ui/Icon'

export function ProjectThumb({ project, className = '' }: { project: Project; className?: string }) {
  const cover = project.photos.find((p) => p.view === 'front') ?? project.photos[0]
  const url = useObjectUrl(cover?.blob)
  return (
    <div className={`grid shrink-0 place-items-center overflow-hidden rounded-lg bg-ink-700 text-mute-500 ${className}`}>
      {url ? <img src={url} alt="" className="h-full w-full object-cover" draggable={false} /> : <Icon name="user" size={26} />}
    </div>
  )
}
