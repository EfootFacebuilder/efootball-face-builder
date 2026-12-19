import { useId, useRef, useState } from 'react'
import { Button } from '@/components/ui/Button'
import { Icon } from '@/components/ui/Icon'
import { validateImage, MAX_IMAGE_BYTES } from '@/lib/image'
import { VIEW_LABELS, type PhotoEntry, type PhotoMode, type PhotoView } from '@/lib/types'
import { cn, formatBytes, uid } from '@/lib/utils'
import { useObjectUrl } from '@/hooks/useObjectUrl'

interface Props {
  mode: PhotoMode
  photos: PhotoEntry[]
  onModeChange: (mode: PhotoMode) => void
  onChange: (photos: PhotoEntry[]) => void
  onError: (message: string) => void
}

const MAX_EXTRA = 6

async function toEntries(files: FileList | File[], view: PhotoView, onError: (m: string) => void): Promise<PhotoEntry[]> {
  const out: PhotoEntry[] = []
  const problems: string[] = []
  for (const file of Array.from(files)) {
    const check = await validateImage(file)
    if (!check.ok) {
      problems.push(check.reason)
      continue
    }
    out.push({ id: uid(), view, blob: file, fileName: file.name, mimeType: file.type, size: file.size })
  }
  if (problems.length) onError(problems.join(' '))
  return out
}

export function PhotoEditor({ mode, photos, onModeChange, onChange, onError }: Props) {
  const front = photos.find((p) => p.view === 'front')
  const left = photos.find((p) => p.view === 'left')
  const right = photos.find((p) => p.view === 'right')
  const extras = photos.filter((p) => p.view === 'extra')

  const setSlot = (view: Exclude<PhotoView, 'extra'>, entry: PhotoEntry | undefined) => {
    const rest = photos.filter((p) => p.view !== view)
    onChange(entry ? [...rest, { ...entry, view }] : rest)
  }

  const switchMode = (next: PhotoMode) => {
    if (next === mode) return
    // Single mode keeps only the front photo.
    if (next === 'single') onChange(photos.filter((p) => p.view === 'front'))
    onModeChange(next)
  }

  return (
    <div className="space-y-5">
      <div role="tablist" aria-label="Photo mode" className="grid grid-cols-2 rounded-xl bg-ink-800 p-1 hairline">
        {(['single', 'multi'] as const).map((m) => (
          <button
            key={m}
            role="tab"
            type="button"
            aria-selected={mode === m}
            onClick={() => switchMode(m)}
            className={cn(
              'min-h-11 rounded-lg px-3 text-sm font-semibold transition-colors',
              mode === m ? 'bg-volt-500 text-white' : 'text-mute-400 active:bg-ink-700',
            )}
          >
            {m === 'single' ? 'Single Photo' : 'Multiple Photos'}
          </button>
        ))}
      </div>

      <p className="text-sm leading-relaxed text-mute-400">
        {mode === 'single'
          ? 'One clear front-facing photo. Good lighting, no sunglasses, no heavy shadows.'
          : 'Front view is required. Left and right profiles give a later reconstruction more to work with.'}
      </p>

      <div className={cn('grid gap-3', mode === 'multi' ? 'grid-cols-3' : 'grid-cols-1')}>
        <Slot
          title={VIEW_LABELS.front}
          required
          entry={front}
          large={mode === 'single'}
          onPick={(files) => toEntries(files, 'front', onError).then((e) => e[0] && setSlot('front', e[0]))}
          onRemove={() => setSlot('front', undefined)}
        />
        {mode === 'multi' && (
          <>
            <Slot
              title={VIEW_LABELS.left}
              entry={left}
              onPick={(files) => toEntries(files, 'left', onError).then((e) => e[0] && setSlot('left', e[0]))}
              onRemove={() => setSlot('left', undefined)}
            />
            <Slot
              title={VIEW_LABELS.right}
              entry={right}
              onPick={(files) => toEntries(files, 'right', onError).then((e) => e[0] && setSlot('right', e[0]))}
              onRemove={() => setSlot('right', undefined)}
            />
          </>
        )}
      </div>

      {mode === 'multi' && (
        <section aria-label="Additional views" className="space-y-3">
          <div className="flex items-baseline justify-between">
            <h3 className="font-semibold text-white">Additional views</h3>
            <span className="text-xs text-mute-500">Optional · {extras.length}/{MAX_EXTRA}</span>
          </div>
          {extras.length > 0 && (
            <ul className="grid grid-cols-3 gap-3">
              {extras.map((p) => (
                <li key={p.id}>
                  <Thumb
                    entry={p}
                    onRemove={() => onChange(photos.filter((x) => x.id !== p.id))}
                  />
                </li>
              ))}
            </ul>
          )}
          {extras.length < MAX_EXTRA && (
            <AddButton
              label="Add more angles"
              multiple
              onPick={async (files) => {
                const room = MAX_EXTRA - extras.length
                const list = Array.from(files)
                if (list.length > room) onError(`Only ${room} more additional view${room === 1 ? '' : 's'} fit. Extra files were skipped.`)
                const entries = await toEntries(list.slice(0, room), 'extra', onError)
                onChange([...photos, ...entries])
              }}
            />
          )}
        </section>
      )}
      <p className="text-xs text-mute-500">JPG, PNG or WebP · up to {formatBytes(MAX_IMAGE_BYTES)} each · stored only on this device.</p>
    </div>
  )
}

