import { Box, Button, IconButton, Stack, TextField, Typography } from '@mui/material'
import { ArrowBackIosNew, ArrowForwardIos, CalendarMonth } from '@mui/icons-material'
import { formatDateKey, getHoursForDate } from '../demoData'
import type { ScheduleOverride } from '../types'

function getWeekDates(selectedDate: Date): Date[] {
  const start = new Date(selectedDate)
  start.setDate(start.getDate() - start.getDay())
  return Array.from({ length: 7 }, (_, index) => {
    const date = new Date(start)
    date.setDate(start.getDate() + index)
    return date
  })
}

type WeekPickerProps = {
  selectedDate: string
  selectedDateObject: Date
  storeId: string
  scheduleOverrides: ScheduleOverride[]
  onSelectDate: (date: string) => void
  onMoveWeek: (direction: -1 | 1) => void
}

export function WeekPicker({
  selectedDate,
  selectedDateObject,
  storeId,
  scheduleOverrides,
  onSelectDate,
  onMoveWeek,
}: WeekPickerProps) {
  const dates = getWeekDates(selectedDateObject)
  const todayKey = formatDateKey(new Date())

  return (
    <Box component="section" aria-label="予約日を選択" sx={{ py: 1 }}>
      <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center', mb: 1.5 }}>
        <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
          <CalendarMonth color="primary" fontSize="small" />
          <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>希望日</Typography>
          <Typography variant="body2" color="text.secondary">
            {selectedDateObject.getFullYear()}年{selectedDateObject.getMonth() + 1}月
          </Typography>
        </Stack>
        <Stack direction="row" spacing={0.5}>
          <IconButton aria-label="前の週" size="small" onClick={() => onMoveWeek(-1)}>
            <ArrowBackIosNew fontSize="inherit" />
          </IconButton>
          <IconButton aria-label="次の週" size="small" onClick={() => onMoveWeek(1)}>
            <ArrowForwardIos fontSize="inherit" />
          </IconButton>
        </Stack>
      </Stack>

      <Stack direction="row" spacing={0.75} sx={{ overflowX: 'auto', pb: 0.75 }}>
        {dates.map((date) => {
          const dateString = formatDateKey(date)
          const isSelected = dateString === selectedDate
          const isPast = dateString < todayKey
          const daySchedule = getHoursForDate(date, storeId, scheduleOverrides)
          const statusColor = isSelected ? 'primary.contrastText' : daySchedule.hours ? 'success.main' : 'text.disabled'

          return (
            <Button
              key={dateString}
              aria-label={dateString + ' ' + daySchedule.label}
              aria-pressed={isSelected}
              disabled={isPast}
              onClick={() => onSelectDate(dateString)}
              variant={isSelected ? 'contained' : 'text'}
              sx={{
                minWidth: 76,
                px: 1,
                py: 0.8,
                flexDirection: 'column',
                gap: 0.1,
                borderRadius: 1.5,
                color: isSelected ? 'primary.contrastText' : 'text.primary',
                '&.Mui-disabled': { color: 'text.disabled' },
              }}
            >
              <Typography variant="caption" sx={{ opacity: 0.8 }}>
                {new Intl.DateTimeFormat('ja-JP', { weekday: 'short' }).format(date)}
              </Typography>
              <Typography variant="subtitle1" sx={{ lineHeight: 1.2, fontWeight: 700 }}>{date.getDate()}</Typography>
              <Typography variant="caption" sx={{ color: statusColor, whiteSpace: 'nowrap' }}>
                {daySchedule.label}
              </Typography>
            </Button>
          )
        })}
      </Stack>

      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5} sx={{ alignItems: { sm: 'center' }, mt: 1.5 }}>
        <TextField
          type="date"
          size="small"
          label="日付を直接入力"
          value={selectedDate}
          onChange={(event) => onSelectDate(event.target.value)}
          slotProps={{ inputLabel: { shrink: true }, htmlInput: { min: todayKey } }}
          sx={{ width: { xs: '100%', sm: 220 } }}
        />
        <Typography variant="caption" color="text.secondary">
          営業日と休業日を選択できます
        </Typography>
      </Stack>
    </Box>
  )
}
