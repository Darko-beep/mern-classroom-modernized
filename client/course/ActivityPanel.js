import React, { useEffect, useState } from 'react'
import {
  Button,
  Card,
  CardContent,
  Divider,
  FormControl,
  FormControlLabel,
  FormLabel,
  MenuItem,
  Radio,
  RadioGroup,
  TextField,
  Typography,
  makeStyles
} from '@material-ui/core'
import auth from '../auth/auth-helper'
import Notification from '../core/Notification'
import {
  createActivity,
  gradeSubmission,
  listActivities,
  listSubmissions,
  readSubmission,
  submitActivity,
  updateActivity,
  deleteActivity
} from './api-activity'

const blankQuestion = (kind) => ({
  prompt: '',
  options: kind === 'assignment' ? [] : ['', '', '', ''],
  correctAnswer: ''
})

const useStyles = makeStyles((theme) => ({
  section: { marginTop: theme.spacing(3) },
  card: { marginBottom: theme.spacing(2) },
  field: { marginBottom: theme.spacing(2) },
  nested: { marginTop: theme.spacing(2), marginBottom: theme.spacing(2) },
  action: { marginTop: theme.spacing(1) },
  error: { margin: theme.spacing(1, 0) },
  resource: { marginRight: theme.spacing(1) },
  submission: { borderTop: `1px solid ${theme.palette.divider}`, paddingTop: theme.spacing(2), marginTop: theme.spacing(2) }
}))

const formatDate = (date) => date ? new Date(date).toLocaleString() : 'No deadline'

function ResourceLinks({ resources }) {
  const classes = useStyles()
  return resources.map((resource, index) => (
    resource.type === 'video' ? (
      <div key={`${resource.url}-${index}`}>
        <Typography variant="subtitle2">{resource.title}</Typography>
        <video controls preload="metadata" style={{ maxWidth: '100%' }} src={resource.url}>
          Your browser does not support video playback.
        </video>
      </div>
    ) : (
      <Button
        key={`${resource.url}-${index}`}
        className={classes.resource}
        size="small"
        variant="outlined"
        color="primary"
        href={resource.url}
        target="_blank"
        rel="noopener noreferrer"
      >
        {resource.type}: {resource.title}
      </Button>
    )
  ))
}

