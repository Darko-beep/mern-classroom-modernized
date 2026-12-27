import Course from '../models/course.model'
import extend from 'lodash/extend'
import fs from 'fs'
import path from 'path'
import errorHandler from './../helpers/dbErrorHandler'
import formidable from 'formidable'
import Enrollment from '../models/enrollment.model'
import {
  courseCreateFieldsSchema,
  courseLessonsSchema,
  courseUpdateFieldsSchema
} from '../../shared/contracts'
import config from '../../config/config'
import { cleanupCourse } from '../services/course-cleanup'

const validateCourseImage = (file) => {
  if (!file || !file.path || !file.size) return { error: null }
  if (file.size > config.maxCourseImageBytes) {
    return { error: 'Course images must be 2 MB or smaller' }
  }
  const buffer = fs.readFileSync(file.path)
  let contentType
  if (buffer.length >= 8 && buffer.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) contentType = 'image/png'
  else if (buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) contentType = 'image/jpeg'
  else if (buffer.length >= 12 && buffer.subarray(0, 4).toString() === 'RIFF' && buffer.subarray(8, 12).toString() === 'WEBP') contentType = 'image/webp'
  else if (buffer.length >= 6 && (buffer.subarray(0, 6).toString() === 'GIF87a' || buffer.subarray(0, 6).toString() === 'GIF89a')) contentType = 'image/gif'
  if (!contentType) return { error: 'Choose a real PNG, JPEG, GIF, or WebP image' }
  return { contentType }
}

const removeUpload = (file) => {
  if (file && file.path) fs.unlink(file.path, () => {})
}

const create = (req, res) => {
  let form = new formidable.IncomingForm()
  form.keepExtensions = true
  form.maxFileSize = config.maxCourseImageBytes
  form.parse(req, async (err, fields, files) => {
    if (err) {
      return res.status(400).json({
        error: "Image could not be uploaded"
      })
    }
    const validation = courseCreateFieldsSchema.safeParse(fields)
    if (!validation.success) {
      return res.status(400).json({
        error: 'Invalid course details',
        details: validation.error.flatten()
      })
    }
    let course = new Course(validation.data)
    course.instructor= req.profile
    if(files.image){
      const imageValidation = validateCourseImage(files.image)
      if (imageValidation.error) {
        removeUpload(files.image)
        return res.status(415).json({ error: imageValidation.error })
      }
      course.image.data = fs.readFileSync(files.image.path)
      course.image.contentType = imageValidation.contentType
      removeUpload(files.image)
    }
    try {
      let result = await course.save()
      res.json(result)
    }catch (err){
      return res.status(400).json({
        error: errorHandler.getErrorMessage(err)
      })
    }
  })
}

/**
 * Load course and append to req.
 */
const courseByID = async (req, res, next, id) => {
  try {
    let course = await Course.findById(id).populate('instructor', '_id name')
    if (!course)
      return res.status('400').json({
        error: "Course not found"
      })
    req.course = course
    next()
  } catch (err) {
    return res.status('400').json({
      error: "Could not retrieve course"
    })
  }
}

const read = async (req, res) => {
  const instructorId = req.course.instructor && req.course.instructor._id
  const isInstructor = req.auth && instructorId &&
    instructorId.toString() === req.auth._id.toString()
  if (!req.course.published && !isInstructor) {
    return res.status(404).json({ error: 'Course not found' })
  }
  let enrolled = false
  if (req.auth && req.course.published && !isInstructor) {
    enrolled = Boolean(await Enrollment.exists({
      course: req.course._id,
      student: req.auth._id
    }))
  }
  const result = req.course.toObject ? req.course.toObject() : req.course
  result.image = undefined
  if (result.instructor) {
    result.instructor = {
      _id: result.instructor._id,
      name: result.instructor.name
    }
    if (!isInstructor && !enrolled) {
      result.lessons = (result.lessons || []).map((lesson) => ({
        _id: lesson._id,
        title: lesson.title
      }))
    }
  }
  return res.json(result)
}

const list = async (req, res) => {
  try {
    let courses = await Course.find().select('name email updated created')
    res.json(courses)
  } catch (err) {
    return res.status(400).json({
      error: errorHandler.getErrorMessage(err)
    })
  }
}

