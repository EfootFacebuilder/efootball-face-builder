/** MediaPipe Face Landmarker, loaded from a CDN at runtime (no npm dependency). */
const MP_VERSION = '0.10.14'
const MP_BASE = `https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@${MP_VERSION}`
const MODEL_URL =
  'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task'

export interface Landmark {
  x: number
  y: number
  z: number
}
export interface FaceLandmarkerLike {
  detect(image: HTMLCanvasElement): { faceLandmarks: Landmark[][] }
}
interface MediaPipeModule {
  FilesetResolver: { forVisionTasks(path: string): Promise<unknown> }
  FaceLandmarker: {
    createFromOptions(fileset: unknown, options: Record<string, unknown>): Promise<FaceLandmarkerLike>
  }
}

let loading: Promise<FaceLandmarkerLike> | null = null

async function create(): Promise<FaceLandmarkerLike> {
  const mod = (await import(/* @vite-ignore */ `${MP_BASE}/vision_bundle.mjs`)) as MediaPipeModule
  const fileset = await mod.FilesetResolver.forVisionTasks(`${MP_BASE}/wasm`)
  const make = (delegate: 'GPU' | 'CPU') =>
    mod.FaceLandmarker.createFromOptions(fileset, {
      baseOptions: { modelAssetPath: MODEL_URL, delegate },
      runningMode: 'IMAGE',
      numFaces: 1,
    })
  try {
    return await make('GPU')
  } catch {
    return make('CPU')
  }
}

export function getFaceLandmarker(): Promise<FaceLandmarkerLike> {
  if (!loading) {
    loading = create().catch((err) => {
      loading = null
      throw err
    })
  }
  return loading
}
