import type { CurrentUser, UserRole } from "../../shared/types"

let currentUser: CurrentUser | null = null

export function getCurrentUser(): CurrentUser | null {
    return currentUser
}

export function setCurrentUser(id: number, username: string, role: UserRole): void {
    currentUser = { id, username, role }
}

export function clearCurrentUser(): void {
    currentUser = null
}