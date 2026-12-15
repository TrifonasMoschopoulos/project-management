import { DatabaseSync } from 'node:sqlite'
import { mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { createTables } from './schema'

let db: DatabaseSync | null = null

export function getDb(): DatabaseSync {
    if (db) return db

    const dir = join(process.cwd(), 'data')
    mkdirSync(dir, { recursive: true })

    db = new DatabaseSync(join(dir, 'project-management.db'))
    db.exec('PRAGMA foreign_keys = ON')
    createTables(db)

    return db
}
