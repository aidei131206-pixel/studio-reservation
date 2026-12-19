import { createTheme } from '@mui/material/styles'

export const appTheme = createTheme({
  palette: {
    mode: 'light',
    primary: { main: '#315c45', dark: '#254634', light: '#91aa97', contrastText: '#ffffff' },
    secondary: { main: '#b8754b', light: '#dfb99e' },
    success: { main: '#46785a' },
    background: { default: '#f5f6f2', paper: '#ffffff' },
    text: { primary: '#202c26', secondary: '#6b756f' },
    divider: '#dde2da',
  },
  shape: { borderRadius: 8 },
  typography: {
    fontFamily: '-apple-system, BlinkMacSystemFont, "Hiragino Sans", "Yu Gothic", sans-serif',
    h1: { fontSize: 'clamp(1.8rem, 3.4vw, 2.5rem)', fontWeight: 700, letterSpacing: '-0.035em', lineHeight: 1.3 },
    h5: { letterSpacing: '-0.02em' },
    button: { fontWeight: 600, textTransform: 'none' },
  },
  components: {
    MuiButton: { styleOverrides: { root: { borderRadius: 6, transition: 'background-color 140ms ease, border-color 140ms ease, color 140ms ease' } } },
    MuiPaper: { styleOverrides: { root: { backgroundImage: 'none' } } },
    MuiTableCell: { styleOverrides: { root: { borderColor: '#dde2da' }, head: { color: '#202c26', fontWeight: 700, backgroundColor: '#fafbf8' } } },
  },
})
