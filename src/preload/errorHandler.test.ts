import { describe, expect, test } from 'vitest'
import { unwrapMessage } from './errorHandler'

// -- Constants and Helpers --

const PREFIX = 'Error invoking remote method '
const ERROR_TYPES = ['Error', 'TypeError']
const CHANNELS = ['users:createUser', 'users:login', 'projects:save']
const PAYLOADS = ['AlreadyExistsError', 'InvalidCredentialsError']

function wrap(prefix: string, channel: string, errorType: string, payload: string): string {
  return `${prefix}'${channel}': ${errorType}: ${payload}`
}

// -- Tests --

describe('unwrapMessage', () => {
  // --- 1. Success: Returns payload ---
  for (const channel of CHANNELS) {
    for (const errorType of ERROR_TYPES) {
      test(`unwraps ${errorType} on ${channel}`, () => {
        const message = wrap(PREFIX, channel, errorType, PAYLOADS[0])
        expect(unwrapMessage(channel, message)).toBe(PAYLOADS[0])
      })
    }
  }

  // --- 2. Different prefix: Returns message unchanged ---
  test('returns the message unchanged when the prefix is different', () => {
    const wrongPrefix = 'Error calling remote method '
    const message = wrap(wrongPrefix, CHANNELS[0], ERROR_TYPES[1], PAYLOADS[0])
    expect(unwrapMessage(CHANNELS[0], message)).toBe(message)
  })

  test('returns the message unchanged when the prefix differs only in case', () => {
    const wrongPrefix = 'error invoking remote method '
    const message = wrap(wrongPrefix, CHANNELS[1], ERROR_TYPES[0], PAYLOADS[1])
    expect(unwrapMessage(CHANNELS[1], message)).toBe(message)
  })

  // --- 3. Correct prefix, but wrong (or missing) channel ---
  test('returns the message unchanged when the channel is missing', () => {
    const message = wrap(PREFIX, '', ERROR_TYPES[0], PAYLOADS[1])
    expect(unwrapMessage(CHANNELS[1], message)).toBe(message)
  })

  test('returns the message unchanged when the channel is different', () => {
    const message = wrap(PREFIX, CHANNELS[0], ERROR_TYPES[0], PAYLOADS[0])
    expect(unwrapMessage(CHANNELS[1], message)).toBe(message)
  })

  // --- 4. After the channel the character ":" is missing ---
  test('returns the message unchanged when ":" is missing after the channel', () => {
    const message = `${PREFIX}'${CHANNELS[0]}' ${ERROR_TYPES[1]}: ${PAYLOADS[1]}`
    expect(unwrapMessage(CHANNELS[0], message)).toBe(message)
  })

  // --- 5. There is no other ": " after the channel ---
  test('returns the rest of the message when there is no error type', () => {
    const payloadWithNoType = 'database is locked'
    const message = `${PREFIX}'${CHANNELS[1]}': ${payloadWithNoType}`
    expect(unwrapMessage(CHANNELS[1], message)).toBe(payloadWithNoType)
  })

  // --- 6. Payload includes more ":" ---
  test('keeps every ":" that belongs to the payload', () => {
    const payloadWithColons = 'Bad Request: Could not open the database'
    const message = wrap(PREFIX, CHANNELS[0], ERROR_TYPES[1], payloadWithColons)
    expect(unwrapMessage(CHANNELS[0], message)).toBe(payloadWithColons)
  })
})
