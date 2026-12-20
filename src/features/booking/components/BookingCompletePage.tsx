import { Box, Button, Container, Paper, Stack, Typography } from '@mui/material'
import type { BookingConfirmation } from '../types'
import { formatYen } from '../pricing'
import type { BookingDraft } from '../types'
import type { TimeSlot } from '../../availability/types'
import { formatSlotEnd, formatTime } from '../../availability/schedule'

type BookingCompletePageProps = {
  confirmation: BookingConfirmation
  draft: BookingDraft
  slot: TimeSlot
  onReturnToAvailability: () => void
}

export function BookingCompletePage({ confirmation, draft, slot, onReturnToAvailability }: BookingCompletePageProps) {
  const demoLabel = confirmation.demo ? 'デモ上の予約確定' : '予約が確定しました'
  const roomName = slot.roomId === 'room-a' ? 'Room A' : 'Room C'
  return (
    <Box sx={{ minHeight: '100vh', bgcolor: 'background.default' }}>
      <Box component="header" sx={{ borderBottom: 1, borderColor: 'divider', bgcolor: 'background.paper' }}>
        <Container maxWidth="md" sx={{ minHeight: 68, display: 'flex', alignItems: 'center' }}>
          <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>MORI STUDIO</Typography>
        </Container>
      </Box>
      <Container maxWidth="md" component="main" sx={{ pt: { xs: 4, md: 6 }, pb: 7 }}>
        <Typography variant="overline" color="secondary.main" sx={{ fontWeight: 700, letterSpacing: '0.12em' }}>
          BOOKING CONFIRMED
        </Typography>
        <Typography variant="h1" component="h1" sx={{ mt: 0.5 }}>{demoLabel}</Typography>
        {confirmation.demo && (
          <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
            この予約はデモ用です。ブラウザを閉じると予約内容は保持されません。
          </Typography>
        )}

        <Paper variant="outlined" sx={{ mt: 3, p: { xs: 2.5, sm: 3 }, boxShadow: 'none' }}>
          <Stack spacing={2}>
            <Detail label="予約番号" value={confirmation.bookingId} />
            <Detail label="利用者" value={draft.customerName} />
            <Detail label="利用日時" value={new Intl.DateTimeFormat('ja-JP', {
              year: 'numeric', month: 'long', day: 'numeric', weekday: 'short',
            }).format(slot.start) + '　' + formatTime(slot.start) + ' – ' + formatSlotEnd(slot.end, slot.start)} />
            <Detail label="部屋・人数" value={roomName + '　／　' + draft.partySize + '名'} />
            <Detail label="スタジオ利用料（現地払い）" value={formatYen(confirmation.amount) + '（現地・現金）'} />
          </Stack>
        </Paper>

        <Paper variant="outlined" sx={{ mt: 2, p: { xs: 2.5, sm: 3 }, bgcolor: '#e9f0e9', boxShadow: 'none' }}>
          <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>当日のお支払い</Typography>
          <Typography variant="body2" sx={{ mt: 0.75, lineHeight: 1.8 }}>
            釣銭は出ません。{formatYen(confirmation.amount)}ちょうどの現金をご用意ください。1円玉・5円玉はご利用いただけません。
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.75 }}>
            予約時間を超えての利用はできません。キャンセル料は利用日の6日前から前日まで50%、当日は100%です。追加マイク料金は利用料金に含まれていません。
          </Typography>
        </Paper>

        <Stack direction="row" sx={{ justifyContent: 'flex-end', mt: 3 }}>
          <Button variant="contained" onClick={onReturnToAvailability}>空き状況へ戻る</Button>
        </Stack>
      </Container>
    </Box>
  )
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <Stack direction={{ xs: 'column', sm: 'row' }} spacing={{ xs: 0.25, sm: 2 }}>
      <Typography variant="body2" color="text.secondary" sx={{ minWidth: 145 }}>{label}</Typography>
      <Typography variant="body2" sx={{ fontWeight: 600, overflowWrap: 'anywhere' }}>{value}</Typography>
    </Stack>
  )
}
