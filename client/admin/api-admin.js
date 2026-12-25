import { apiFetch } from '../auth/api-request'

export const getStudies = async (credentials, signal) => {
  const response = await apiFetch('/api/admin/studies', {
    signal,
    headers: {
      Accept: 'application/json',
    }
  })
  return response.json()
}

export const updateEducatorRole = async (userId, credentials, educator) => {
  const response = await apiFetch(`/api/admin/users/${userId}/educator`, {
    method: 'PUT',
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ educator })
  })
  return response.json()
}
