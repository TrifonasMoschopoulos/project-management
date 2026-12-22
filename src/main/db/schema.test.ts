import { beforeEach, describe, expect, test } from 'vitest'
import * as helpers from './schemaTestHelpers'
import { closeDb, getDb } from './database'
import { createTables } from './schema'

describe('createTables', () => {
  beforeEach(() => {
    closeDb()
  })
  test('running it again on an existing database does not throw or touch metadata', () => {
    helpers.setLastUpdatedAt(helpers.OLD_TIMESTAMP)

    expect(() => createTables(getDb())).not.toThrow()

    const count = getDb().prepare('SELECT COUNT(*) AS count FROM metadata').get() as {
      count: number
    }
    expect(count.count).toBe(1)
    expect(helpers.getLastUpdatedAt()).toBe(helpers.OLD_TIMESTAMP)
  })
})
