import express from 'express'
import enrollmentCtrl from '../controllers/enrollment.controller'
import courseCtrl from '../controllers/course.controller'
import authCtrl from '../controllers/auth.controller'
import { validate } from '../middleware/validate'
import { enrollmentCompleteSchema } from '../../shared/contracts'
import { requireRole } from '../middleware/require-role'

const router = express.Router()

router.route('/api/enrollment/enrolled')
  .get(authCtrl.requireSignin, requireRole('student'), enrollmentCtrl.listEnrolled)

router.route('/api/enrollment/new/:courseId')
  .post(authCtrl.requireSignin, requireRole('student'), enrollmentCtrl.canEnroll, enrollmentCtrl.findEnrollment, enrollmentCtrl.create)

router.route('/api/enrollment/stats/:courseId')
  .get(authCtrl.optionalSignin, enrollmentCtrl.enrollmentStats)

router.route('/api/enrollment/complete/:enrollmentId')
  .put(authCtrl.requireSignin, requireRole('student'), enrollmentCtrl.isStudent, validate(enrollmentCompleteSchema), enrollmentCtrl.complete)

router.route('/api/enrollment/:enrollmentId')
  .get(authCtrl.requireSignin, requireRole('student'), enrollmentCtrl.isStudent, enrollmentCtrl.read)
  .delete(authCtrl.requireSignin, requireRole('student'), enrollmentCtrl.isStudent, enrollmentCtrl.remove)

router.param('courseId', courseCtrl.courseByID)
router.param('enrollmentId', enrollmentCtrl.enrollmentByID)

export default router
