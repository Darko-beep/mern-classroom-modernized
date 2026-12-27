import React, { useEffect, useRef, useState } from 'react'
import { Button, Typography } from '@material-ui/core'
import { reportLiveClassAttendance } from './api-live-class'
import Notification from '../core/Notification'

const apiLoaders = new Map()

const loadJitsiApi = (baseUrl) => {
  if (window.JitsiMeetExternalAPI) return Promise.resolve(window.JitsiMeetExternalAPI)
  if (!apiLoaders.has(baseUrl)) {
    apiLoaders.set(baseUrl, new Promise((resolve, reject) => {
      const scriptUrl = `${baseUrl}/external_api.js`
      let script = document.querySelector(`script[data-jitsi-api="${scriptUrl}"]`)
      if (!script) {
        script = document.createElement('script')
        script.src = scriptUrl
        script.async = true
        script.dataset.jitsiApi = scriptUrl
        document.head.appendChild(script)
      }
      script.addEventListener('load', () => {
        if (window.JitsiMeetExternalAPI) resolve(window.JitsiMeetExternalAPI)
        else reject(new Error('Jitsi Meet API did not initialize'))
      }, { once: true })
      script.addEventListener('error', () => reject(new Error('The live class couldn’t load. Check your connection and try again.')), { once: true })
      if (window.JitsiMeetExternalAPI) resolve(window.JitsiMeetExternalAPI)
    }))
  }
  return apiLoaders.get(baseUrl)
}

export default function JitsiMeeting({ liveClassId, meeting, trackAttendance, onClose }) {
  const container = useRef(null)
  const apiRef = useRef(null)
  const joinedRef = useRef(false)
  const leaveRef = useRef(null)
  const [error, setError] = useState('')

  useEffect(() => {
    let cancelled = false
    let heartbeatTimer

    const report = async (event) => {
      const result = await reportLiveClassAttendance(liveClassId, event, meeting.attendanceToken)
      if (result && result.error && !cancelled) setError(result.error)
      return result
    }

    const startMeeting = async () => {
      try {
        const JitsiMeetExternalAPI = await loadJitsiApi(meeting.baseUrl)
        if (cancelled || !container.current) return
        const api = new JitsiMeetExternalAPI(new URL(meeting.baseUrl).host, {
          roomName: meeting.room,
          parentNode: container.current,
          jwt: meeting.token,
          userInfo: {
            displayName: meeting.displayName,
            email: meeting.email
          },
          configOverwrite: {
            prejoinPageEnabled: false,
            startWithAudioMuted: true
          }
        })
        apiRef.current = api
        api.addListener('videoConferenceJoined', () => {
          if (!trackAttendance) return
          if (joinedRef.current) return
          joinedRef.current = true
          report('joined').catch(() => setError('We couldn’t record your attendance. Please refresh and try again.'))
          heartbeatTimer = window.setInterval(() => {
            report('heartbeat').catch(() => setError('We couldn’t update your attendance just now.'))
          }, 25000)
        })
        const leaveMeeting = () => {
          if (!joinedRef.current) return
          joinedRef.current = false
          window.clearInterval(heartbeatTimer)
          report('left').catch(() => setError('We couldn’t save your leave time. Your participation may still be recorded.'))
        }
        leaveRef.current = leaveMeeting
        api.addListener('videoConferenceLeft', leaveMeeting)
        api.addListener('readyToClose', leaveMeeting)
      } catch (loadError) {
        console.error('Live class setup failed:', loadError)
        if (!cancelled) setError('We couldn’t open the live class. Please refresh and try again.')
      }
    }

    startMeeting()
    return () => {
      cancelled = true
      window.clearInterval(heartbeatTimer)
      if (leaveRef.current) leaveRef.current()
      if (apiRef.current) {
        apiRef.current.dispose()
        apiRef.current = null
      }
    }
  }, [liveClassId, meeting, trackAttendance])

  return (
    <div>
      <Notification message={error} onClose={() => setError('')} />
      <div ref={container} style={{ width: '100%', minHeight: 520 }} />
      <Button onClick={onClose} color="primary" variant="outlined">Close meeting</Button>
    </div>
  )
}
