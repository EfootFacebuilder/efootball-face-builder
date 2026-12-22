/**
 * Face template inspection. A "template" is a GLB that defines the STRUCTURE our output must follow
 * (skeleton, face bones, UV atlas, single material). It is only read locally; nothing is uploaded.
 */

export const REQUIRED_BONES = ['sk_head', 'skf_jaw', 'skf_eye_l', 'skf_eye_r'] as const

export interface TemplateTexture {
  name: string
  width: number
  height: number
}

export interface TemplateInfo {
  generator: string
  fileSize: number
  meshCount: number
  vertexCount: number
  triangleCount: number
  jointCount: number
  skinned: boolean
  materialCount: number
  textures: TemplateTexture[]
  faceBones: string[]
  hairBoneCount: number
  missingBones: string[]
  warnings: string[]
}

export interface Calibration {
  version: number
  skinVertexCount: number
  /** Per MediaPipe landmark: 3 skin-mesh vertex indices (-1 if the landmark hit nothing). */
  triangles: Int32Array
  /** Per landmark: 3 barycentric weights for those vertices. */
  weights: Float32Array
  hits: number
  total: number
  /** Small JPEG of the template render with detected landmarks drawn on it. */
  preview: Blob | null
}

export interface TemplateRecord {
  id: 'active'
  name: string
  blob: Blob
  info: TemplateInfo
  importedAt: number
  calibration?: Calibration
}

interface GltfAccessor {
  count: number
}
interface GltfPrimitive {
  attributes: Record<string, number>
  indices?: number
}
interface GltfMesh {
  primitives: GltfPrimitive[]
}
interface GltfNode {
  name?: string
}
interface GltfSkin {
  joints: number[]
}
interface GltfImage {
  name?: string
  bufferView?: number
}
interface GltfBufferView {
  byteOffset?: number
  byteLength: number
}
interface GltfJson {
  asset?: { generator?: string }
  nodes?: GltfNode[]
  meshes?: GltfMesh[]
  skins?: GltfSkin[]
  materials?: unknown[]
  accessors?: GltfAccessor[]
  images?: GltfImage[]
  bufferViews?: GltfBufferView[]
}

const MAGIC_GLTF = 0x46546c67
const CHUNK_JSON = 0x4e4f534a
const CHUNK_BIN = 0x004e4942
const PNG_SIGNATURE = 0x89504e47

export async function inspectTemplate(file: Blob): Promise<TemplateInfo> {
  const buf = await file.arrayBuffer()
  if (buf.byteLength < 20) throw new Error('This file is too small to be a GLB model.')
  const view = new DataView(buf)
  if (view.getUint32(0, true) !== MAGIC_GLTF) throw new Error('This is not a binary glTF (.glb) file.')

  let json: GltfJson | null = null
  let binStart = -1
  let offset = 12
  while (offset + 8 <= buf.byteLength) {
    const len = view.getUint32(offset, true)
    const type = view.getUint32(offset + 4, true)
    const start = offset + 8
    if (start + len > buf.byteLength) throw new Error('The GLB file is damaged or incomplete.')
    if (type === CHUNK_JSON) {
      json = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, start, len))) as GltfJson
    } else if (type === CHUNK_BIN) {
      binStart = start
    }
    offset = start + len
  }
  if (!json) throw new Error('The GLB file has no model data.')

  const accessors = json.accessors ?? []
  const nodes = json.nodes ?? []
  const meshes = json.meshes ?? []

  let vertexCount = 0
  let triangleCount = 0
  for (const mesh of meshes) {
    for (const prim of mesh.primitives) {
      const posIndex = prim.attributes['POSITION']
      const verts = posIndex === undefined ? 0 : (accessors[posIndex]?.count ?? 0)
      const idxCount = prim.indices === undefined ? verts : (accessors[prim.indices]?.count ?? 0)
      vertexCount += verts
      triangleCount += Math.floor(idxCount / 3)
    }
  }

  const jointNames = new Set<string>()
  for (const skin of json.skins ?? []) {
    for (const j of skin.joints) {
      const name = nodes[j]?.name
      if (name) jointNames.add(name)
    }
  }
  const names = [...jointNames]
  const faceBones = names.filter((n) => n.startsWith('skf_') || n === 'sk_head')
  const hairBoneCount = names.filter((n) => n.startsWith('hair')).length
  const missingBones = REQUIRED_BONES.filter((b) => !jointNames.has(b))

  const textures: TemplateTexture[] = []
  for (const img of json.images ?? []) {
    let width = 0
    let height = 0
    const bv = img.bufferView === undefined ? undefined : json.bufferViews?.[img.bufferView]
    if (bv && binStart >= 0) {
      const p = binStart + (bv.byteOffset ?? 0)
      if (p + 24 <= buf.byteLength && view.getUint32(p) === PNG_SIGNATURE) {
        width = view.getUint32(p + 16)
        height = view.getUint32(p + 20)
      }
    }
    textures.push({ name: img.name ?? 'image', width, height })
  }

  const warnings: string[] = []
  if (jointNames.size === 0) warnings.push('No skeleton found. Output cannot be rigged like this template.')
  if (missingBones.length > 0) warnings.push(`Missing expected bones: ${missingBones.join(', ')}.`)
  if (vertexCount > 150000) warnings.push('Very high vertex count. Processing may be slow on this device.')

  return {
    generator: json.asset?.generator ?? 'unknown',
    fileSize: file.size,
    meshCount: meshes.length,
    vertexCount,
    triangleCount,
    jointCount: jointNames.size,
    skinned: jointNames.size > 0,
    materialCount: json.materials?.length ?? 0,
    textures,
    faceBones,
    hairBoneCount,
    missingBones,
    warnings,
  }
}
