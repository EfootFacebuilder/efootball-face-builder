import {
  BufferGeometry,
  Float32BufferAttribute,
  PerspectiveCamera,
  Uint32BufferAttribute,
  Vector3,
} from 'three'
import type { PartGeometry } from './template-split'

export function toGeometry(part: PartGeometry): BufferGeometry {
  const g = new BufferGeometry()
  g.setAttribute('position', new Float32BufferAttribute(part.positions, 3))
  g.setAttribute('uv', new Float32BufferAttribute(part.uvs, 2))
  g.setIndex(new Uint32BufferAttribute(part.indices, 1))
  return g
}

/** Frame the face from the eyes: scale-independent, so any template size works. */
export function eyeFrame(eye: PartGeometry, skin: PartGeometry) {
  const e = eye.positions
  if (e.length === 0) throw new Error('The template has no eyes, so the face cannot be framed.')
  let minX = Infinity
  let maxX = -Infinity
  let sumY = 0
  for (let i = 0; i < e.length; i += 3) {
    minX = Math.min(minX, e[i] ?? 0)
    maxX = Math.max(maxX, e[i] ?? 0)
    sumY += e[i + 1] ?? 0
  }
  const span = maxX - minX
  let zFront = -Infinity
  for (let i = 2; i < skin.positions.length; i += 3) zFront = Math.max(zFront, skin.positions[i] ?? 0)
  return { cx: (minX + maxX) / 2, cy: sumY / (e.length / 3) - 0.36 * span, zFront, span }
}

export function makeCamera(f: ReturnType<typeof eyeFrame>, scale: number): PerspectiveCamera {
  const fov = 22
  const frameHeight = f.span * scale
  const dist = frameHeight / 2 / Math.tan((fov * Math.PI) / 360)
  const camera = new PerspectiveCamera(fov, 1, 0.01, 10)
  camera.position.set(f.cx, f.cy, f.zFront + dist)
  camera.lookAt(new Vector3(f.cx, f.cy, f.zFront))
  camera.updateMatrixWorld(true)
  return camera
}

export function makePreview(source: HTMLCanvasElement, points: Array<{ x: number; y: number; hit: boolean }>): Promise<Blob | null> {
  const c = document.createElement('canvas')
  c.width = 384
  c.height = 384
  const ctx = c.getContext('2d')
  if (!ctx) return Promise.resolve(null)
  ctx.drawImage(source, 0, 0, 384, 384)
  for (const p of points) {
    ctx.fillStyle = p.hit ? '#22c55e' : '#ef4444'
    ctx.fillRect(p.x * 384 - 1, p.y * 384 - 1, 3, 3)
  }
  return new Promise((resolve) => c.toBlob((b) => resolve(b), 'image/jpeg', 0.8))
}
