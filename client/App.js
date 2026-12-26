import React from 'react'
import MainRouter from './MainRouter'
import {BrowserRouter} from 'react-router-dom'
import { ThemeProvider } from '@material-ui/styles'
import CssBaseline from '@material-ui/core/CssBaseline'
import theme from './theme'
import './styles.css'

const App = () => {
  return (
  <BrowserRouter>
      <ThemeProvider theme={theme}>
        <CssBaseline />
        <MainRouter/>
      </ThemeProvider>
  </BrowserRouter>
)}

export default App
