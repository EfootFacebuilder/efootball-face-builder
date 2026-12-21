import {
  BufferGeometry,
  CanvasTexture,
  DoubleSide,
  Float32BufferAttribute,
  Mesh,
  MeshStandardMaterial,
  Scene,
  SRGBColorSpace,
} from 'three'
import { GLTFExporter } from 'three-stdlib'

/**
 * PHASE 02: in-browser face landmark detection (MediaPipe Face Landmarker) + face-surface mesh + GLB export.
 * MediaPipe is loaded from a CDN at runtime, so no npm dependency is added.
 * Output is a FACE SURFACE only (468 landmarks). It has no back of head, ears or neck.
 */

const MP_VERSION = '0.10.14'
const MP_BASE = `https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@${MP_VERSION}`
const MODEL_URL =
  'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task'

const FACE_VERTICES = 468
const MAX_TEXTURE = 1024
const HEAD_HEIGHT = 2.2

interface Landmark {
  x: number
  y: number
  z: number
}
interface Connection {
  start: number
  end: number
}
interface Landmarker {
  detect(image: HTMLCanvasElement): { faceLandmarks: Landmark[][] }
}
interface MediaPipeModule {
  FilesetResolver: { forVisionTasks(path: string): Promise<unknown> }
  FaceLandmarker: {
    FACE_LANDMARKS_TESSELATION: Connection[]
    createFromOptions(fileset: unknown, options: Record<string, unknown>): Promise<Landmarker>
  }
}
interface Loaded {
  landmarker: Landmarker
  connections: Connection[]
}

let loading: Promise<Loaded> | null = null

async function createLandmarker(): Promise<Loaded> {
  const mod = (await import(/* @vite-ignore */ `${MP_BASE}/vision_bundle.mjs`)) as MediaPipeModule
  const fileset = await mod.FilesetResolver.forVisionTasks(`${MP_BASE}/wasm`)
  const make = (delegate: 'GPU' | 'CPU') =>
    mod.FaceLandmarker.createFromOptions(fileset, {
      baseOptions: { modelAssetPath: MODEL_URL, delegate },
      runningMode: 'IMAGE',
      numFaces: 1,
    })
  let landmarker: Landmarker
  try {
    landmarker = await make('GPU')
  } catch {
    landmarker = await make('CPU')
  }
  return { landmarker, connections: mod.FaceLandmarker.FACE_LANDMARKS_TESSELATION }
}

function getLandmarker(): Promise<Loaded> {
  if (!loading) {
    loading = createLandmarker().catch((err) => {
      loading = null
      throw err
    })
  }
  return loading
}

/** Triangles = 3-cliques of the official tessellation edge graph. */
function buildTriangles(connections: Connection[]): Array<[number, number, number]> {
  const adj: Array<Set<number>> = Array.from({ length: FACE_VERTICES }, () => new Set<number>())
  for (const { start, end } of connections) {
    if (start < FACE_VERTICES && end < FACE_VERTICES && start !== end) {
      adj[start]?.add(end)
      adj[end]?.add(start)
    }
  }
  const tris: Array<[number, number, number]> = []
  for (let a = 0; a < FACE_VERTICES; a++) {
    const na = adj[a]
    if (!na) continue
    for (const b of na) {
      if (b <= a) continue
      const nb = adj[b]
      if (!nb) continue
      for (const c of nb) {
        if (c > b && na.has(c)) tris.push([a, b, c])
      }
    }
  }
  return tris
}

export interface FaceHeadData {
  geometry: BufferGeometry
  texture: CanvasTexture
  triangleCount: number
  dispose(): void
}

export async function buildFaceHead(photo: Blob): Promise<FaceHeadData> {
  const bitmap = await createImageBitmap(photo, { imageOrientation: 'from-image' })
  const k = Math.min(1, MAX_TEXTURE / Math.max(bitmap.width, bitmap.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.round(bitmap.width * k))
  canvas.height = Math.max(1, Math.round(bitmap.height * k))
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Canvas is not available in this browser.')
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  bitmap.close()

  const { landmarker, connections } = await getLandmarker()
  const landmarks = landmarker.detect(canvas).faceLandmarks[0]
  if (!landmarks || landmarks.length < FACE_VERTICES) {
    throw new Error('No face found in the front photo. Use a clear, front-facing photo with the whole face visible.')
  }

  const aspect = canvas.width / canvas.height
  const raw: Array<[number, number, number]> = []
  let minY = Infinity
  let maxY = -Infinity
  let minX = Infinity
  let maxX = -Infinity
  let sumZ = 0
  for (let i = 0; i < FACE_VERTICES; i++) {
    const p = landmarks[i]
    if (!p) throw new Error('Incomplete landmark data.')
    const x = (p.x - 0.5) * aspect
    const y = -(p.y - 0.5)
    const z = -p.z * aspect
    raw.push([x, y, z])
    minX = Math.min(minX, x)
    maxX = Math.max(maxX, x)
    minY = Math.min(minY, y)
    maxY = Math.max(maxY, y)
    sumZ += z
  }
  const scale = HEAD_HEIGHT / Math.max(1e-6, maxY - minY)
  const cx = (minX + maxX) / 2
  const cy = (minY + maxY) / 2
  const cz = sumZ / FACE_VERTICES

  const positions = new Float32Array(FACE_VERTICES * 3)
  const uvs = new Float32Array(FACE_VERTICES * 2)
  for (let i = 0; i < FACE_VERTICES; i++) {
    const r = raw[i]
    const p = landmarks[i]
    if (!r || !p) continue
    positions[i * 3] = (r[0] - cx) * scale
    positions[i * 3 + 1] = (r[1] - cy) * scale
    positions[i * 3 + 2] = (r[2] - cz) * scale
    uvs[i * 2] = p.x
    uvs[i * 2 + 1] = 1 - p.y
  }

  // Make every triangle face +Z (counter-clockwise seen from the front).
  const indices: number[] = []
  for (const [a, b, c] of buildTriangles(connections)) {
    const ax = positions[a * 3] ?? 0
    const ay = positions[a * 3 + 1] ?? 0
    const bx = positions[b * 3] ?? 0
    const by = positions[b * 3 + 1] ?? 0
    const cx2 = positions[c * 3] ?? 0
    const cy2 = positions[c * 3 + 1] ?? 0
    const cross = (bx - ax) * (cy2 - ay) - (by - ay) * (cx2 - ax)
    if (cross >= 0) indices.push(a, b, c)
    else indices.push(a, c, b)
  }

  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3))
  geometry.setAttribute('uv', new Float32BufferAttribute(uvs, 2))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()

  const texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace

  return {
    geometry,
    texture,
    triangleCount: indices.length / 3,
    dispose() {
      geometry.dispose()
      texture.dispose()
    },
  }
}

export async function exportHeadGlb(head: FaceHeadData): Promise<Blob> {
  const material = new MeshStandardMaterial({ map: head.texture, roughness: 0.85, metalness: 0, side: DoubleSide })
  const mesh = new Mesh(head.geometry, material)
  mesh.name = 'face-surface'
  const scene = new Scene()
  scene.add(mesh)
  const exporter = new GLTFExporter()
  const buffer = await new Promise<ArrayBuffer>((resolve, reject) => {
    exporter.parse(
      scene,
      (result) => {
        if (result instanceof ArrayBuffer) resolve(result)
        else reject(new Error('GLB export returned an unexpected format.'))
      },
      () => reject(new Error('GLB export failed.')),
      { binary: true },
    )
  })
  material.dispose()
  return new Blob([buffer], { type: 'model/gltf-binary' })
}
