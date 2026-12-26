import React from 'react'
import AppBar from '@material-ui/core/AppBar'
import Toolbar from '@material-ui/core/Toolbar'
import Typography from '@material-ui/core/Typography'
import IconButton from '@material-ui/core/IconButton'
import HomeIcon from '@material-ui/icons/Home'
import Library from '@material-ui/icons/LocalLibrary'
import Button from '@material-ui/core/Button'
import auth from './../auth/auth-helper'
import {Link, withRouter} from 'react-router-dom'
import {accountRole} from './../auth/account-role'

const isActive = (history, path) => {
  if (history.location.pathname == path)
    return {color: '#ffffff', backgroundColor: 'rgba(255, 255, 255, 0.12)'}
  else
    return {color: '#d9e1f2'}
}
const isPartActive = (history, path) => {
  if (history.location.pathname.includes(path))
    return {color: '#ffffff', backgroundColor: 'rgba(129, 140, 248, 0.22)', marginRight: 10}
  else
    return {color: '#d9e1f2', backgroundColor: 'transparent', border: '1px solid rgba(217, 225, 242, 0.24)', marginRight: 10}
}
const Menu = withRouter(({history}) => (
  <AppBar position="fixed" style={{zIndex:12343455}}>
    <Toolbar>
      <Typography variant="h6" color="inherit" style={{fontWeight: 750, letterSpacing: '-0.03em'}}>
        MERN Classroom
      </Typography>
      <div>
        <Link to="/">
          <IconButton aria-label="Home" style={isActive(history, "/")}>
            <HomeIcon/>
          </IconButton>
        </Link>
      </div>
      <div style={{'position':'absolute', 'right': '10px'}}><span style={{'float': 'right'}}>
      {
        !auth.isAuthenticated() && (<span>
          <Link to="/signup">
            <Button style={isActive(history, "/signup")}>Sign up
            </Button>
          </Link>
          <Link to="/student/signin">
            <Button style={isActive(history, "/student/signin")}>Student sign in</Button>
          </Link>
          <Link to="/teacher/signin">
            <Button style={isActive(history, "/teacher/signin")}>Teacher sign in</Button>
          </Link>
          <Link to="/admin/signin">
            <Button style={isActive(history, "/admin/signin")}>Admin sign in</Button>
          </Link>
        </span>)
      }
      {
        auth.isAuthenticated() && (<span>
          {accountRole(auth.isAuthenticated().user) === 'teacher' && (<Link to="/teach/courses"><Button style={isPartActive(history, "/teach/")}><Library/> Teach</Button></Link>)}
          {auth.isAuthenticated().user.admin && (<Link to="/admin"><Button style={isPartActive(history, "/admin")}>Admin</Button></Link>)}
          <Link to={"/user/" + auth.isAuthenticated().user._id}>
            <Button style={isActive(history, "/user/" + auth.isAuthenticated().user._id)}>My Profile</Button>
          </Link>
          <Button color="inherit" onClick={() => {
              auth.clearJWT(() => history.push('/'))
            }}>Sign out</Button>
        </span>)
      }
      </span></div>
    </Toolbar>
  </AppBar>
))

export default Menu
