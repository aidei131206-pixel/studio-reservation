import { createDemoReservations, createScheduleOverrides, formatDateKey, ROOMS } from '../availability/demoData'
import type { Reservation } from '../availability/types'
import { calculateBookingAmount } from './pricing'
import type { BookingConfirmation, CreateBookingPayload } from './types'

const configuredApiUrl = import.meta.env.VITE_BOOKING_API_URL?.trim().replace(/\/+$/, '')
export const isLocalDemoMode = import.meta.env.DEV && !configuredApiUrl

const localBookings: Reservation[] = []
const localConfirmations = new Map<string, BookingConfirmation>()

export class BookingApiError extends Error {
  constructor(message: string, readonly status: number) {
    super(message)
    this.name = 'BookingApiError'
  }
}

export async function getAvailabilityReservations(storeId: string, date: string): Promise<Reservation[]> {
  if (isLocalDemoMode) {
    return localBookings.filter(
      (reservation) => reservation.storeId === storeId && (reservation.businessDate ?? formatDateKey(reservation.start)) === date,
    )
  }
  if (!configuredApiUrl) throw new BookingApiError('予約APIが設定されていません。', 0)

  const query = new URLSearchParams({ storeId, date })
  const response = await fetch(configuredApiUrl + '/availability?' + query.toString())
  const responseBody = await response.json() as { reservations?: Array<Omit<Reservation, 'start' | 'end'> & { start: string; end: string }>; message?: string }

  if (!response.ok) throw new BookingApiError(responseBody.message ?? '空き状況を取得できませんでした。', response.status)

  return (responseBody.reservations ?? []).map((reservation) => ({
    ...reservation,
    start: new Date(reservation.start),
    end: new Date(reservation.end),
  }))
}

export async function createBooking(payload: CreateBookingPayload): Promise<BookingConfirmation> {
  if (isLocalDemoMode) {
    const priorConfirmation = localConfirmations.get(payload.idempotencyKey)
    if (priorConfirmation) return priorConfirmation
    await new Promise((resolve) => window.setTimeout(resolve, 250))
    const room = ROOMS.find((item) => item.id === payload.roomId)
    if (!room) throw new BookingApiError('部屋情報を確認できません。', 422)

    const start = new Date(payload.start)
    const end = new Date(payload.end)
    const demoToday = new Date()
    const demoReservations = createDemoReservations(
      demoToday,
      createScheduleOverrides(payload.storeId, demoToday),
      payload.storeId,
    )
    const overlaps = [...demoReservations, ...localBookings].some(
      (reservation) =>
        reservation.storeId === payload.storeId &&
        reservation.roomId === payload.roomId &&
        reservation.start < end &&
        reservation.end > start,
    )
    if (overlaps) throw new BookingApiError('この枠は先ほど予約されました。空き状況から別の枠を選んでください。', 409)

    const booking: Reservation = { storeId: payload.storeId, roomId: payload.roomId, businessDate: payload.businessDate, start, end }
    localBookings.push(booking)
    const confirmation: BookingConfirmation = {
      bookingId: payload.idempotencyKey,
      status: 'CONFIRMED',
      amount: calculateBookingAmount(room.id, payload.partySize, start, end),
      confirmedAt: new Date().toISOString(),
      demo: true,
    }
    localConfirmations.set(payload.idempotencyKey, confirmation)
    return confirmation
  }

  if (!configuredApiUrl) throw new BookingApiError('予約APIが設定されていません。', 0)
  const response = await fetch(configuredApiUrl + '/bookings', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
    signal: AbortSignal.timeout(12_000),
  })
  const responseBody = await response.json() as Partial<BookingConfirmation> & { message?: string }

  if (!response.ok) {
    throw new BookingApiError(responseBody.message ?? '予約を確定できませんでした。', response.status)
  }

  if (
    responseBody.status !== 'CONFIRMED' ||
    typeof responseBody.bookingId !== 'string' ||
    typeof responseBody.amount !== 'number' ||
    !Number.isFinite(responseBody.amount) ||
    responseBody.amount <= 0 ||
    typeof responseBody.confirmedAt !== 'string' ||
    !Number.isFinite(Date.parse(responseBody.confirmedAt))
  ) {
    throw new BookingApiError('予約が確定したことを確認できませんでした。予約状況を確認してください。', 502)
  }

  return {
    bookingId: responseBody.bookingId,
    status: 'CONFIRMED',
    amount: responseBody.amount,
    confirmedAt: responseBody.confirmedAt,
    demo: false,
  }
}
