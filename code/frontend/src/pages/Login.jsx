import { useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { Stethoscope, User, Eye, EyeOff, ArrowLeft, Loader2, CheckCircle2 } from 'lucide-react'
import { useAuth } from '../contexts/AuthContext.jsx'
import Logo from '../components/Logo.jsx'

const ROLES = [
  { id: 'patient', label: 'Patient', icon: User },
  { id: 'professional', label: 'Healthcare Professional', icon: Stethoscope },
]

export default function Login() {
  const { user, initializing, login, signup, requestPasswordReset } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()

  const [role, setRole] = useState('patient')
  const [mode, setMode] = useState('signin') 

  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [rememberMe, setRememberMe] = useState(true)

  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [resetSent, setResetSent] = useState(false)

  if (!initializing && user) {
    const redirectTo = location.state?.from?.pathname || (user.role === 'professional' ? '/app' : '/patient')
    return <Navigate to={redirectTo} replace />
  }

  const resetFormState = () => {
    setError('')
    setResetSent(false)
  }

  const switchRole = (nextRole) => {
    setRole(nextRole)
    resetFormState()
  }

  const switchMode = (nextMode) => {
    setMode(nextMode)
    resetFormState()
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      if (mode === 'signin') {
        const loggedIn = await login({ role, email, password, rememberMe })
        navigate(loggedIn.role === 'professional' ? '/app' : '/patient', { replace: true })
      } else if (mode === 'signup') {
        const created = await signup({ role, name, email, password })
        navigate(created.role === 'professional' ? '/app' : '/patient', { replace: true })
      } else if (mode === 'forgot') {
        await requestPasswordReset(email)
        setResetSent(true)
      }
    } catch (err) {
      setError(err.message || 'Something went wrong. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-bg flex flex-col">
      <div className="p-6 md:p-8">
        <Link to="/" className="inline-flex items-center gap-1.5 text-sm text-ink-muted hover:text-ink transition-colors">
          <ArrowLeft className="w-4 h-4" />
          Back to home
        </Link>
      </div>

      <div className="flex-1 flex items-center justify-center px-6 pb-16">
        <div className="w-full max-w-md">
          <div className="flex justify-center mb-8">
            <Logo />
          </div>

          <div className="card shadow-soft p-7 md:p-8">
            {/* Role tabs */}
            <div className="grid grid-cols-2 gap-2 bg-slate-100 rounded-control p-1 mb-6">
              {ROLES.map((r) => {
                const Icon = r.icon
                const active = role === r.id
                return (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => switchRole(r.id)}
                    className={`flex items-center justify-center gap-1.5 rounded-[6px] py-2 text-xs font-semibold transition-colors ${
                      active ? 'bg-surface text-primary shadow-sm' : 'text-ink-muted hover:text-ink-variant'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    {r.label}
                  </button>
                )
              })}
            </div>

            {mode === 'forgot' ? (
              <>
                <h1 className="text-xl font-bold text-ink mb-1">Reset your password</h1>
                <p className="text-sm text-ink-muted mb-6">
                  Enter your email and we'll send you a link to reset your password.
                </p>
              </>
            ) : (
              <>
                <h1 className="text-xl font-bold text-ink mb-1">
                  {mode === 'signin' ? 'Welcome back' : 'Create your account'}
                </h1>
                <p className="text-sm text-ink-muted mb-6">
                  {mode === 'signin'
                    ? `Sign in to your ${role === 'professional' ? 'professional' : 'patient'} account.`
                    : `Set up your ${role === 'professional' ? 'professional' : 'patient'} account to get started.`}
                </p>
              </>
            )}

            {resetSent ? (
              <div className="rounded-control bg-success-bg border border-success/20 p-4 flex items-start gap-3">
                <CheckCircle2 className="w-5 h-5 text-success-text shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-semibold text-success-text">Check your email</p>
                  <p className="text-sm text-success-text/80 mt-0.5">
                    If an account exists for {email}, a reset link is on its way.
                  </p>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                {mode === 'signup' && (
                  <Field label="Full name">
                    <input
                      className="input-field"
                      type="text"
                      placeholder="Jane Cooper"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      autoComplete="name"
                      required
                    />
                  </Field>
                )}

                <Field label="Email">
                  <input
                    className="input-field"
                    type="email"
                    placeholder="you@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    autoComplete="email"
                    required
                  />
                </Field>

                {mode !== 'forgot' && (
                  <Field label="Password">
                    <div className="relative">
                      <input
                        className="input-field pr-10"
                        type={showPassword ? 'text' : 'password'}
                        placeholder={mode === 'signup' ? 'At least 8 characters' : '••••••••'}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                        minLength={mode === 'signup' ? 8 : undefined}
                        required
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((s) => !s)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-ink-muted hover:text-ink-variant"
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                      >
                        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </Field>
                )}

                {mode === 'signin' && (
                  <div className="flex items-center justify-between text-sm">
                    <label className="flex items-center gap-2 text-ink-variant cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={rememberMe}
                        onChange={(e) => setRememberMe(e.target.checked)}
                        className="w-4 h-4 rounded accent-primary"
                      />
                      Remember me
                    </label>
                    <button
                      type="button"
                      onClick={() => switchMode('forgot')}
                      className="text-primary font-semibold hover:underline"
                    >
                      Forgot password?
                    </button>
                  </div>
                )}

                {error && (
                  <div className="rounded-control bg-danger-bg border border-danger/20 px-3.5 py-2.5 text-sm text-danger-text">
                    {error}
                  </div>
                )}

                <button type="submit" className="btn-primary w-full py-3" disabled={loading}>
                  {loading && <Loader2 className="w-4 h-4 animate-spin" />}
                  {mode === 'signin' && (loading ? 'Signing in…' : 'Sign In')}
                  {mode === 'signup' && (loading ? 'Creating account…' : 'Create Account')}
                  {mode === 'forgot' && (loading ? 'Sending link…' : 'Send reset link')}
                </button>
              </form>
            )}

            <div className="mt-6 text-center text-sm text-ink-muted">
              {mode === 'forgot' ? (
                <button onClick={() => switchMode('signin')} className="text-primary font-semibold hover:underline">
                  Back to sign in
                </button>
              ) : mode === 'signin' ? (
                <>
                  Don&apos;t have an account?{' '}
                  <button onClick={() => switchMode('signup')} className="text-primary font-semibold hover:underline">
                    Create one
                  </button>
                </>
              ) : (
                <>
                  Already have an account?{' '}
                  <button onClick={() => switchMode('signin')} className="text-primary font-semibold hover:underline">
                    Sign in
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

function Field({ label, children }) {
  return (
    <label className="block">
      <span className="block text-sm font-medium text-ink-variant mb-1.5">{label}</span>
      {children}
    </label>
  )
}
