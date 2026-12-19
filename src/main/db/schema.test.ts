import { beforeEach, describe, expect, test } from 'vitest'
import { closeDb, getDb } from './database'
import { createTables } from './schema'

// -- Constants and Helpers --

const OLD_TIMESTAMP = '2000-01-01 00:00:00'
const MAX_DIFFERENCE_MS = 2000

function getLastUpdatedAt(): string {
  const row = getDb().prepare('SELECT last_updated_at FROM metadata WHERE id = 1').get() as {
    last_updated_at: string
  }
  return row.last_updated_at
}

function setLastUpdatedAt(value: string): void {
  getDb().prepare('UPDATE metadata SET last_updated_at = ? WHERE id = 1').run(value)
}

function toMilliseconds(sqliteDate: string): number {
  return new Date(sqliteDate.replace(' ', 'T') + 'Z').getTime()
}

const successfulChanges = [
  {
    action: 'insert',
    sql: "INSERT INTO users (username, password_hash, role) VALUES ('maria', '123', 'admin')"
  },
  { action: 'update', sql: "UPDATE users SET role = 'supervisor' WHERE username = 'nikos'" },
  { action: 'delete', sql: "DELETE FROM users WHERE username = 'nikos'" }
]

const failedChanges = [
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

// -- Tests --

describe('metadata triggers on users', () => {
  const storedUser = {
    username: 'nikos',
    password_hash: 'hash',
    role: 'admin'
  }

  beforeEach(() => {
    closeDb()
    getDb().exec(
      `INSERT INTO users (username, password_hash, role) VALUES ('${storedUser.username}', '${storedUser.password_hash}', '${storedUser.role}')`
    )
    setLastUpdatedAt(OLD_TIMESTAMP)
  })

  // Successful changes
  for (const change of successfulChanges) {
    test(`a successful ${change.action} updates last_updated_at to the current time`, () => {
      getDb().exec(change.sql)

      const lastUpdatedAt = getLastUpdatedAt()
      expect(lastUpdatedAt).not.toBe(OLD_TIMESTAMP)

      const timeDifference = Math.abs(Date.now() - toMilliseconds(lastUpdatedAt))
      expect(timeDifference).toBeLessThan(MAX_DIFFERENCE_MS)
    })
  }

  // Unsuccessful changes
  for (const change of failedChanges) {
    test(`a failed ${change.action} (${change.reason}) keeps last_updated_at unchanged`, () => {
      if (change.throws) {
        expect(() => getDb().exec(change.sql)).toThrow()
      } else {
        getDb().exec(change.sql)
      }

      expect(getLastUpdatedAt()).toBe(OLD_TIMESTAMP)
    })
  }
})

describe('createTables', () => {
  beforeEach(() => {
    closeDb()
  })

  test('running it again on an existing database does not throw or touch metadata', () => {
    setLastUpdatedAt(OLD_TIMESTAMP)

    expect(() => createTables(getDb())).not.toThrow()

    const count = getDb().prepare('SELECT COUNT(*) AS count FROM metadata').get() as {
      count: number
    }
    expect(count.count).toBe(1)
    expect(getLastUpdatedAt()).toBe(OLD_TIMESTAMP)
  })
})
