import { useState, type FormEvent } from 'react'
import { Alert, Box, Button, Container, Paper, Stack, TextField, Typography } from '@mui/material'
import { ArrowBack } from '@mui/icons-material'
import { DEMO_STORE, formatDateKey, ROOMS } from '../../availability/demoData'
import { formatSlotEnd, formatTime } from '../../availability/schedule'
import type { TimeSlot } from '../../availability/types'
import type { BookingDraft } from '../types'
import { BookingStepHeading } from './BookingStepHeading'
import { BookingSummary } from './BookingSummary'
import { isLocalDemoMode } from '../bookingApi'

type FieldErrors = Partial<Record<'name' | 'phone' | 'email' | 'contact' | 'partySize' | 'additionalMicrophones', string>>

type BookingFormPageProps = {
  slot: TimeSlot
  initialDraft?: BookingDraft | null
  onBack: () => void
  onContinue: (draft: BookingDraft) => void
}

function isBookingWindowOpen(slot: TimeSlot): boolean {
  const tomorrow = new Date()
  tomorrow.setDate(tomorrow.getDate() + 1)
  return formatDateKey(slot.start) <= formatDateKey(tomorrow)
}

export function BookingFormPage({ slot, initialDraft = null, onBack, onContinue }: BookingFormPageProps) {
  const [customerName, setCustomerName] = useState(initialDraft?.customerName ?? '')
  const [phone, setPhone] = useState(initialDraft?.phone ?? '')
  const [email, setEmail] = useState(initialDraft?.email ?? '')
  const [partySize, setPartySize] = useState(String(initialDraft?.partySize ?? 3))
  const [additionalMicrophones, setAdditionalMicrophones] = useState(String(initialDraft?.additionalMicrophones ?? 0))
  const [errors, setErrors] = useState<FieldErrors>({})
  const room = ROOMS.find((item) => item.id === slot.roomId)

  if (!room) return <Alert severity="error">選択した部屋の情報を読み込めませんでした。</Alert>

  function handleContinue(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!room) return
    const nextErrors: FieldErrors = {}
    const normalizedName = customerName.trim()
    const normalizedPhone = phone.trim()
    const normalizedEmail = email.trim()
    const people = Number(partySize)
    const microphones = Number(additionalMicrophones)
    const phoneDigits = normalizedPhone.replace(/\D/g, '')

    if (!normalizedName) nextErrors.name = '氏名を入力してください。'
    if (!normalizedPhone && !normalizedEmail) {
      nextErrors.contact = '電話番号かメールアドレスを入力してください。'
    }
    if (normalizedPhone && (!/^\+?[0-9() -]{10,22}$/.test(normalizedPhone) || phoneDigits.length < 10 || phoneDigits.length > 15)) {
      nextErrors.phone = '電話番号は10〜15桁で入力してください。'
    }
    if (normalizedEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      nextErrors.email = 'メールアドレスの形式を確認してください。'
    }
    if (!Number.isInteger(people) || people < 1) nextErrors.partySize = '利用人数は1名以上で入力してください。'
    if (!Number.isInteger(microphones) || microphones < 0) {
      nextErrors.additionalMicrophones = '追加希望本数は0以上の整数で入力してください。'
    }
    if (people <= 2 && !isBookingWindowOpen(slot)) {
      nextErrors.partySize = '1名・2名でのご利用は、利用日前日からお申し込みいただけます。'
    }

    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) return

    onContinue({
      idempotencyKey: crypto.randomUUID(),
      storeId: DEMO_STORE.id,
      roomId: room.id,
      businessDate: slot.businessDate,
      start: slot.start.toISOString(),
      end: slot.end.toISOString(),
      customerName: normalizedName,
      phone: normalizedPhone || null,
      email: normalizedEmail || null,
      partySize: people,
      additionalMicrophones: microphones,
    })
  }

  const dateLabel = new Intl.DateTimeFormat('ja-JP', { year: 'numeric', month: 'long', day: 'numeric', weekday: 'short' }).format(slot.start)

  return (
    <Box sx={{ minHeight: '100vh', bgcolor: 'background.default' }}>
      <Box component="header" sx={{ borderBottom: 1, borderColor: 'divider', bgcolor: 'background.paper' }}>
        <Container maxWidth="lg" sx={{ minHeight: 68, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 2 }}>
          <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>{DEMO_STORE.name}</Typography>
          <Button onClick={onBack} color="inherit" startIcon={<ArrowBack />} size="small">空き状況へ戻る</Button>
        </Container>
      </Box>

      <Container maxWidth="lg" component="main" sx={{ pt: { xs: 3, md: 4 }, pb: 7 }}>
        <BookingStepHeading current={2} />
        {isLocalDemoMode && (
          <Alert severity="info" sx={{ mb: 2, bgcolor: 'background.paper' }}>
            デモモードです。申込内容はブラウザ内のメモリでのみ扱い、実際の予約受付には送信されません。
          </Alert>
        )}

        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: 'minmax(0, 1.7fr) minmax(320px, 0.9fr)' }, gap: { xs: 3, md: 4 }, alignItems: 'start' }}>
          <Box component="form" onSubmit={handleContinue} noValidate>
            <Typography variant="h5" component="h1" sx={{ mb: 2, fontWeight: 700 }}>申込者情報</Typography>
            <Paper variant="outlined" sx={{ p: { xs: 2, sm: 3 }, boxShadow: 'none' }}>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                {dateLabel}　·　{room.name}　·　{formatTime(slot.start)} – {formatSlotEnd(slot.end, slot.start)}
              </Typography>

              <Stack spacing={2}>
                <TextField
                  label="氏名"
                  value={customerName}
                  onChange={(event) => setCustomerName(event.target.value)}
                  error={Boolean(errors.name)}
                  helperText={errors.name ?? ' '}
                  required
                  autoComplete="name"
                  slotProps={{ htmlInput: { maxLength: 100 } }}
                  fullWidth
                />
                <Box>
                  <Typography variant="subtitle2" sx={{ mb: 0.5, fontWeight: 700 }}>連絡先</Typography>
                  <Typography variant="caption" color={errors.contact ? 'error' : 'text.secondary'}>
                    {errors.contact ?? '電話番号またはメールアドレスのどちらか1つ以上が必要です。'}
                  </Typography>
                  <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5} sx={{ mt: 1 }}>
                    <TextField
                      label="電話番号"
                      type="tel"
                      value={phone}
                      onChange={(event) => setPhone(event.target.value)}
                      error={Boolean(errors.phone)}
                      helperText={errors.phone ?? ' '}
                      autoComplete="tel"
                      fullWidth
                    />
                    <TextField
                      label="メールアドレス"
                      type="email"
                      value={email}
                      onChange={(event) => setEmail(event.target.value)}
                      error={Boolean(errors.email)}
                      helperText={errors.email ?? ' '}
                      autoComplete="email"
                      fullWidth
                    />
                  </Stack>
                </Box>
                <TextField
                  type="number"
                  label="利用人数（見学者を含む）"
                  value={partySize}
                  onChange={(event) => setPartySize(event.target.value)}
                  error={Boolean(errors.partySize)}
                  helperText={errors.partySize ?? (Number(partySize) <= 2
                    ? '1名・2名でのご利用は、利用日前日から受付します。'
                    : room.recommendedFor + 'の部屋です。')}
                  slotProps={{ htmlInput: { min: 1, step: 1 } }}
                />
                <TextField
                  type="number"
                  label="追加マイク希望本数"
                  value={additionalMicrophones}
                  onChange={(event) => setAdditionalMicrophones(event.target.value)}
                  error={Boolean(errors.additionalMicrophones)}
                  helperText={errors.additionalMicrophones ?? '基本3本を備えています。追加で必要な本数を入力してください。'}
                  slotProps={{ htmlInput: { min: 0, step: 1 } }}
                />
              </Stack>
            </Paper>

            <Stack direction="row" spacing={1} sx={{ justifyContent: 'space-between', mt: 2 }}>
              <Button onClick={onBack} color="inherit">空き状況へ戻る</Button>
              <Button type="submit" variant="contained" size="large">入力内容を確認する</Button>
            </Stack>
          </Box>

          <BookingSummary slot={slot} room={room} partySize={Number(partySize) || 1} additionalMicrophones={Number(additionalMicrophones) || 0} />
        </Box>
      </Container>
    </Box>
  )
}
