import { Link } from 'react-router-dom'
import { Users, CheckCircle2, AlertTriangle, AlertCircle, ArrowRight } from 'lucide-react'
import { useAuth } from '../../contexts/AuthContext.jsx'
import { useCare } from '../../contexts/CareContext.jsx'
import StatusBadge from '../../components/StatusBadge.jsx'

const SUMMARY_CARDS = [
  { key: 'totalPatients', label: 'Total Patients', icon: Users, tone: 'text-ink-muted bg-slate-100' },
  { key: 'onTrack', label: 'On Track', icon: CheckCircle2, tone: 'text-success bg-success-bg' },
  { key: 'needsAttention', label: 'Needs Attention', icon: AlertTriangle, tone: 'text-warning bg-warning-bg' },
  { key: 'activeAnomalies', label: 'Active Anomalies', icon: AlertCircle, tone: 'text-danger bg-danger-bg' },
]

export default function Dashboard() {
  const { user } = useAuth()
  const { patients } = useCare()
  const dashboardSummary = {
    totalPatients: patients.length,
    onTrack: patients.filter((p) => p.status === 'on-track').length,
    needsAttention: patients.filter((p) => p.status !== 'on-track').length,
    activeAnomalies: patients.filter((p) => p.status === 'concerning').length,
  }
  const firstName = user?.name?.split(' ')[0] || ''

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl md:text-3xl font-bold text-ink">
          Good morning, {user?.name || 'Doctor'}
        </h1>
        <p className="text-ink-muted mt-1">Here&apos;s an overview of your patients&apos; recovery progress.</p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {SUMMARY_CARDS.map((card) => (
          <div key={card.key} className="card p-5">
            <div className="flex items-center justify-between mb-3">
              <p className="text-sm font-medium text-ink-variant">{card.label}</p>
              <div className={`w-8 h-8 rounded-full flex items-center justify-center ${card.tone}`}>
                <card.icon className="w-4 h-4" strokeWidth={2.25} />
              </div>
            </div>
            <p className="text-3xl font-bold text-ink">{dashboardSummary[card.key]}</p>
          </div>
        ))}
      </div>

      <div className="card">
        <div className="flex items-center justify-between px-5 md:px-6 py-4 border-b border-border">
          <h2 className="font-semibold text-ink">Patient Recovery Overview</h2>
          <Link to="/app/patients" className="text-sm font-semibold text-primary flex items-center gap-1 hover:underline">
            View All
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm min-w-[900px]">
            <thead>
              <tr className="label-caps text-left border-b border-border">
                <th className="px-6 py-3 font-semibold">Patient</th>
                <th className="px-4 py-3 font-semibold">Recovery Type</th>
                <th className="px-4 py-3 font-semibold">Day</th>
                <th className="px-4 py-3 font-semibold">Status</th>
                <th className="px-4 py-3 font-semibold">Score</th>
                <th className="px-4 py-3 font-semibold">Last Check-in</th>
                <th className="px-4 py-3 font-semibold">ML Insight</th>
                <th className="px-6 py-3 font-semibold text-right">Action</th>
              </tr>
            </thead>
            <tbody>
              {patients.map((p) => (
                <tr key={p.id} className="border-b border-border last:border-0 hover:bg-slate-50/60">
                  <td className="px-6 py-4 font-semibold text-ink">{p.name}</td>
                  <td className="px-4 py-4 text-ink-variant">{p.recoveryType}</td>
                  <td className="px-4 py-4 text-ink-variant">
                    Day {p.day}/{p.duration}
                  </td>
                  <td className="px-4 py-4">
                    <StatusBadge status={p.status} />
                  </td>
                  <td className="px-4 py-4 font-semibold" style={{ color: scoreColor(p.score) }}>
                    {p.score}%
                  </td>
                  <td className="px-4 py-4 text-ink-variant">{p.lastCheckIn}</td>
                  <td className="px-4 py-4 text-ink-variant">{p.mlInsight}</td>
                  <td className="px-6 py-4 text-right">
                    <Link
                      to={`/app/patients/${p.id}/intelligence`}
                      className={
                        p.status === 'concerning'
                          ? 'inline-flex items-center px-3 py-1.5 rounded-control text-xs font-semibold bg-danger text-white hover:bg-danger/90'
                          : p.status === 'delayed'
                          ? 'inline-flex items-center px-3 py-1.5 rounded-control text-xs font-semibold border border-border text-ink-variant hover:bg-slate-50'
                          : 'inline-flex items-center px-3 py-1.5 rounded-control text-xs font-semibold border border-primary text-primary hover:bg-primary-container'
                      }
                    >
                      {p.action}
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}

function scoreColor(score) {
  if (score >= 75) return '#15803D'
  if (score >= 55) return '#B45309'
  return '#B91C1C'
}
