import { Alert, Box, Button, CircularProgress, Container, Divider, Paper, Stack, Typography } from '@mui/material'
import { ArrowBack } from '@mui/icons-material'
import { AvailabilityTable } from './AvailabilityTable'
import { WeekPicker } from './WeekPicker'
import { formatDateKey } from '../demoData'
import { formatBusinessHours, formatSlotEnd, formatTime } from '../schedule'
import type { TimeSlot } from '../types'
import { useAvailability } from '../useAvailability'

export function AvailabilityPage({ onContinue, initialSlot = null }: { onContinue: (slot: TimeSlot) => void; initialSlot?: TimeSlot | null }) {
  const availability = useAvailability(initialSlot)
  const selectedDayLabel = new Intl.DateTimeFormat('ja-JP', { weekday: 'long' }).format(availability.selectedDateObject)
  const selectedRoom = availability.rooms.find((room) => room.id === availability.selectedSlot?.roomId)
  const selectedSlotLabel = availability.selectedSlot && selectedRoom
    ? selectedRoom.name + '　' + formatTime(availability.selectedSlot.start) + ' – ' +
      formatSlotEnd(availability.selectedSlot.end, availability.selectedSlot.start)
    : null

  return (
    <Box sx={{ minHeight: '100vh', bgcolor: 'background.default', color: 'text.primary' }}>
      <Box component="header" sx={{ borderBottom: 1, borderColor: 'divider', bgcolor: 'background.paper' }}>
        <Container maxWidth="lg" sx={{ minHeight: 68, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 2 }}>
          <Stack direction="row" spacing={1.25} sx={{ alignItems: 'center' }}>
            <Box sx={{ width: 32, height: 32, display: 'grid', placeItems: 'center', bgcolor: 'primary.main', color: 'primary.contrastText', borderRadius: 1, fontWeight: 700 }}>M</Box>
            <Box>
              <Typography variant="subtitle1" sx={{ fontWeight: 700, lineHeight: 1.2 }}>{availability.store.name}</Typography>
              <Typography variant="caption" color="text.secondary">{availability.store.location}</Typography>
            </Box>
          </Stack>
          <Button onClick={() => window.history.back()} color="inherit" startIcon={<ArrowBack />} size="small">ホームへ戻る</Button>
        </Container>
      </Box>

      <Container maxWidth="lg" component="main" sx={{ pt: { xs: 3.5, md: 5 }, pb: 7 }}>
        <Box sx={{ mb: 3 }}>
          <Typography variant="overline" color="secondary.main" sx={{ fontWeight: 700, letterSpacing: '0.12em' }}>
            空きスタジオを選ぶ
          </Typography>
          <Typography variant="h1" component="h1" sx={{ mt: 0.4 }}>希望日の空き状況</Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
            営業日と部屋ごとの開始枠をご確認ください。
          </Typography>
        </Box>

        <Paper variant="outlined" sx={{ px: { xs: 1.25, sm: 2.25 }, py: 1, mb: 3.5, boxShadow: 'none' }}>
          <WeekPicker
            selectedDate={availability.selectedDate}
            selectedDateObject={availability.selectedDateObject}
            storeId={availability.store.id}
            scheduleOverrides={availability.scheduleOverrides}
            onSelectDate={availability.selectDate}
            onMoveWeek={(direction) => {
              const nextDate = new Date(availability.selectedDateObject)
              nextDate.setDate(nextDate.getDate() + direction * 7)
              availability.selectDate(formatDateKey(nextDate))
            }}
          />
        </Paper>

        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1} sx={{ justifyContent: 'space-between', alignItems: { sm: 'flex-end' }, mb: 1.5 }}>
          <Box>
            <Typography variant="h5" component="h2" sx={{ fontWeight: 700 }}>
              {availability.selectedDateObject.getMonth() + 1}月{availability.selectedDateObject.getDate()}日
              <Typography component="span" variant="body1" color="text.secondary" sx={{ ml: 1 }}>
                （{selectedDayLabel}）
              </Typography>
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
              {availability.schedule.label}
              {availability.schedule.hours ? '　·　営業時間 ' + formatBusinessHours(availability.schedule.hours) : ''}
            </Typography>
          </Box>
          {availability.schedule.hours && (
            <Typography variant="caption" color="text.secondary">1枠60分　·　予約済みの枠は選択できません</Typography>
          )}
        </Stack>
        <Divider />

        {availability.availabilityError ? (
          <Alert severity="error" sx={{ mt: 1.5 }} action={<Button color="inherit" size="small" onClick={availability.refreshAvailability}>再読み込み</Button>}>
            空き状況を更新できませんでした。{availability.availabilityError}
          </Alert>
        ) : availability.availabilityLoading ? (
          <Stack direction="row" spacing={1.5} sx={{ justifyContent: 'center', py: 6, alignItems: 'center' }}>
            <CircularProgress size={20} />
            <Typography variant="body2" color="text.secondary">空き状況を読み込んでいます。</Typography>
          </Stack>
        ) : availability.schedule.hours ? (
          <Box sx={{ mt: 1.5 }}>
            <AvailabilityTable
              storeId={availability.store.id}
              date={availability.selectedDateObject}
              hours={availability.schedule.hours}
              rooms={availability.rooms}
              reservations={availability.reservations}
              selectedSlot={availability.selectedSlot}
              onSelectSlot={availability.selectSlot}
            />
          </Box>
        ) : (
          <Paper variant="outlined" sx={{ mt: 1.5, px: 2.5, py: 4, boxShadow: 'none' }}>
            <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>{availability.schedule.label}</Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
              この日は営業予定がないため、予約枠は表示されません。
            </Typography>
          </Paper>
        )}

        {selectedSlotLabel && availability.selectedSlot && (
          <Paper variant="outlined" role="status" sx={{ mt: 2, px: 2, py: 1.5, borderColor: 'primary.light', bgcolor: '#e9f0e9', boxShadow: 'none' }}>
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1} sx={{ justifyContent: 'space-between', alignItems: { sm: 'center' } }}>
              <Box>
                <Typography variant="caption" color="text.secondary">選択中の枠</Typography>
                <Typography sx={{ fontWeight: 700 }}>{selectedSlotLabel}</Typography>
              </Box>
              <Button variant="contained" onClick={() => onContinue(availability.selectedSlot as TimeSlot)}>
                申込内容を入力する
              </Button>
            </Stack>
          </Paper>
        )}

        <Typography component="footer" variant="caption" color="text.secondary" sx={{ display: 'block', mt: 4, pt: 2, borderTop: 1, borderColor: 'divider' }}>
          店舗名・所在地・営業予定・予約データはデモ用の架空情報です。
        </Typography>
      </Container>
    </Box>
  )
}
