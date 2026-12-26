import React from 'react'
import IconButton from '@material-ui/core/IconButton'
import Snackbar from '@material-ui/core/Snackbar'
import SnackbarContent from '@material-ui/core/SnackbarContent'
import { makeStyles } from '@material-ui/core/styles'
import CheckCircleOutlineIcon from '@material-ui/icons/CheckCircleOutline'
import CloseIcon from '@material-ui/icons/Close'
import ErrorOutlineIcon from '@material-ui/icons/ErrorOutline'
import InfoOutlinedIcon from '@material-ui/icons/InfoOutlined'

const useStyles = makeStyles({
  content: {
    width: 'min(440px, calc(100vw - 32px))',
    alignItems: 'flex-start',
    padding: '12px 14px',
    border: '1px solid rgba(255, 255, 255, 0.14)',
    borderRadius: 14,
    boxShadow: '0 16px 42px rgba(15, 23, 42, 0.24)'
  },
  error: {
    backgroundColor: '#8f2635'
  },
  success: {
    backgroundColor: '#086b58'
  },
  info: {
    backgroundColor: '#263653'
  },
  message: {
    display: 'flex',
    alignItems: 'flex-start',
    gap: 12,
    padding: '2px 0'
  },
  icon: {
    flex: '0 0 auto',
    marginTop: 1
  },
  text: {
    display: 'flex',
    flexDirection: 'column',
    gap: 3,
    lineHeight: 1.45
  },
  title: {
    fontSize: '0.92rem',
    fontWeight: 700
  },
  detail: {
    color: 'rgba(255, 255, 255, 0.88)',
    fontSize: '0.84rem',
    overflowWrap: 'anywhere'
  },
  close: {
    margin: -5,
    padding: 5,
    color: 'rgba(255, 255, 255, 0.86)',
    '&:hover': {
      color: '#ffffff',
      backgroundColor: 'rgba(255, 255, 255, 0.12)'
    }
  }
})

const notificationDetails = {
  error: {
    title: 'Something needs attention',
    Icon: ErrorOutlineIcon
  },
  success: {
    title: 'All set',
    Icon: CheckCircleOutlineIcon
  },
  info: {
    title: 'Classroom update',
    Icon: InfoOutlinedIcon
  }
}

export default function Notification({
  message,
  severity = 'error',
  onClose,
  autoHideDuration
}) {
  const classes = useStyles()
  const details = notificationDetails[severity] || notificationDetails.info
  const NotificationIcon = details.Icon
  const duration = autoHideDuration || (severity === 'error' ? 8000 : 5000)

  const handleClose = (event, reason) => {
    if (reason !== 'clickaway' && onClose) onClose()
  }

  return (
    <Snackbar
      key={`${severity}-${message}`}
      open={Boolean(message)}
      autoHideDuration={duration}
      onClose={handleClose}
      anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
    >
      <SnackbarContent
        className={`${classes.content} ${classes[severity] || classes.info}`}
        role={severity === 'error' ? 'alert' : 'status'}
        aria-live={severity === 'error' ? 'assertive' : 'polite'}
        message={
          <span className={classes.message}>
            <NotificationIcon className={classes.icon} fontSize="small" aria-hidden="true" />
            <span className={classes.text}>
              <span className={classes.title}>{details.title}</span>
              <span className={classes.detail}>{message}</span>
            </span>
          </span>
        }
        action={
          <IconButton
            className={classes.close}
            aria-label="Dismiss notification"
            onClick={() => onClose && onClose()}
          >
            <CloseIcon fontSize="small" />
          </IconButton>
        }
      />
    </Snackbar>
  )
}
