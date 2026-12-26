import React, { useState } from 'react'
import Card from '@material-ui/core/Card'
import CardContent from '@material-ui/core/CardContent'
import Button from '@material-ui/core/Button'
import TextField from '@material-ui/core/TextField'
import Typography from '@material-ui/core/Typography'
import { makeStyles } from '@material-ui/core/styles'
import { Link } from 'react-router-dom'
import { requestPasswordReset } from './api-auth'
import Notification from '../core/Notification'

const useStyles = makeStyles((theme) => ({
  page: {
    maxWidth: 480,
    margin: `${theme.spacing(8)}px auto ${theme.spacing(6)}px`,
    padding: `0 ${theme.spacing(2)}px`
  },
  card: {
    borderRadius: 20,
    padding: theme.spacing(2, 2, 1),
    boxShadow: '0 18px 55px rgba(31, 41, 55, 0.10)'
  },
  title: {
    marginBottom: theme.spacing(1),
    color: theme.palette.text.primary,
    fontWeight: 700
  },
  intro: {
    marginBottom: theme.spacing(2),
    color: theme.palette.text.secondary,
    lineHeight: 1.7
  },
  field: {
    marginTop: theme.spacing(1.5)
  },
  submit: {
    width: '100%',
    marginTop: theme.spacing(2),
    padding: theme.spacing(1.25),
    borderRadius: 10,
    textTransform: 'none',
    fontWeight: 700
  },
  back: {
    display: 'block',
    marginTop: theme.spacing(2),
    textAlign: 'center',
    color: theme.palette.primary.dark,
    fontWeight: 600,
    textDecoration: 'none'
  },
  success: {
    padding: theme.spacing(2),
    borderRadius: 12,
    backgroundColor: '#f0fdf4',
    color: '#166534',
    lineHeight: 1.7
  }
}))

const signInPaths = {
  student: '/student/signin',
  teacher: '/teacher/signin',
  admin: '/admin/signin'
}

export default function ForgotPassword(props) {
  const classes = useStyles()
  const role = new URLSearchParams(props.location.search).get('role')
  const backToSignIn = signInPaths[role] || signInPaths.student
  const [email, setEmail] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [requestSent, setRequestSent] = useState(false)
  const [error, setError] = useState('')

  const handleSubmit = async (event) => {
    event.preventDefault()
    setIsSubmitting(true)
    const result = await requestPasswordReset(email.trim())
    setIsSubmitting(false)

    if (result && result.error) {
      setError(result.error)
      return
    }
    setRequestSent(true)
  }

  return (
    <main className={classes.page}>
      <Card className={classes.card} elevation={0}>
        <CardContent>
          <Typography variant="h4" component="h1" className={classes.title}>
            Let’s get you back in
          </Typography>
          {requestSent ? (
            <>
              <Typography role="status" className={classes.success}>
                If that email belongs to an account, a reset link is on its way. Check your inbox and spam folder. The link is good for 30 minutes.
              </Typography>
              <Link className={classes.back} to={backToSignIn}>Back to sign in</Link>
            </>
          ) : (
            <>
              <Typography variant="body1" className={classes.intro}>
                It happens. Enter the email address you use for class, and we’ll send a private link to choose a new password.
              </Typography>
              <form onSubmit={handleSubmit}>
                <TextField
                  id="reset-email"
                  type="email"
                  label="Email address"
                  className={classes.field}
                  fullWidth
                  value={email}
                  onChange={(event) => {
                    setEmail(event.target.value)
                    setError('')
                  }}
                  autoComplete="email"
                  autoFocus
                  required
                />
                <Button
                  color="primary"
                  variant="contained"
                  type="submit"
                  className={classes.submit}
                  disabled={isSubmitting}
                >
                  {isSubmitting ? 'Sending…' : 'Send me a reset link'}
                </Button>
              </form>
              <Link className={classes.back} to={backToSignIn}>I remember it now — back to sign in</Link>
            </>
          )}
        </CardContent>
      </Card>
      <Notification message={error} onClose={() => setError('')} />
    </main>
  )
}
