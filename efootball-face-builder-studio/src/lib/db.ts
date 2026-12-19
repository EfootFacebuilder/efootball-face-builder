import { openDB, type DBSchema, type IDBPDatabase } from 'idb'
import type { Project } from './types'

interface StudioDB extends DBSchema {
  projects: {
    key: string
    value: Project
    indexes: { 'by-updated': number }
  }
}

const DB_NAME = 'efb-studio'
const DB_VERSION = 1

let dbPromise: Promise<IDBPDatabase<StudioDB>> | null = null

function getDb() {
  if (!('indexedDB' in globalThis)) {
    return Promise.reject(new Error('This browser does not support local storage (IndexedDB).'))
  }
  dbPromise ??= openDB<StudioDB>(DB_NAME, DB_VERSION, {
    upgrade(db) {
      const store = db.createObjectStore('projects', { keyPath: 'id' })
      store.createIndex('by-updated', 'updatedAt')
    },
  }).catch((err) => {
    dbPromise = null
    throw err
  })
  return dbPromise
}

export async function listProjects(): Promise<Project[]> {
  const db = await getDb()
  const all = await db.getAll('projects')
  return all.sort((a, b) => b.updatedAt - a.updatedAt)
}

export async function getProject(id: string): Promise<Project | undefined> {
  return (await getDb()).get('projects', id)
}

export async function putProject(project: Project): Promise<void> {
  try {
    await (await getDb()).put('projects', project)
  } catch (err) {
    if (err instanceof DOMException && err.name === 'QuotaExceededError') {
      throw new Error('Not enough device storage to save this project. Remove some photos or free up space.')
    }
    throw err
  }
}

export async function deleteProject(id: string): Promise<void> {
  await (await getDb()).delete('projects', id)
}

export async function clearAllProjects(): Promise<void> {
  await (await getDb()).clear('projects')
}
