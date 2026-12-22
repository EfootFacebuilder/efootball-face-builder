import { classifyVertices, type PartGeometry, type SplitInput, type SplitResult, type VertexGroup } from './template-split'

function buildPart(input: SplitInput, groups: VertexGroup[], wanted: VertexGroup): PartGeometry {
  const remap = new Map<number, number>()
  const source: number[] = []
  const indices: number[] = []
  const map = (v: number) => {
    let n = remap.get(v)
    if (n === undefined) {
      n = source.length
      remap.set(v, n)
      source.push(v)
    }
    return n
  }
  for (let t = 0; t + 2 < input.indices.length; t += 3) {
    const a = input.indices[t] ?? 0
    const b = input.indices[t + 1] ?? 0
    const c = input.indices[t + 2] ?? 0
    if (groups[a] === wanted && groups[b] === wanted && groups[c] === wanted) indices.push(map(a), map(b), map(c))
  }
  const positions = new Float32Array(source.length * 3)
  const uvs = new Float32Array(source.length * 2)
  source.forEach((v, i) => {
    positions[i * 3] = input.positions[v * 3] ?? 0
    positions[i * 3 + 1] = input.positions[v * 3 + 1] ?? 0
    positions[i * 3 + 2] = input.positions[v * 3 + 2] ?? 0
    uvs[i * 2] = input.uvs[v * 2] ?? 0
    uvs[i * 2 + 1] = input.uvs[v * 2 + 1] ?? 0
  })
  return { positions, uvs, indices: Uint32Array.from(indices), sourceIndex: Uint32Array.from(source) }
}

export function splitTemplate(input: SplitInput): SplitResult {
  const groups = classifyVertices(input)
  const skin = buildPart(input, groups, 'skin')
  const eye = buildPart(input, groups, 'eye')
  const hairVertexCount = groups.filter((g) => g === 'hair').length
  const kept = (skin.indices.length + eye.indices.length) / 3
  let hairTris = 0
  for (let t = 0; t + 2 < input.indices.length; t += 3) {
    const a = groups[input.indices[t] ?? 0]
    const b = groups[input.indices[t + 1] ?? 0]
    const c = groups[input.indices[t + 2] ?? 0]
    if (a === 'hair' && b === 'hair' && c === 'hair') hairTris++
  }
  const total = Math.floor(input.indices.length / 3)
  return { skin, eye, hairVertexCount, droppedTriangles: total - kept - hairTris }
}
