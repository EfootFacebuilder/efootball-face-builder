import {
  Color,
  DoubleSide,
  FrontSide,
  Mesh,
  MeshBasicMaterial,
  Raycaster,
  Scene,
  Triangle,
  Vector2,
  Vector3,
  WebGLRenderer,
  type Texture,
} from 'three'
import { eyeFrame, makeCamera, makePreview, toGeometry } from './calibrate-view'
import { getFaceLandmarker, type Landmark } from './landmarker'
import type { Calibration } from './template'
import { loadTemplate } from './template-mesh'

export const CALIBRATION_VERSION = 1
const SIZE = 768
const LANDMARKS = 468
/** Frame heights as multiples of the eye span; tried in order until a face is detected. */
const FRAME_SCALES = [4.1, 3.5, 4.8, 5.6]

export async function calibrateTemplate(blob: Blob): Promise<Calibration> {
  const { split, map } = await loadTemplate(blob)
  if (split.skin.indices.length === 0) throw new Error('No skin mesh found in the template.')

  const renderer = new WebGLRenderer({ antialias: true, preserveDrawingBuffer: true })
  renderer.setPixelRatio(1)
  renderer.setSize(SIZE, SIZE, false)
  const skinGeo = toGeometry(split.skin)
  const eyeGeo = toGeometry(split.eye)
  const skinMat = new MeshBasicMaterial({ map: map as Texture | null, side: FrontSide })
  const eyeMat = new MeshBasicMaterial({ map: map as Texture | null, side: DoubleSide })
  try {
    const skinMesh = new Mesh(skinGeo, skinMat)
    const scene = new Scene()
    scene.background = new Color(0xb4b4b4)
    scene.add(skinMesh, new Mesh(eyeGeo, eyeMat))

    const frame = eyeFrame(split.eye, split.skin)
    const landmarker = await getFaceLandmarker()
    let camera = makeCamera(frame, FRAME_SCALES[0] ?? 4.1)
    let face: Landmark[] | undefined
    for (const scale of FRAME_SCALES) {
      camera = makeCamera(frame, scale)
      renderer.render(scene, camera)
      const found = landmarker.detect(renderer.domElement).faceLandmarks[0]
      if (found && found.length >= LANDMARKS) {
        face = found
        break
      }
    }
    if (!face) {
      throw new Error('MediaPipe could not find a face in the template render. Manual landmark placement will be needed.')
    }

    const triangles = new Int32Array(LANDMARKS * 3).fill(-1)
    const weights = new Float32Array(LANDMARKS * 3)
    const raycaster = new Raycaster()
    const bary = new Vector3()
    const va = new Vector3()
    const vb = new Vector3()
    const vc = new Vector3()
    const points: Array<{ x: number; y: number; hit: boolean }> = []
    let hits = 0
    for (let i = 0; i < LANDMARKS; i++) {
      const lm = face[i]
      if (!lm) continue
      raycaster.setFromCamera(new Vector2(lm.x * 2 - 1, 1 - lm.y * 2), camera)
      const hit = raycaster.intersectObject(skinMesh, false)[0]
      const tri = hit?.face
      if (hit && tri) {
        va.fromBufferAttribute(skinGeo.getAttribute('position'), tri.a)
        vb.fromBufferAttribute(skinGeo.getAttribute('position'), tri.b)
        vc.fromBufferAttribute(skinGeo.getAttribute('position'), tri.c)
        Triangle.getBarycoord(hit.point, va, vb, vc, bary)
        triangles.set([tri.a, tri.b, tri.c], i * 3)
        weights.set([bary.x, bary.y, bary.z], i * 3)
        hits++
      }
      points.push({ x: lm.x, y: lm.y, hit: Boolean(hit) })
    }
    const preview = await makePreview(renderer.domElement, points)
    return {
      version: CALIBRATION_VERSION,
      skinVertexCount: split.skin.positions.length / 3,
      triangles,
      weights,
      hits,
      total: LANDMARKS,
      preview,
    }
  } finally {
    skinGeo.dispose()
    eyeGeo.dispose()
    skinMat.dispose()
    eyeMat.dispose()
    map?.dispose()
    renderer.dispose()
  }
}
