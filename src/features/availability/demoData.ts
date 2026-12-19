import type { DailySchedule, OperatingSchedule, Reservation, Room, ScheduleOverride } from './types'

export const DEMO_STORE = {
  id: 'mori-studio-main',
  name: 'MORI STUDIO',
  location: '東京都 森町（架空）',
} as const

export const BOOKING_DURATION_MINUTES = 60
export const SLOT_INTERVAL_MINUTES = 60

export const ROOM_HOURLY_RATES: Record<string, { onePerson: number; twoPeople: number; threeOrMore: number }> = {
  'room-a': { onePerson: 600, twoPeople: 1200, threeOrMore: 2200 },
  'room-c': { onePerson: 500, twoPeople: 1000, threeOrMore: 2000 },
}

export const ROOMS: Room[] = [
  {
    id: 'room-a',
    name: 'Room A',
    size: '22畳',
    recommendedFor: '5名以上向け',
    equipment: ['Pearl BX ドラム', 'JC-120 ×2', 'Marshall JCM800 / JCM900', 'Hartke HA3500 / Peavey', 'YAMAHA P-255', '鏡'],
    startOffsetMinutes: 0,
  },
  {
    id: 'room-c',
    name: 'Room C',
    size: '18畳',
    recommendedFor: '4名以下向け',
    equipment: ['Pearl BX ドラム', 'JC-120 ×2', 'Marshall JCM2000', 'Hartke / Peavey Session Bass', 'YAMAHA P-255', '鏡'],
    startOffsetMinutes: 0,
  },
]

export const WEEKLY_HOURS: OperatingSchedule = {
  0: null,
  1: { open: '10:00', close: '22:00' },
  2: { open: '10:00', close: '22:00' },
  3: { open: '10:00', close: '22:00' },
  4: { open: '10:00', close: '22:00' },
  5: { open: '10:00', close: '23:00' },
  6: { open: '10:00', close: '22:00' },
}

function addDays(date: Date, days: number): Date {
  const result = new Date(date)
  result.setDate(result.getDate() + days)
  return result
}

export function formatDateKey(date: Date): string {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return year + '-' + month + '-' + day
}

export function createScheduleOverrides(storeId: string, today = new Date()): ScheduleOverride[] {
  return [
    { storeId, date: formatDateKey(addDays(today, 2)), hours: null, label: '臨時休業', kind: 'temporary' },
    { storeId, date: formatDateKey(addDays(today, 5)), hours: { open: '17:00', close: '01:00' }, label: '特別営業', kind: 'special' },
    { storeId, date: formatDateKey(addDays(today, 8)), hours: null, label: '不定休', kind: 'irregular' },
    { storeId, date: formatDateKey(addDays(today, 12)), hours: null, label: '季節休業', kind: 'seasonal' },
  ]
}

function atLocalTime(date: Date, time: string, offsetMinutes = 0): Date {
  const [hour, minute] = time.split(':').map(Number)
  return new Date(date.getFullYear(), date.getMonth(), date.getDate(), hour, minute + offsetMinutes)
}

export function createDemoReservations(
  today = new Date(),
  scheduleOverrides: ScheduleOverride[],
  storeId: string = DEMO_STORE.id,
): Reservation[] {
  return Array.from({ length: 14 }, (_, dayOffset) => {
    const date = addDays(today, dayOffset)
    const hours = getHoursForDate(date, storeId, scheduleOverrides).hours
    if (!hours) return []

    const opening = atLocalTime(date, hours.open)
    const closing = atLocalTime(date, hours.close)
    if (closing <= opening) closing.setDate(closing.getDate() + 1)

    const reservations = [
      { roomId: 'room-a', start: atLocalTime(date, hours.open, 2 * 60) },
      { roomId: 'room-c', start: atLocalTime(date, hours.open, 4 * 60) },
    ]

    return reservations
      .map(({ roomId, start }) => ({
        storeId,
        roomId,
        businessDate: formatDateKey(date),
        start,
        end: new Date(start.getTime() + BOOKING_DURATION_MINUTES * 60_000),
      }))
      .filter((reservation) => reservation.start >= opening && reservation.end <= closing)
  }).flat()
}

export function getHoursForDate(
  date: Date,
  storeId: string,
  overrides: ScheduleOverride[],
  weeklyHours: OperatingSchedule = WEEKLY_HOURS,
): DailySchedule {
  const override = overrides.find((item) => item.storeId === storeId && item.date === formatDateKey(date))
  if (override) {
    return {
      hours: override.hours,
      label: override.label,
      kind: override.hours ? 'special' : 'closed',
    }
  }

  const hours = weeklyHours[date.getDay()]
  return {
    hours,
    label: hours ? '通常営業' : '定休日',
    kind: hours ? 'regular' : 'closed',
  }
}
