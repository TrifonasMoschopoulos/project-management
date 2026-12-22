import { getDb } from '../db/database'
import { Project, ProjectStatus } from '../../shared/types'

export function insertProject(
  title: string,
  description: string | null,
  status: ProjectStatus
): number {
  const result = getDb()
    .prepare('INSERT INTO projects (title, description, status) VALUES (?, ?, ?)')
    .run(title, description, status)

  return Number(result.lastInsertRowid)
}

export function updateProject(project: Project): void {
  const result = getDb()
    .prepare(
      `UPDATE projects 
        SET title = ?, description = ?, status = ?
        WHERE id = ?
    `
    )
    .run(project.title, project.description, project.status, project.id)

  if (!result.changes) throw new Error('NotFoundError')
}

export function getProjects(): Project[] {
  const rows = getDb().prepare(`SELECT id, title, description, status FROM projects`).all() as {
    id: number
    title: string
    description: string
    status: ProjectStatus
  }[]

  return rows
}

export function getProjectById(id: number): Project | null {
  const result: Project | undefined = getDb()
    .prepare('SELECT id, title, description, status FROM projects WHERE id = ?')
    .get(id) as { id: number; title: string; description: string; status: ProjectStatus }

  return result ?? null
}

export function getProjectByTitle(title: string): Project | null {
  const result: Project | undefined = getDb()
    .prepare('SELECT id, title, description, status FROM projects WHERE title = ?')
    .get(title) as { id: number; title: string; description: string; status: ProjectStatus }

  return result ?? null
}
