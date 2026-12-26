import React, { useEffect, useState } from 'react'
import {
  Button,
  Card,
  CardContent,
  CircularProgress,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  Typography,
  makeStyles
} from '@material-ui/core'
import auth from '../auth/auth-helper'
import { getStudies, updateEducatorRole } from './api-admin'
import Notification from '../core/Notification'

const useStyles = makeStyles((theme) => ({
  root: {
    maxWidth: 1100,
    margin: 'auto',
    padding: theme.spacing(2),
    paddingTop: theme.spacing(12)
  },
  card: {
    marginBottom: theme.spacing(3),
    overflowX: 'auto'
  },
  title: {
    marginBottom: theme.spacing(2)
  },
  message: {
    margin: theme.spacing(2, 0)
  },
  progress: {
    display: 'flex',
    justifyContent: 'center',
    padding: theme.spacing(4)
  }
}))

const formatDate = (date) => date ? new Date(date).toLocaleDateString() : '—'

export default function AdminDashboard() {
  const classes = useStyles()
  const [data, setData] = useState({ users: [], enrollments: [] })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [savingUserId, setSavingUserId] = useState('')
  const credentials = auth.isAuthenticated()

  useEffect(() => {
    const controller = new AbortController()
    getStudies({ t: credentials.token }, controller.signal)
      .then((result) => {
        if (result.error) {
          setError(result.error)
        } else {
          setData(result)
        }
      })
      .catch((requestError) => {
        if (requestError.name !== 'AbortError') setError('We couldn’t load the classroom overview. Please try again.')
      })
      .finally(() => setLoading(false))
    return () => controller.abort()
  }, [credentials.token])

  const toggleEducator = async (user) => {
    setSavingUserId(user._id)
    setError('')
    try {
      const result = await updateEducatorRole(user._id, { t: credentials.token }, !user.educator)
      if (result.error) {
        setError(result.error)
      } else {
        setData((current) => ({
          ...current,
          users: current.users.map((currentUser) => (
            currentUser._id === result._id ? { ...currentUser, educator: result.educator } : currentUser
          ))
        }))
      }
    } catch (requestError) {
      setError('We couldn’t update this person’s role. Please try again.')
    } finally {
      setSavingUserId('')
    }
  }

  return (
    <main className={classes.root}>
      <Typography variant="h4" className={classes.title}>Classroom overview</Typography>
      <Notification message={error} onClose={() => setError('')} />
      {loading ? (
        <div className={classes.progress}><CircularProgress aria-label="Loading study overview" /></div>
      ) : (
        <>
          <Card className={classes.card}>
            <CardContent>
              <Typography variant="h6" className={classes.title}>Users ({data.users.length})</Typography>
              <Table size="small" aria-label="Users and educator roles">
                <TableHead>
                  <TableRow>
                    <TableCell>Name</TableCell>
                    <TableCell>Email</TableCell>
                    <TableCell>Account type</TableCell>
                    <TableCell>Joined</TableCell>
                    <TableCell>Manage</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {data.users.map((user) => (
                    <TableRow key={user._id}>
                      <TableCell>{user.name}</TableCell>
                      <TableCell>{user.email}</TableCell>
                      <TableCell>{user.educator ? 'Teacher' : 'Student'}</TableCell>
                      <TableCell>{formatDate(user.created)}</TableCell>
                      <TableCell>
                        <Button
                          size="small"
                          color="primary"
                          disabled={savingUserId === user._id || user.admin}
                          onClick={() => toggleEducator(user)}
                        >
                          {savingUserId === user._id
                            ? 'Saving…'
                            : user.educator ? 'Remove teacher' : 'Make teacher'}
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>

          <Card className={classes.card}>
            <CardContent>
              <Typography variant="h6" className={classes.title}>Learners and course progress ({data.enrollments.length})</Typography>
              <Table size="small" aria-label="Learner course progress">
                <TableHead>
                  <TableRow>
                    <TableCell>Student</TableCell>
                    <TableCell>Course</TableCell>
                    <TableCell>Teacher</TableCell>
                    <TableCell>Progress</TableCell>
                    <TableCell>Enrolled</TableCell>
                    <TableCell>Completed</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {data.enrollments.map((enrollment) => (
                    <TableRow key={enrollment._id}>
                      <TableCell>{enrollment.student ? enrollment.student.name : 'Deleted user'}</TableCell>
                      <TableCell>{enrollment.course ? enrollment.course.name : 'Deleted course'}</TableCell>
                      <TableCell>
                        {enrollment.course && enrollment.course.instructor
                          ? enrollment.course.instructor.name
                          : '—'}
                      </TableCell>
                      <TableCell>
                        {enrollment.completedLessons}/{enrollment.totalLessons} lessons ({enrollment.progressPercent}%)
                      </TableCell>
                      <TableCell>{formatDate(enrollment.enrolled)}</TableCell>
                      <TableCell>{formatDate(enrollment.completed)}</TableCell>
                    </TableRow>
                  ))}
                  {!data.enrollments.length && (
                    <TableRow><TableCell colSpan={6}>No one has enrolled in a course yet.</TableCell></TableRow>
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </>
      )}
    </main>
  )
}
