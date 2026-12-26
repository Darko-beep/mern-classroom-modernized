import { apiFetch } from './api-request'

const signin = async (user, role) => {
  try {
    const endpoint = role ? `/auth/${role}/signin/` : '/auth/signin/'
    let response = await apiFetch(endpoint, {
      method: 'POST',
      headers: {
        'Accept': 'application/json',
        'Content-Type': 'application/json'
      },
      credentials: 'include',
      body: JSON.stringify(user)
    })
    return await response.json()
  } catch(err) {
    return { error: 'We could not reach the classroom right now. Check your connection and try again.' }
  }
}

const signout = async () => {
  try {
    let response = await apiFetch('/auth/signout/', { method: 'POST' })
    return await response.json()
  } catch(err) {
    console.log(err)
  }
}

const requestPasswordReset = async (email) => {
  try {
    const response = await apiFetch('/auth/password/forgot', {
      method: 'POST',
      headers: {
        'Accept': 'application/json',
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ email })
    })
    return await response.json()
  } catch (err) {
    return { error: 'We could not reach the classroom right now. Check your connection and try again.' }
  }
}

const resetPassword = async ({ token, password }) => {
  try {
    const response = await apiFetch('/auth/password/reset', {
      method: 'POST',
      headers: {
        'Accept': 'application/json',
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ token, password })
    })
    return await response.json()
  } catch (err) {
    return { error: 'We could not reach the classroom right now. Check your connection and try again.' }
  }
}

export {
  signin,
  signout,
  requestPasswordReset,
  resetPassword
}