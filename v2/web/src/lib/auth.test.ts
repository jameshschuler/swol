import { describe, expect, it } from 'vitest'
import { isEmailCode, loginErrorMessage } from './auth'

describe('loginErrorMessage', () => {
  it.each([
    ['otp_expired', /wrong or has expired/],
    ['over_email_send_rate_limit', /Too many tries/],
    ['over_request_rate_limit', /Too many tries/],
    ['email_address_invalid', /valid email/],
  ])('explains %s in plain words', (code, expected) => {
    expect(loginErrorMessage(code, 'raw')).toMatch(expected)
  })

  it('falls back to the message for other codes', () => {
    expect(loginErrorMessage('unexpected_failure', 'Database error')).toBe(
      'Database error',
    )
  })

  it('hides the raw message when there is no code, like a network failure', () => {
    expect(loginErrorMessage(undefined, 'Failed to fetch')).toMatch(
      /Something went wrong/,
    )
  })
})

describe('isEmailCode', () => {
  it('accepts six digits', () => {
    expect(isEmailCode('012345')).toBe(true)
  })

  it.each([
    ['', 'empty'],
    ['12345', 'too short'],
    ['1234567', 'too long'],
    ['12a456', 'a letter'],
    [' 123456', 'a space'],
  ])('rejects %j (%s)', (value) => {
    expect(isEmailCode(value)).toBe(false)
  })
})
