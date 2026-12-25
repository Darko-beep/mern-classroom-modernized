export const getStudies = async (credentials, signal) => {
  const response = await fetch('/api/admin/studies', {
    signal,
    headers: {
      Accept: 'application/json',
      Authorization: `Bearer ${credentials.t}`
    }
  })
  return response.json()
}

export const updateEducatorRole = async (userId, credentials, educator) => {
  const response = await fetch(`/api/admin/users/${userId}/educator`, {
    method: 'PUT',
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
      Authorization: `Bearer ${credentials.t}`
    },
    body: JSON.stringify({ educator })
  })
  return response.json()
}
