import { GLTFLoader, type GLTF } from 'three-stdlib'
import type { BufferAttribute, InterleavedBufferAttribute, Material, Mesh, Object3D, SkinnedMesh, Texture } from 'three'
import { splitTemplate } from './template-parts'
import type { SplitResult } from './template-split'

export interface LoadedTemplate {
  split: SplitResult
  map: Texture | null
  jointNames: string[]
}

type Attr = BufferAttribute | InterleavedBufferAttribute

function readAttr(attr: Attr | undefined, size: number, name: string): Float32Array {
  if (!attr) throw new Error(`Template mesh has no ${name} data.`)
  const out = new Float32Array(attr.count * size)
  for (let i = 0; i < attr.count; i++) {
    for (let k = 0; k < size; k++) out[i * size + k] = attr.getComponent(i, k)
  }
  return out
}

function findMesh(root: Object3D): Mesh | null {
  const stack: Object3D[] = [root]
  while (stack.length > 0) {
    const o = stack.pop()
    if (!o) break
    if ((o as Mesh).isMesh) return o as Mesh
    stack.push(...o.children)
  }
  return null
}

function firstMap(material: Material | Material[]): Texture | null {
  const m = Array.isArray(material) ? material[0] : material
  return (m as { map?: Texture | null } | undefined)?.map ?? null
}

export async function loadTemplate(blob: Blob): Promise<LoadedTemplate> {
  const buffer = await blob.arrayBuffer()
  const gltf = await new Promise<GLTF>((resolve, reject) => {
    new GLTFLoader().parse(buffer, '', resolve, (e) => reject(new Error(e instanceof Error ? e.message : 'Could not read the template model.')))
  })
  const mesh = findMesh(gltf.scene)
  if (!mesh) throw new Error('The template has no mesh.')
  const geo = mesh.geometry
  const bones = (mesh as SkinnedMesh).skeleton?.bones ?? []
  const index = geo.index
  if (!index) throw new Error('The template mesh is not indexed.')
  const indices = new Uint32Array(index.count)
  for (let i = 0; i < index.count; i++) indices[i] = index.getX(i)
  const split = splitTemplate({
    positions: readAttr(geo.getAttribute('position'), 3, 'position'),
    uvs: readAttr(geo.getAttribute('uv'), 2, 'UV'),
    indices,
    skinIndex: readAttr(geo.getAttribute('skinIndex'), 4, 'skin index'),
    skinWeight: readAttr(geo.getAttribute('skinWeight'), 4, 'skin weight'),
    jointNames: bones.map((b) => b.name),
  })
  return { split, map: firstMap(mesh.material), jointNames: bones.map((b) => b.name) }
}
