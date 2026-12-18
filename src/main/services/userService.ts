import { getUser, insertUser, adminExists as adminExistsInDb } from '../repositories/userRepository'
import type { User, CreateUserInput, LoginInput } from '../../shared/types'
import { clearCurrentUser, getCurrentUser, setCurrentUser } from '../auth/session'
import { hashPassword, verifyPassword } from '../auth/password'

export async function createUser(user: CreateUserInput): Promise<User> {
  const hasAdmin = adminExistsInDb()
  const currentUser = getCurrentUser()

  // First launch: first user must be admin
  if (!hasAdmin && user.role !== 'admin') throw new Error('FirstUserMustBeAdminError')

  // No permission to create new user
  if (hasAdmin && (currentUser == null || currentUser.role !== 'admin'))
    throw new Error('NoPermissionError')

  if (!user.username.trim() || !user.password.trim()) throw new Error('EmptyCredentialsError')

  const usernameExists = getUser(user.username) != null
  if (usernameExists) throw new Error('AlreadyExistsError')

  // Insert user
  const password_hash = await hashPassword(user.password)
  const id = insertUser(user.username, password_hash, user.role)

  // After the creation of the first admin, login the admin.
  if (!hasAdmin) setCurrentUser(id, user.username, user.role)

  return { id, username: user.username, role: user.role }
}

export async function login(credentials: LoginInput): Promise<User> {
  if (getCurrentUser()) throw new Error('AlreadyLoggedInError')
  if (!credentials.username.trim() || !credentials.password.trim())
    throw new Error('EmptyCredentialsError')

  // Verify credentials
  const userInfo = getUser(credentials.username)
  if (!userInfo) throw new Error('InvalidCredentialsError')
  const correctPassword = await verifyPassword(credentials.password, userInfo.password_hash)
  if (!correctPassword) throw new Error('InvalidCredentialsError')

  setCurrentUser(userInfo.id, userInfo.username, userInfo.role)
  return { id: userInfo.id, username: userInfo.username, role: userInfo.role }
}

export function logout(): void {
  if (!getCurrentUser()) throw new Error('NotLoggedInError')

  clearCurrentUser()
}

export function adminExists(): boolean {
  return adminExistsInDb()
}
