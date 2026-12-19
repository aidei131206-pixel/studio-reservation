import { useMemo, useState } from 'react'
import { createDemoReservations, createScheduleOverrides, DEMO_STORE, formatDateKey, getHoursForDate, ROOMS } from './demoData'
import type { TimeSlot } from './types'

export function useAvailability() {
  const [demoToday] = useState(() => new Date())
  const [selectedDate, setSelectedDate] = useState(() => formatDateKey(demoToday))
  const [selectedSlot, setSelectedSlot] = useState<TimeSlot | null>(null)
  const scheduleOverrides = useMemo(() => createScheduleOverrides(DEMO_STORE.id, demoToday), [demoToday])
  const reservations = useMemo(
    () => createDemoReservations(demoToday, scheduleOverrides, DEMO_STORE.id),
    [demoToday, scheduleOverrides],
  )
  const selectedDateObject = useMemo(() => new Date(selectedDate + 'T12:00:00'), [selectedDate])
  const schedule = getHoursForDate(selectedDateObject, DEMO_STORE.id, scheduleOverrides)

  function selectDate(value: string) {
    if (!value) return
    setSelectedDate(value)
    setSelectedSlot(null)
  }

  return {
    selectedDate,
    selectedDateObject,
    selectedSlot,
    selectDate,
    selectSlot: setSelectedSlot,
    store: DEMO_STORE,
    rooms: ROOMS,
    reservations,
    scheduleOverrides,
    schedule,
  }
}
