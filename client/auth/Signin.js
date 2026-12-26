import React, { useState } from 'react'
import Card from '@material-ui/core/Card'
import CardContent from '@material-ui/core/CardContent'
import Button from '@material-ui/core/Button'
import TextField from '@material-ui/core/TextField'
import Typography from '@material-ui/core/Typography'
import { makeStyles } from '@material-ui/core/styles'
import auth from './auth-helper'
import { Redirect, Link } from 'react-router-dom'
import { signin } from './api-auth.js'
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
    marginBottom: theme.spacing(2.5),
    color: theme.palette.text.secondary,
    lineHeight: 1.65
  },
  field: {
    marginTop: theme.spacing(1.5)
  },
  submit: {
    width: '100%',
    marginTop: theme.spacing(1.5),
    marginBottom: theme.spacing(1),
    padding: theme.spacing(1.25),
    borderRadius: 10,
    textTransform: 'none',
    fontWeight: 700
  },
  forgot: {
    display: 'block',
    marginTop: theme.spacing(0.5),
    textAlign: 'right',
    color: theme.palette.primary.main,
    fontWeight: 600,
    textDecoration: 'none'
  },
  signup: {
    marginTop: theme.spacing(2),
    textAlign: 'center',
    color: theme.palette.text.secondary
  },
  portals: {
    marginTop: theme.spacing(2.5),
    paddingTop: theme.spacing(2),
    borderTop: '1px solid #e8eaf0',
    textAlign: 'center'
  },
  portalLinks: {
    display: 'flex',
    justifyContent: 'center',
    flexWrap: 'wrap',
    gap: theme.spacing(0.5, 2),
    marginTop: theme.spacing(1)
  },
  link: {
    color: theme.palette.primary.dark,
    fontWeight: 600,
    textDecoration: 'none',
    '&:hover': {
      textDecoration: 'underline'
    }
  }
}))

const portalCopy = {
  student: 'Your courses and progress are right where you left them.',
  teacher: 'Your courses and learners are ready when you are.',
  admin: 'Use your classroom administrator account to continue.'
}

const signInPaths = {
  student: '/student/signin',
  teacher: '/teacher/signin',
  admin: '/admin/signin'
}

export default function Signin(props) {
  const classes = useStyles()
  const role = props.role || 'student'
  const [values, setValues] = useState({
    email: '',
    password: '',
    error: '',
    redirectToReferrer: false
  })
  const [isSubmitting, setIsSubmitting] = useState(false)

  const clickSubmit = async (event) => {
    event.preventDefault()
    setIsSubmitting(true)
    const data = await signin({
      email: values.email.trim(),
      password: values.password
    }, role)

    if (!data || data.error) {
      setValues((current) => ({
        ...current,
        error: data && data.error
          ? data.error
          : 'We could not sign you in just now. Please try again.'
      }))
      setIsSubmitting(false)
      return
    }

    auth.authenticate(data, () => {
      setValues((current) => ({ ...current, error: '', redirectToReferrer: true }))
    })
    setIsSubmitting(false)
  }

  const handleChange = (name) => (event) => {
    setValues((current) => ({ ...current, [name]: event.target.value, error: '' }))
  }

  const defaultPath = role === 'teacher'
    ? '/teach/courses'
    : role === 'admin' ? '/admin' : '/'
  const fromLocation = props.location.state && props.location.state.from
    ? props.location.state.from
    : { pathname: defaultPath }

  if (values.redirectToReferrer) {
    return <Redirect to={fromLocation} />
  }

  const roleQuery = `?role=${encodeURIComponent(role)}`
  const alternateRoles = ['student', 'teacher', 'admin'].filter((item) => item !== role)

  return (
    <main className={classes.page}>
      <Card className={classes.card} elevation={0}>
        <CardContent>
          <Typography variant="h4" component="h1" className={classes.title}>
            Welcome back
          </Typography>
          <Typography variant="body1" className={classes.intro}>
            {portalCopy[role]}
          </Typography>

          <form onSubmit={clickSubmit}>
            <TextField
              id="email"
              type="email"
              label="Email address"
              className={classes.field}
              fullWidth
              value={values.email}
              onChange={handleChange('email')}
              margin="normal"
              autoComplete="email"
              autoFocus
              required
            />
            <TextField
              id="password"
              type="password"
              label="Password"
              className={classes.field}
              fullWidth
              value={values.password}
              onChange={handleChange('password')}
              margin="normal"
              autoComplete="current-password"
              required
            />
            <Link className={classes.forgot} to={`/forgot-password${roleQuery}`}>
              Forgot your password?
            </Link>
            <Button
              color="primary"
              variant="contained"
              type="submit"
              className={classes.submit}
              disabled={isSubmitting}
            >
              {isSubmitting ? 'Signing you in…' : 'Sign in'}
            </Button>
          </form>

          {role === 'student' ? (
            <Typography variant="body2" className={classes.signup}>
              New to the classroom? <Link className={classes.link} to="/signup">Create an account</Link>
            </Typography>
          ) : (
            <Typography variant="body2" className={classes.signup}>
              Need access to this portal? Ask your classroom administrator.
            </Typography>
          )}

          <div className={classes.portals}>
            <Typography variant="body2" color="textSecondary">
              Signing in for a different role?
            </Typography>
            <div className={classes.portalLinks}>
              {alternateRoles.map((item) => (
                <Link key={item} className={classes.link} to={signInPaths[item]}>
                  {item === 'admin' ? 'Administrator' : item[0].toUpperCase() + item.slice(1)}
                </Link>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>
      <Notification
        message={values.error}
        onClose={() => setValues((current) => ({ ...current, error: '' }))}
      />
    </main>
  )
}