const update = async (req, res) => {
  let form = new formidable.IncomingForm()
  form.keepExtensions = true
  form.maxFileSize = config.maxCourseImageBytes
  form.parse(req, async (err, fields, files) => {
    if (err) {
      return res.status(400).json({
        error: "Photo could not be uploaded"
      })
    }
    const validation = courseUpdateFieldsSchema.safeParse(fields)
    if (!validation.success) {
      return res.status(400).json({
        error: 'Invalid course details',
        details: validation.error.flatten()
      })
    }
    const { lessons, ...courseFields } = validation.data
    let course = req.course
    course = extend(course, courseFields)
    if (lessons !== undefined) {
      let parsedLessons
      try {
        parsedLessons = JSON.parse(lessons)
      } catch (parseError) {
        return res.status(400).json({ error: 'Lessons must be valid JSON' })
      }
      const lessonsValidation = courseLessonsSchema.safeParse(parsedLessons)
      if (!lessonsValidation.success) {
        return res.status(400).json({
          error: 'Invalid course lessons',
          details: lessonsValidation.error.flatten()
        })
      }
      course.lessons = lessonsValidation.data
    }
    course.updated = Date.now()
    if(files.image){
      const imageValidation = validateCourseImage(files.image)
      if (imageValidation.error) {
        removeUpload(files.image)
        return res.status(415).json({ error: imageValidation.error })
      }
      course.image.data = fs.readFileSync(files.image.path)
      course.image.contentType = imageValidation.contentType
      removeUpload(files.image)
    }
    try {
      await course.save()
      res.json(course)
    } catch (err) {
      return res.status(400).json({
        error: errorHandler.getErrorMessage(err)
      })
    }
  })
}

const newLesson = async (req, res) => {
  try {
    let lesson = req.body.lesson
    let result = await Course.findByIdAndUpdate(req.course._id, {$push: {lessons: lesson}, updated: Date.now()}, {new: true})
                            .populate('instructor', '_id name')
                            .exec()
    res.json(result)
  } catch (err) {
    return res.status(400).json({
      error: errorHandler.getErrorMessage(err)
    })
  }
}

const remove = async (req, res) => {
  try {
    let course = req.course
    await cleanupCourse(course._id)
    res.json({ _id: course._id, message: 'Course deleted' })
  } catch (err) {
    return res.status(400).json({
      error: errorHandler.getErrorMessage(err)
    })
  }
}

const isInstructor = (req, res, next) => {
    const instructorId = req.course && req.course.instructor && req.course.instructor._id
    const isInstructor = instructorId && req.auth &&
      instructorId.toString() === req.auth._id.toString()
    if(!isInstructor){
      return res.status('403').json({
        error: "User is not authorized"
      })
    }
    next()
}

const listByInstructor = async (req, res) => {
  try {
    const courses = await Course.find({ instructor: req.profile._id })
      .populate('instructor', '_id name')
    return res.json(courses)
  } catch (err) {
    return res.status(400).json({
      error: errorHandler.getErrorMessage(err)
    })
  }
}

const listPublished = async (req, res) => {
  try {
    const courses = await Course.find({ published: true })
      .populate('instructor', '_id name')
    return res.json(courses)
  } catch (err) {
    return res.status(400).json({
      error: errorHandler.getErrorMessage(err)
    })
  }
}

const photo = (req, res, next) => {
  if(req.course.image.data){
    const allowedImageTypes = new Set(['image/png', 'image/jpeg', 'image/gif', 'image/webp'])
    if (!allowedImageTypes.has(req.course.image.contentType)) return next()
    res.set({
      'Content-Type': req.course.image.contentType,
      'Content-Disposition': 'inline',
      'X-Content-Type-Options': 'nosniff',
      'Cache-Control': 'private, max-age=300'
    })
    return res.send(req.course.image.data)
  }
  next()
}
const defaultPhoto = (req, res) => {
  return res.sendFile(path.join(process.cwd(), 'client', 'assets', 'images', 'default.png'))
}


export default {
  create,
  courseByID,
  read,
  list,
  remove,
  update,
  isInstructor,
  listByInstructor,
  photo,
  defaultPhoto,
  newLesson,
  listPublished
}
