import express from 'express'
import courseCtrl from '../controllers/course.controller'
import userCtrl from '../controllers/user.controller'
import authCtrl from '../controllers/auth.controller'
import { validate } from '../middleware/validate'
import { lessonRequestSchema } from '../../shared/contracts'
import { requireRole } from '../middleware/require-role'
import mediaCtrl from '../controllers/media.controller'

const router = express.Router()

router.route('/api/courses/published')
  .get(courseCtrl.listPublished)

router.route('/api/courses/by/:userId')
  .post(authCtrl.requireSignin, requireRole('teacher'), authCtrl.hasAuthorization, userCtrl.isEducator, courseCtrl.create)
  .get(authCtrl.requireSignin, requireRole('teacher'), authCtrl.hasAuthorization, courseCtrl.listByInstructor)

router.route('/api/courses/photo/:courseId')
  .get(courseCtrl.photo, courseCtrl.defaultPhoto)

router.route('/api/courses/defaultphoto')
  .get(courseCtrl.defaultPhoto)

router.route('/api/courses/:courseId/lesson/new')
  .put(authCtrl.requireSignin, requireRole('teacher'), courseCtrl.isInstructor, validate(lessonRequestSchema), courseCtrl.newLesson)

router.route('/api/courses/:courseId/media')
  .post(authCtrl.requireSignin, requireRole('teacher'), courseCtrl.isInstructor, mediaCtrl.upload)

router.route('/api/media/:mediaId')
  .get(authCtrl.requireSignin, requireRole('teacher', 'student'), mediaCtrl.stream)

router.route('/api/courses/:courseId')
  .get(authCtrl.optionalSignin, courseCtrl.read)
  .put(authCtrl.requireSignin, requireRole('teacher'), courseCtrl.isInstructor, courseCtrl.update)
  .delete(authCtrl.requireSignin, requireRole('teacher'), courseCtrl.isInstructor, courseCtrl.remove)

router.param('courseId', courseCtrl.courseByID)
router.param('userId', userCtrl.userByID)

export default router
