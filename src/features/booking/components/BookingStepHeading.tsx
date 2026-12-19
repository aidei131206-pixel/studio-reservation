import { Box, Stack, Typography } from '@mui/material'

export function BookingStepHeading({ current }: { current: 1 | 2 | 3 }) {
  const steps = ['空き枠選択', '申込内容', '確認・確定']

  return (
    <Stack direction="row" spacing={1} sx={{ alignItems: 'center', mb: 2.5 }}>
      {steps.map((label, index) => {
        const number = index + 1
        const active = number === current
        const complete = number < current

        return (
          <Stack key={label} direction="row" spacing={0.75} sx={{ alignItems: 'center', flex: 1 }}>
            <Box sx={{
              width: 28,
              height: 28,
              borderRadius: '50%',
              display: 'grid',
              placeItems: 'center',
              bgcolor: active || complete ? 'primary.main' : 'action.hover',
              color: active || complete ? 'primary.contrastText' : 'text.secondary',
              fontSize: 13,
              fontWeight: 700,
            }}>{complete ? '✓' : number}</Box>
            <Typography variant="caption" sx={{ fontWeight: active ? 700 : 500, color: active ? 'text.primary' : 'text.secondary' }}>
              {label}
            </Typography>
          </Stack>
        )
      })}
    </Stack>
  )
}
