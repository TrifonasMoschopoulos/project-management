import type { User, UserRole } from '../../shared/types'

let currentUser: User | null = null

export function getCurrentUser(): User | null {
  return currentUser
}

export function setCurrentUser(id: number, username: string, role: UserRole): void {
  currentUser = { id, username, role }
}

export function clearCurrentUser(): void {
  currentUser = null
}
