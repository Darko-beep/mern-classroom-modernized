import React, { useEffect, useState } from 'react'
import {
  Button,
  Card,
  CardContent,
  Divider,
  TextField,
  Typography
} from '@material-ui/core'
import auth from '../auth/auth-helper'
import {
  createLiveClass,
  getLiveClassJoinToken,
  listLiveClassAttendance,
  listLiveClasses,
  updateLiveClass,
  deleteLiveClass
} from './api-live-class'
import JitsiMeeting from './JitsiMeeting'
import Notification from '../core/Notification'

const localDateTime = (date) => {
  const offset = date.getTimezoneOffset() * 60000
  return new Date(date.getTime() - offset).toISOString().slice(0, 16)
}

const durationLabel = (seconds) => {
  const minutes = Math.floor(seconds / 60)
  return `${minutes} min`
}

const canStudentJoin = (liveClass) => {
  const now = Date.now()
  const startsAt = new Date(liveClass.startsAt).getTime()
  const endsAt = startsAt + liveClass.durationMinutes * 60 * 1000
  return now >= startsAt - 15 * 60 * 1000 && now <= endsAt + 30 * 60 * 1000
}

export default function LiveClassPanel({ courseId, isTeacher }) {
  const session = auth.isAuthenticated()
  const [classes, setClasses] = useState([])
  const [attendance, setAttendance] = useState({})
  const [title, setTitle] = useState('')
  const [startsAt, setStartsAt] = useState(() => localDateTime(new Date(Date.now() + 60 * 60 * 1000)))
  const [durationMinutes, setDurationMinutes] = useState(60)
  const [activeMeeting, setActiveMeeting] = useState(null)
  const [busyId, setBusyId] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const refresh = async (signal) => {
    const result = await listLiveClasses(courseId, signal)
    if (result.error) {
      setError(result.error)
      return
    }
    setClasses(result)
    if (isTeacher) {
      const records = await Promise.all(result.map(async (liveClass) => [
        liveClass._id,
        await listLiveClassAttendance(liveClass._id, signal)
      ]))
      const failed = records.find(([, value]) => value && value.error)
      if (failed) {
        setError(failed[1].error)
        return
      }
      setAttendance(Object.fromEntries(records))
    }
    setError('')
  }

  useEffect(() => {
    const controller = new AbortController()
    refresh(controller.signal)
      .catch((requestError) => {
        if (requestError.name !== 'AbortError') setError('We couldn’t load the live classes. Please try again.')
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false)
      })
    return () => controller.abort()
  }, [courseId, isTeacher, session && session.user._id])

  useEffect(() => {
    if (!isTeacher) return undefined
    const timer = window.setInterval(() => {
      refresh().catch(() => setError('We couldn’t refresh attendance. Please try again.'))
    }, 30000)
    return () => window.clearInterval(timer)
  }, [courseId, isTeacher])

  const create = async (event) => {
    event.preventDefault()
    setError('')
    const result = await createLiveClass(courseId, {
      title,
      startsAt: new Date(startsAt).toISOString(),
      durationMinutes: Number(durationMinutes)
    })
    if (result.error) {
      setError(result.error)
      return
    }
    setClasses((current) => [...current, result].sort(
      (a, b) => new Date(a.startsAt) - new Date(b.startsAt)
    ))
    setAttendance((current) => ({ ...current, [result._id]: [] }))
    setTitle('')
  }

  const join = async (liveClass) => {
    setBusyId(liveClass._id)
    setError('')
    const result = await getLiveClassJoinToken(liveClass._id)
    setBusyId('')
    if (result.error) {
      setError(result.error)
      return
    }
    setActiveMeeting({ liveClassId: liveClass._id, meeting: result })
  }

  const editLiveClass = async (liveClass) => {
    const nextTitle = window.prompt('Live class title', liveClass.title)
    if (!nextTitle || nextTitle.trim() === liveClass.title) return
    const result = await updateLiveClass(liveClass._id, {
      title: nextTitle.trim(),
      startsAt: new Date(liveClass.startsAt).toISOString(),
      durationMinutes: liveClass.durationMinutes
    })
    if (result.error) {
      setError(result.error)
      return
    }
    setClasses((current) => current.map((item) => item._id === result._id ? { ...item, ...result } : item))
  }

  const removeLiveClass = async (liveClass) => {
    if (!window.confirm(`Delete "${liveClass.title}" and its attendance records?`)) return
    const result = await deleteLiveClass(liveClass._id)
    if (result.error) {
      setError(result.error)
      return
    }
    setClasses((current) => current.filter((item) => item._id !== liveClass._id))
  }

  return (
    <Card style={{ marginTop: 24 }}>
      <CardContent>
        <Typography variant="h5" gutterBottom>Live classes and attendance</Typography>
        <Typography variant="body2" color="textSecondary" paragraph>
          Students’ attendance is recorded when they join and leave a live class.
        </Typography>
        {isTeacher && (
          <form onSubmit={create} style={{ display: 'flex', gap: 12, flexWrap: 'wrap', marginBottom: 20 }}>
            <TextField
              required
              label="Class title"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              inputProps={{ maxLength: 200 }}
            />
            <TextField
              required
              type="datetime-local"
              label="Starts"
              value={startsAt}
              onChange={(event) => setStartsAt(event.target.value)}
              InputLabelProps={{ shrink: true }}
            />
            <TextField
              required
              type="number"
              label="Duration (minutes)"
              value={durationMinutes}
              onChange={(event) => setDurationMinutes(event.target.value)}
              inputProps={{ min: 10, max: 240 }}
            />
            <Button type="submit" variant="contained" color="primary">Schedule live class</Button>
          </form>
        )}
        <Notification message={error} onClose={() => setError('')} />
        {loading && <Typography>Loading live classes…</Typography>}
        {!loading && classes.length === 0 && (
          <Typography color="textSecondary">
            {isTeacher ? 'No live classes yet. Schedule one when you’re ready.' : 'Your teacher hasn’t scheduled a live class yet.'}
          </Typography>
        )}
        {classes.map((liveClass) => (
          <div key={liveClass._id} style={{ marginTop: 16 }}>
            <Typography variant="h6">{liveClass.title}</Typography>
            <Typography variant="body2" color="textSecondary">
              {new Date(liveClass.startsAt).toLocaleString()} · {liveClass.durationMinutes} minutes
            </Typography>
            <Button
              style={{ marginTop: 8 }}
              variant="outlined"
              color="primary"
              disabled={busyId === liveClass._id || (!isTeacher && !canStudentJoin(liveClass))}
              onClick={() => join(liveClass)}
            >
              {busyId === liveClass._id ? 'Connecting…' : isTeacher ? 'Start / join' : 'Join live class'}
            </Button>
            {isTeacher && (
              <div style={{ marginTop: 12 }}>
                <Button size="small" onClick={() => editLiveClass(liveClass)}>Edit title</Button>
                <Button size="small" color="secondary" onClick={() => removeLiveClass(liveClass)}>Delete</Button>
                <Typography variant="subtitle2">Attendance</Typography>
                {(attendance[liveClass._id] || []).length === 0
                  ? <Typography variant="body2" color="textSecondary">No enrolled students have joined.</Typography>
                  : (attendance[liveClass._id] || []).map((student) => (
                    <Typography key={student.studentId} variant="body2">
                      {student.name} — {student.attended ? 'Present' : 'Absent'}
                      {student.active ? ' (in call)' : ''}
                      {student.attended ? ` · ${durationLabel(student.durationSeconds)}` : ''}
                    </Typography>
                  ))}
              </div>
            )}
            <Divider style={{ marginTop: 16 }} />
          </div>
        ))}
        {activeMeeting && (
          <div style={{ marginTop: 20 }}>
            <Typography variant="h6">
              {classes.find((item) => item._id === activeMeeting.liveClassId)?.title || 'Live class'}
            </Typography>
            <JitsiMeeting
              key={activeMeeting.liveClassId}
              liveClassId={activeMeeting.liveClassId}
              meeting={activeMeeting.meeting}
              trackAttendance={!isTeacher}
              onClose={() => setActiveMeeting(null)}
            />
          </div>
        )}
      </CardContent>
    </Card>
  )
}
