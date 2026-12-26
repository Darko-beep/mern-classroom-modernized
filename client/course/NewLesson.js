import React, {useState} from 'react'
import PropTypes from 'prop-types'
import Button from '@material-ui/core/Button'
import TextField from '@material-ui/core/TextField'
import Typography from '@material-ui/core/Typography'
import MenuItem from '@material-ui/core/MenuItem'
import Dialog from '@material-ui/core/Dialog'
import DialogActions from '@material-ui/core/DialogActions'
import DialogContent from '@material-ui/core/DialogContent'
import DialogTitle from '@material-ui/core/DialogTitle'
import Add from '@material-ui/icons/AddBox'
import {makeStyles} from '@material-ui/core/styles'
import {newLesson, uploadLessonVideo} from './api-course'
import auth from './../auth/auth-helper'
import Notification from '../core/Notification'

const useStyles = makeStyles(theme => ({
    form: {
        minWidth: 500
    }
}))

export default function NewLesson(props) {
  const classes = useStyles()
  const [open, setOpen] = useState(false)
  const [values, setValues] = useState({
    title: '',
    content: '',
    resource_url: '',
    resource_type: 'link',
    videoFile: null,
    uploading: false,
    error: ''
  })
  
  const handleChange = name => event => {
    setValues({ ...values, [name]: event.target.value })
  }
  const clickSubmit = async () => {
    const jwt = auth.isAuthenticated()
    const lesson = {
      title: values.title || undefined,
      content: values.content || undefined,
      resource_url: values.resource_url || undefined,
      resource_type: values.resource_type
    }
    if (values.videoFile) {
      setValues({ ...values, uploading: true, error: '' })
      const data = await uploadLessonVideo(props.courseId, lesson, values.videoFile)
      if (data && data.error) {
        setValues({ ...values, uploading: false, error: data.error })
      } else {
        props.addLesson(data)
        setValues({ title: '', content: '', resource_url: '', resource_type: 'link', videoFile: null, uploading: false, error: '' })
        setOpen(false)
      }
      return
    }
    const data = await newLesson({
      courseId: props.courseId
    }, {
      t: jwt.token
    }, lesson)
    if (data && data.error) {
      setValues({...values, error: data.error})
    } else {
      props.addLesson(data)
      setValues({ title: '', content: '', resource_url: '', resource_type: 'link', videoFile: null, uploading: false, error: '' })
      setOpen(false)
    }
  }
  const handleClickOpen = () => {
    setOpen(true)
  }

  const handleClose = () => {
    setOpen(false)
  }

  return (
    <div>
      <Button aria-label="Add Lesson" color="primary" variant="contained" onClick={handleClickOpen}>
        <Add/> &nbsp; New Lesson
      </Button>
      <Dialog open={open} onClose={handleClose} aria-labelledby="form-dialog-title">
      <div className={classes.form}>
        <DialogTitle id="form-dialog-title">Add a lesson</DialogTitle>
        <DialogContent>
          
          <TextField
            margin="dense"
            label="Lesson title"
            type="text"
            fullWidth
            value={values.title} onChange={handleChange('title')}
          /><br/>
          <TextField
            margin="dense"
            select
            label="What are you sharing?"
            fullWidth
            value={values.videoFile ? 'video' : values.resource_type}
            onChange={handleChange('resource_type')}
            disabled={Boolean(values.videoFile)}
          >
            <MenuItem value="link">Web link</MenuItem>
            <MenuItem value="video">Video link</MenuItem>
            <MenuItem value="document">Document</MenuItem>
          </TextField>
          <TextField
            margin="dense"
            label="Lesson notes"
            type="text"
            multiline
            rows="5"
            fullWidth
            value={values.content} onChange={handleChange('content')}
          /><br/>
          <input
            aria-label="Upload lesson video"
            type="file"
            accept="video/mp4,video/quicktime,video/webm,video/ogg"
            onChange={event => {
              const videoFile = event.target.files && event.target.files[0]
              setValues({
                ...values,
                videoFile: videoFile || null,
                resource_type: videoFile ? 'video' : values.resource_type,
                resource_url: videoFile ? '' : values.resource_url,
                error: ''
              })
            }}
          />
          <Typography variant="caption">Add a video file (MP4, MOV, WebM, or Ogg, up to 250 MB) or share a video link.</Typography>
          {values.videoFile && <Typography variant="body2">{values.videoFile.name}</Typography>}
          <Notification
            message={values.error}
            onClose={() => setValues((current) => ({ ...current, error: '' }))}
          />
          <TextField
            margin="dense"
            label="Resource link"
            type="text"
            fullWidth
            value={values.resource_url} onChange={handleChange('resource_url')}
          /><br/>
          
        </DialogContent>
        
        <DialogActions>
          <Button onClick={handleClose} color="primary" variant="contained" disabled={values.uploading}>
            Cancel
          </Button>
          <Button onClick={clickSubmit} color="secondary" variant="contained" disabled={values.uploading}>
            {values.uploading ? 'Uploading…' : 'Add lesson'}
          </Button>
        </DialogActions>
        </div>
      </Dialog>
    </div>
  )
}
NewLesson.propTypes = {
    courseId: PropTypes.string.isRequired,
    addLesson: PropTypes.func.isRequired
  }