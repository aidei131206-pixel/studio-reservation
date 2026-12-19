export type BookingDraft = {
  idempotencyKey: string
  storeId: string
  roomId: string
  businessDate: string
  start: string
  end: string
  customerName: string
  phone: string | null
  email: string | null
  partySize: number
  additionalMicrophones: number
}

export type CreateBookingPayload = BookingDraft & {
  termsAccepted: true
  termsVersion: string
}

export type BookingConfirmation = {
  bookingId: string
  status: 'CONFIRMED'
  amount: number
  confirmedAt: string
  demo: boolean
}
