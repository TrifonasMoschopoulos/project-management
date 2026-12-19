import { DatabaseSync } from 'node:sqlite'

export function createTables(db: DatabaseSync): void {
  db.exec(`
        CREATE TABLE IF NOT EXISTS users (
            id              INTEGER PRIMARY KEY,
            username        TEXT NOT NULL UNIQUE,
            password_hash   TEXT NOT NULL,
            role            TEXT NOT NULL CHECK (role IN ('admin', 'supervisor'))
        );
            
        CREATE TABLE IF NOT EXISTS metadata (
            id              INTEGER PRIMARY KEY,
            last_updated_at TEXT NOT NULL -- UTC timezone
        );
        
        INSERT OR IGNORE INTO metadata (id, last_updated_at) VALUES (1, datetime('now'));
    
        
        -- TRIGGERS

        CREATE TRIGGER IF NOT EXISTS users_insert_update_metadata
        AFTER INSERT ON users
        BEGIN
            UPDATE metadata SET last_updated_at = datetime('now') WHERE id=1;
        END;

        CREATE TRIGGER IF NOT EXISTS users_update_update_metadata
        AFTER UPDATE ON users
        BEGIN 
            UPDATE metadata SET last_updated_at = datetime('now') WHERE id=1;
        END;

        CREATE TRIGGER IF NOT EXISTS users_delete_update_metadata
        AFTER DELETE ON users
        BEGIN 
            UPDATE metadata SET last_updated_at = datetime('now') WHERE id=1;
        END;
    `)
}
