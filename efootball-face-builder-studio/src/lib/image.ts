export const ACCEPTED_TYPES = ['image/jpeg', 'image/png', 'image/webp'] as const
export const MAX_IMAGE_BYTES = 15 * 1024 * 1024
export const MIN_IMAGE_SIDE = 256

export type ImageCheck = { ok: true } | { ok: false; reason: string }

function decodes(file: Blob): Promise<{ width: number; height: number } | null> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file)
    const img = new Image()
    img.onload = () => {
      URL.revokeObjectURL(url)
      resolve({ width: img.naturalWidth, height: img.naturalHeight })
    }
    img.onerror = () => {
      URL.revokeObjectURL(url)
      resolve(null)
    }
    img.src = url
  })
}

/** Validates type, size and that the browser can really decode the image. */
export async function validateImage(file: File): Promise<ImageCheck> {
  if (!(ACCEPTED_TYPES as readonly string[]).includes(file.type)) {
    return { ok: false, reason: `"${file.name}" is not a JPG, PNG or WebP image.` }
  }
  if (file.size === 0) return { ok: false, reason: `"${file.name}" is empty.` }
  if (file.size > MAX_IMAGE_BYTES) {
    return { ok: false, reason: `"${file.name}" is larger than 15 MB.` }
  }
  const dims = await decodes(file)
  if (!dims) return { ok: false, reason: `"${file.name}" is damaged or cannot be read as an image.` }
  if (Math.min(dims.width, dims.height) < MIN_IMAGE_SIDE) {
    return { ok: false, reason: `"${file.name}" is too small (${dims.width}×${dims.height}). Use at least ${MIN_IMAGE_SIDE}px on the short side.` }
  }
  return { ok: true }
}
