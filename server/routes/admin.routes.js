import express from 'express'
import adminCtrl from '../controllers/admin.controller'
import authCtrl from '../controllers/auth.controller'
import requireAdmin from '../middleware/require-admin'
import { validate } from '../middleware/validate'
import { educatorRoleSchema } from '../../shared/contracts'

const router = express.Router()

router.get('/api/admin/studies', authCtrl.requireSignin, requireAdmin, adminCtrl.studies)
router.put(
  '/api/admin/users/:userId/educator',
  authCtrl.requireSignin,
  requireAdmin,
  validate(educatorRoleSchema),
  adminCtrl.updateEducatorRole
)

export default router
