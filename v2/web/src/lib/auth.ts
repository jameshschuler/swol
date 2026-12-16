export const emailCodeLength = 6

export const resendCodeDelayMs = 60_000

const tooManyTries = 'Too many tries. Wait a few minutes and try again.'

const loginErrors: Record<string, string> = {
  otp_expired:
    'That code is wrong or has expired. Check it, or send a new one.',
  over_email_send_rate_limit: tooManyTries,
  over_request_rate_limit: tooManyTries,
  email_address_invalid: 'Enter a valid email address.',
}

export function loginErrorMessage(
  code: string | undefined,
  message: string,
): string {
  if (!code) {
    return 'Something went wrong. Check your connection and try again.'
  }
  return loginErrors[code] ?? message
}

const emailCodePattern = new RegExp(`^\\d{${emailCodeLength}}$`)

export function isEmailCode(value: string): boolean {
  return emailCodePattern.test(value)
}
