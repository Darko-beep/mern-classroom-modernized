import fs from 'fs'
import path from 'path'
import config from '../../config/config'
import Enrollment from '../models/enrollment.model'
import { Activity, ActivitySubmission } from '../models/activity.model'
import { LiveClass, LiveClassAttendance } from '../models/live-class.model'
import Media from '../models/media.model'
import Course from '../models/course.model'

export const cleanupCourse = async (courseId) => {
  const activities = await Activity.find({ course: courseId }).select('_id')
  if (activities.length) {
    await ActivitySubmission.deleteMany({
      activity: { $in: activities.map((activity) => activity._id) }
    })
  }
  await Activity.deleteMany({ course: courseId })

  const liveClasses = await LiveClass.find({ course: courseId }).select('_id')
  if (liveClasses.length) {
    await LiveClassAttendance.deleteMany({
      liveClass: { $in: liveClasses.map((liveClass) => liveClass._id) }
    })
  }
  await LiveClass.deleteMany({ course: courseId })

  await Enrollment.deleteMany({ course: courseId })

  const media = await Media.find({ course: courseId })
  const mediaDirectory = path.resolve(process.cwd(), config.mediaStorageDir)
  await Promise.all(media.map(async (item) => {
    await fs.promises.unlink(path.join(mediaDirectory, path.basename(item.fileName))).catch(() => {})
  }))
  await Media.deleteMany({ course: courseId })
  await Course.findByIdAndDelete(courseId)
}
