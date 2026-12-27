import { apiFetch } from '../auth/api-request'

const readJson = async (response) => {
  const result = await response.json()
  return response.ok ? result : { error: result.error || 'Live class request failed' }
}

export const listLiveClasses = async (courseId, signal) => readJson(await apiFetch(
  `/api/courses/${courseId}/live-classes`,
  { signal }
))

export const createLiveClass = async (courseId, liveClass) => readJson(await apiFetch(
  `/api/courses/${courseId}/live-classes`,
  {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(liveClass)
  }
))

export const getLiveClassJoinToken = async (liveClassId) => readJson(await apiFetch(
  `/api/live-classes/${liveClassId}/join`
))

export const reportLiveClassAttendance = async (liveClassId, event, attendanceToken) => readJson(await apiFetch(
  `/api/live-classes/${liveClassId}/attendance`,
  {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ event, attendanceToken })
  }
))

export const listLiveClassAttendance = async (liveClassId, signal) => readJson(await apiFetch(
  `/api/live-classes/${liveClassId}/attendance`,
  { signal }
))

export const updateLiveClass = async (liveClassId, liveClass) => readJson(await apiFetch(
  `/api/live-classes/${liveClassId}`,
  {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(liveClass)
  }
))

export const deleteLiveClass = async (liveClassId) => readJson(await apiFetch(
  `/api/live-classes/${liveClassId}`,
  { method: 'DELETE' }
))
