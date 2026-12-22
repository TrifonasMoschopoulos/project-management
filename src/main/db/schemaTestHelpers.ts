import { getDb } from './database'
import { expect, test } from 'vitest'

export const OLD_TIMESTAMP = '2000-01-01 00:00:00'
export const MAX_DIFFERENCE_MS = 2000

export interface SuccessfulChange {
  action: string
  sql: string
}

export interface UnsuccessfulChange {
  action: string
  sql: string
  reason: string
  throws: boolean
}

export function getLastUpdatedAt(): string {
  const row = getDb().prepare('SELECT last_updated_at FROM metadata WHERE id = 1').get() as {
    last_updated_at: string
  }
  return row.last_updated_at
}

export function setLastUpdatedAt(value: string): void {
  getDb().prepare('UPDATE metadata SET last_updated_at = ? WHERE id = 1').run(value)
}

export function toMilliseconds(sqliteDate: string): number {
  return new Date(sqliteDate.replace(' ', 'T') + 'Z').getTime()
}

export function testChangesMustTrigger(changes: SuccessfulChange[]): void {
  for (const change of changes) {
    test(`a successful ${change.action} updates last_updated_at to the current time`, () => {
      getDb().exec(change.sql)

      const lastUpdatedAt = getLastUpdatedAt()
      expect(lastUpdatedAt).not.toBe(OLD_TIMESTAMP)

      const timeDifference = Math.abs(Date.now() - toMilliseconds(lastUpdatedAt))
      expect(timeDifference).toBeLessThan(MAX_DIFFERENCE_MS)
    })
  }
}

export function testFailChangesNotTrigger(changes: UnsuccessfulChange[]): void {
  for (const change of changes) {
    test(`a failed ${change.action} (${change.reason}) keeps last_updated_at unchanged`, () => {
      if (change.throws) {
        expect(() => getDb().exec(change.sql)).toThrow()
      } else {
        getDb().exec(change.sql)
      }

      expect(getLastUpdatedAt()).toBe(OLD_TIMESTAMP)
    })
  }
}
