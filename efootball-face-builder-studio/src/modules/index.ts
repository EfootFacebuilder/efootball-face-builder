/**
 * Future pipeline architecture.
 *
 * Phase 01 ships NO working AI / reconstruction code. This file only defines the contracts that
 * later phases implement, so each capability can be added as an isolated module without touching
 * the UI shell. Nothing in the UI may present a module as working until its status is 'available'.
 */
import type { Project } from '@/lib/types'

export type ModuleStatus = 'planned' | 'available'

export interface StudioModule {
  id: string
  name: string
  description: string
  status: ModuleStatus
  phase: number
}

export interface FaceDetectionResult {
  /** Normalised 0–1 bounding box per detected face, per photo id. */
  faces: Array<{ photoId: string; box: { x: number; y: number; width: number; height: number }; confidence: number }>
}

export interface MeshResult {
  /** Binary glTF (.glb) payload of the generated head. */
  glb: Blob
  vertexCount: number
  triangleCount: number
}

export interface CompatibilityReport {
  passed: boolean
  issues: Array<{ severity: 'error' | 'warning'; message: string }>
}

/** Contracts that later phases implement. */
export interface FaceDetector {
  detect(project: Project): Promise<FaceDetectionResult>
}
export interface FaceReconstructor {
  reconstruct(project: Project, detection: FaceDetectionResult): Promise<MeshResult>
}
export interface TextureGenerator {
  generate(project: Project, mesh: MeshResult): Promise<Blob>
}
export interface MeshExporter {
  exportGlb(mesh: MeshResult, texture?: Blob): Promise<Blob>
}
export interface CompatibilityChecker {
  check(mesh: MeshResult): Promise<CompatibilityReport>
}

export const ROADMAP: StudioModule[] = [
  { id: 'face-detection', name: 'AI face detection', description: 'Find and crop faces in each photo.', status: 'planned', phase: 2 },
  { id: 'face-reconstruction', name: '3D face reconstruction', description: 'Build a head mesh from a single photo.', status: 'planned', phase: 3 },
  { id: 'multi-view', name: 'Multi-view reconstruction', description: 'Combine front and profile photos into one mesh.', status: 'planned', phase: 3 },
  { id: 'texture', name: 'Texture generation', description: 'Project photo colour onto the mesh.', status: 'planned', phase: 4 },
  { id: 'mesh-processing', name: 'Mesh processing', description: 'Clean, retopologise and reduce polygons.', status: 'planned', phase: 4 },
  { id: 'uv', name: 'UV mapping', description: 'Unwrap the mesh for texturing.', status: 'planned', phase: 4 },
  { id: 'hair', name: 'Hair Studio', description: 'Add and style hair.', status: 'planned', phase: 5 },
  { id: 'face-editor', name: 'Face Editor', description: 'Adjust facial shape by hand.', status: 'planned', phase: 5 },
  { id: 'glb-export', name: 'GLB export', description: 'Download the finished head as .glb.', status: 'planned', phase: 6 },
  { id: 'compat', name: 'eFootball Compatibility Checker', description: 'Check the mesh against eFootball limits.', status: 'planned', phase: 6 },
]
