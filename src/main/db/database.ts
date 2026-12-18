import { DatabaseSync } from 'node:sqlite'
import { mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { createTables } from './schema'

let db: DatabaseSync | null = null

export function getDb(): DatabaseSync {
  if (db) return db

  const dbPath = getDbPath()

  db = new DatabaseSync(dbPath)
  db.exec('PRAGMA foreign_keys = ON')
  createTables(db)
  return db
}

function getDbPath(): string {
  if (process.env.DB_PATH) return process.env.DB_PATH

  const dir = join(process.cwd(), 'data')
  mkdirSync(dir, { recursive: true })
  return join(dir, 'project-management.db')
}

export function closeDb(): void {
  db?.close()
  db = null
}
