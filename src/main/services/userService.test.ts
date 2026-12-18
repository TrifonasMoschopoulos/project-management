import { beforeEach, describe, expect, test } from 'vitest'
import { closeDb } from '../db/database'
import { getCurrentUser, clearCurrentUser, setCurrentUser } from '../auth/session'
import { adminExists, createUser, login, logout } from './userService'
import { insertUser, getUser } from '../repositories/userRepository'
import { verifyPassword, hashPassword } from '../auth/password'
import type { CreateUserInput, LoginInput } from '../../shared/types'

const adminUser: CreateUserInput = {
  username: 'nikos',
  password: 'admin123',
  role: 'admin'
}

const supervisorUser: CreateUserInput = {
  username: 'maria',
  password: 'super123',
  role: 'supervisor'
}

const secondSupervisorUser: CreateUserInput = {
  username: 'dina',
  password: 'dina123',
  role: 'supervisor'
}

async function saveUserToDb(user: CreateUserInput): Promise<number> {
  const hash = await hashPassword(user.password)
  return insertUser(user.username, hash, user.role)
}

async function isSavedToDb(user: CreateUserInput): Promise<boolean> {
  const saved = getUser(user.username)
  if (saved == null) return false

  const correctPassword = await verifyPassword(user.password, saved.password_hash)
  return user.role === saved.role && correctPassword
}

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
    await createUser(adminUser)
    expect(adminExists()).toBe(true)
  })

  test('returns false when there are users but no admin', async () => {
    await saveUserToDb(supervisorUser)
    expect(adminExists()).toBe(false)
  })
})

describe('createUser', () => {
  // tests
  test('empty database: creates the first admin and logs them in', async () => {
    const user = await createUser(adminUser)
    expect(user.username).toBe(adminUser.username)
    expect(user.role).toBe(adminUser.role)

    expect(await isSavedToDb(adminUser)).toBe(true)
    expect(getCurrentUser()).toEqual(user) // check if logged-in
  })

  test('empty database: rejects a non-admin first user', async () => {
    await expect(createUser(supervisorUser)).rejects.toThrow('FirstUserMustBeAdminError')
  })

  test('db has users but no admin: allows creating an admin', async () => {
    await saveUserToDb(supervisorUser)

    const user = await createUser(adminUser)
    expect(user.username).toBe(adminUser.username)
    expect(user.role).toBe(adminUser.role)
    expect(await isSavedToDb(adminUser)).toBe(true)
    expect(getCurrentUser()).toEqual(user) // check if logged-in
  })

  test('db has users but no admin: rejects a non-admin user', async () => {
    await saveUserToDb(supervisorUser)

    await expect(createUser(secondSupervisorUser)).rejects.toThrow('FirstUserMustBeAdminError')
  })

  test('admin exists, nobody logged in: rejects', async () => {
    await createUser(adminUser)
    clearCurrentUser()

    await expect(createUser(supervisorUser)).rejects.toThrow('NoPermissionError')

    await expect(createUser(adminUser)).rejects.toThrow('NoPermissionError')
  })

  test('admin logged in: creates the user and stays logged in', async () => {
    await createUser(adminUser)
    const admin = getCurrentUser()

    const user = await createUser(supervisorUser)

    expect(user.username).toBe(supervisorUser.username)
    expect(user.role).toBe(supervisorUser.role)
    expect(await isSavedToDb(supervisorUser)).toBe(true)
    expect(getCurrentUser()).toEqual(admin)
  })

  test('supervisor logged in: rejects', async () => {
    await createUser(adminUser)
    const id = await saveUserToDb(supervisorUser)
    setCurrentUser(id, supervisorUser.username, supervisorUser.role)

    await expect(createUser(secondSupervisorUser)).rejects.toThrow('NoPermissionError')
  })

  test('rejects a blank password', async () => {
    await expect(createUser({ ...adminUser, password: '  ' })).rejects.toThrow(
      'EmptyCredentialsError'
    )
  })

  test('rejects a blank username', async () => {
    await expect(createUser({ ...adminUser, username: ' ' })).rejects.toThrow(
      'EmptyCredentialsError'
    )
  })

  test('rejects a username that already exists', async () => {
    await createUser(adminUser)

    await expect(createUser({ ...adminUser })).rejects.toThrow('AlreadyExistsError')

    await expect(createUser({ ...adminUser, password: 'other' })).rejects.toThrow(
      'AlreadyExistsError'
    )
  })
})

describe('login', () => {
  beforeEach(async () => {
    await createUser(adminUser) // connect automatically
    await createUser(supervisorUser)
    clearCurrentUser()
  })

  // helpers and constants
  function getCredentials(user: CreateUserInput): LoginInput {
    return { username: user.username, password: user.password }
  }

  // -- Success --
  test('admin logs in with correct credentials', async () => {
    const user = await login(getCredentials(adminUser))

    expect(user.username).toBe(adminUser.username)
    expect(user.role).toBe(adminUser.role)
    expect(getCurrentUser()).toEqual(user)
  })

  test('supervisor logs in with correct credentials', async () => {
    const user = await login(getCredentials(supervisorUser))

    expect(user.username).toBe(supervisorUser.username)
    expect(user.role).toBe(supervisorUser.role)
    expect(getCurrentUser()).toEqual(user)
  })

  // -- Failure --
  test('rejects when someone is already logged in', async () => {
    const admin = await login(getCredentials(adminUser))

    await expect(login(getCredentials(supervisorUser))).rejects.toThrow('AlreadyLoggedInError')
    expect(getCurrentUser()).toEqual(admin)
  })

  test('rejects a wrong password', async () => {
    await expect(login({ ...getCredentials(adminUser), password: 'wrong' })).rejects.toThrow(
      'InvalidCredentialsError'
    )
    expect(getCurrentUser()).toBeNull()
  })

  test('rejects an unknown username', async () => {
    await expect(login({ ...getCredentials(adminUser), username: 'uknown' })).rejects.toThrow(
      'InvalidCredentialsError'
    )
    expect(getCurrentUser()).toBeNull()
  })

  test('rejects a blank username', async () => {
    await expect(login({ ...getCredentials(adminUser), username: ' ' })).rejects.toThrow(
      'EmptyCredentialsError'
    )
    expect(getCurrentUser()).toBeNull()
  })

  test('rejects a blank password', async () => {
    await expect(login({ ...getCredentials(adminUser), password: '  ' })).rejects.toThrow(
      'EmptyCredentialsError'
    )
    expect(getCurrentUser()).toBeNull()
  })
})

describe('logout', () => {
  test('logs out the current user', async () => {
    await createUser(adminUser) // Connect automatically
    expect(getCurrentUser()).not.toBeNull()

    logout()

    expect(getCurrentUser()).toBeNull()
  })

  test('rejects when nobody is logged in', () => {
    expect(() => logout()).toThrow('NotLoggedInError')
    expect(getCurrentUser()).toBeNull()
  })
})
