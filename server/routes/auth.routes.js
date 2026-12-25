import express from 'express'
import authCtrl from '../controllers/auth.controller'
import authLimiter from '../middleware/auth-limiter'
import { validate } from '../middleware/validate'
import { signInSchema } from '../../shared/contracts'

const router = express.Router()

const signinForRole = (role) => (req, res, next) => {
  req.expectedRole = role
  return next()
}

router.route('/auth/signin')
  .post(authLimiter, validate(signInSchema), authCtrl.signin)
router.route('/auth/student/signin')
  .post(authLimiter, signinForRole('student'), validate(signInSchema), authCtrl.signin)
router.route('/auth/teacher/signin')
  .post(authLimiter, signinForRole('teacher'), validate(signInSchema), authCtrl.signin)
router.route('/auth/admin/signin')
  .post(authLimiter, signinForRole('admin'), validate(signInSchema), authCtrl.signin)
router.route('/auth/signout')
  .post(authCtrl.signout)
router.route('/auth/csrf')
  .get(authCtrl.csrfToken)

export default router
