import { createMuiTheme } from '@material-ui/core/styles'

const theme = createMuiTheme({
  typography: {
    fontFamily: '"Inter", "Segoe UI", "Roboto", "Helvetica Neue", sans-serif',
    h1: { fontWeight: 750, letterSpacing: '-0.045em' },
    h2: { fontWeight: 740, letterSpacing: '-0.04em' },
    h3: { fontWeight: 720, letterSpacing: '-0.035em' },
    h4: { fontWeight: 700, letterSpacing: '-0.03em' },
    h5: { fontWeight: 680, letterSpacing: '-0.02em' },
    h6: { fontWeight: 650, letterSpacing: '-0.01em' },
    button: { fontWeight: 650 }
  },
  palette: {
    type: 'light',
    primary: {
      light: '#818cf8',
      main: '#4f46e5',
      dark: '#3730a3',
      contrastText: '#ffffff'
    },
    secondary: {
      light: '#5eead4',
      main: '#087f72',
      dark: '#065f56',
      contrastText: '#ffffff'
    },
    background: {
      default: '#f5f7fb',
      paper: '#ffffff'
    },
    text: {
      primary: '#172033',
      secondary: '#647087'
    },
    openTitle: '#172033',
    protectedTitle: '#4f46e5'
  },
  shape: {
    borderRadius: 14
  },
  overrides: {
    MuiAppBar: {
      root: {
        backgroundColor: '#172033',
        color: '#ffffff',
        boxShadow: '0 8px 28px rgba(23, 32, 51, 0.14)'
      }
    },
    MuiButton: {
      root: {
        borderRadius: 10,
        padding: '9px 16px',
        textTransform: 'none',
        transition: 'transform 160ms ease, box-shadow 160ms ease'
      },
      containedPrimary: {
        boxShadow: '0 5px 14px rgba(79, 70, 229, 0.2)'
      },
      containedSecondary: {
        boxShadow: '0 5px 14px rgba(8, 127, 114, 0.18)'
      }
    },
    MuiOutlinedInput: {
      root: {
        borderRadius: 10
      }
    }
  }
})

export default theme