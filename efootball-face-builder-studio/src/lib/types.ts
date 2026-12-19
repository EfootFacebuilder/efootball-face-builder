export type PhotoMode = 'single' | 'multi'
export type PhotoView = 'front' | 'left' | 'right' | 'extra'

export interface PhotoEntry {
  id: string
  view: PhotoView
  /** User-visible label for "extra" views, e.g. "Three-quarter left". */
  label?: string
  blob: Blob
  fileName: string
  mimeType: string
  size: number
}

export interface Project {
  id: string
  name: string
  mode: PhotoMode
  photos: PhotoEntry[]
  createdAt: number
  updatedAt: number
}

export const VIEW_LABELS: Record<Exclude<PhotoView, 'extra'>, string> = {
  front: 'Front view',
  left: 'Left profile',
  right: 'Right profile',
}
