export const STORE_TIME_ZONE = 'Asia/Tokyo'
export const STORE_ID = 'mori-studio-main'
export const BOOKING_DURATION_MINUTES = 60
export const SLOT_INTERVAL_MINUTES = 60
export const LOCK_INTERVAL_MINUTES = 15
export const TERMS_VERSION = '2026-12-v1'

export const ROOMS = {
  'room-a': { startOffsetMinutes: 0, hourlyRates: { one: 600, two: 1200, threeOrMore: 2200 } },
  'room-c': { startOffsetMinutes: 0, hourlyRates: { one: 500, two: 1000, threeOrMore: 2000 } },
}

const WEEKLY_HOURS = {
  Sun: null,
  Mon: { open: '10:00', close: '22:00' },
  Tue: { open: '10:00', close: '22:00' },
  Wed: { open: '10:00', close: '22:00' },
  Thu: { open: '10:00', close: '22:00' },
  Fri: { open: '10:00', close: '23:00' },
  Sat: { open: '10:00', close: '22:00' },
}

const DATE_FORMATTER = new Intl.DateTimeFormat('en-CA', {
  timeZone: STORE_TIME_ZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
})
const TIME_FORMATTER = new Intl.DateTimeFormat('en-GB', {
  timeZone: STORE_TIME_ZONE,
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
})
const WEEKDAY_FORMATTER = new Intl.DateTimeFormat('en-US', {
  timeZone: STORE_TIME_ZONE,
  weekday: 'short',
})

export function formatTokyoDate(date) {
  const parts = Object.fromEntries(DATE_FORMATTER.formatToParts(date).map((part) => [part.type, part.value]))
  return parts.year + '-' + parts.month + '-' + parts.day
}

export function addDateDays(dateKey, days) {
  const date = new Date(dateKey + 'T12:00:00Z')
  date.setUTCDate(date.getUTCDate() + days)
  return date.toISOString().slice(0, 10)
}

export function dateIsValid(dateKey) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateKey)) return false
  return addDateDays(dateKey, 0) === dateKey
}

export function getHoursForDate(dateKey, todayKey = formatTokyoDate(new Date())) {
  const weekday = WEEKDAY_FORMATTER.format(new Date(dateKey + 'T12:00:00+09:00'))
  const daysFromToday = Math.round(
    (new Date(dateKey + 'T12:00:00Z').getTime() - new Date(todayKey + 'T12:00:00Z').getTime()) / 86_400_000,
  )

  if (daysFromToday === 2) return { hours: null, label: '臨時休業' }
  if (daysFromToday === 5) return { hours: { open: '17:00', close: '01:00' }, label: '特別営業' }
  if (daysFromToday === 8) return { hours: null, label: '不定休' }
  if (daysFromToday === 12) return { hours: null, label: '季節休業' }

  const hours = WEEKLY_HOURS[weekday] ?? null
  return { hours, label: hours ? '通常営業' : '定休日' }
}

function timeParts(date) {
  const parts = Object.fromEntries(TIME_FORMATTER.formatToParts(date).map((part) => [part.type, part.value]))
  return { hour: Number(parts.hour), minute: Number(parts.minute) }
}

function minutesForLocalTime(date) {
  const parts = timeParts(date)
  return parts.hour * 60 + parts.minute
}

function dateKeyFor(date) {
  return formatTokyoDate(date)
}

export class BookingValidationError extends Error {
  constructor(message, statusCode = 422) {
    super(message)
    this.name = 'BookingValidationError'
    this.statusCode = statusCode
  }
}

