import React from 'react'
import {Route, Switch} from 'react-router-dom'
import { makeStyles } from '@material-ui/core/styles'
import Home from './core/Home'
import Users from './user/Users'
import Signup from './user/Signup'
import Signin from './auth/Signin'
import ForgotPassword from './auth/ForgotPassword'
import ResetPassword from './auth/ResetPassword'
import EditProfile from './user/EditProfile'
import Profile from './user/Profile'
import PrivateRoute from './auth/PrivateRoute'
import Menu from './core/Menu'
import NewCourse from './course/NewCourse'
//import Courses from './course/Courses'
import Course from './course/Course'
import EditCourse from './course/EditCourse'
import MyCourses from './course/MyCourses'
import Enrollment from './enrollment/Enrollment'
import AdminDashboard from './admin/AdminDashboard'
import AdminRoute from './auth/AdminRoute'
import Footer from './core/Footer'

const useStyles = makeStyles({
  appShell: {
    display: 'flex',
    minHeight: '100vh',
    flexDirection: 'column'
  },
  pageContent: {
    flex: '1 0 auto'
  }
})

const MainRouter = () => {
    const classes = useStyles()
    return (<div className={classes.appShell}>
      <Menu/>
      <div className={classes.pageContent}>
        <Switch>
          <Route exact path="/" component={Home}/>
          <Route path="/users" component={Users}/>
          <Route path="/signup" component={Signup}/>
          <Route exact path="/forgot-password" component={ForgotPassword}/>
          <Route exact path="/reset-password" component={ResetPassword}/>
          <Route path="/student/signin" render={(props) => <Signin {...props} role="student"/>}/>
          <Route path="/teacher/signin" render={(props) => <Signin {...props} role="teacher"/>}/>
          <Route path="/admin/signin" render={(props) => <Signin {...props} role="admin"/>}/>
          <Route path="/signin" render={(props) => <Signin {...props} role="student"/>}/>
          <PrivateRoute path="/user/edit/:userId" component={EditProfile}/>
          <Route path="/user/:userId" component={Profile}/>
          <Route path="/course/:courseId" component={Course}/>
          <PrivateRoute path="/teach/courses" role="teacher" component={MyCourses}/>
          <PrivateRoute path="/teach/course/new" role="teacher" component={NewCourse}/>
          <PrivateRoute path="/teach/course/edit/:courseId" role="teacher" component={EditCourse}/>
          <PrivateRoute path="/teach/course/:courseId" role="teacher" component={Course}/>
          <PrivateRoute path="/learn/:enrollmentId" role="student" component={Enrollment}/>
          <AdminRoute path="/admin" component={AdminDashboard}/>
        </Switch>
      </div>
      <Footer />
    </div>)
}

export default MainRouter
