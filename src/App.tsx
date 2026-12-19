import { CssBaseline, ThemeProvider } from '@mui/material'
import { AvailabilityPage } from './features/availability/components/AvailabilityPage'
import { appTheme } from './theme'

function App() {
  return (
    <ThemeProvider theme={appTheme}>
      <CssBaseline />
      <AvailabilityPage />
    </ThemeProvider>
  )
}

export default App
