import { signout } from './api-auth.js'
import { setSessionCsrfToken } from './api-request'

const auth = {
  isAuthenticated() {
    if (typeof window == "undefined")
      return false

    if (sessionStorage.getItem('jwt'))
      return JSON.parse(sessionStorage.getItem('jwt'))
    else
      return false
  },
  authenticate(jwt, cb) {
    if (typeof window !== "undefined") {
      const session = { user: jwt.user, csrfToken: jwt.csrfToken }
      sessionStorage.setItem('jwt', JSON.stringify(session))
      setSessionCsrfToken(jwt.csrfToken)
    }
    cb()
  },
  clearJWT(cb) {
    signout().finally(() => {
      auth.clearLocalSession()
      cb()
    })
  },
  clearLocalSession() {
    if (typeof window !== "undefined") sessionStorage.removeItem('jwt')
  },
  updateUser(user, cb) {
    if(typeof window !== "undefined"){
      if(sessionStorage.getItem('jwt')){
         let auth = JSON.parse(sessionStorage.getItem('jwt'))
         auth = { ...auth, user: { ...auth.user, ...user } }
         sessionStorage.setItem('jwt', JSON.stringify(auth))
         cb()
       }
    }
  }
}

export default auth