export function validateAndPriceBooking(input, now = new Date()) {
  if (!input || typeof input !== 'object') throw new BookingValidationError('申込内容を確認してください。')
  const storeId = input.storeId
  const roomId = input.roomId
  const room = ROOMS[roomId]
  const customerName = typeof input.customerName === 'string' ? input.customerName.trim() : ''
  const phone = typeof input.phone === 'string' ? input.phone.trim() : ''
  const email = typeof input.email === 'string' ? input.email.trim() : ''
  const partySize = Number(input.partySize)
  const additionalMicrophones = Number(input.additionalMicrophones)
  const start = new Date(input.start)
  const end = new Date(input.end)
  const businessDate = input.businessDate

  if (storeId !== STORE_ID) throw new BookingValidationError('店舗を確認できません。')
  if (!room) throw new BookingValidationError('部屋を確認できません。')
  if (!customerName || customerName.length > 100) throw new BookingValidationError('氏名を入力してください。')
  if (!phone && !email) throw new BookingValidationError('電話番号かメールアドレスを入力してください。')
  if (phone && (!/^\+?[0-9() -]{10,22}$/.test(phone) || phone.replace(/\D/g, '').length < 10 || phone.replace(/\D/g, '').length > 15)) throw new BookingValidationError('電話番号の形式を確認してください。')
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new BookingValidationError('メールアドレスの形式を確認してください。')
  if (!Number.isInteger(partySize) || partySize < 1) throw new BookingValidationError('利用人数は1名以上で入力してください。')
  if (!Number.isInteger(additionalMicrophones) || additionalMicrophones < 0) {
    throw new BookingValidationError('追加マイク希望本数を確認してください。')
  }
  if (input.termsAccepted !== true || input.termsVersion !== TERMS_VERSION) {
    throw new BookingValidationError('利用条件への同意を確認してください。')
  }
  if (!dateIsValid(businessDate) || !Number.isFinite(start.getTime()) || !Number.isFinite(end.getTime())) {
    throw new BookingValidationError('利用日時を確認してください。')
  }
  if (start <= now || end.getTime() - start.getTime() !== BOOKING_DURATION_MINUTES * 60_000) {
    throw new BookingValidationError('予約日時は未来の1時間枠を選択してください。')
  }

  const todayKey = formatTokyoDate(now)
  const startDate = dateKeyFor(start)
  if (partySize <= 2 && startDate > addDateDays(todayKey, 1)) {
    throw new BookingValidationError('1名・2名でのご利用は、利用日前日からお申し込みいただけます。')
  }

  const schedule = getHoursForDate(businessDate, todayKey)
  if (!schedule.hours) throw new BookingValidationError('選択日は休業日のため予約できません。')

  const nextBusinessDate = addDateDays(businessDate, 1)
  if (startDate !== businessDate && startDate !== nextBusinessDate) {
    throw new BookingValidationError('選択した営業日の枠と一致しません。')
  }

  const openMinute = Number(schedule.hours.open.slice(0, 2)) * 60 + Number(schedule.hours.open.slice(3, 5))
  let closeMinute = Number(schedule.hours.close.slice(0, 2)) * 60 + Number(schedule.hours.close.slice(3, 5))
  if (closeMinute <= openMinute) closeMinute += 24 * 60

  let startMinute = minutesForLocalTime(start)
  if (startDate === nextBusinessDate) startMinute += 24 * 60
  const firstStart = openMinute + room.startOffsetMinutes
  if (
    startMinute < firstStart ||
    (startMinute - firstStart) % SLOT_INTERVAL_MINUTES !== 0 ||
    startMinute + BOOKING_DURATION_MINUTES > closeMinute
  ) {
    throw new BookingValidationError('選択した時刻は営業時間外です。空き状況から枠を選び直してください。')
  }

  const rates = room.hourlyRates
  const hourlyRate = partySize === 1 ? rates.one : partySize === 2 ? rates.two : rates.threeOrMore
  const amount = hourlyRate * ((end.getTime() - start.getTime()) / 3_600_000)
  const idempotencyKey = input.idempotencyKey
  if (typeof idempotencyKey !== 'string' || !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(idempotencyKey)) {
    throw new BookingValidationError('申込を識別できません。もう一度お試しください。')
  }

  return {
    bookingId: idempotencyKey,
    storeId,
    roomId,
    businessDate,
    start,
    end,
    customerName,
    phone: phone || null,
    email: email || null,
    partySize,
    additionalMicrophones,
    hourlyRate,
    amount,
    termsVersion: TERMS_VERSION,
  }
}
