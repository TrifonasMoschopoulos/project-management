import { getDb } from '../db/database'
import type { UserRole } from '../../shared/types'

export interface UserRow {
    id: number,
    username: string,
    password_hash: string,
    role: UserRole
}

export function insertUser(username: string, passwordHash: string, role: UserRole): number {
    const result = getDb()
        .prepare('INSERT INTO users (username, password_hash, role) VALUES (?, ?, ?)')
        .run(username, passwordHash, role)
    
    return Number(result.lastInsertRowid)
}

export function getUser(username: string): UserRow | null{
    const result = getDb()
        .prepare("SELECT * FROM users WHERE username = ?")
        .get(username) as UserRow | undefined  
    
    return result ?? null
}

export function adminExists(): boolean {
    const result = getDb()
        .prepare("SELECT * FROM users WHERE role = 'admin' LIMIT 1")
        .get() as UserRow | undefined

    return result ? true : false
}