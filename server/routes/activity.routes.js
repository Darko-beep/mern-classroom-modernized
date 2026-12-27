import express from 'express'
import activityCtrl from '../controllers/activity.controller'
import authCtrl from '../controllers/auth.controller'
import courseCtrl from '../controllers/course.controller'
import { validate } from '../middleware/validate'
import {
  activityCreateSchema,
  activitySubmissionSchema,
  assignmentGradeSchema,
  activityUpdateSchema
} from '../../shared/contracts'
import { requireRole } from '../middleware/require-role'

const router = express.Router()

router.get(
  '/api/courses/:courseId/activities',
  authCtrl.requireSignin,
  requireRole('teacher', 'student'),
  activityCtrl.loadCourse,
  activityCtrl.list
)
router.post(
  '/api/courses/:courseId/activities',
  authCtrl.requireSignin,
  requireRole('teacher'),
  activityCtrl.loadCourse,
  courseCtrl.isInstructor,
  validate(activityCreateSchema),
  activityCtrl.create
)

router.get(
  '/api/activities/:activityId/submission',
  authCtrl.requireSignin,
  requireRole('student'),
  activityCtrl.loadActivity,
  activityCtrl.getSubmission,
  activityCtrl.ownSubmission
)
router.put(
  '/api/activities/:activityId/submission',
  authCtrl.requireSignin,
  requireRole('student'),
  activityCtrl.loadActivity,
  activityCtrl.getSubmission,
  validate(activitySubmissionSchema),
  activityCtrl.submit
)
router.get(
  '/api/activities/:activityId/submissions',
  authCtrl.requireSignin,
  requireRole('teacher'),
  activityCtrl.loadActivity,
  activityCtrl.getSubmission,
  activityCtrl.listSubmissions
)
router.put(
  '/api/activities/:activityId/submissions/:submissionId/grade',
  authCtrl.requireSignin,
  requireRole('teacher'),
  activityCtrl.loadActivity,
  activityCtrl.getSubmission,
  validate(assignmentGradeSchema),
  activityCtrl.gradeSubmission
)

router.put(
  '/api/activities/:activityId',
  authCtrl.requireSignin,
  requireRole('teacher'),
  activityCtrl.loadActivity,
  activityCtrl.getSubmission,
  validate(activityUpdateSchema),
  activityCtrl.update
)

router.delete(
  '/api/activities/:activityId',
  authCtrl.requireSignin,
  requireRole('teacher'),
  activityCtrl.loadActivity,
  activityCtrl.getSubmission,
  activityCtrl.remove
)

export default router
