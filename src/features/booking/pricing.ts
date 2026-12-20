import { ROOM_HOURLY_RATES } from '../availability/demoData'

export const BOOKING_TERMS_VERSION = '2026-12-v1'
export const CANCELLATION_FEE_BEFORE_DAY = 0.5
export const CANCELLATION_FEE_ON_DAY = 1

export function getHourlyRate(roomId: string, partySize: number): number {
  const rates = ROOM_HOURLY_RATES[roomId]
  if (!rates) throw new Error('料金設定が見つかりません。')
  if (partySize === 1) return rates.onePerson
  if (partySize === 2) return rates.twoPeople
  return rates.threeOrMore
}

export function calculateBookingAmount(roomId: string, partySize: number, start: Date, end: Date): number {
  const durationHours = (end.getTime() - start.getTime()) / 3_600_000
  if (!Number.isInteger(durationHours) || durationHours <= 0) {
    throw new Error('予約時間を確認できません。')
  }
  return getHourlyRate(roomId, partySize) * durationHours
}

export function formatYen(amount: number): string {
  return new Intl.NumberFormat('ja-JP').format(amount) + '円'
}
