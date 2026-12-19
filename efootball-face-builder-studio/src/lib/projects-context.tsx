import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import * as db from './db'
import type { PhotoEntry, PhotoMode, Project } from './types'
import { errorMessage, uid } from './utils'

interface ProjectsState {
  projects: Project[]
  loading: boolean
  error: string | null
  reload: () => Promise<void>
  createProject: (input: { name: string; mode: PhotoMode; photos: PhotoEntry[] }) => Promise<Project>
  updateProject: (id: string, patch: Partial<Pick<Project, 'name' | 'mode' | 'photos'>>) => Promise<Project>
  renameProject: (id: string, name: string) => Promise<void>
  removeProject: (id: string) => Promise<void>
  clearAll: () => Promise<void>
}

const Ctx = createContext<ProjectsState | null>(null)

export function ProjectsProvider({ children }: { children: ReactNode }) {
  const [projects, setProjects] = useState<Project[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const reload = useCallback(async () => {
    try {
      setProjects(await db.listProjects())
      setError(null)
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void reload()
  }, [reload])

  const createProject = useCallback<ProjectsState['createProject']>(async ({ name, mode, photos }) => {
    const now = Date.now()
    const project: Project = { id: uid(), name: name.trim(), mode, photos, createdAt: now, updatedAt: now }
    await db.putProject(project)
    setProjects((prev) => [project, ...prev])
    return project
  }, [])

  const updateProject = useCallback<ProjectsState['updateProject']>(async (id, patch) => {
    const current = await db.getProject(id)
    if (!current) throw new Error('This project no longer exists.')
    const next: Project = { ...current, ...patch, name: (patch.name ?? current.name).trim(), updatedAt: Date.now() }
    await db.putProject(next)
    setProjects((prev) => [next, ...prev.filter((p) => p.id !== id)])
    return next
  }, [])

  const renameProject = useCallback(
    async (id: string, name: string) => {
      await updateProject(id, { name })
    },
    [updateProject],
  )

  const removeProject = useCallback(async (id: string) => {
    await db.deleteProject(id)
    setProjects((prev) => prev.filter((p) => p.id !== id))
  }, [])

  const clearAll = useCallback(async () => {
    await db.clearAllProjects()
    setProjects([])
  }, [])

  const value = useMemo(
    () => ({ projects, loading, error, reload, createProject, updateProject, renameProject, removeProject, clearAll }),
    [projects, loading, error, reload, createProject, updateProject, renameProject, removeProject, clearAll],
  )
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useProjects(): ProjectsState {
  const ctx = useContext(Ctx)
  if (!ctx) throw new Error('useProjects must be used inside <ProjectsProvider>')
  return ctx
}
