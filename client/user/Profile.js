import React, { useState, useEffect } from 'react'
import { makeStyles } from '@material-ui/core/styles'
import Paper from '@material-ui/core/Paper'
import Avatar from '@material-ui/core/Avatar'
import IconButton from '@material-ui/core/IconButton'
import Typography from '@material-ui/core/Typography'
import Edit from '@material-ui/icons/Edit'
import Person from '@material-ui/icons/Person'
import Divider from '@material-ui/core/Divider'
import DeleteUser from './DeleteUser'
import auth from './../auth/auth-helper'
import { read } from './api-user.js'
import { Redirect, Link } from 'react-router-dom'

const useStyles = makeStyles((theme) => ({
  root: {
    maxWidth: 760,
    margin: `${theme.spacing(12)}px auto ${theme.spacing(5)}px`,
    padding: theme.spacing(4),
    [theme.breakpoints.down('xs')]: {
      margin: `${theme.spacing(10)}px ${theme.spacing(2)}px ${theme.spacing(3)}px`,
      padding: theme.spacing(2.5)
    }
  },
  header: {
    display: 'flex',
    alignItems: 'center',
    gap: theme.spacing(2.5),
    [theme.breakpoints.down('xs')]: {
      alignItems: 'flex-start',
      flexWrap: 'wrap',
      gap: theme.spacing(1.5)
    }
  },
  avatar: {
    width: 76,
    height: 76,
    flex: '0 0 76px',
    color: '#ffffff',
    background: 'linear-gradient(145deg, #6366f1, #3730a3)',
    fontSize: '1.5rem',
    fontWeight: 700
  },
  identity: {
    minWidth: 0,
    flex: 1
  },
  name: {
    overflowWrap: 'anywhere'
  },
  email: {
    overflowWrap: 'anywhere'
  },
  actions: {
    display: 'flex',
    alignItems: 'center',
    marginLeft: 'auto'
  },
  section: {
    marginTop: theme.spacing(3)
  },
  sectionTitle: {
    marginBottom: theme.spacing(1),
    color: theme.palette.primary.dark
  },
  about: {
    color: theme.palette.text.primary,
    lineHeight: 1.75,
    whiteSpace: 'pre-wrap',
    overflowWrap: 'anywhere'
  },
  details: {
    display: 'grid',
    gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
    gap: theme.spacing(2),
    marginTop: theme.spacing(2.5),
    [theme.breakpoints.down('xs')]: {
      gridTemplateColumns: '1fr'
    }
  },
  detail: {
    minWidth: 0,
    padding: theme.spacing(1.5),
    border: '1px solid #e7eaf2',
    borderRadius: 12,
    background: '#fafbff'
  },
  label: {
    display: 'block',
    marginBottom: theme.spacing(0.5),
    color: theme.palette.text.secondary,
    fontSize: '0.75rem',
    fontWeight: 700,
    letterSpacing: '0.06em',
    textTransform: 'uppercase'
  },
  value: {
    overflowWrap: 'anywhere'
  }
}))

const initials = (name) => {
  if (!name) return <Person />
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase()
}

export default function Profile({ match }) {
  const classes = useStyles()
  const [user, setUser] = useState({})
  const [redirectToSignin, setRedirectToSignin] = useState(false)
  const jwt = auth.isAuthenticated()
  const isOwnProfile = Boolean(jwt && jwt.user && jwt.user._id === user._id)

  useEffect(() => {
    const abortController = new AbortController()

    read({ userId: match.params.userId }, jwt && { t: jwt.token }, abortController.signal)
      .then((data) => {
        if (data && data.error) {
          setRedirectToSignin(true)
        } else {
          setUser(data)
        }
      })

    return () => abortController.abort()
  }, [match.params.userId])

  if (redirectToSignin) {
    return <Redirect to="/signin" />
  }

  return (
    <Paper className={classes.root} elevation={2}>
      <header className={classes.header}>
        <Avatar className={classes.avatar} aria-label={user.name ? `${user.name} initials` : 'Profile'}>
          {initials(user.name)}
        </Avatar>
        <div className={classes.identity}>
          <Typography variant="h4" component="h1" className={classes.name}>
            {user.name || 'Your profile'}
          </Typography>
          <Typography variant="body1" color="textSecondary" className={classes.email}>
            {user.email}
          </Typography>
        </div>
        {isOwnProfile && (
          <div className={classes.actions}>
            <Link to={`/user/edit/${user._id}`} aria-label="Edit profile">
              <IconButton aria-label="Edit profile" color="primary"><Edit /></IconButton>
            </Link>
            <DeleteUser userId={user._id} />
          </div>
        )}
      </header>

      {user.about && (
        <section className={classes.section} aria-labelledby="profile-about-heading">
          <Typography id="profile-about-heading" variant="h6" className={classes.sectionTitle}>
            About
          </Typography>
          <Typography className={classes.about}>{user.about}</Typography>
        </section>
      )}

      <Divider className={classes.section} />
      <section className={classes.details} aria-label="Profile details">
        {user.created && (
          <div className={classes.detail}>
            <Typography component="span" className={classes.label}>Member since</Typography>
            <Typography className={classes.value}>{new Date(user.created).toLocaleDateString()}</Typography>
          </div>
        )}
        {isOwnProfile && user.phone && (
          <div className={classes.detail}>
            <Typography component="span" className={classes.label}>Private contact phone</Typography>
            <Typography className={classes.value}>{user.phone}</Typography>
          </div>
        )}
      </section>
    </Paper>
  )
}
