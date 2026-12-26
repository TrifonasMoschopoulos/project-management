import { getDb } from '../db/database'
import { Member } from '../../shared/memberTypes'

export function insertMember(full_name: string): number {
  const result = getDb().prepare('INSERT INTO members(full_name) VALUES (?)').run(full_name)
  return Number(result.lastInsertRowid)
}

export function updateMember(member: Member): void {
  const result = getDb()
    .prepare('UPDATE members SET full_name = ? WHERE id = ?')
    .run(member.full_name, member.id)

  if (!result.changes) throw new Error('NotFoundError')
}

export function deleteMember(id: number): void {
  const result = getDb().prepare('DELETE FROM members WHERE id = ?').run(id)
  if (!result.changes) throw new Error('NotFoundError')
}

export function getMembers(): Member[] {
  const rows = getDb().prepare('SELECT id, full_name FROM members').all() as {
    id: number
    full_name: string
  }[]
  return rows
}

export function getMemberById(id: number): Member | null {
  const result: Member | undefined = getDb()
    .prepare('SELECT id, full_name FROM members WHERE id = ?')
    .get(id) as { id: number; full_name: string }
  return result ?? null
}

export function getMemberByFullName(full_name: string): Member | null {
  const result: Member | undefined = getDb()
    .prepare('SELECT id, full_name FROM members WHERE full_name = ?')
    .get(full_name) as { id: number; full_name: string }
  return result ?? null
}
