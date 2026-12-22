/**
 * Splits a face template mesh into parts. In the reference template (eFootball-style atlas)
 * the hair strands sit in the right half of the atlas (u >= 0.5), eyeballs are bound to eye bones,
 * and everything else (face, ears, neck, eyelids) is skin.
 */
export const SPLIT_VERSION = 1
export const HAIR_U = 0.5

export type VertexGroup = 'skin' | 'eye' | 'hair'

export interface SplitInput {
  positions: ArrayLike<number>
  uvs: ArrayLike<number>
  indices: ArrayLike<number>
  skinIndex: ArrayLike<number>
  skinWeight: ArrayLike<number>
  jointNames: string[]
}

export interface PartGeometry {
  positions: Float32Array
  uvs: Float32Array
  indices: Uint32Array
  /** Index of each part vertex in the original template. */
  sourceIndex: Uint32Array
}

export interface SplitResult {
  skin: PartGeometry
  eye: PartGeometry
  hairVertexCount: number
  droppedTriangles: number
}

function dominantJoint(input: SplitInput, v: number): string {
  let best = 0
  let bestW = -1
  for (let k = 0; k < 4; k++) {
    const w = input.skinWeight[v * 4 + k] ?? 0
    if (w > bestW) {
      bestW = w
      best = k
    }
  }
  return input.jointNames[input.skinIndex[v * 4 + best] ?? 0] ?? ''
}

export function classifyVertices(input: SplitInput): VertexGroup[] {
  const count = Math.floor(input.positions.length / 3)
  const groups: VertexGroup[] = []
  for (let v = 0; v < count; v++) {
    const joint = dominantJoint(input, v)
    if (joint.startsWith('skf_eye_') && !joint.startsWith('skf_eyelid')) groups.push('eye')
    else if ((input.uvs[v * 2] ?? 0) >= HAIR_U) groups.push('hair')
    else groups.push('skin')
  }
  return groups
}
