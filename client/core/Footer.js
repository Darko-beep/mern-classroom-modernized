import React from 'react'
import { makeStyles } from '@material-ui/core/styles'
import SchoolIcon from '@material-ui/icons/School'
import { Link } from 'react-router-dom'

const useStyles = makeStyles((theme) => ({
  footer: {
    position: 'relative',
    isolation: 'isolate',
    overflow: 'hidden',
    marginTop: 'auto',
    color: '#f3f5ff',
    background: '#151a2e',
    '&::before': {
      position: 'absolute',
      zIndex: -1,
      top: -180,
      right: '8%',
      width: 380,
      height: 380,
      borderRadius: '50%',
      background: 'radial-gradient(circle, rgba(79, 70, 229, 0.28), transparent 70%)',
      content: '""',
      pointerEvents: 'none'
    },
    '&::after': {
      position: 'absolute',
      zIndex: 1,
      top: 0,
      right: 0,
      left: 0,
      height: 3,
      background: 'linear-gradient(90deg, #818cf8 0%, #4f46e5 42%, #5eead4 100%)',
      content: '""'
    }
  },
  inner: {
    position: 'relative',
    maxWidth: 1240,
    margin: '0 auto',
    padding: `${theme.spacing(5)}px ${theme.spacing(3)}px ${theme.spacing(2)}px`,
    [theme.breakpoints.down('xs')]: {
      padding: `${theme.spacing(4)}px ${theme.spacing(2)}px ${theme.spacing(2)}px`
    }
  },
  main: {
    display: 'flex',
    justifyContent: 'space-between',
    gap: theme.spacing(5),
    paddingBottom: theme.spacing(4),
    [theme.breakpoints.down('xs')]: {
      flexDirection: 'column',
      gap: theme.spacing(3)
    }
  },
  brand: {
    maxWidth: 410
  },
  identity: {
    display: 'flex',
    alignItems: 'center',
    gap: theme.spacing(1.5),
    marginBottom: theme.spacing(1.5)
  },
  mark: {
    display: 'grid',
    width: 44,
    height: 44,
    flex: '0 0 44px',
    placeItems: 'center',
    border: '1px solid rgba(255, 255, 255, 0.18)',
    borderRadius: 14,
    color: '#ffffff',
    background: 'linear-gradient(145deg, #6366f1, #4338ca)'
  },
  name: {
    color: '#ffffff',
    fontSize: '1.1rem',
    fontWeight: 750,
    letterSpacing: '-0.03em'
  },
  tagline: {
    margin: 0,
    color: '#c6cbe0',
    fontSize: '1.25rem',
    fontWeight: 650,
    letterSpacing: '-0.02em',
    lineHeight: 1.4
  },
  description: {
    maxWidth: 360,
    margin: `${theme.spacing(1)}px 0 0`,
    color: '#9ba4bf',
    fontSize: '0.92rem',
    lineHeight: 1.7
  },
  navigation: {
    display: 'flex',
    alignContent: 'flex-start',
    gap: theme.spacing(6),
    [theme.breakpoints.down('xs')]: {
      gap: theme.spacing(4)
    }
  },
  navGroup: {
    display: 'flex',
    minWidth: 130,
    flexDirection: 'column',
    alignItems: 'flex-start',
    gap: theme.spacing(1.2)
  },
  navTitle: {
    marginBottom: theme.spacing(0.5),
    color: '#8f9abb',
    fontSize: '0.72rem',
    fontWeight: 750,
    letterSpacing: '0.12em',
    textTransform: 'uppercase'
  },
  link: {
    color: '#e2e6f3',
    fontSize: '0.92rem',
    fontWeight: 550,
    textDecoration: 'none',
    transition: 'color 150ms ease, transform 150ms ease',
    '&:hover': {
      color: '#8ee9dc',
      transform: 'translateX(3px)'
    },
    '&:focus-visible': {
      borderRadius: 4,
      outline: '2px solid #8ee9dc',
      outlineOffset: 4
    }
  },
  bottom: {
    display: 'flex',
    justifyContent: 'space-between',
    gap: theme.spacing(2),
    paddingTop: theme.spacing(2),
    borderTop: '1px solid rgba(226, 230, 243, 0.13)',
    color: '#8f9abb',
    fontSize: '0.8rem',
    [theme.breakpoints.down('xs')]: {
      flexDirection: 'column',
      gap: theme.spacing(0.75)
    }
  },
  bottomText: {
    margin: 0
  }
}))

export default function Footer() {
  const classes = useStyles()

  return (
    <footer className={classes.footer}>
      <div className={classes.inner}>
        <div className={classes.main}>
          <div className={classes.brand}>
            <div className={classes.identity}>
              <span className={classes.mark} aria-hidden="true"><SchoolIcon /></span>
              <span className={classes.name}>MERN Classroom</span>
            </div>
            <p className={classes.tagline}>A classroom for curious minds.</p>
            <p className={classes.description}>
              Learn something new, share what you know, and keep moving at your own pace.
            </p>
          </div>
          <nav className={classes.navigation} aria-label="Footer navigation">
            <div className={classes.navGroup}>
              <span className={classes.navTitle}>Explore</span>
              <Link className={classes.link} to="/">Browse courses</Link>
              <Link className={classes.link} to="/signup">Create an account</Link>
            </div>
            <div className={classes.navGroup}>
              <span className={classes.navTitle}>Get started</span>
              <Link className={classes.link} to="/student/signin">Student sign in</Link>
              <Link className={classes.link} to="/teacher/signin">Teach a course</Link>
            </div>
          </nav>
        </div>
        <div className={classes.bottom}>
          <p className={classes.bottomText}>© {new Date().getFullYear()} MERN Classroom</p>
          <p className={classes.bottomText}>Thanks for learning with us.</p>
        </div>
      </div>
    </footer>
  )
}
