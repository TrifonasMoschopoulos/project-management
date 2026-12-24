import { DatabaseSync } from 'node:sqlite'
import { PROJECT_STATUS_VALUES } from '../../shared/types'
import { Task_Status_Values } from '../../shared/taskTypes'

export function createTables(db: DatabaseSync): void {
  const projectStatusSql = PROJECT_STATUS_VALUES.map((s) => `'${s}'`).join(', ')
  const taskStatusSql = Task_Status_Values.map((t) => `'${t}'`).join(', ')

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

        CREATE TABLE IF NOT EXISTS projects (
            id              INTEGER PRIMARY KEY,
            title           TEXT NOT NULL UNIQUE,
            description     TEXT,
            status          TEXT NOT NULL CHECK (status IN (${projectStatusSql}))
        );

        CREATE TABLE IF NOT EXISTS tasks(
            id              INTEGER PRIMARY KEY,
            projectId       INTEGER NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
            title           TEXT NOT NULL UNIQUE,
            description     TEXT,
            status          TEXT NOT NULL CHECK(status IN (${taskStatusSql})) 
        );
        
        -- TRIGGERS

        -- User triggers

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

        -- Project triggers
        CREATE TRIGGER IF NOT EXISTS projects_insert_update_metadata
        AFTER INSERT ON projects
        BEGIN
            UPDATE metadata SET last_updated_at = datetime('now') WHERE id=1;
        END;

        CREATE TRIGGER IF NOT EXISTS projects_update_update_metadata
        AFTER UPDATE ON projects
        BEGIN 
            UPDATE metadata SET last_updated_at = datetime('now') WHERE id=1;
        END;

        CREATE TRIGGER IF NOT EXISTS projects_delete_update_metadata
        AFTER DELETE ON projects
        BEGIN 
            UPDATE metadata SET last_updated_at = datetime('now') WHERE id=1;
        END;


        -- Task triggers

        CREATE TRIGGER IF NOT EXISTS tasks_insert_update_metadata
        AFTER INSERT ON tasks
        BEGIN
            UPDATE metadata SET last_updated_at = datetime('now') WHERE id=1;
        END;

        CREATE TRIGGER IF NOT EXISTS tasks_update_update_metadata
        AFTER UPDATE ON tasks
        BEGIN
            UPDATE metadata SET last_updated_at = datetime('now') WHERE id=1;
        END;

        CREATE TRIGGER IF NOT EXISTS tasks_delete_update_metadata
        AFTER DELETE ON tasks
        BEGIN
            UPDATE metadata SET last_updated_at = datetime('now') WHERE id=1;
        END;
    `)
}
