import { Divider, Paper, Stack, Typography } from '@mui/material'
import { formatSlotEnd, formatTime } from '../../availability/schedule'
import type { Room, TimeSlot } from '../../availability/types'
import { calculateBookingAmount, CANCELLATION_FEE_BEFORE_DAY, CANCELLATION_FEE_ON_DAY, formatYen, getHourlyRate } from '../pricing'

type BookingSummaryProps = {
  slot: TimeSlot
  room: Room
  partySize: number
  additionalMicrophones: number
}

export function BookingSummary({ slot, room, partySize, additionalMicrophones }: BookingSummaryProps) {
  const amount = calculateBookingAmount(room.id, partySize, slot.start, slot.end)
  const hourlyRate = getHourlyRate(room.id, partySize)
  const dateLabel = new Intl.DateTimeFormat('ja-JP', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    weekday: 'short',
  }).format(slot.start)

  return (
    <Paper component="aside" variant="outlined" sx={{ p: 2.5, boxShadow: 'none' }}>
      <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>申込内容と料金</Typography>
      <Typography variant="overline" color="text.secondary" sx={{ display: 'block', mt: 2 }}>
        {room.name}
      </Typography>
      <Typography variant="h6" sx={{ fontWeight: 700 }}>{room.size}</Typography>
      <Typography variant="caption" color="text.secondary">{room.recommendedFor}</Typography>

      <Divider sx={{ my: 1.75 }} />
      <Stack spacing={1}>
        <SummaryRow label="利用日" value={dateLabel} />
        <SummaryRow label="利用時間" value={formatTime(slot.start) + ' – ' + formatSlotEnd(slot.end, slot.start)} />
        <SummaryRow label="利用人数" value={partySize + '名（見学者含む）'} />
        <SummaryRow label="追加マイク" value={additionalMicrophones + '本'} />
      </Stack>

      <Divider sx={{ my: 1.75 }} />
      <SummaryRow label="料金区分" value={partySize + '名・1時間あたり'} />
      <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'baseline', mt: 1 }}>
        <Typography variant="body1" sx={{ fontWeight: 700 }}>スタジオ利用料</Typography>
        <Typography variant="h5" color="primary.main" sx={{ fontWeight: 700 }}>{formatYen(amount)}</Typography>
      </Stack>
      <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>
        {formatYen(hourlyRate)} × {((slot.end.getTime() - slot.start.getTime()) / 3_600_000)}時間
      </Typography>
      <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.5, lineHeight: 1.6 }}>
        追加マイク料金は含まれていません。追加希望分の料金は申込前に店舗へご確認ください。
      </Typography>

      <Divider sx={{ my: 1.75 }} />
      <Typography variant="body2" sx={{ fontWeight: 700, mb: 0.75 }}>キャンセル料</Typography>
      <SummaryRow label="6日前〜前日" value={formatYen(Math.round(amount * CANCELLATION_FEE_BEFORE_DAY)) + '（50%）'} />
      <SummaryRow label="当日" value={formatYen(Math.round(amount * CANCELLATION_FEE_ON_DAY)) + '（100%）'} />
      <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.75 }}>
        利用日の6日前からキャンセル料が発生します。
      </Typography>

      <Divider sx={{ my: 1.75 }} />
      <Typography variant="body2" sx={{ fontWeight: 700 }}>現地で現金払い</Typography>
      <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.5, lineHeight: 1.7 }}>
        釣銭は出ません。料金分の現金をご用意ください。1円玉・5円玉はご利用いただけません。
      </Typography>
    </Paper>
  )
}

function SummaryRow({ label, value }: { label: string; value: string }) {
  return (
    <Stack direction="row" spacing={1} sx={{ justifyContent: 'space-between', alignItems: 'baseline' }}>
      <Typography variant="body2" color="text.secondary">{label}</Typography>
      <Typography variant="body2" sx={{ textAlign: 'right', fontWeight: 500 }}>{value}</Typography>
    </Stack>
  )
}
