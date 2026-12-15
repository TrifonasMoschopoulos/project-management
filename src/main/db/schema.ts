import { DatabaseSync } from "node:sqlite"

export function createTables(db: DatabaseSync): void {
    db.exec(`
        CREATE TABLE IF NOT EXISTS users (
            id              INTEGER PRIMARY KEY,
            username        TEXT NOT NULL UNIQUE,
            password_hash   TEXT NOT NULL,
            role            TEXT NOT NULL CHECK (role IN ('admin', 'supervisor'))
        )    
    `)
}