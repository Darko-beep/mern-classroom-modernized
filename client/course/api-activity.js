import { apiFetch } from '../auth/api-request'

const request = async (url, credentials, options = {}) => {
  const response = await apiFetch(url, {
    ...options,
    headers: {
      Accept: 'application/json',
      ...(options.body ? { 'Content-Type': 'application/json' } : {}),
      ...options.headers
    }
  })
  return response.json()
}

export const listActivities = (courseId, credentials, signal) => request(
  `/api/courses/${courseId}/activities`,
  credentials,
  { signal }
)

export const createActivity = (courseId, credentials, activity) => request(
  `/api/courses/${courseId}/activities`,
  credentials,
  { method: 'POST', body: JSON.stringify(activity) }
)

export const readSubmission = (activityId, credentials) => request(
  `/api/activities/${activityId}/submission`,
  credentials
)

export const submitActivity = (activityId, credentials, answers) => request(
  `/api/activities/${activityId}/submission`,
  credentials,
  { method: 'PUT', body: JSON.stringify({ answers }) }
)

export const listSubmissions = (activityId, credentials) => request(
  `/api/activities/${activityId}/submissions`,
  credentials
)

export const gradeSubmission = (activityId, submissionId, credentials, grade) => request(
  `/api/activities/${activityId}/submissions/${submissionId}/grade`,
  credentials,
  { method: 'PUT', body: JSON.stringify(grade) }
)

export const updateActivity = (activityId, credentials, update) => request(
  `/api/activities/${activityId}`,
  credentials,
  { method: 'PUT', body: JSON.stringify(update) }
)

export const deleteActivity = (activityId, credentials) => request(
  `/api/activities/${activityId}`,
  credentials,
  { method: 'DELETE' }
)
