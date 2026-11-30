import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext.jsx'
import { HeartPulse } from 'lucide-react'

export function FullScreenLoader() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center gap-3 bg-bg">
      <div className="w-10 h-10 rounded-control bg-primary flex items-center justify-center animate-pulse">
        <HeartPulse className="w-5 h-5 text-white" />
      </div>
      <p className="text-sm text-ink-muted">Loading RecoverCare…</p>
    </div>
  )
}

export default function ProtectedRoute({ role, children }) {
  const { user, initializing } = useAuth()
  const location = useLocation()

  if (initializing) return <FullScreenLoader />

  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />
  }

  if (role && user.role !== role) {
    return <Navigate to={user.role === 'professional' ? '/app' : '/patient'} replace />
  }

  return children
}
