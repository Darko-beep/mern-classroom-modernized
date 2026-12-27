import express from 'express'
import authCtrl from '../controllers/auth.controller'
import courseCtrl from '../controllers/course.controller'
import liveClassCtrl from '../controllers/live-class.controller'
import { requireRole } from '../middleware/require-role'
import { validate } from '../middleware/validate'
import {
  liveClassAttendanceEventSchema,
  liveClassCreateSchema
} from '../../shared/contracts'

const router = express.Router()

router.use(
  '/api/courses',
  authCtrl.requireSignin,
  requireRole('teacher', 'student')
)
router.use(
  '/api/live-classes',
  authCtrl.requireSignin,
  requireRole('teacher', 'student')
)

router.get(
  '/api/courses/:courseId/live-classes',
  liveClassCtrl.list
)
router.post(
  '/api/courses/:courseId/live-classes',
  requireRole('teacher'),
  courseCtrl.isInstructor,
  validate(liveClassCreateSchema),
  liveClassCtrl.create
)
router.get(
  '/api/live-classes/:liveClassId/join',
  liveClassCtrl.join
)
router.put(
  '/api/live-classes/:liveClassId',
  requireRole('teacher'),
  validate(liveClassCreateSchema),
  liveClassCtrl.update
)
router.delete(
  '/api/live-classes/:liveClassId',
  requireRole('teacher'),
  liveClassCtrl.remove
)
router.post(
  '/api/live-classes/:liveClassId/attendance',
  requireRole('student'),
  validate(liveClassAttendanceEventSchema),
  liveClassCtrl.recordAttendance
)
router.get(
  '/api/live-classes/:liveClassId/attendance',
  requireRole('teacher'),
  liveClassCtrl.listAttendance
)

router.param('courseId', courseCtrl.courseByID)
router.param('liveClassId', liveClassCtrl.loadLiveClass)

export default router
