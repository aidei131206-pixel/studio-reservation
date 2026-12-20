import { useState } from 'react'
import { Alert, Box, Button, Checkbox, Container, FormControlLabel, Paper, Stack, Typography } from '@mui/material'
import { ArrowBack } from '@mui/icons-material'
import { DEMO_STORE, ROOMS } from '../../availability/demoData'
import type { TimeSlot } from '../../availability/types'
import { BookingApiError, createBooking, isLocalDemoMode } from '../bookingApi'
import { BOOKING_TERMS_VERSION } from '../pricing'
import type { BookingConfirmation, BookingDraft } from '../types'
import { BookingStepHeading } from './BookingStepHeading'
import { BookingSummary } from './BookingSummary'

type BookingReviewPageProps = {
  draft: BookingDraft
  slot: TimeSlot
  onBack: () => void
  onBackToAvailability: () => void
  onConfirmed: (confirmation: BookingConfirmation) => void
}

export function BookingReviewPage({ draft, slot, onBack, onBackToAvailability, onConfirmed }: BookingReviewPageProps) {
  const [termsAccepted, setTermsAccepted] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [errorMessage, setErrorMessage] = useState('')
  const room = ROOMS.find((item) => item.id === draft.roomId)

  if (!room) return <Alert severity="error">選択した部屋の情報を読み込めませんでした。</Alert>

  async function handleConfirm() {
    setIsSubmitting(true)
    setErrorMessage('')
    try {
      const confirmation = await createBooking({
        ...draft,
        termsAccepted: true,
        termsVersion: BOOKING_TERMS_VERSION,
      })
      onConfirmed(confirmation)
    } catch (error) {
      if (error instanceof BookingApiError && error.status === 409) {
        setErrorMessage(error.message)
      } else {
        setErrorMessage(error instanceof Error ? error.message : '予約を確定できませんでした。時間をおいて再度お試しください。')
      }
      setIsSubmitting(false)
    }
  }

  const fullName = draft.customerName
  const contact = [draft.phone, draft.email].filter(Boolean).join('　／　')

  return (
    <Box sx={{ minHeight: '100vh', bgcolor: 'background.default' }}>
      <Box component="header" sx={{ borderBottom: 1, borderColor: 'divider', bgcolor: 'background.paper' }}>
        <Container maxWidth="lg" sx={{ minHeight: 68, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>{DEMO_STORE.name}</Typography>
          <Button onClick={onBack} color="inherit" startIcon={<ArrowBack />} size="small">申込内容に戻る</Button>
        </Container>
      </Box>

      <Container maxWidth="lg" component="main" sx={{ pt: { xs: 3, md: 4 }, pb: 7 }}>
        <BookingStepHeading current={3} />
        {isLocalDemoMode && (
          <Alert severity="info" sx={{ mb: 2, bgcolor: 'background.paper' }}>
            デモモードです。実際の予約受付には送信されません。
          </Alert>
        )}
        {errorMessage && (
          <Alert
            severity="error"
            sx={{ mb: 2 }}
            action={<Button color="inherit" size="small" onClick={onBackToAvailability}>空き状況へ戻る</Button>}
          >
            {errorMessage}
          </Alert>
        )}

        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: 'minmax(0, 1.7fr) minmax(320px, 0.9fr)' }, gap: { xs: 3, md: 4 }, alignItems: 'start' }}>
          <Box>
            <Typography variant="h5" component="h1" sx={{ mb: 2, fontWeight: 700 }}>予約内容を確認</Typography>
            <Paper variant="outlined" sx={{ p: { xs: 2, sm: 3 }, boxShadow: 'none' }}>
              <Stack spacing={2}>
                <Detail label="利用者" value={fullName} />
                <Detail label="連絡先" value={contact} />
                <Detail label="利用人数" value={draft.partySize + '名（見学者を含む）'} />
                <Detail label="追加マイク" value={draft.additionalMicrophones + '本（基本3本あり）'} />
                <Detail label="予約枠" value={room.name + '　' + new Intl.DateTimeFormat('ja-JP', { month: 'long', day: 'numeric', weekday: 'short' }).format(slot.start) + ' ' + slot.start.toLocaleTimeString('ja-JP', { hour: '2-digit', minute: '2-digit' })} />
              </Stack>
            </Paper>

            <Typography variant="body2" sx={{ mt: 2, lineHeight: 1.9 }}>
              この申込は即時に予約確定します。確定後はキャンセル料の条件が適用されます。
              お支払いは利用当日に現金でお願いします。釣銭は出ません。予約時間を超えての利用はできません。
            </Typography>

            <FormControlLabel
              sx={{ mt: 2, alignItems: 'flex-start' }}
              control={
                <Checkbox
                  checked={termsAccepted}
                  onChange={(event) => setTermsAccepted(event.target.checked)}
                  slotProps={{ input: { 'aria-label': '利用条件に同意する' } }}
                />
              }
              label={<Typography variant="body2" sx={{ pt: 0.8 }}>キャンセル料・現金支払・延長不可の利用条件に同意します。</Typography>}
            />

            <Stack direction={{ xs: 'column-reverse', sm: 'row' }} spacing={1.5} sx={{ justifyContent: 'space-between', mt: 2 }}>
              <Button onClick={onBack} color="inherit">入力内容を修正</Button>
              <Button
                onClick={handleConfirm}
                variant="contained"
                size="large"
                disabled={!termsAccepted || isSubmitting}
              >
                {isSubmitting ? '予約を確定しています…' : 'この内容で予約を確定する'}
              </Button>
            </Stack>
          </Box>

          <BookingSummary
            slot={slot}
            room={room}
            partySize={draft.partySize}
            additionalMicrophones={draft.additionalMicrophones}
          />
        </Box>
      </Container>
    </Box>
  )
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <Stack direction={{ xs: 'column', sm: 'row' }} spacing={{ xs: 0.25, sm: 2 }}>
      <Typography variant="body2" color="text.secondary" sx={{ minWidth: 110 }}>{label}</Typography>
      <Typography variant="body2" sx={{ fontWeight: 600, overflowWrap: 'anywhere' }}>{value}</Typography>
    </Stack>
  )
}