export default function ActivityPanel({ courseId, isTeacher }) {
  const classes = useStyles()
  const credentials = auth.isAuthenticated()
  const [activities, setActivities] = useState([])
  const [submissions, setSubmissions] = useState({})
  const [answers, setAnswers] = useState({})
  const [gradeDrafts, setGradeDrafts] = useState({})
  const [kind, setKind] = useState('quiz')
  const [title, setTitle] = useState('')
  const [instructions, setInstructions] = useState('')
  const [dueAt, setDueAt] = useState('')
  const [questions, setQuestions] = useState([blankQuestion('quiz')])
  const [resources, setResources] = useState([])
  const [newResource, setNewResource] = useState({ title: '', type: 'link', url: '' })
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    const controller = new AbortController()
    listActivities(courseId, { t: credentials.token }, controller.signal)
      .then((result) => {
        if (result.error) {
          setError(result.error)
          return []
        }
        setActivities(result)
        return result
      })
      .then(async (result) => {
        if (!result || controller.signal.aborted) return
        const entries = await Promise.all(result.map(async (activity) => {
          const response = isTeacher
            ? await listSubmissions(activity._id, { t: credentials.token })
            : await readSubmission(activity._id, { t: credentials.token })
          if (response && response.error) throw new Error(response.error)
          return [activity._id, isTeacher ? response : response ? [response] : []]
        }))
        if (!controller.signal.aborted) {
          setSubmissions(Object.fromEntries(entries))
        }
      })
      .catch((requestError) => {
        if (requestError.name !== 'AbortError') setError('We couldn’t load these course activities. Please try again.')
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false)
      })
    return () => controller.abort()
  }, [courseId, credentials.token, isTeacher])

  const updateQuestion = (index, property, value) => {
    setQuestions((current) => current.map((question, questionIndex) => (
      questionIndex === index ? { ...question, [property]: value } : question
    )))
  }

  const changeKind = (event) => {
    const nextKind = event.target.value
    setKind(nextKind)
    setQuestions([blankQuestion(nextKind)])
  }

  const addResource = () => {
    if (!newResource.title.trim() || !newResource.url.trim()) {
      setError('Add a title and a link for this resource.')
      return
    }
    setResources((current) => [...current, newResource])
    setNewResource({ title: '', type: 'link', url: '' })
    setError('')
  }

  const create = async (event) => {
    event.preventDefault()
    setSaving(true)
    setError('')
    try {
      const activity = {
        title,
        kind,
        instructions: instructions || undefined,
        dueAt: dueAt ? new Date(dueAt).toISOString() : undefined,
        resources,
        questions: questions.map((question) => kind === 'assignment'
          ? { prompt: question.prompt }
          : {
            prompt: question.prompt,
            options: question.options.filter(Boolean),
            correctAnswer: question.correctAnswer
          })
      }
      const result = await createActivity(courseId, { t: credentials.token }, activity)
      if (result.error) {
        setError(result.error)
      } else {
        setActivities((current) => [...current, result])
        setSubmissions((current) => ({ ...current, [result._id]: [] }))
        setTitle('')
        setInstructions('')
        setDueAt('')
        setResources([])
        setQuestions([blankQuestion(kind)])
      }
    } catch (requestError) {
      setError('We couldn’t save this activity. Please try again.')
    } finally {
      setSaving(false)
    }
  }

  const sendSubmission = async (activity) => {
    setSaving(true)
    setError('')
    try {
      const result = await submitActivity(
        activity._id,
        { t: credentials.token },
        answers[activity._id] || []
      )
      if (result.error) {
        setError(result.error)
      } else {
        setSubmissions((current) => ({ ...current, [activity._id]: [result] }))
      }
    } catch (requestError) {
      setError('We couldn’t send your work just now. Please try again.')
    } finally {
      setSaving(false)
    }
  }

  const saveGrade = async (activity, submission) => {
    const draft = gradeDrafts[submission._id] || {}
    try {
      const result = await gradeSubmission(activity._id, submission._id, { t: credentials.token }, {
        score: Number(draft.score),
        feedback: draft.feedback || undefined
      })
      if (result.error) {
        setError(result.error)
      } else {
        setSubmissions((current) => ({
          ...current,
          [activity._id]: current[activity._id].map((item) => item._id === result._id ? result : item)
        }))
      }
    } catch (requestError) {
      setError('We couldn’t save this grade. Please try again.')
    }
  }

  const setAnswer = (activity, questionId, value) => {
    setAnswers((current) => {
      const activityAnswers = current[activity._id] || []
      const nextAnswers = activityAnswers.filter((answer) => answer.questionId !== questionId)
      nextAnswers.push({ questionId, answer: value })
      return { ...current, [activity._id]: nextAnswers }
    })
  }

  const editActivity = async (activity) => {
    const nextTitle = window.prompt('Activity title', activity.title)
    if (!nextTitle || nextTitle.trim() === activity.title) return
    setError('')
    const result = await updateActivity(activity._id, { t: credentials.token }, {
      title: nextTitle.trim()
    })
    if (result.error) {
      setError(result.error)
      return
    }
    setActivities((current) => current.map((item) => item._id === result._id ? result : item))
  }

  const removeActivity = async (activity) => {
    if (!window.confirm(`Delete "${activity.title}" and all of its submissions?`)) return
    setError('')
    const result = await deleteActivity(activity._id, { t: credentials.token })
    if (result.error) {
      setError(result.error)
      return
    }
    setActivities((current) => current.filter((item) => item._id !== activity._id))
  }

  return (
    <section className={classes.section} aria-label="Course activities">
      <Typography variant="h5" gutterBottom>
        {isTeacher ? 'Learning resources and assessments' : 'Learning resources and activities'}
      </Typography>
      <Notification message={error} onClose={() => setError('')} />
      {isTeacher && (
        <Card className={classes.card}>
          <CardContent>
            <Typography variant="h6" gutterBottom>Add a quiz, exam, or assignment</Typography>
            <form onSubmit={create}>
              <TextField
                className={classes.field}
                label="Title"
                fullWidth
                required
                value={title}
                onChange={(event) => setTitle(event.target.value)}
              />
              <TextField
                className={classes.field}
                select
                label="Activity type"
                fullWidth
                value={kind}
                onChange={changeKind}
              >
                <MenuItem value="quiz">Quiz (automatically graded)</MenuItem>
                <MenuItem value="exam">Exam (automatically graded)</MenuItem>
                <MenuItem value="assignment">Assignment (teacher graded)</MenuItem>
              </TextField>
              <TextField
                className={classes.field}
                label="Instructions"
                multiline
                minRows={2}
                fullWidth
                value={instructions}
                onChange={(event) => setInstructions(event.target.value)}
              />
              <TextField
                className={classes.field}
                label="Optional deadline"
                type="datetime-local"
                fullWidth
                InputLabelProps={{ shrink: true }}
                value={dueAt}
                onChange={(event) => setDueAt(event.target.value)}
              />
              <Typography variant="subtitle1">Questions</Typography>
              {questions.map((question, index) => (
                <div key={index} className={classes.nested}>
                  <TextField
                    className={classes.field}
                    label={`Question ${index + 1}`}
                    fullWidth
                    required
                    value={question.prompt}
                    onChange={(event) => updateQuestion(index, 'prompt', event.target.value)}
                  />
                  {kind === 'assignment' ? null : (
                    <>
                      {question.options.map((option, optionIndex) => (
                        <TextField
                          key={optionIndex}
                          className={classes.field}
                          label={`Choice ${optionIndex + 1}`}
                          fullWidth
                          required
                          value={option}
                          onChange={(event) => {
                            const nextOptions = question.options.slice()
                            nextOptions[optionIndex] = event.target.value
                            updateQuestion(index, 'options', nextOptions)
                          }}
                        />
                      ))}
                      <TextField
                        className={classes.field}
                        select
                        label="Correct answer"
                        fullWidth
                        required
                        value={question.correctAnswer}
                        onChange={(event) => updateQuestion(index, 'correctAnswer', event.target.value)}
                      >
                        {question.options.filter(Boolean).map((option, optionIndex) => (
                          <MenuItem key={optionIndex} value={option}>{option}</MenuItem>
                        ))}
                      </TextField>
                    </>
                  )}
                  {questions.length > 1 && (
                    <Button onClick={() => setQuestions((current) => current.filter((_, i) => i !== index))}>
                      Remove question
                    </Button>
                  )}
                </div>
              ))}
              <Button
                className={classes.action}
                onClick={() => setQuestions((current) => [...current, blankQuestion(kind)])}
              >
                Add question
              </Button>

              <Divider className={classes.nested} />
              <Typography variant="subtitle1">Optional resources</Typography>
              {resources.map((resource, index) => (
                <Typography key={`${resource.url}-${index}`} variant="body2">
                  {resource.type}: {resource.title}
                  <Button
                    size="small"
                    onClick={() => setResources((current) => current.filter((_, i) => i !== index))}
                  >
                    Remove
                  </Button>
                </Typography>
              ))}
              <TextField
                className={classes.field}
                label="Resource title"
                fullWidth
                value={newResource.title}
                onChange={(event) => setNewResource({ ...newResource, title: event.target.value })}
              />
              <TextField
                className={classes.field}
                select
                label="Resource type"
                fullWidth
                value={newResource.type}
                onChange={(event) => setNewResource({ ...newResource, type: event.target.value })}
              >
                <MenuItem value="link">Link</MenuItem>
                <MenuItem value="video">Video (direct media URL)</MenuItem>
                <MenuItem value="document">Document</MenuItem>
              </TextField>
              <TextField
                className={classes.field}
                label="Resource URL"
                type="url"
                fullWidth
                value={newResource.url}
                onChange={(event) => setNewResource({ ...newResource, url: event.target.value })}
              />
              <Button onClick={addResource}>Add resource</Button>
              <div>
                <Button className={classes.action} type="submit" variant="contained" color="secondary" disabled={saving}>
                  {saving ? 'Saving…' : 'Create activity'}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {!loading && !activities.length && (
        <Typography variant="body2">No activities have been added to this course yet.</Typography>
      )}

      {activities.map((activity) => {
        const activitySubmissions = submissions[activity._id] || []
        const submission = activitySubmissions[0]
        return (
          <Card key={activity._id} className={classes.card}>
            <CardContent>
              <Typography variant="h6">{activity.title} ({activity.kind})</Typography>
              {isTeacher && (
                <div>
                  <Button size="small" onClick={() => editActivity(activity)}>Edit title</Button>
                  <Button size="small" color="secondary" onClick={() => removeActivity(activity)}>Delete</Button>
                </div>
              )}
              <Typography variant="body2">Due: {formatDate(activity.dueAt)}</Typography>
              {activity.instructions && <Typography className={classes.nested}>{activity.instructions}</Typography>}
              <ResourceLinks resources={activity.resources || []} />
              {activity.questions.map((question, questionIndex) => {
                const currentAnswer = (answers[activity._id] || [])
                  .find((answer) => answer.questionId === question._id)?.answer || ''
                return (
                  <div key={question._id} className={classes.nested}>
                    <Typography variant="subtitle1">{questionIndex + 1}. {question.prompt}</Typography>
                    {isTeacher ? null : activity.kind === 'assignment' ? (
                      <TextField
                        label="Your response"
                        multiline
                        minRows={3}
                        fullWidth
                        value={currentAnswer}
                        disabled={Boolean(submission?.gradedAt)}
                        onChange={(event) => setAnswer(activity, question._id, event.target.value)}
                      />
                    ) : (
                      <FormControl component="fieldset" disabled={Boolean(submission)}>
                        <FormLabel component="legend">Choose an answer</FormLabel>
                        <RadioGroup
                          value={currentAnswer}
                          onChange={(event) => setAnswer(activity, question._id, event.target.value)}
                        >
                          {question.options.map((option, index) => (
                            <FormControlLabel key={index} value={option} control={<Radio />} label={option} />
                          ))}
                        </RadioGroup>
                      </FormControl>
                    )}
                  </div>
                )
              })}
              {isTeacher && activitySubmissions.map((item) => {
                const draft = gradeDrafts[item._id] || {}
                return (
                  <div key={item._id} className={classes.submission}>
                    <Typography variant="subtitle2">
                      {item.student?.name || 'Student'} — {formatDate(item.submittedAt)}
                      {activity.kind !== 'assignment' && ` · Score: ${item.score}%`}
                    </Typography>
                    {activity.kind === 'assignment' && activity.questions.map((question) => {
                      const response = item.answers.find((answer) => answer.questionId === question._id)
                      return (
                        <div key={question._id}>
                          <Typography variant="body2">{question.prompt}</Typography>
                          <Typography>{response?.answer || 'No response'}</Typography>
                        </div>
                      )
                    })}
                    {activity.kind === 'assignment' && (
                      <>
                        <TextField
                          label="Score (0-100)"
                          type="number"
                          inputProps={{ min: 0, max: 100 }}
                          value={draft.score ?? item.score ?? ''}
                          onChange={(event) => setGradeDrafts((current) => ({
                            ...current,
                            [item._id]: { ...current[item._id], score: event.target.value }
                          }))}
                        />
                        <TextField
                          label="Feedback"
                          multiline
                          value={draft.feedback ?? item.feedback ?? ''}
                          onChange={(event) => setGradeDrafts((current) => ({
                            ...current,
                            [item._id]: { ...current[item._id], feedback: event.target.value }
                          }))}
                        />
                        <Button onClick={() => saveGrade(activity, item)}>Save grade</Button>
                      </>
                    )}
                  </div>
                )
              })}
              {!isTeacher && (
                <>
                  {submission && (
                    <Typography role="status" className={classes.nested}>
                      Submitted {formatDate(submission.submittedAt)}
                      {submission.score !== undefined && ` · Score: ${submission.score}%`}
                      {submission.feedback && ` · Feedback: ${submission.feedback}`}
                    </Typography>
                  )}
                  <Button
                    className={classes.action}
                    variant="contained"
                    color="primary"
                    disabled={saving || Boolean(submission && (activity.kind !== 'assignment' || submission.gradedAt))}
                    onClick={() => sendSubmission(activity)}
                  >
                    {saving ? 'Sending…' : submission ? 'Update submission' : 'Send work'}
                  </Button>
                </>
              )}
            </CardContent>
          </Card>
        )
      })}
    </section>
  )
}
