import { Box, Button, Paper, Stack, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Typography } from '@mui/material'
import { buildTimeSlots, formatSlotEnd, formatTime } from '../schedule'
import type { BusinessHours, Reservation, Room, TimeSlot } from '../types'

type AvailabilityTableProps = {
  storeId: string
  date: Date
  hours: BusinessHours
  rooms: Room[]
  reservations: Reservation[]
  selectedSlot: TimeSlot | null
  onSelectSlot: (slot: TimeSlot) => void
}

function SlotButton({ slot, selected, roomName, onSelect }: {
  slot: TimeSlot
  selected: boolean
  roomName: string
  onSelect: (slot: TimeSlot) => void
}) {
  const endLabel = formatSlotEnd(slot.end, slot.start)
  const status = slot.isAvailable ? (selected ? '選択中' : '空き') : '予約済み'
  const accessibleLabel = roomName + ' ' + formatTime(slot.start) + 'から' + endLabel + ' ' + status

  return (
    <Button
      fullWidth
      disabled={!slot.isAvailable}
      aria-label={accessibleLabel}
      aria-pressed={selected}
      onClick={() => onSelect(slot)}
      variant={selected ? 'contained' : 'outlined'}
      sx={{
        minHeight: 54,
        justifyContent: 'flex-start',
        borderColor: slot.isAvailable ? (selected ? 'primary.main' : 'divider') : 'divider',
        bgcolor: selected ? 'primary.main' : slot.isAvailable ? 'background.paper' : 'action.disabledBackground',
        color: slot.isAvailable ? (selected ? 'primary.contrastText' : 'text.primary') : 'text.disabled',
        '&.Mui-disabled': { color: 'text.disabled', borderColor: 'divider' },
      }}
    >
      <Stack direction="row" spacing={1} sx={{ width: '100%', justifyContent: 'space-between', alignItems: 'center' }}>
        <Typography variant="body2" sx={{ fontWeight: 700 }}>{status}</Typography>
        <Typography variant="caption" sx={{ whiteSpace: 'nowrap', opacity: 0.82 }}>
          {formatTime(slot.start)} – {endLabel}
        </Typography>
      </Stack>
    </Button>
  )
}

export function AvailabilityTable({
  storeId,
  date,
  hours,
  rooms,
  reservations,
  selectedSlot,
  onSelectSlot,
}: AvailabilityTableProps) {
  const slotsByRoom = new Map<string, Map<number, TimeSlot>>()
  const starts = new Map<number, Date>()

  rooms.forEach((room) => {
    const slots = buildTimeSlots(storeId, room, date, hours, reservations)
    const byStart = new Map<number, TimeSlot>()
    slots.forEach((slot) => {
      const timestamp = slot.start.getTime()
      byStart.set(timestamp, slot)
      starts.set(timestamp, slot.start)
    })
    slotsByRoom.set(room.id, byStart)
  })

  const startTimes = Array.from(starts.values()).sort((first, second) => first.getTime() - second.getTime())

  if (startTimes.length === 0) {
    return (
      <Paper variant="outlined" sx={{ p: 3, boxShadow: 'none' }}>
        <Typography color="text.secondary">この営業時間内に予約できる開始枠はありません。</Typography>
      </Paper>
    )
  }

  return (
    <TableContainer component={Paper} variant="outlined" sx={{ boxShadow: 'none' }}>
      <Table aria-label="スタジオ別の空き状況" sx={{ minWidth: 760 }}>
        <TableHead>
          <TableRow>
            <TableCell sx={{ width: 132, verticalAlign: 'top' }}>開始時刻</TableCell>
            {rooms.map((room) => (
              <TableCell key={room.id} scope="col" sx={{ minWidth: 300, verticalAlign: 'top' }}>
                <Stack spacing={0.4}>
                  <Stack direction="row" spacing={1} sx={{ alignItems: 'baseline', flexWrap: 'wrap' }}>
                    <Typography variant="subtitle1" component="span" sx={{ fontWeight: 700 }}>{room.name}</Typography>
                    <Typography variant="body2" component="span" color="text.secondary">
                      {room.size} · {room.recommendedFor}
                    </Typography>
                  </Stack>
                  <Typography variant="caption" color="text.secondary" sx={{ lineHeight: 1.7, fontWeight: 400 }}>
                    {room.equipment.join(' · ')}
                  </Typography>
                </Stack>
              </TableCell>
            ))}
          </TableRow>
        </TableHead>
        <TableBody>
          {startTimes.map((start) => (
            <TableRow key={start.getTime()} hover>
              <TableCell component="th" scope="row" sx={{ whiteSpace: 'nowrap', fontWeight: 700 }}>
                {formatTime(start)}
              </TableCell>
              {rooms.map((room) => {
                const slot = slotsByRoom.get(room.id)?.get(start.getTime())
                const isSelected = slot?.id === selectedSlot?.id

                return (
                  <TableCell key={room.id} sx={{ py: 0.75 }}>
                    {slot ? (
                      <SlotButton
                        slot={slot}
                        selected={isSelected}
                        roomName={room.name}
                        onSelect={onSelectSlot}
                      />
                    ) : (
                      <Box sx={{ px: 1, py: 1.5, color: 'text.disabled', textAlign: 'center' }}>
                        <Typography variant="caption">開始枠なし</Typography>
                      </Box>
                    )}
                  </TableCell>
                )
              })}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </TableContainer>
  )
}
