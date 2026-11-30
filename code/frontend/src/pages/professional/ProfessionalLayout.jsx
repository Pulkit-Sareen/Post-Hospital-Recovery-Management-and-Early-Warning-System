import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import {
  LayoutGrid,
  Users,
  ClipboardList,
  Bell,
  CalendarDays,
  BarChart3,
  Settings,
  Search,
  HelpCircle,
  Plus,
  LogOut,
  HeartPulse,
} from 'lucide-react'
import { useState } from 'react'
import { useAuth } from '../../contexts/AuthContext.jsx'
import { useCare } from '../../contexts/CareContext.jsx'
import { ShieldCheck, Stethoscope } from 'lucide-react'

const NAV_ITEMS = [
  { to: '/app', label: 'Dashboard', icon: LayoutGrid, end: true },
  { to: '/app/patients', label: 'Patients', icon: Users },
  { to: '/app/plans/new', label: 'Plans', icon: ClipboardList },
  { to: '/app/alerts', label: 'Alerts', icon: Bell },
  { to: '/app/appointments', label: 'Appointments', icon: CalendarDays },
  { to: '/app/analytics', label: 'Analytics', icon: BarChart3 },
]

export default function ProfessionalLayout() {
  const { user, logout } = useAuth()
  const { isAdmin, doctorField, adminFilter, setAdminFilter, patients } = useCare()
  const navigate = useNavigate()
  const [menuOpen, setMenuOpen] = useState(false)

  const handleLogout = async () => {
    await logout()
    navigate('/', { replace: true })
  }

  return (
    <div className="min-h-screen bg-bg flex">
      {/* Sidebar */}
      <aside className="hidden md:flex w-64 shrink-0 flex-col border-r border-border bg-surface px-4 py-6">
        <div className="flex items-center gap-2.5 px-2 mb-1">
          <div className="w-9 h-9 rounded-control bg-primary flex items-center justify-center shrink-0">
            <HeartPulse className="w-5 h-5 text-white" strokeWidth={2.25} />
          </div>
          <div className="leading-tight">
            <div className="text-lg font-bold text-ink tracking-tight">RecoverCare</div>
            <div className="text-[11px] text-ink-muted font-semibold uppercase tracking-wide">
              Professional Portal
            </div>
          </div>
        </div>

        {/* Scope / Role Pill in Sidebar */}
        <div className="px-2 mt-2">
          {isAdmin ? (
            <div className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-control bg-purple-50 border border-purple-200 text-purple-700 text-xs font-semibold">
              <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
              <span>Admin Access · All Patients</span>
            </div>
          ) : doctorField ? (
            <div className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-control bg-teal-50 border border-teal-200 text-teal-800 text-xs font-semibold">
              <Stethoscope className="w-3.5 h-3.5 shrink-0" />
              <span>Field: {doctorField} ({patients.length})</span>
            </div>
          ) : null}
        </div>

        <nav className="mt-8 flex-1 space-y-1">
          {NAV_ITEMS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2.5 rounded-control text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-primary-container text-primary'
                    : 'text-ink-variant hover:bg-slate-100 hover:text-ink'
                }`
              }
            >
              <item.icon className="w-[18px] h-[18px]" strokeWidth={2} />
              {item.label}
            </NavLink>
          ))}
          {isAdmin && (
            <NavLink
              to="/app/doctors"
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2.5 rounded-control text-sm font-medium transition-colors ${
                  isActive ? 'bg-primary-container text-primary' : 'text-ink-variant hover:bg-slate-100 hover:text-ink'
                }`
              }
            >
              <Stethoscope className="w-[18px] h-[18px]" strokeWidth={2} />
              Doctors
            </NavLink>
          )}
        </nav>

        <div className="pt-4 border-t border-border space-y-1">
          <NavLink
            to="/app/settings"
            className={({ isActive }) =>
              `w-full flex items-center gap-3 px-3 py-2.5 rounded-control text-sm font-medium transition-colors ${
                isActive
                  ? 'bg-primary-container text-primary font-semibold'
                  : 'text-ink-variant hover:bg-slate-100 hover:text-ink'
              }`
            }
          >
            <Settings className="w-[18px] h-[18px]" strokeWidth={2} />
            Practice Settings
          </NavLink>
        </div>
      </aside>

      {/* Main column */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top bar */}
        <header className="h-16 shrink-0 border-b border-border bg-surface flex items-center gap-4 px-5 md:px-8">
          <div className="flex-1 max-w-md relative">
            <Search className="w-4 h-4 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              className="input-field pl-9 py-2"
              placeholder="Patients, plans…"
              type="search"
            />
          </div>

          {isAdmin && (
            <div className="hidden lg:flex items-center gap-2">
              <span className="text-xs font-semibold text-ink-muted">Scope:</span>
              <select
                value={adminFilter}
                onChange={(e) => setAdminFilter(e.target.value)}
                className="input-field text-xs py-1.5 px-2.5 w-48 font-medium bg-surface"
              >
                <option value="all">All Specialties (Admin)</option>
                <option value="Appendectomy">Appendectomy</option>
                <option value="C-Section">C-Section</option>
                <option value="CABG">CABG</option>
                <option value="Knee Replacement">Knee Replacement</option>
              </select>
            </div>
          )}

          <div className="ml-auto flex items-center gap-2">
            <button className="w-9 h-9 rounded-control border border-border flex items-center justify-center text-ink-variant hover:bg-slate-50" aria-label="Notifications">
              <Bell className="w-4 h-4" />
            </button>
            <button className="w-9 h-9 rounded-control border border-border flex items-center justify-center text-ink-variant hover:bg-slate-50" aria-label="Help">
              <HelpCircle className="w-4 h-4" />
            </button>
            <div className="w-px h-6 bg-border mx-1" />
            <button
              onClick={() => navigate('/app/plans/new')}
              className="btn-primary hidden sm:inline-flex"
            >
              <Plus className="w-4 h-4" />
              Add Patient
            </button>

            <div className="relative">
              <button
                onClick={() => setMenuOpen((o) => !o)}
                className="w-9 h-9 rounded-full bg-primary-container text-primary font-semibold text-sm flex items-center justify-center"
              >
                {(user?.name || 'D')
                  .split(' ')
                  .map((p) => p[0])
                  .slice(0, 2)
                  .join('')}
              </button>
              {menuOpen && (
                <div className="absolute right-0 mt-2 w-56 card shadow-modal p-1.5 z-30">
                  <div className="px-2.5 py-2 border-b border-border mb-1">
                    <p className="text-sm font-semibold text-ink truncate">{user?.name}</p>
                    <p className="text-xs text-ink-muted truncate">{user?.title || 'Healthcare Professional'}</p>
                    {isAdmin ? (
                      <span className="inline-block mt-1 text-[10px] font-bold text-purple-700 bg-purple-100 px-1.5 py-0.5 rounded">
                        Full Admin Access
                      </span>
                    ) : doctorField ? (
                      <span className="inline-block mt-1 text-[10px] font-bold text-teal-800 bg-teal-100 px-1.5 py-0.5 rounded">
                        Specialty: {doctorField}
                      </span>
                    ) : null}
                  </div>
                  <button
                    onClick={handleLogout}
                    className="w-full flex items-center gap-2 px-2.5 py-2 rounded-control text-sm text-danger-text hover:bg-danger-bg"
                  >
                    <LogOut className="w-4 h-4" />
                    Sign out
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        <main className="flex-1 p-5 md:p-8 overflow-y-auto">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
