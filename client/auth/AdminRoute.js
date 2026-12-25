import React from 'react'
import { Redirect, Route } from 'react-router-dom'
import auth from './auth-helper'

const AdminRoute = ({ component: Component, ...rest }) => (
  <Route {...rest} render={(props) => {
    const session = auth.isAuthenticated()
    return session && session.user.admin
      ? <Component {...props} />
      : <Redirect to={session ? '/' : {
        pathname: '/admin/signin',
        state: { from: props.location }
      }} />
  }} />
)

export default AdminRoute
