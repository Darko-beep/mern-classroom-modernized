import config from '../../config/config'

export const accountRole = (user) => {
  if (config.adminUserId && user._id.toString() === config.adminUserId) {
    return 'admin'
  }
  return user.educator ? 'teacher' : 'student'
}
