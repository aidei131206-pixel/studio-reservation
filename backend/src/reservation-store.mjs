import { DynamoDBClient } from '@aws-sdk/client-dynamodb'
import { DynamoDBDocumentClient, GetCommand, QueryCommand, TransactWriteCommand } from '@aws-sdk/lib-dynamodb'
import { addDateDays, BookingValidationError, validateAndPriceBooking } from './booking-rules.mjs'

const tableName = process.env.RESERVATIONS_TABLE
const documentClient = DynamoDBDocumentClient.from(new DynamoDBClient({}), {
  marshallOptions: { removeUndefinedValues: true },
})
const FIFTEEN_MINUTES_MS = 15 * 60_000

export function isReservationStoreConfigured() {
  return Boolean(tableName)
}

function bookingKey(bookingId) {
  return { PK: 'BOOKING#' + bookingId, SK: 'DETAILS' }
}

async function loadBooking(bookingId) {
  const result = await documentClient.send(new GetCommand({
    TableName: tableName,
    Key: bookingKey(bookingId),
    ConsistentRead: true,
  }))
  return result.Item
}

function toConfirmation(booking) {
  return {
    bookingId: booking.bookingId,
    status: booking.status,
    amount: booking.amount,
    confirmedAt: booking.confirmedAt,
  }
}

function matchesBooking(existing, requested) {
  return existing.status === 'CONFIRMED' &&
    existing.storeId === requested.storeId &&
    existing.roomId === requested.roomId &&
    existing.businessDate === requested.businessDate &&
    existing.start === requested.start.toISOString() &&
    existing.end === requested.end.toISOString() &&
    existing.customerName === requested.customerName &&
    existing.phone === requested.phone &&
    existing.email === requested.email &&
    existing.partySize === requested.partySize &&
    existing.additionalMicrophones === requested.additionalMicrophones &&
    existing.amount === requested.amount &&
    existing.termsVersion === requested.termsVersion
}

function startOfTokyoDate(dateKey) {
  return new Date(dateKey + 'T00:00:00+09:00')
}

export async function listReservationsForBusinessDate(storeId, businessDate) {
  const dates = [addDateDays(businessDate, -1), businessDate]
  const allBookings = []

  for (const date of dates) {
    let lastEvaluatedKey
    do {
      const result = await documentClient.send(new QueryCommand({
        TableName: tableName,
        IndexName: 'ByStoreDate',
        KeyConditionExpression: 'GSI1PK = :datePartition',
        ExpressionAttributeValues: { ':datePartition': 'STORE#' + storeId + '#DATE#' + date },
        ExclusiveStartKey: lastEvaluatedKey,
      }))
      allBookings.push(...(result.Items ?? []))
      lastEvaluatedKey = result.LastEvaluatedKey
    } while (lastEvaluatedKey)
  }

  const windowStart = startOfTokyoDate(businessDate).getTime()
  const windowEnd = windowStart + 48 * 60 * 60_000
  const seen = new Set()
  return allBookings
    .filter((booking) => {
      const start = new Date(booking.start).getTime()
      const end = new Date(booking.end).getTime()
      if (start >= windowEnd || end <= windowStart || seen.has(booking.bookingId)) return false
      seen.add(booking.bookingId)
      return booking.status === 'CONFIRMED'
    })
    .map((booking) => ({
      storeId: booking.storeId,
      roomId: booking.roomId,
      businessDate: booking.businessDate,
      start: booking.start,
      end: booking.end,
    }))
}

export async function createConfirmedBooking(payload) {
  const now = new Date()
  const booking = validateAndPriceBooking(payload, now)
  const existing = await loadBooking(booking.bookingId)
  if (existing) {
    if (!matchesBooking(existing, booking)) {
      throw new BookingValidationError('この申込番号は別の内容ですでに使われています。', 409)
    }
    return toConfirmation(existing)
  }

  const lockPartition = 'LOCK#' + booking.storeId + '#ROOM#' + booking.roomId
  const expiry = Math.floor((booking.end.getTime() + 30 * 24 * 60 * 60_000) / 1000)
  const writes = []
  for (let blockStart = booking.start.getTime(); blockStart < booking.end.getTime(); blockStart += FIFTEEN_MINUTES_MS) {
    writes.push({
      Put: {
        TableName: tableName,
        Item: {
          PK: lockPartition,
          SK: 'BLOCK#' + new Date(blockStart).toISOString(),
          bookingId: booking.bookingId,
          expiresAt: expiry,
        },
        ConditionExpression: 'attribute_not_exists(PK)',
      },
    })
  }

  const confirmedAt = now.toISOString()
  const bookingItem = {
    PK: 'BOOKING#' + booking.bookingId,
    SK: 'DETAILS',
    bookingId: booking.bookingId,
    storeId: booking.storeId,
    roomId: booking.roomId,
    businessDate: booking.businessDate,
    start: booking.start.toISOString(),
    end: booking.end.toISOString(),
    customerName: booking.customerName,
    phone: booking.phone,
    email: booking.email,
    partySize: booking.partySize,
    additionalMicrophones: booking.additionalMicrophones,
    hourlyRate: booking.hourlyRate,
    amount: booking.amount,
    status: 'CONFIRMED',
    confirmedAt,
    termsAcceptedAt: confirmedAt,
    termsVersion: booking.termsVersion,
    GSI1PK: 'STORE#' + booking.storeId + '#DATE#' + booking.businessDate,
    GSI1SK: booking.start.toISOString() + '#' + booking.roomId,
  }
  writes.push({
    Put: {
      TableName: tableName,
      Item: bookingItem,
      ConditionExpression: 'attribute_not_exists(PK)',
    },
  })

  try {
    await documentClient.send(new TransactWriteCommand({
      TransactItems: writes,
      ClientRequestToken: booking.bookingId,
    }))
    return toConfirmation(bookingItem)
  } catch (error) {
    const idempotentResult = await loadBooking(booking.bookingId)
    if (idempotentResult) {
      if (!matchesBooking(idempotentResult, booking)) {
        throw new BookingValidationError('この申込番号は別の内容ですでに使われています。', 409)
      }
      return toConfirmation(idempotentResult)
    }
    if (error?.name === 'TransactionCanceledException' || error?.name === 'ConditionalCheckFailedException') {
      throw new BookingValidationError('この枠は先ほど予約されました。空き状況から別の枠を選んでください。', 409)
    }
    throw error
  }
}
