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
    console.log(err)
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

export {
  signin,
  signout
}