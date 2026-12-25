import React, { Component } from 'react'
import { Route, Redirect } from 'react-router-dom'
import auth from './auth-helper'
import { accountRole } from './account-role'

const PrivateRoute = ({ component: Component, role, ...rest }) => (
  <Route {...rest} render={props => (
    auth.isAuthenticated() && (!role || accountRole(auth.isAuthenticated().user) === role) ? (
      <Component {...props}/>
    ) : !auth.isAuthenticated() ? (
      <Redirect to={{
        pathname: role ? `/${role}/signin` : '/signin',
        state: { from: props.location }
      }}/>
    ) : (
      <Redirect to="/"/>
    )
  )}/>
)

export default PrivateRoute
