import React, {useState} from 'react'
import Card from '@material-ui/core/Card'
import CardActions from '@material-ui/core/CardActions'
import CardContent from '@material-ui/core/CardContent'
import Button from '@material-ui/core/Button'
import TextField from '@material-ui/core/TextField'
import Typography from '@material-ui/core/Typography'
import { makeStyles } from '@material-ui/core/styles'
import {create} from './api-user.js'
import Dialog from '@material-ui/core/Dialog'
import DialogActions from '@material-ui/core/DialogActions'
import DialogContent from '@material-ui/core/DialogContent'
import DialogContentText from '@material-ui/core/DialogContentText'
import DialogTitle from '@material-ui/core/DialogTitle'
import {Link} from 'react-router-dom'
import Notification from '../core/Notification'

const useStyles = makeStyles(theme => ({
  card: {
    maxWidth: 680,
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
    minWidth: 130,
    margin: theme.spacing(1, 2, 2, 'auto')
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

export default function Signup() {
  const classes = useStyles()
  const [values, setValues] = useState({
    name: '',
    password: '',
    email: '',
    phone: '',
    about: '',
    open: false,
    error: ''
  })

  const handleChange = name => event => {
    setValues({ ...values, [name]: event.target.value, error: '' })
  }

  const clickSubmit = () => {
    const user = {
      name: values.name || undefined,
      email: values.email || undefined,
      password: values.password || undefined,
      phone: values.phone || undefined,
      about: values.about || undefined
    }
    create(user).then((data) => {
      if (data.error) {
        setValues({ ...values, error: data.error})
      } else {
        setValues({ ...values, error: '', open: true})
      }
    })
  }

    return (<div>
      <Card className={classes.card}>
        <CardContent>
          <Typography variant="h5" component="h1" className={classes.title}>
            Create your classroom account
          </Typography>
          <Typography variant="body2" className={classes.intro}>
            Join your class, explore courses, and keep track of your progress.
          </Typography>
          <TextField id="name" label="Full name" className={classes.textField} fullWidth value={values.name} onChange={handleChange('name')} margin="normal" autoComplete="name" required/>
          <TextField id="email" type="email" label="Email address" className={classes.textField} fullWidth value={values.email} onChange={handleChange('email')} margin="normal" autoComplete="email" required/>
          <TextField id="password" type="password" label="Password" className={classes.textField} fullWidth value={values.password} onChange={handleChange('password')} margin="normal" autoComplete="new-password" helperText="Use at least 6 characters. Choose a password you don’t use elsewhere." required/>
          <Typography variant="subtitle2" className={classes.section}>A little more about you <Typography component="span" variant="caption" color="textSecondary">(optional)</Typography></Typography>
          <TextField id="phone" type="tel" label="Contact phone" className={classes.textField} fullWidth value={values.phone} onChange={handleChange('phone')} margin="normal" autoComplete="tel" inputProps={{ maxLength: 32 }} helperText="Private to you. It won’t appear on your public profile."/>
          <TextField id="about" label="About me" className={classes.textField} fullWidth multiline minRows={3} value={values.about} onChange={handleChange('about')} margin="normal" inputProps={{ maxLength: 500 }} helperText={`${values.about.length}/500 characters. Visible to signed-in users on your profile.`}/>
        </CardContent>
        <CardActions>
          <Button color="primary" variant="contained" onClick={clickSubmit} className={classes.submit}>Create account</Button>
        </CardActions>
      </Card>
      <Notification
        message={values.error}
        onClose={() => setValues((current) => ({ ...current, error: '' }))}
      />
      <Dialog open={values.open}>
        <DialogTitle>You’re all set</DialogTitle>
        <DialogContent>
          <DialogContentText>
            Your account is ready. Sign in to get started.
          </DialogContentText>
        </DialogContent>
        <DialogActions>
          <Link to="/student/signin">
            <Button color="primary" autoFocus="autoFocus" variant="contained">
              Go to sign in
            </Button>
          </Link>
        </DialogActions>
      </Dialog>
    </div>
    )
}