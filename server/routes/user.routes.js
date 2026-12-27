import express from 'express'
import userCtrl from '../controllers/user.controller'
import authCtrl from '../controllers/auth.controller'
import authLimiter from '../middleware/auth-limiter'
import { validate } from '../middleware/validate'
import { profileUpdateSchema, signUpSchema } from '../../shared/contracts'
import requireAdmin from '../middleware/require-admin'

const router = express.Router()

router.route('/api/users')
  .get(authCtrl.requireSignin, requireAdmin, userCtrl.list)
  .post(authLimiter, validate(signUpSchema), userCtrl.create)

router.route('/api/users/:userId')
  .get(authCtrl.requireSignin, userCtrl.read)
  .put(authCtrl.requireSignin, authCtrl.hasAuthorization, validate(profileUpdateSchema), userCtrl.update)
  .delete(authCtrl.requireSignin, authCtrl.hasAuthorization, userCtrl.remove)

router.param('userId', userCtrl.userByID)

export default router
