import { useState } from 'react'
import { CssBaseline, ThemeProvider } from '@mui/material'
import { AvailabilityPage } from './features/availability/components/AvailabilityPage'
import { BookingCompletePage } from './features/booking/components/BookingCompletePage'
import { BookingFormPage } from './features/booking/components/BookingFormPage'
import { BookingReviewPage } from './features/booking/components/BookingReviewPage'
import { appTheme } from './theme'
import type { TimeSlot } from './features/availability/types'
import type { BookingConfirmation, BookingDraft } from './features/booking/types'

type BookingStep = 'availability' | 'form' | 'review' | 'complete'

function App() {
  const [step, setStep] = useState<BookingStep>('availability')
  const [selectedSlot, setSelectedSlot] = useState<TimeSlot | null>(null)
  const [draft, setDraft] = useState<BookingDraft | null>(null)
  const [confirmation, setConfirmation] = useState<BookingConfirmation | null>(null)

  function returnToAvailability() {
    setStep('availability')
    setSelectedSlot(null)
    setDraft(null)
    setConfirmation(null)
  }

  let page
  if (step === 'availability') {
    page = <AvailabilityPage initialSlot={selectedSlot} onContinue={(slot) => {
      setSelectedSlot(slot)
      setDraft(null)
      setStep('form')
    }} />
  } else if (step === 'form' && selectedSlot) {
    page = <BookingFormPage
      slot={selectedSlot}
      initialDraft={draft}
      onBack={() => setStep('availability')}
      onContinue={(nextDraft) => {
        setDraft(nextDraft)
        setStep('review')
      }}
    />
  } else if (step === 'review' && selectedSlot && draft) {
    page = <BookingReviewPage
      slot={selectedSlot}
      draft={draft}
      onBack={() => setStep('form')}
      onBackToAvailability={returnToAvailability}
      onConfirmed={(result) => {
        setConfirmation(result)
        setStep('complete')
      }}
    />
  } else if (step === 'complete' && selectedSlot && draft && confirmation) {
    page = <BookingCompletePage
      slot={selectedSlot}
      draft={draft}
      confirmation={confirmation}
      onReturnToAvailability={returnToAvailability}
    />
  } else {
    page = <AvailabilityPage initialSlot={selectedSlot} onContinue={(slot) => {
      setSelectedSlot(slot)
      setDraft(null)
      setStep('form')
    }} />
  }

  return (
    <ThemeProvider theme={appTheme}>
      <CssBaseline />
      {page}
    </ThemeProvider>
  )
}

export default App
