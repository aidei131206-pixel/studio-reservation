export type BusinessHours = {
  open: string
  close: string
}

export type Room = {
  id: string
  name: string
  size: string
  recommendedFor: string
  equipment: string[]
  startOffsetMinutes: number
}

export type Reservation = {
  storeId: string
  roomId: string
  businessDate?: string
  start: Date
  end: Date
}

export type ScheduleOverrideKind = 'special' | 'irregular' | 'temporary' | 'seasonal'

export type ScheduleOverride = {
  storeId: string
  date: string
  hours: BusinessHours | null
  label: string
  kind: ScheduleOverrideKind
}

export type TimeSlot = {
  id: string
  roomId: string
  businessDate: string
  start: Date
  end: Date
  isAvailable: boolean
}

export type OperatingSchedule = Record<number, BusinessHours | null>

export type DailySchedule = {
  hours: BusinessHours | null
  label: string
  kind: 'regular' | 'special' | 'closed'
}
