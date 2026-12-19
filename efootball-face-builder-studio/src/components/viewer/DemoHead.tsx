/**
 * DEMO placeholder head built from primitive shapes.
 * It is NOT generated from any photo and carries no AI result — it only exists so the viewer,
 * camera presets, lighting and grid can be exercised before reconstruction modules exist.
 * The head faces +Z.
 */
interface Props {
  wireframe: boolean
}

export function DemoHead({ wireframe }: Props) {
  const skin = { color: '#8f9bb0', roughness: 0.62, metalness: 0.05, wireframe } as const
  const dark = { color: '#161a20', roughness: 0.5 } as const

  return (
    <group name="demo-head">
      {/* cranium */}
      <mesh position={[0, 0.15, 0]} scale={[0.82, 1, 0.92]}>
        <sphereGeometry args={[1, 64, 48]} />
        <meshStandardMaterial {...skin} />
      </mesh>
      {/* jaw */}
      <mesh position={[0, -0.55, 0.12]} scale={[0.62, 0.6, 0.7]}>
        <sphereGeometry args={[1, 48, 32]} />
        <meshStandardMaterial {...skin} />
      </mesh>
      {/* neck */}
      <mesh position={[0, -1.15, -0.05]}>
        <cylinderGeometry args={[0.36, 0.42, 0.8, 32]} />
        <meshStandardMaterial {...skin} />
      </mesh>
      {/* nose */}
      <mesh position={[0, -0.1, 0.95]} rotation={[Math.PI / 2, 0, 0]}>
        <coneGeometry args={[0.11, 0.32, 24]} />
        <meshStandardMaterial {...skin} />
      </mesh>
      {/* ears */}
      {[-1, 1].map((side) => (
        <mesh key={side} position={[side * 0.8, 0.02, -0.02]} scale={[0.12, 0.28, 0.17]}>
          <sphereGeometry args={[1, 24, 16]} />
          <meshStandardMaterial {...skin} />
        </mesh>
      ))}
      {/* eyes + brows */}
      {[-1, 1].map((side) => (
        <group key={side}>
          <mesh position={[side * 0.32, 0.2, 0.8]}>
            <sphereGeometry args={[0.07, 16, 16]} />
            <meshStandardMaterial {...dark} />
          </mesh>
          <mesh position={[side * 0.32, 0.36, 0.78]} rotation={[0, 0, side * -0.08]}>
            <boxGeometry args={[0.26, 0.035, 0.05]} />
            <meshStandardMaterial {...dark} />
          </mesh>
        </group>
      ))}
      {/* mouth */}
      <mesh position={[0, -0.46, 0.8]}>
        <boxGeometry args={[0.3, 0.035, 0.05]} />
        <meshStandardMaterial {...dark} />
      </mesh>
    </group>
  )
}
