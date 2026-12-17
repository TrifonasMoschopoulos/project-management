import { beforeEach, describe, expect, test } from 'vitest'
import { closeDb } from '../db/database'
import { getCurrentUser, clearCurrentUser, setCurrentUser } from '../auth/session'
import { adminExists, createUser } from './userService'
import { insertUser, getUser } from '../repositories/userRepository'
import { verifyPassword } from '../auth/password'
import type { UserRole } from '../../shared/types'

// Before each test: new empty database, nobody is logged-in
beforeEach(() => {
  closeDb()
  clearCurrentUser()
})

describe('adminExists', () => {
  test('returns false on an empty database', () => {
    expect(adminExists()).toBe(false)
  })

  test('returns true after the first admin is created', async () => {
    await createUser({ username: 'nikos', password: 'test123', role: 'admin' })
    expect(adminExists()).toBe(true)
  })

  test('returns false when there are users but no admin', () => {
    insertUser('maria2', 'not-a-real-hash', 'supervisor')
    expect(adminExists()).toBe(false)
  })
})

describe('createUser', () => {
  // helpers
  async function createFirstAdmin(): Promise<void> {
    await createUser({ username: 'nikos', password: 'test123', role: 'admin' })
  }

  async function savedToDb(username: string, password: string, role: UserRole): Promise<boolean> {
    const saved = getUser(username)
    if (saved == null) return false
    
    const correctPassword = await verifyPassword(password, saved.password_hash)
    return role === saved.role && correctPassword
  }

  // tests
  test('empty database: creates the first admin and logs them in', async () => {
    const user = await createUser({ username: 'nikos', password: 'test123', role: 'admin' })
    expect(user.username).toBe('nikos')
    expect(user.role).toBe('admin')

    expect(await savedToDb(user.username, 'test123', user.role)).toBe(true)
    expect(getCurrentUser()).toEqual(user) // check if logged-in
  })

  test('empty database: rejects a non-admin first user', async () => {
    await expect(
      createUser({ username: 'maria', password: 'test123', role: 'supervisor' })
    ).rejects.toThrow('FirstUserMustBeAdminError')
  })

  test('db has users but no admin: allows creating an admin', async () => {
    insertUser('maria', 'not-a-real-hash', 'supervisor')

    const user = await createUser({ username: 'nikos', password: 'test123', role: 'admin' })
    expect(user.username).toBe('nikos')
    expect(user.role).toBe('admin')
    expect(await savedToDb(user.username, 'test123', user.role)).toBe(true)
    expect(getCurrentUser()).toEqual(user) // check if logged-in
  })

  test('db has users but no admin: rejects a non-admin user', async () => {
    insertUser('maria', 'not-a-real-hash', 'supervisor')

    await expect(
      createUser({ username: 'eleni', password: 'test123', role: 'supervisor' })
    ).rejects.toThrow('FirstUserMustBeAdminError')
  })

  test('admin exists, nobody logged in: rejects', async () => {
    await createFirstAdmin()
    clearCurrentUser()

    await expect(
      createUser({ username: 'maria', password: 'test123', role: 'supervisor' })
    ).rejects.toThrow('NoPermissionError')
  })

  test('admin logged in: creates the user and stays logged in', async () => {
    await createFirstAdmin()
    const admin = getCurrentUser()

    const user = await createUser({ username: 'maria', password: 'test123', role: 'supervisor' })

    expect(user.username).toBe('maria')
    expect(user.role).toBe('supervisor')
    expect(await savedToDb(user.username, 'test123', user.role)).toBe(true)
    expect(getCurrentUser()).toEqual(admin)
  })

  test('supervisor logged in: rejects', async () => {
    await createFirstAdmin()
    const id = insertUser('maria', 'not-a-real-hash', 'supervisor')
    setCurrentUser(id, 'maria', 'supervisor')

    await expect(
      createUser({ username: 'eleni', password: 'test123', role: 'supervisor' })
    ).rejects.toThrow('NoPermissionError')
  })

  test('rejects a blank password', async () => {
    await expect(createUser({ username: 'nikos', password: '', role: 'admin' })).rejects.toThrow(
      'EmptyCredentialsError'
    )
  })

  test('rejects a blank username', async () => {
    await expect(
      createUser({ username: '  ', password: 'test123', role: 'admin' })
    ).rejects.toThrow('EmptyCredentialsError')
  })

  test('rejects a username that already exists', async () => {
    await createFirstAdmin()

    await expect(
      createUser({ username: 'nikos', password: 'other', role: 'admin' })
    ).rejects.toThrow('AlreadyExistsError')
  })
})
