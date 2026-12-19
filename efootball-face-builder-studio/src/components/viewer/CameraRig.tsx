import { useEffect, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { Vector3 } from 'three'
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib'

export type CameraPresetKey = 'front' | 'left' | 'right' | 'back' | 'top'

export const CAMERA_TARGET = new Vector3(0, -0.1, 0)

/** The demo head faces +Z. "Left"/"Right" are the subject's own left and right sides. */
export const CAMERA_PRESETS: Record<CameraPresetKey, { label: string; position: [number, number, number] }> = {
  front: { label: 'Front', position: [0, 0.1, 4.6] },
  left: { label: 'Left', position: [4.6, 0.1, 0] },
  right: { label: 'Right', position: [-4.6, 0.1, 0] },
  back: { label: 'Back', position: [0, 0.1, -4.6] },
  top: { label: 'Top', position: [0, 4.6, 0.01] },
}

/** Smoothly moves the camera to a preset. Any manual touch on the controls cancels the move. */
export function CameraRig({ preset, nonce }: { preset: CameraPresetKey; nonce: number }) {
  const controls = useThree((s) => s.controls) as OrbitControlsImpl | null
  const camera = useThree((s) => s.camera)
  const invalidate = useThree((s) => s.invalidate)
  const goal = useRef<Vector3 | null>(null)

  useEffect(() => {
    goal.current = new Vector3(...CAMERA_PRESETS[preset].position)
    invalidate()
  }, [preset, nonce, invalidate])

  useEffect(() => {
    if (!controls) return
    const cancel = () => {
      goal.current = null
    }
    controls.addEventListener('start', cancel)
    return () => controls.removeEventListener('start', cancel)
  }, [controls])

  useFrame((_, delta) => {
    const g = goal.current
    if (!g || !controls) return
    const k = 1 - Math.exp(-delta * 9)
    camera.position.lerp(g, k)
    controls.target.lerp(CAMERA_TARGET, k)
    controls.update()
    if (camera.position.distanceTo(g) < 0.01) {
      camera.position.copy(g)
      controls.target.copy(CAMERA_TARGET)
      controls.update()
      goal.current = null
    } else {
      invalidate()
    }
  })

  return null
}
