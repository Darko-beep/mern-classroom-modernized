import crypto from 'crypto'
import fs from 'fs'
import path from 'path'
import formidable from 'formidable'
import config from '../../config/config'
import Course from '../models/course.model'
import Enrollment from '../models/enrollment.model'
import Media from '../models/media.model'
import { lessonSchema } from '../../shared/contracts'

const mediaDirectory = path.resolve(process.cwd(), config.mediaStorageDir)
const allowedTypes = {
  'video/mp4': { extension: 'mp4', signature: 'ftyp' },
  'video/quicktime': { extension: 'mov', signature: 'ftyp' },
  'video/webm': { extension: 'webm', signature: 'webm' },
  'video/ogg': { extension: 'ogv', signature: 'OggS' }
}

const parseUpload = (req) => new Promise((resolve, reject) => {
  const form = new formidable.IncomingForm({
    uploadDir: mediaDirectory,
    keepExtensions: false,
    maxFileSize: config.maxVideoUploadBytes,
    maxTotalFileSize: config.maxVideoUploadBytes,
    maxFiles: 1,
    maxFields: 2,
    multiples: false
  })
  form.parse(req, (error, fields, files) => {
    if (error) return reject(error)
    return resolve({ file: files.video, fields })
  })
})

const matchesSignature = async (filePath, mimeType) => {
  const descriptor = allowedTypes[mimeType]
  if (!descriptor) return false
  const buffer = Buffer.alloc(12)
  const handle = await fs.promises.open(filePath, 'r')
  try {
    const { bytesRead } = await handle.read(buffer, 0, buffer.length, 0)
    if (mimeType === 'video/webm') {
      return bytesRead >= 4 && buffer.subarray(0, 4).equals(Buffer.from([0x1a, 0x45, 0xdf, 0xa3]))
    }
    if (mimeType === 'video/ogg') return buffer.subarray(0, 4).toString() === 'OggS'
    return bytesRead >= 8 && buffer.subarray(4, 8).toString() === descriptor.signature
  } finally {
    await handle.close()
  }
}

const upload = async (req, res, next) => {
  let uploadedFile
  let finalPath
  let savedMedia
  try {
    await fs.promises.mkdir(mediaDirectory, { recursive: true })
    const parsed = await parseUpload(req)
    uploadedFile = parsed.file
    const lessonValidation = lessonSchema.safeParse({
      title: parsed.fields.title,
      content: parsed.fields.content || undefined,
      resource_type: 'video'
    })
    if (!lessonValidation.success) {
      if (uploadedFile && uploadedFile.path) await fs.promises.unlink(uploadedFile.path).catch(() => {})
      return res.status(400).json({
        error: 'Invalid lesson details',
        details: lessonValidation.error.flatten()
      })
    }
    if (!uploadedFile || Array.isArray(uploadedFile) ||
        !uploadedFile.size || uploadedFile.size > config.maxVideoUploadBytes) {
      if (uploadedFile && uploadedFile.path) await fs.promises.unlink(uploadedFile.path).catch(() => {})
      return res.status(400).json({ error: 'Select one video file within the upload size limit' })
    }
    const mimeType = uploadedFile.type
    const mediaType = allowedTypes[mimeType]
    if (!mediaType || !(await matchesSignature(uploadedFile.path, mimeType))) {
      await fs.promises.unlink(uploadedFile.path).catch(() => {})
      return res.status(415).json({ error: 'Supported video formats are MP4, MOV, WebM, and Ogg' })
    }

    const fileName = `${crypto.randomUUID()}.${mediaType.extension}`
    finalPath = path.join(mediaDirectory, fileName)
    await fs.promises.rename(uploadedFile.path, finalPath)
    savedMedia = await new Media({
      course: req.course._id,
      owner: req.auth._id,
      fileName,
      originalName: path.basename((uploadedFile.name || 'video').replace(/\\/g, '/'))
        .replace(/[\u0000-\u001f\u007f]/g, '')
        .slice(0, 255),
      mimeType,
      size: uploadedFile.size
    }).save()
    req.course.lessons.push({
      ...lessonValidation.data,
      resource_url: `/api/media/${savedMedia._id}`
    })
    req.course.updated = Date.now()
    await req.course.save()
    return res.status(201).json(req.course)
  } catch (error) {
    if (uploadedFile && uploadedFile.path) {
      await fs.promises.unlink(uploadedFile.path).catch(() => {})
    }
    if (finalPath) await fs.promises.unlink(finalPath).catch(() => {})
    if (savedMedia) await Media.findByIdAndDelete(savedMedia._id).catch(() => {})
    if (error.code === 'ETOOBIG' || error.httpCode === 413 ||
        (error.message && error.message.includes('maxFileSize exceeded'))) {
      return res.status(413).json({ error: 'Video exceeds the configured upload size limit' })
    }
    return next(error)
  }
}

const stream = async (req, res, next) => {
  try {
    if (!/^[a-f\d]{24}$/i.test(req.params.mediaId)) {
      return res.status(404).json({ error: 'Media not found' })
    }
    const media = await Media.findById(req.params.mediaId)
    if (!media || !/^[a-f\d-]+\.(mp4|mov|webm|ogv)$/i.test(media.fileName)) {
      return res.status(404).json({ error: 'Media not found' })
    }
    const course = await Course.findById(media.course).select('instructor published')
    if (!course) return res.status(404).json({ error: 'Media not found' })

    const isOwner = course.instructor &&
      course.instructor.toString() === req.auth._id.toString()
    let enrolled = false
    if (!isOwner && req.accountRole === 'student' && course.published) {
      enrolled = Boolean(await Enrollment.exists({
        course: course._id,
        student: req.auth._id
      }))
    }
    if (!isOwner && !enrolled) return res.status(404).json({ error: 'Media not found' })

    const filePath = path.join(mediaDirectory, path.basename(media.fileName))
    res.set({
      'Cache-Control': 'private, no-store',
      'Content-Type': media.mimeType,
      'Content-Disposition': 'inline',
      'X-Content-Type-Options': 'nosniff'
    })
    return res.sendFile(filePath, (error) => {
      if (error) {
        if (!res.headersSent && error.code === 'ENOENT') {
          return res.status(404).json({ error: 'Media file not found' })
        }
        return next(error)
      }
    })
  } catch (error) {
    return next(error)
  }
}

export default { upload, stream }
