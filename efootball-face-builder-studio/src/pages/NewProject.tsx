import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { PageHeader } from '@/components/layout/PageHeader'
import { PhotoEditor } from '@/components/photos/PhotoEditor'
import { Button } from '@/components/ui/Button'
import { useToast } from '@/components/ui/Toast'
import { useProjects } from '@/lib/projects-context'
import type { PhotoEntry, PhotoMode } from '@/lib/types'
import { errorMessage } from '@/lib/utils'

export default function NewProject() {
  const navigate = useNavigate()
  const toast = useToast()
  const { createProject } = useProjects()
  const [name, setName] = useState('')
  const [mode, setMode] = useState<PhotoMode>('single')
  const [photos, setPhotos] = useState<PhotoEntry[]>([])
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)

  const hasFront = photos.some((p) => p.view === 'front')

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (!name.trim()) return setFormError('Enter the player name.')
    if (!hasFront) return setFormError('Add a front view photo.')
    setFormError(null)
    setSaving(true)
    try {
      const project = await createProject({ name, mode, photos })
      toast.show('Project saved')
      navigate(`/project/${project.id}`, { replace: true })
    } catch (err) {
      setFormError(errorMessage(err))
      setSaving(false)
    }
  }

  return (
    <>
      <PageHeader title="New Project" back="/" />
      <form onSubmit={submit} className="space-y-6 px-4 pb-8 pt-5" noValidate>
        <div className="space-y-2">
          <label htmlFor="player-name" className="font-semibold text-white">
            Player name
          </label>
          <input
            id="player-name"
            className="field"
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={60}
            autoComplete="off"
            placeholder="e.g. Lionel Messi"
            aria-invalid={formError && !name.trim() ? true : undefined}
          />
        </div>

        <PhotoEditor mode={mode} photos={photos} onModeChange={setMode} onChange={setPhotos} onError={setFormError} />

        {formError && (
          <p role="alert" className="rounded-lg border border-red-500/40 bg-red-600/10 px-4 py-3 text-sm text-red-200">
            {formError}
          </p>
        )}

        <Button type="submit" block icon="check" loading={saving}>
          Save project
        </Button>
      </form>
    </>
  )
}
