export const accountRole = (user) => (
  user && (user.role || (user.admin ? 'admin' : user.educator ? 'teacher' : 'student'))
)
