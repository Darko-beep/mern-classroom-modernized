import React, { useState } from 'react'
import Card from '@material-ui/core/Card'
import CardContent from '@material-ui/core/CardContent'
import Button from '@material-ui/core/Button'
import TextField from '@material-ui/core/TextField'
import Typography from '@material-ui/core/Typography'
import { makeStyles } from '@material-ui/core/styles'
import { Link } from 'react-router-dom'
import auth from './auth-helper'
import { resetPassword } from './api-auth'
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
  result: {
    padding: theme.spacing(2),
    borderRadius: 12,
    backgroundColor: '#f0fdf4',
    color: '#166534',
    lineHeight: 1.7
  },
  portalLinks: {
    display: 'flex',
    justifyContent: 'center',
    flexWrap: 'wrap',
    gap: theme.spacing(1, 2),
    marginTop: theme.spacing(2)
  },
  link: {
    color: theme.palette.primary.dark,
    fontWeight: 600,
    textDecoration: 'none'
  }
}))

const signInPaths = [
  { label: 'Student sign in', path: '/student/signin' },
  { label: 'Teacher sign in', path: '/teacher/signin' },
  { label: 'Administrator sign in', path: '/admin/signin' }
]

export default function ResetPassword(props) {
  const classes = useStyles()
  const token = new URLSearchParams((props.location.hash || '').replace(/^#/, '')).get('token') || ''
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [complete, setComplete] = useState(false)
  const [error, setError] = useState('')

  const handleSubmit = async (event) => {
    event.preventDefault()
    if (password !== confirmPassword) {
      setError('Those passwords don’t match yet. Check them and try again.')
      return
    }

    setIsSubmitting(true)
    const result = await resetPassword({ token, password })
    setIsSubmitting(false)
    if (result && result.error) {
      setError(result.error)
      return
    }

    auth.clearLocalSession()
    setComplete(true)
  }

  return (
    <main className={classes.page}>
      <Card className={classes.card} elevation={0}>
        <CardContent>
          <Typography variant="h4" component="h1" className={classes.title}>
            Choose a new password
          </Typography>
          {complete ? (
            <>
              <Typography role="status" className={classes.result}>
                Your password is updated. You can sign in with the new one now.
              </Typography>
              <div className={classes.portalLinks}>
                {signInPaths.map((item) => (
                  <Link key={item.path} className={classes.link} to={item.path}>{item.label}</Link>
                ))}
              </div>
            </>
          ) : (
            <>
              <Typography variant="body1" className={classes.intro}>
                Choose something you’ll remember. Use at least 6 characters.
              </Typography>
              {!token && (
                <Typography role="alert" color="error">
                  This link is missing or incomplete. Request a fresh one to continue.
                </Typography>
              )}
              <form onSubmit={handleSubmit}>
                <TextField
                  id="new-password"
                  type="password"
                  label="New password"
                  className={classes.field}
                  fullWidth
                  value={password}
                  onChange={(event) => {
                    setPassword(event.target.value)
                    setError('')
                  }}
                  autoComplete="new-password"
                  inputProps={{ minLength: 6, maxLength: 1024 }}
                  required
                  disabled={!token}
                />
                <TextField
                  id="confirm-password"
                  type="password"
                  label="Type it again"
                  className={classes.field}
                  fullWidth
                  value={confirmPassword}
                  onChange={(event) => {
                    setConfirmPassword(event.target.value)
                    setError('')
                  }}
                  autoComplete="new-password"
                  inputProps={{ minLength: 6, maxLength: 1024 }}
                  required
                  disabled={!token}
                />
                <Button
                  color="primary"
                  variant="contained"
                  type="submit"
                  className={classes.submit}
                  disabled={isSubmitting || !token}
                >
                  {isSubmitting ? 'Updating…' : 'Save new password'}
                </Button>
              </form>
              <Link className={classes.link} to="/forgot-password">
                Need another reset link?
              </Link>
            </>
          )}
        </CardContent>
      </Card>
      <Notification message={error} onClose={() => setError('')} />
    </main>
  )
}
