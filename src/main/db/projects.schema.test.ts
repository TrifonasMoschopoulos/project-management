import { beforeEach, describe, expect, test } from 'vitest'
import { closeDb, getDb } from './database'
import * as helpers from './schemaTestHelpers'
import type { SuccessfulChange, UnsuccessfulChange } from './schemaTestHelpers'

// TEST: table constraints

describe('projects table', () => {
  beforeEach(() => {
    closeDb()
  })

  function insertProject(
    title: string | null,
    description: string | null,
    status: string | null
  ): void {
    getDb()
      .prepare('INSERT INTO projects (title, description, status) VALUES (?, ?, ?)')
      .run(title, description, status)
  }

  function getProject(title: string): unknown {
    return getDb()
      .prepare('SELECT title, description, status FROM projects WHERE title = ?')
      .get(title)
  }

  test('saves a project with title, description and a valid status', () => {
    insertProject('Alpha', 'First project', 'active')

    expect(getProject('Alpha')).toEqual({
      title: 'Alpha',
      description: 'First project',
      status: 'active'
    })
  })

  test('saves a project without description', () => {
    insertProject('Alpha', null, 'active')

    expect(getProject('Alpha')).toEqual({ title: 'Alpha', description: null, status: 'active' })
  })

  test('rejects a project without title', () => {
    expect(() => insertProject(null, 'First project', 'active')).toThrow()
  })

  test('rejects a project with title that already exists', () => {
    insertProject('Beta', 'Beta project', 'paused')

    expect(() => insertProject('Beta', 'Other description', 'completed')).toThrow()
  })

  test('rejects a project without status', () => {
    expect(() => insertProject('Alpha', 'First project', null)).toThrow()
  })

  for (const status of ['unknown', 'Active']) {
    test(`rejects a project with invalid status '${status}'`, () => {
      expect(() => insertProject('Alpha', 'First project', status)).toThrow()
    })
  }
})

// TEST: triggers update metadata

describe('metadata triggers on projects', () => {
  const successfulProjectChanges: SuccessfulChange[] = [
    {
      action: 'insert',
      sql: "INSERT INTO projects (title, description, status) VALUES ('Beta', 'Second project', 'active')"
    },
    { action: 'update', sql: "UPDATE projects SET status = 'paused' WHERE title = 'Alpha'" },
    { action: 'delete', sql: "DELETE FROM projects WHERE title = 'Alpha'" }
  ]

  const failedProjectChanges: UnsuccessfulChange[] = [
    {
      action: 'insert',
      reason: 'the title already exists',
      sql: "INSERT INTO projects (title, status) VALUES ('Alpha', 'active')",
      throws: true
    },
    {
      action: 'update',
      reason: 'the status is not valid',
      sql: "UPDATE projects SET status = 'unknown' WHERE title = 'Alpha'",
      throws: true
    },
    {
      action: 'delete',
      reason: 'no project matches',
      sql: "DELETE FROM projects WHERE title = 'Nothing'",
      throws: false
    }
  ]

  beforeEach(() => {
    closeDb()
    getDb().exec(
      "INSERT INTO projects (title, description, status) VALUES ('Alpha', 'First project', 'active')"
    )
    helpers.setLastUpdatedAt(helpers.OLD_TIMESTAMP)
  })

  helpers.testChangesMustTrigger(successfulProjectChanges)
  helpers.testFailChangesNotTrigger(failedProjectChanges)
})
