import React, {useState, useEffect} from 'react'
import { makeStyles } from '@material-ui/core/styles'
import Card from '@material-ui/core/Card'
import Divider from '@material-ui/core/Divider'
import {listPublished} from './../course/api-course'
import {listEnrolled} from './../enrollment/api-enrollment'
import Typography from '@material-ui/core/Typography'
import auth from './../auth/auth-helper'
import Courses from './../course/Courses'
import Enrollments from '../enrollment/Enrollments'
import {accountRole} from '../auth/account-role'
import Notification from './Notification'


const useStyles = makeStyles(theme => ({
  extraTop: {
    maxWidth: 1240,
    margin: '0 auto',
    padding: `${theme.spacing(13)}px ${theme.spacing(3)}px ${theme.spacing(5)}px`,
    [theme.breakpoints.down('xs')]: {
      padding: `${theme.spacing(11)}px ${theme.spacing(2)}px ${theme.spacing(3)}px`
    }
  },
  welcome: {
    marginBottom: theme.spacing(3),
    padding: `${theme.spacing(3)}px ${theme.spacing(3.5)}px`,
    borderRadius: 20,
    color: '#ffffff',
    background: 'linear-gradient(120deg, #312e81 0%, #4f46e5 58%, #087f72 130%)',
    boxShadow: '0 16px 35px rgba(49, 46, 129, 0.18)'
  },
  welcomeTitle: {
    marginBottom: theme.spacing(0.75)
  },
  welcomeText: {
    maxWidth: 620,
    color: 'rgba(255, 255, 255, 0.82)'
  },
  card: {
    width: '100%',
    margin: '0 0 24px',
    marginBottom: theme.spacing(2),
    padding: `${theme.spacing(2.5)}px ${theme.spacing(3)}px`,
    backgroundColor: '#ffffff'
  },
  title: {
    padding:`${theme.spacing(3)}px ${theme.spacing(2.5)}px ${theme.spacing(2)}px`,
    color: theme.palette.openTitle
  },
  media: {
    minHeight: 400
  },
  gridList: {
    width: '100%',
    minHeight: 200,
    padding: '16px 0 10px'
  },
  tile: {
    textAlign: 'center'
  },
  image: {
    height: '100%'
  },
  tileBar: {
    backgroundColor: 'rgba(0, 0, 0, 0.72)',
    textAlign: 'left'
  },
  enrolledTitle: {
    color:'#efefef',
    marginBottom: 5
  },
  action:{
    margin: '0 10px'
  },
  enrolledCard: {
    backgroundColor: '#ffffff'
  },
  divider: {
    marginBottom: 16,
    backgroundColor: 'rgb(157, 157, 157)'
  },
  noTitle: {
    color: theme.palette.text.secondary,
    marginBottom: 12,
    marginLeft: 8
  }
}))

export default function Home(){
  const classes = useStyles()
  const jwt = auth.isAuthenticated()
  const [courses, setCourses] = useState([])
  const [enrolled, setEnrolled] = useState([])
  const [error, setError] = useState('')
  useEffect(() => {
    if (!jwt || accountRole(jwt.user) !== 'student') {
      setEnrolled([])
      return
    }
    const abortController = new AbortController()
    const signal = abortController.signal
    listEnrolled({t: jwt.token}, signal).then((data) => {
      if (data.error) {
        setError(data.error)
      } else {
        setEnrolled(data)
      }
    })
    return function cleanup(){
      abortController.abort()
    }
  }, [])
  useEffect(() => {
    const abortController = new AbortController()
    const signal = abortController.signal
    listPublished(signal).then((data) => {
      if (data.error) {
        setError(data.error)
      } else {
        setCourses(data)
      }
    })
    return function cleanup(){
      abortController.abort()
    }
  }, [])
    return (<main className={classes.extraTop}>
      <Notification message={error} onClose={() => setError('')} />
      <section className={classes.welcome}>
        <Typography variant="h4" component="h1" className={classes.welcomeTitle}>
          Learning starts here
        </Typography>
        <Typography variant="body1" className={classes.welcomeText}>
          Find a course, pick up where you left off, and keep making progress.
        </Typography>
      </section>
      {auth.isAuthenticated() && accountRole(auth.isAuthenticated().user) === 'student' && (
      <Card className={`${classes.card} ${classes.enrolledCard}`}>
        <Typography variant="h6" component="h2" className={classes.enrolledTitle}>
            Courses you are enrolled in
        </Typography>
        {enrolled.length != 0 ? (<Enrollments enrollments={enrolled}/>)
                             : (<Typography variant="body1" className={classes.noTitle}>You’re not enrolled in any courses yet. Browse the catalog to find one to join.</Typography>)
        }
      </Card>
      )}
      <Card className={classes.card}>
        <Typography variant="h5" component="h2">
            Explore courses
        </Typography>
        {(courses.length != 0 && courses.length != enrolled.length) ? (<Courses courses={courses} common={enrolled}/>) 
                             : (<Typography variant="body1" className={classes.noTitle}>You’re all caught up. New courses will show up here.</Typography>)
        }
      </Card>
    </main>
    )
}
