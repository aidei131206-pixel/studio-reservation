import { BookingValidationError, dateIsValid, STORE_ID } from './booking-rules.mjs'
import {
  createConfirmedBooking,
  isReservationStoreConfigured,
  listReservationsForBusinessDate,
} from './reservation-store.mjs'

function response(statusCode, body) {
  return {
    statusCode,
    headers: { 'content-type': 'application/json; charset=utf-8' },
    body: JSON.stringify(body),
  }
}

async function handleAvailability(event) {
  const { storeId, date } = event.queryStringParameters ?? {}
  if (!storeId || !dateIsValid(date)) return response(400, { message: '店舗と日付を指定してください。' })
  if (storeId !== STORE_ID) return response(404, { message: '店舗が見つかりません。' })

  const reservations = await listReservationsForBusinessDate(storeId, date)
  return response(200, { reservations })
}

export async function handler(event) {
  if (!isReservationStoreConfigured()) return response(500, { message: '予約データベースの設定がありません。' })

  const method = event.requestContext?.http?.method
  const path = event.rawPath ?? ''
  try {
    if (method === 'GET' && path.endsWith('/availability')) return await handleAvailability(event)
    if (method !== 'POST' || !path.endsWith('/bookings')) return response(404, { message: 'APIが見つかりません。' })

    const rawBody = event.isBase64Encoded
      ? Buffer.from(event.body ?? '', 'base64').toString('utf8')
      : event.body ?? ''
    let payload
    try {
      payload = JSON.parse(rawBody)
    } catch {
      return response(400, { message: '申込内容を読み取れませんでした。' })
    }

    const confirmation = await createConfirmedBooking(payload)
    return response(201, confirmation)
  } catch (error) {
    if (error instanceof BookingValidationError) return response(error.statusCode, { message: error.message })
    console.error('予約API処理に失敗しました。', error?.name ?? 'UnknownError')
    return response(500, { message: '予約を処理できませんでした。時間をおいて再度お試しください。' })
  }
}
