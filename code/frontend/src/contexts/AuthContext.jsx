import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import * as authApi from '../lib/authApi'

const AuthContext = createContext(undefined)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [initializing, setInitializing] = useState(true)

  useEffect(() => {
    let mounted = true
    authApi.getSession().then((sessionUser) => {
      if (mounted) {
        setUser(sessionUser)
        setInitializing(false)
      }
    })
    return () => {
      mounted = false
    }
  }, [])

  const login = useCallback(async ({ role, email, password, rememberMe }) => {
    const loggedInUser = await authApi.signIn({ role, email, password, rememberMe })
    setUser(loggedInUser)
    return loggedInUser
  }, [])

  const signup = useCallback(async ({ role, name, email, password }) => {
    const newUser = await authApi.signUp({ role, name, email, password })
    const loggedInUser = await authApi.signIn({ role, email, password, rememberMe: true })
    setUser(loggedInUser)
    return loggedInUser
  }, [])

  const logout = useCallback(async () => {
    await authApi.signOut()
    setUser(null)
  }, [])

  const requestPasswordReset = useCallback(async (email) => {
    return authApi.requestPasswordReset({ email })
  }, [])

  const value = useMemo(
    () => ({
      user,
      isAuthenticated: !!user,
      initializing,
      login,
      signup,
      logout,
      requestPasswordReset,
    }),
    [user, initializing, login, signup, logout, requestPasswordReset],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (ctx === undefined) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return ctx
}
