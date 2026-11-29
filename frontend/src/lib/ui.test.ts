import { describe, expect, it } from 'vitest'
import { accentOf, certificationState, formatTimer, initials, statusLabel } from './ui'

describe('formatTimer', () => {
  it('formats minutes and seconds with padding', () => {
    expect(formatTimer(0)).toBe('00:00')
    expect(formatTimer(65)).toBe('01:05')
    expect(formatTimer(3599)).toBe('59:59')
  })

  it('never shows negative time', () => {
    expect(formatTimer(-5)).toBe('00:00')
  })
})

describe('initials', () => {
  it('takes the first letter of the first two words', () => {
    expect(initials('Jordan Lee')).toBe('JL')
    expect(initials('Mei')).toBe('M')
  })
})

describe('accentOf', () => {
  it('maps known accents to theme variables so light and dark themes can override them', () => {
    expect(accentOf('gold').main).toBe('var(--accent-gold-main)')
    expect(accentOf('mint').soft).toBe('var(--accent-mint-soft)')
  })

  it('falls back to azure for unknown accents', () => {
    expect(accentOf('unknown').main).toBe('var(--accent-azure-main)')
    expect(accentOf(undefined).main).toBe('var(--accent-azure-main)')
  })
})

describe('certificationState', () => {
  it('prioritises passed over every other state', () => {
    expect(certificationState({ userState: { passed: true, expired: true, superseded: true, eligible: false } }).label)
      .toBe('Certified')
  })

  it('describes locked and ready states', () => {
    expect(certificationState({ userState: { passed: false, expired: false, superseded: false, eligible: false } }).label)
      .toBe('Locked')
    expect(certificationState({ userState: { passed: false, expired: false, superseded: false, eligible: true } }).label)
      .toBe('Ready to take')
  })
})

describe('statusLabel', () => {
  it('maps lifecycle statuses to readable labels', () => {
    expect(statusLabel('ACTIVE')).toBe('Active')
    expect(statusLabel('EXPIRED')).toBe('Expired')
    expect(statusLabel('UNKNOWN')).toBe('Not started')
  })
})
