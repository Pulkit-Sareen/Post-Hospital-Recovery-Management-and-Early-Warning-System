import { Outlet, useNavigate, Link, NavLink } from 'react-router-dom'
import { LogOut, Bell, LayoutDashboard, ClipboardEdit, History, CalendarDays } from 'lucide-react'
import { useAuth } from '../../contexts/AuthContext.jsx'
import Logo from '../../components/Logo.jsx'

const PATIENT_NAV = [
  { to: '/patient', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/patient/check-in', label: 'Check-in', icon: ClipboardEdit },
  { to: '/patient/history', label: 'History', icon: History },
  { to: '/patient/appointments', label: 'Care Team', icon: CalendarDays },
]

export default function PatientLayout() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  const handleLogout = async () => {
    await logout()
    navigate('/', { replace: true })
  }

  return (
    <div className="min-h-screen bg-bg flex flex-col">
      <header className="sticky top-0 z-20 bg-surface border-b border-border">
        <div className="max-w-2xl mx-auto px-5 h-16 flex items-center justify-between">
          <Link to="/patient">
            <Logo size="sm" />
          </Link>
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold text-ink-muted mr-1 hidden sm:inline">
              {user?.name}
            </span>
            <button
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-control border border-border text-xs font-semibold text-ink-variant hover:bg-slate-50 hover:text-danger"
              aria-label="Sign out"
            >
              <LogOut className="w-3.5 h-3.5" />
              Sign out
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="max-w-2xl mx-auto px-5 border-t border-border/60">
          <nav className="flex space-x-1 sm:space-x-4 py-2 overflow-x-auto">
            {PATIENT_NAV.map((tab) => (
              <NavLink
                key={tab.to}
                to={tab.to}
                end={tab.end}
                className={({ isActive }) =>
                  `flex items-center gap-1.5 px-3 py-1.5 rounded-control text-xs font-semibold transition-colors shrink-0 ${
                    isActive
                      ? 'bg-primary-container text-primary font-bold'
                      : 'text-ink-muted hover:text-ink hover:bg-slate-100'
                  }`
                }
              >
                <tab.icon className="w-3.5 h-3.5" />
                {tab.label}
              </NavLink>
            ))}
          </nav>
        </div>
      </header>

      <main className="max-w-2xl mx-auto w-full px-5 py-6 pb-20 flex-1">
        <Outlet />
      </main>
    </div>
  )
}
