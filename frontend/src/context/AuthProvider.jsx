
import { useState } from 'react'
import AuthContext from './authContext'

import {
  loginUser,
  getToken,
  getCurrentUser,
  logout as clearAuth,
} from '../services/api'

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => {
    if (getToken()) {
      return getCurrentUser()
    }
    return null
  })

  const [loading, setLoading] = useState(false)

  const login = async (username, password) => {
    setLoading(true)

    try {
      const data = await loginUser(username, password)

      const loggedInUser = {
        username: data.username,
        role: data.role,
      }

      setUser(loggedInUser)
      return loggedInUser
    } finally {
      setLoading(false)
    }
  }

  const logout = () => {
    clearAuth()
    setUser(null)
  }

  const value = {
    user,
    loading,
    isAuthenticated: !!user,
    login,
    logout,
  }

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  )
}
