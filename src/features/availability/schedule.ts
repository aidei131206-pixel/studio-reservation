import { BOOKING_DURATION_MINUTES, formatDateKey, SLOT_INTERVAL_MINUTES } from './demoData'
import type { BusinessHours, Reservation, Room, TimeSlot } from './types'

function minutesSinceMidnight(time: string): number {
  const [hours, minutes] = time.split(':').map(Number)
  return hours * 60 + minutes
}

function localDateAtMinutes(date: Date, minutes: number): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate(), 0, minutes)
}

function overlaps(start: Date, end: Date, reservation: Reservation): boolean {
  return reservation.start < end && reservation.end > start
}

function closingIsNextDay(hours: BusinessHours): boolean {
  return minutesSinceMidnight(hours.close) <= minutesSinceMidnight(hours.open)
}

export function formatBusinessHours(hours: BusinessHours): string {
  return hours.open + ' – ' + (closingIsNextDay(hours) ? '翌日 ' : '') + hours.close
}

export function buildTimeSlots(
  storeId: string,
  room: Room,
  date: Date,
  hours: BusinessHours,
  reservations: Reservation[],
): TimeSlot[] {
  const openAt = minutesSinceMidnight(hours.open)
  let closeAt = minutesSinceMidnight(hours.close)
  if (closeAt <= openAt) closeAt += 24 * 60

  const firstStart = openAt + room.startOffsetMinutes
  const slots: TimeSlot[] = []

  for (
    let startMinute = firstStart;
    startMinute + BOOKING_DURATION_MINUTES <= closeAt;
    startMinute += SLOT_INTERVAL_MINUTES
  ) {
    const start = localDateAtMinutes(date, startMinute)
    const end = new Date(start.getTime() + BOOKING_DURATION_MINUTES * 60_000)
    const isReserved = reservations.some(
      (reservation) =>
        reservation.storeId === storeId &&
        reservation.roomId === room.id &&
        overlaps(start, end, reservation),
    )

    slots.push({
      id: storeId + ':' + room.id + ':' + start.toISOString(),
      roomId: room.id,
      businessDate: formatDateKey(date),
      start,
      end,
      isAvailable: !isReserved,
    })
  }

  return slots
}

export function formatTime(date: Date): string {
  return new Intl.DateTimeFormat('ja-JP', { hour: '2-digit', minute: '2-digit' }).format(date)
}

export function formatSlotEnd(date: Date, startDate: Date): string {
  const time = formatTime(date)
  const isNextDay =
    date.getDate() !== startDate.getDate() ||
    date.getMonth() !== startDate.getMonth() ||
    date.getFullYear() !== startDate.getFullYear()
  return isNextDay ? time + '（翌日）' : time
}
