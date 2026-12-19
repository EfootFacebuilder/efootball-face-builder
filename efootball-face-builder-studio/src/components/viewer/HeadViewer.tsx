import { Suspense, useState } from 'react'
import { Canvas } from '@react-three/fiber'
import { Grid, OrbitControls } from '@react-three/drei'
import { ErrorNotice } from '@/components/ui/EmptyState'
import { Icon } from '@/components/ui/Icon'
import { cn } from '@/lib/utils'
import { CAMERA_PRESETS, CAMERA_TARGET, CameraRig, type CameraPresetKey } from './CameraRig'
import { DemoHead } from './DemoHead'
import { ViewerBoundary, hasWebGL } from './ViewerBoundary'

const PRESET_ORDER: CameraPresetKey[] = ['front', 'left', 'right', 'back', 'top']

export default function HeadViewer() {
  const [preset, setPreset] = useState<CameraPresetKey>('front')
  const [nonce, setNonce] = useState(0)
  const [showGrid, setShowGrid] = useState(true)
  const [wireframe, setWireframe] = useState(false)
  const [webgl] = useState(hasWebGL)

  if (!webgl) {
    return (
      <div className="p-4">
        <ErrorNotice message="This browser cannot run WebGL, so the 3D viewer is unavailable. Try Chrome on Android and make sure hardware acceleration is on." />
      </div>
    )
  }

  const goTo = (key: CameraPresetKey) => {
    setPreset(key)
    setNonce((n) => n + 1)
  }

  return (
    <div className="relative h-full w-full touch-none bg-gradient-to-b from-ink-800 to-ink-950">
      <ViewerBoundary>
        <Canvas
          frameloop="demand"
          dpr={[1, 2]}
          camera={{ position: CAMERA_PRESETS.front.position, fov: 34, near: 0.1, far: 60 }}
          gl={{ antialias: true, powerPreference: 'high-performance' }}
        >
          <Suspense fallback={null}>
            <hemisphereLight args={['#dbe7ff', '#10131a', 0.9]} />
            <directionalLight position={[3, 4, 5]} intensity={2.2} />
            <directionalLight position={[-4, 2, -3]} intensity={0.9} color="#6ea4ff" />
            <DemoHead wireframe={wireframe} />
            {showGrid && (
              <Grid
                position={[0, -1.56, 0]}
                args={[20, 20]}
                cellSize={0.5}
                cellThickness={0.6}
                cellColor="#2a3340"
                sectionSize={2.5}
                sectionThickness={1.1}
                sectionColor="#2b7bff"
                fadeDistance={14}
                fadeStrength={1.4}
                infiniteGrid
              />
            )}
          </Suspense>
          <OrbitControls
            makeDefault
            target={CAMERA_TARGET.toArray()}
            enableDamping
            dampingFactor={0.12}
            minDistance={1.8}
            maxDistance={10}
            screenSpacePanning
          />
          <CameraRig preset={preset} nonce={nonce} />
        </Canvas>
      </ViewerBoundary>

      {/* DEMO label — always visible so the placeholder can never be mistaken for a result */}
      <div className="pointer-events-none absolute left-3 top-3 max-w-[78%] rounded-lg border border-amber-400/50 bg-black/70 px-3 py-2 backdrop-blur">
        <p className="text-sm font-bold text-amber-300">DEMO model</p>
        <p className="text-xs leading-snug text-mute-300">Placeholder shape. It is not generated from your photos.</p>
      </div>

      <p className="pointer-events-none absolute right-3 top-3 hidden rounded bg-black/60 px-2 py-1 text-[11px] text-mute-400 min-[420px]:block">
        1 finger rotate · 2 fingers pan / zoom
      </p>

      <div
        className="absolute inset-x-0 bottom-0 space-y-2 bg-gradient-to-t from-black/80 to-transparent px-3 pb-3 pt-10"
      >
        <div className="flex gap-2 overflow-x-auto pb-1" role="group" aria-label="Camera presets">
          {PRESET_ORDER.map((key) => (
            <button
              key={key}
              type="button"
              onClick={() => goTo(key)}
              aria-pressed={preset === key}
              className={cn(
                'min-h-11 shrink-0 rounded-full border px-4 text-sm font-semibold transition-colors',
                preset === key ? 'border-volt-500 bg-volt-500 text-white' : 'border-ink-500 bg-ink-800/90 text-mute-300 active:bg-ink-600',
              )}
            >
              {CAMERA_PRESETS[key].label}
            </button>
          ))}
        </div>
        <div className="flex gap-2">
          <Toggle on={showGrid} onClick={() => setShowGrid((v) => !v)} icon="grid" label="Grid" />
          <Toggle on={wireframe} onClick={() => setWireframe((v) => !v)} icon="cube" label="Wireframe" />
          <button
            type="button"
            onClick={() => goTo('front')}
            className="ml-auto inline-flex min-h-11 items-center gap-2 rounded-lg border border-ink-500 bg-ink-800/90 px-4 text-sm font-semibold text-mute-300 active:bg-ink-600"
          >
            <Icon name="reset" size={18} />
            Reset view
          </button>
        </div>
      </div>
    </div>
  )
}

function Toggle({ on, onClick, icon, label }: { on: boolean; onClick: () => void; icon: 'grid' | 'cube'; label: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={on}
      className={cn(
        'inline-flex min-h-11 items-center gap-2 rounded-lg border px-3.5 text-sm font-semibold transition-colors',
        on ? 'border-volt-500/70 bg-volt-500/20 text-volt-300' : 'border-ink-500 bg-ink-800/90 text-mute-400 active:bg-ink-600',
      )}
    >
      <Icon name={icon} size={18} />
      {label}
    </button>
  )
}
