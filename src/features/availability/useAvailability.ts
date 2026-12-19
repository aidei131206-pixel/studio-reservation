import { useEffect, useMemo, useState } from 'react'
import { createDemoReservations, createScheduleOverrides, DEMO_STORE, formatDateKey, getHoursForDate, ROOMS } from './demoData'
import type { Reservation, TimeSlot } from './types'
import { getAvailabilityReservations, isLocalDemoMode } from '../booking/bookingApi'

export function useAvailability(initialSlot: TimeSlot | null = null) {
  const [demoToday] = useState(() => new Date())
  const [selectedDate, setSelectedDate] = useState(() => initialSlot?.businessDate ?? formatDateKey(demoToday))
  const [selectedSlot, setSelectedSlot] = useState<TimeSlot | null>(initialSlot)
  const [liveReservations, setLiveReservations] = useState<Reservation[]>([])
  const [availabilityLoading, setAvailabilityLoading] = useState(true)
  const [availabilityError, setAvailabilityError] = useState('')
  const [refreshKey, setRefreshKey] = useState(0)
  const scheduleOverrides = useMemo(() => createScheduleOverrides(DEMO_STORE.id, demoToday), [demoToday])
  const demoReservations = useMemo(
    () => createDemoReservations(demoToday, scheduleOverrides, DEMO_STORE.id),
    [demoToday, scheduleOverrides],
  )
  const selectedDateObject = useMemo(() => new Date(selectedDate + 'T12:00:00'), [selectedDate])
  const schedule = getHoursForDate(selectedDateObject, DEMO_STORE.id, scheduleOverrides)

  useEffect(() => {
    let isCurrentRequest = true
    setAvailabilityLoading(true)
    setAvailabilityError('')
    getAvailabilityReservations(DEMO_STORE.id, selectedDate)
      .then((items) => {
        if (isCurrentRequest) setLiveReservations(items)
      })
      .catch((error: unknown) => {
        if (isCurrentRequest) {
          setAvailabilityError(error instanceof Error ? error.message : '空き状況を取得できませんでした。')
          setLiveReservations([])
        }
      })
      .finally(() => {
        if (isCurrentRequest) setAvailabilityLoading(false)
      })

    return () => {
      isCurrentRequest = false
    }
  }, [selectedDate, refreshKey])

  const demoReservationsForDate = isLocalDemoMode
    ? demoReservations.filter((reservation) => (reservation.businessDate ?? formatDateKey(reservation.start)) === selectedDate)
    : []
  const reservations = [...demoReservationsForDate, ...liveReservations]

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
    refreshAvailability: () => setRefreshKey((value) => value + 1),
    availabilityLoading,
    availabilityError,
    store: DEMO_STORE,
    rooms: ROOMS,
    reservations,
    scheduleOverrides,
    schedule,
  }
}
