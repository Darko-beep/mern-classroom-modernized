import React, {useState, useEffect} from 'react'
import Card from '@material-ui/core/Card'
import CardActions from '@material-ui/core/CardActions'
import CardContent from '@material-ui/core/CardContent'
import Button from '@material-ui/core/Button'
import TextField from '@material-ui/core/TextField'
import Typography from '@material-ui/core/Typography'
import { makeStyles } from '@material-ui/core/styles'
import auth from './../auth/auth-helper'
import {read, update} from './api-user.js'
import {Redirect} from 'react-router-dom'
import Notification from '../core/Notification'
import {Link} from 'react-router-dom'

const useStyles = makeStyles(theme => ({
  card: {
    maxWidth: 720,
    margin: 'auto',
    marginTop: theme.spacing(12),
    marginBottom: theme.spacing(4),
    padding: theme.spacing(2, 2, 1)
  },
  title: {
    marginBottom: theme.spacing(1),
    color: theme.palette.text.primary
  },
  textField: {
    width: '100%',
    marginTop: theme.spacing(1.5)
  },
  submit: {
    minWidth: 130
  },
  intro: {
    marginBottom: theme.spacing(2.5),
    color: theme.palette.text.secondary
  },
  section: {
    marginTop: theme.spacing(2.5),
    marginBottom: theme.spacing(0.5),
    color: theme.palette.primary.dark
  }
}))

export default function EditProfile({ match }) {
  const classes = useStyles()
  const [values, setValues] = useState({
    name: '',
    password: '',
    email: '',
    phone: '',
    about: '',
    open: false,
    error: '',
    redirectToProfile: false
  })
  const jwt = auth.isAuthenticated()

  useEffect(() => {
    const abortController = new AbortController()
    const signal = abortController.signal

    read({
      userId: match.params.userId
    }, {t: jwt.token}, signal).then((data) => {
      if (data && data.error) {
        setValues({...values, error: data.error})
      } else {
        setValues({...values, name: data.name, email: data.email, phone: data.phone || '', about: data.about || ''})
      }
    })
    return function cleanup(){
      abortController.abort()
    }

  }, [match.params.userId])

  const clickSubmit = () => {
    const user = {
      name: values.name || undefined,
      email: values.email || undefined,
      password: values.password || undefined,
      phone: values.phone,
      about: values.about
    }
    update({
      userId: match.params.userId
    }, {
      t: jwt.token
    }, user).then((data) => {
      if (data && data.error) {
        setValues({...values, error: data.error})
      } else {
        auth.updateUser(data, ()=>{
          setValues({...values, userId: data._id, redirectToProfile: true})
        })
      }
    })
  }
  const handleChange = name => event => {
    setValues({ ...values, [name]: event.target.value, error: '' })
  }
    if (values.redirectToProfile) {
      return (<Redirect to={'/user/' + values.userId}/>)
    }
    return (
      <Card className={classes.card}>
        <CardContent>
          <Typography variant="h5" component="h1" className={classes.title}>
            Your profile
          </Typography>
          <Typography variant="body2" className={classes.intro}>
            Keep your account details current. Your phone number stays private; your short introduction is visible to signed-in users on your profile.
          </Typography>
          <TextField id="name" label="Full name" className={classes.textField} fullWidth value={values.name} onChange={handleChange('name')} margin="normal" autoComplete="name" required/>
          <TextField id="email" type="email" label="Email address" className={classes.textField} fullWidth value={values.email} onChange={handleChange('email')} margin="normal" autoComplete="email" required/>
          <Typography variant="subtitle2" className={classes.section}>Contact and introduction</Typography>
          <TextField id="phone" type="tel" label="Contact phone" className={classes.textField} fullWidth value={values.phone} onChange={handleChange('phone')} margin="normal" autoComplete="tel" inputProps={{ maxLength: 32 }} helperText="Private to you; only shown when you view your own profile."/>
          <TextField id="about" label="About me" className={classes.textField} fullWidth multiline minRows={3} value={values.about} onChange={handleChange('about')} margin="normal" inputProps={{ maxLength: 500 }} helperText={`${values.about.length}/500 characters. Visible to signed-in users on your profile.`}/>
          <Typography variant="subtitle2" className={classes.section}>Change password</Typography>
          <TextField id="password" type="password" label="New password" className={classes.textField} fullWidth value={values.password} onChange={handleChange('password')} margin="normal" autoComplete="new-password" helperText="Leave blank to keep your current password."/>
        </CardContent>
        <CardActions>
          <Button component={Link} to={`/user/${match.params.userId}`} color="default">Cancel</Button>
          <Button color="primary" variant="contained" onClick={clickSubmit} className={classes.submit}>Save changes</Button>
        </CardActions>
        <Notification
          message={values.error}
          onClose={() => setValues((current) => ({ ...current, error: '' }))}
        />
      </Card>
    )
}
