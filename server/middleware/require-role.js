import User from '../models/user.model'
import { accountRole } from '../helpers/account-role'

export const requireRole = (...allowedRoles) => async (req, res, next) => {
  try {
    const user = await User.findById(req.auth._id).select('_id educator')
    if (!user) {
      return res.status(401).json({ error: 'Account not found' })
    }
    const role = accountRole(user)
    req.accountRole = role
    if (!allowedRoles.includes(role)) {
      return res.status(403).json({ error: 'This account cannot use this portal' })
    }
    return next()
  } catch (err) {
    return next(err)
  }
}
