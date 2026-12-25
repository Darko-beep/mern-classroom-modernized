import config from '../../config/config'

export default (req, res, next) => {
  if (!config.adminUserId) {
    return res.status(403).json({ error: 'Admin access is not configured' })
  }
  if (req.auth._id.toString() !== config.adminUserId) {
    return res.status(403).json({ error: 'Administrator access required' })
  }
  req.adminUserId = config.adminUserId
  return next()
}
