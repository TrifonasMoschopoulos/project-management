import { beforeEach, describe, expect, test } from 'vitest'
import { closeDb, getDb } from './database'
import * as helpers from './schemaTestHelpers'
import type { SuccessfulChange, UnsuccessfulChange } from './schemaTestHelpers'

// TEST: table constraints
describe('users table', () => {
  beforeEach(() => {
    closeDb()
  })

  function insertUserRow(
    username: string | null,
    passwordHash: string | null,
    role: string | null
  ): void {
    getDb()
      .prepare('INSERT INTO users (username, password_hash, role) VALUES (?, ?, ?)')
      .run(username, passwordHash, role)
  }

  function getUserRow(username: string): unknown {
    return getDb()
      .prepare('SELECT username, password_hash, role FROM users WHERE username = ?')
      .get(username)
  }

  test('saves a user with username, password hash and a valid role', () => {
    insertUserRow('nikos', 'hash', 'admin')

    expect(getUserRow('nikos')).toEqual({
      username: 'nikos',
      password_hash: 'hash',
      role: 'admin'
    })
  })

  const usersWithMissingField: {
    field: string
    values: [string | null, string | null, string | null]
  }[] = [
    { field: 'username', values: [null, 'hash', 'admin'] },
    { field: 'password_hash', values: ['nikos', null, 'admin'] },
    { field: 'role', values: ['nikos', 'hash', null] }
  ]

  for (const user of usersWithMissingField) {
    test(`rejects a user without ${user.field}`, () => {
      expect(() => insertUserRow(...user.values)).toThrow()
    })
  }

  for (const role of ['boss', 'Admin']) {
    test(`rejects a user with invalid role '${role}'`, () => {
      expect(() => insertUserRow('nikos', 'hash', role)).toThrow()
    })
  }

  test('rejects a username that already exists', () => {
    insertUserRow('nikos', 'hash', 'admin')

    expect(() => insertUserRow('nikos', 'other-hash', 'supervisor')).toThrow()
  })
})

// TEST: if triggers update metadata
describe('metadata triggers on users', () => {
  const storedUser = {
    username: 'nikos',
    password_hash: 'hash',
    role: 'admin'
  }

  const successfulChanges: SuccessfulChange[] = [
    {
      action: 'insert',
      sql: "INSERT INTO users (username, password_hash, role) VALUES ('maria', '123', 'admin')"
    },
    { action: 'update', sql: "UPDATE users SET role = 'supervisor' WHERE username = 'nikos'" },
    { action: 'delete', sql: "DELETE FROM users WHERE username = 'nikos'" }
  ]

  const failedChanges: UnsuccessfulChange[] = [
    {
      action: 'insert',
      reason: 'the username already exists',
      sql: "INSERT INTO users (username, password_hash, role) VALUES ('nikos', 'hash', 'admin')",
      throws: true
    },
    {
      action: 'update',
      reason: 'the role is not valid',
      sql: "UPDATE users SET role = 'boss' WHERE username = 'nikos'",
      throws: true
    },
    {
      action: 'delete',
      reason: 'no user matches',
      sql: "DELETE FROM users WHERE username = 'nobody'",
      throws: false
    }
  ]

  beforeEach(() => {
    closeDb()
    getDb().exec(
      `INSERT INTO users (username, password_hash, role) VALUES ('${storedUser.username}', '${storedUser.password_hash}', '${storedUser.role}')`
    )
    helpers.setLastUpdatedAt(helpers.OLD_TIMESTAMP)
  })

  helpers.testChangesMustTrigger(successfulChanges)
  helpers.testFailChangesNotTrigger(failedChanges)
})
