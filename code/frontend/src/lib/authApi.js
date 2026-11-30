/**
 * Production authentication API client.
 *
 * All calls go to the FastAPI backend via the Vite /api proxy.
 * Passwords are NEVER hashed client-side — the backend handles bcrypt.
 * JWTs are stored in sessionStorage (default) or localStorage (rememberMe).
 *
 * To swap the backend URL, set VITE_API_URL in your .env file.
 */

const API_BASE = import.meta.env.VITE_API_URL || '/api'
const TOKEN_KEY = 'recovercare_token'
const ROLE_KEY = 'recovercare_role'

// ---------------------------------------------------------------------------
// Token storage helpers
// ---------------------------------------------------------------------------

function saveToken(token, rememberMe = false) {
  const store = rememberMe ? localStorage : sessionStorage
  const evict = rememberMe ? sessionStorage : localStorage
  store.setItem(TOKEN_KEY, token)
  evict.removeItem(TOKEN_KEY)
}

function loadToken() {
  return localStorage.getItem(TOKEN_KEY) || sessionStorage.getItem(TOKEN_KEY) || null
}

function clearToken() {
  localStorage.removeItem(TOKEN_KEY)
  sessionStorage.removeItem(TOKEN_KEY)
  localStorage.removeItem(ROLE_KEY)
  sessionStorage.removeItem(ROLE_KEY)
}

// ---------------------------------------------------------------------------
// Shared fetch helper
// ---------------------------------------------------------------------------

async function apiFetch(path, options = {}) {
  const token = loadToken()
  const headers = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...options.headers,
  }
  const res = await fetch(`${API_BASE}${path}`, { ...options, headers })
  if (!res.ok) {
    const body = await res.json().catch(() => ({}))
    throw new Error(body.detail || `Request failed (${res.status})`)
  }
  return res.json()
}

// ---------------------------------------------------------------------------
// Public auth API
// ---------------------------------------------------------------------------

/**
 * Register a new account.
 * @returns {Promise<{access_token: string, user: object}>}
 */
export async function signUp({ role, name, email, password, title = '' }) {
  if (!name || name.trim().length < 2) throw new Error('Please enter your full name.')
  if (!email || !email.includes('@')) throw new Error('Please enter a valid email address.')
  if (!password || password.length < 8) throw new Error('Password must be at least 8 characters.')

  const data = await apiFetch('/auth/register', {
    method: 'POST',
    body: JSON.stringify({ role, name, email, password, title }),
  })
  saveToken(data.access_token, false)
  return data.user
}

/**
 * Sign in with email + password.
 * @returns {Promise<object>} public user record
 */
export async function signIn({ role, email, password, rememberMe = false }) {
  if (!email || !email.includes('@')) throw new Error('Please enter a valid email address.')
  if (!password) throw new Error('Please enter your password.')

  const data = await apiFetch('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ role, email, password }),
  })
  saveToken(data.access_token, rememberMe)
  return data.user
}

/**
 * Restore the session from the stored JWT.
 * @returns {Promise<object|null>} user or null if no valid session
 */
export async function getSession() {
  const token = loadToken()
  if (!token) return null
  try {
    return await apiFetch('/auth/me')
  } catch {
    clearToken()
    return null
  }
}

/**
 * Request a password reset email.
 * The backend should send an email; for now it returns { sent: true }.
 */
export async function requestPasswordReset({ email }) {
  if (!email || !email.includes('@')) throw new Error('Please enter a valid email address.')
  // POST to a real reset endpoint when email infrastructure is wired up.
  // For now this is a stub that resolves successfully.
  await new Promise((r) => setTimeout(r, 600))
  return { sent: true }
}

/**
 * Sign out — clears the local token and notifies the backend.
 */
export async function signOut() {
  const token = loadToken()
  if (token) {
    await apiFetch('/auth/logout', { method: 'POST' }).catch(() => {})
  }
  clearToken()
}