function Thumb({ entry, onRemove }: { entry: PhotoEntry; onRemove: () => void }) {
  const url = useObjectUrl(entry.blob)
  return (
    <div className="relative aspect-[3/4] overflow-hidden rounded-lg bg-ink-700">
      {url && <img src={url} alt={entry.fileName} className="h-full w-full object-cover" draggable={false} />}
      <button
        type="button"
        onClick={onRemove}
        aria-label={`Remove ${entry.fileName}`}
        className="absolute right-1.5 top-1.5 grid h-9 w-9 place-items-center rounded-full bg-black/75 text-white active:bg-red-600"
      >
        <Icon name="close" size={18} />
      </button>
    </div>
  )
}

function AddButton({ label, multiple, onPick }: { label: string; multiple?: boolean; onPick: (files: FileList) => void | Promise<void> }) {
  const id = useId()
  const ref = useRef<HTMLInputElement>(null)
  const [busy, setBusy] = useState(false)
  return (
    <>
      <input
        id={id}
        ref={ref}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        multiple={multiple}
        className="sr-only"
        onChange={async (e) => {
          const files = e.target.files
          if (!files?.length) return
          setBusy(true)
          try {
            await onPick(files)
          } finally {
            setBusy(false)
            if (ref.current) ref.current.value = ''
          }
        }}
      />
      <Button variant="secondary" block icon="image" loading={busy} onClick={() => ref.current?.click()}>
        {label}
      </Button>
    </>
  )
}

function Slot({
  title,
  entry,
  required,
  large,
  onPick,
  onRemove,
}: {
  title: string
  entry: PhotoEntry | undefined
  required?: boolean
  large?: boolean
  onPick: (files: FileList) => Promise<unknown>
  onRemove: () => void
}) {
  const url = useObjectUrl(entry?.blob)
  const ref = useRef<HTMLInputElement>(null)
  const [busy, setBusy] = useState(false)

  return (
    <div className="space-y-1.5">
      <p className="flex items-center justify-between text-xs font-semibold text-mute-300">
        <span>{title}</span>
        {required && <span className="text-volt-400">Required</span>}
      </p>
      <input
        ref={ref}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="sr-only"
        aria-label={`Choose photo for ${title}`}
        onChange={async (e) => {
          const files = e.target.files
          if (!files?.length) return
          setBusy(true)
          try {
            await onPick(files)
          } finally {
            setBusy(false)
            e.target.value = ''
          }
        }}
      />
      {entry && url ? (
        <div className={cn('relative overflow-hidden rounded-xl bg-ink-700 hairline', large ? 'aspect-square' : 'aspect-[3/4]')}>
          <img src={url} alt={`${title}: ${entry.fileName}`} className="h-full w-full object-cover" draggable={false} />
          <button
            type="button"
            onClick={onRemove}
            aria-label={`Remove ${title} photo`}
            className="absolute right-2 top-2 grid h-10 w-10 place-items-center rounded-full bg-black/75 text-white active:bg-red-600"
          >
            <Icon name="trash" size={18} />
          </button>
          <button
            type="button"
            onClick={() => ref.current?.click()}
            className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 to-transparent px-2 pb-2 pt-6 text-left text-xs text-white"
          >
            <span className="block truncate">{entry.fileName}</span>
            <span className="text-mute-400">{formatBytes(entry.size)} · tap to replace</span>
          </button>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => ref.current?.click()}
          disabled={busy}
          className={cn(
            'flex w-full flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-ink-500 bg-ink-800 text-mute-400 transition-colors active:border-volt-500 active:text-volt-400',
            large ? 'aspect-square' : 'aspect-[3/4]',
          )}
        >
          <Icon name={busy ? 'reset' : 'image'} size={large ? 34 : 26} className={busy ? 'animate-spin' : ''} />
          <span className="px-2 text-xs font-medium">{busy ? 'Checking…' : 'Choose photo'}</span>
        </button>
      )}
    </div>
  )
}
