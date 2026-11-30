import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Calendar,
  CheckCircle2,
  Clock,
  TrendingUp,
  HeartPulse,
  Footprints,
  FileText,
  AlertTriangle,
  ChevronLeft,
  ArrowRight,
  ClipboardEdit,
  Activity,
} from 'lucide-react'
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts'
import { useAuth } from '../../contexts/AuthContext.jsx'
import { useCare } from '../../contexts/CareContext.jsx'

export default function History() {
  const { user } = useAuth()
  const { patients } = useCare()

  const patient = useMemo(() => {
    return patients.find((p) => p.id === user?.id || p.email === user?.email) || patients[0]
  }, [patients, user])

  const [metricTab, setMetricTab] = useState('score') // 'score' | 'pain' | 'mobility'

  if (!patient) {
    return <p className="text-ink-muted">Loading your recovery history…</p>
  }

  const historyList = patient.history || []
  const reversedHistory = [...historyList].reverse()

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <Link
            to="/patient"
            className="inline-flex items-center gap-1.5 text-xs text-ink-muted hover:text-ink mb-1.5"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
            Back to Dashboard
          </Link>
          <h1 className="text-2xl font-bold text-ink">Recovery History & Logs</h1>
          <p className="text-xs text-ink-muted mt-0.5">
            {patient.name} · {patient.recoveryType} (Day {patient.day} of {patient.duration})
          </p>
        </div>

        <Link to="/patient/check-in" className="btn-primary text-xs px-3.5 py-2">
          <ClipboardEdit className="w-3.5 h-3.5" />
          Today&apos;s Check-in
        </Link>
      </div>

      {/* Progress Chart */}
      <div className="card p-5">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4">
          <h2 className="text-sm font-bold text-ink flex items-center gap-1.5">
            <Activity className="w-4 h-4 text-primary" />
            Longitudinal Recovery Metric
          </h2>

          <div className="flex bg-slate-100 rounded-control p-1 gap-1 text-xs font-semibold">
            <button
              onClick={() => setMetricTab('score')}
              className={`px-3 py-1.5 rounded-[5px] transition-colors ${
                metricTab === 'score'
                  ? 'bg-surface text-primary shadow-xs'
                  : 'text-ink-muted hover:text-ink'
              }`}
            >
              Recovery Score
            </button>
            <button
              onClick={() => setMetricTab('pain')}
              className={`px-3 py-1.5 rounded-[5px] transition-colors ${
                metricTab === 'pain'
                  ? 'bg-surface text-primary shadow-xs'
                  : 'text-ink-muted hover:text-ink'
              }`}
            >
              Pain Level
            </button>
            <button
              onClick={() => setMetricTab('mobility')}
              className={`px-3 py-1.5 rounded-[5px] transition-colors ${
                metricTab === 'mobility'
                  ? 'bg-surface text-primary shadow-xs'
                  : 'text-ink-muted hover:text-ink'
              }`}
            >
              Mobility
            </button>
          </div>
        </div>

        <div className="h-52">
          {historyList.length === 0 ? (
            <div className="h-full flex items-center justify-center text-xs text-ink-muted">
              No historical check-in points recorded yet.
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={historyList} margin={{ top: 5, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis dataKey="day" tick={{ fontSize: 10, fill: '#64748B' }} axisLine={false} tickLine={false} />
                <YAxis
                  domain={metricTab === 'pain' ? [0, 10] : [0, 100]}
                  tick={{ fontSize: 10, fill: '#64748B' }}
                  axisLine={false}
                  tickLine={false}
                  width={30}
                />
                <Tooltip
                  contentStyle={{ borderRadius: 8, border: '1px solid #E2E8F0', fontSize: 12 }}
                  labelStyle={{ fontWeight: 600 }}
                />
                <Line
                  type="monotone"
                  dataKey={metricTab}
                  stroke={metricTab === 'pain' ? '#EF4444' : '#0D9488'}
                  strokeWidth={2.5}
                  dot={{ r: 3, fill: metricTab === 'pain' ? '#EF4444' : '#0D9488' }}
                  name={
                    metricTab === 'score'
                      ? 'Recovery Score (%)'
                      : metricTab === 'pain'
                      ? 'Pain Level (0–10)'
                      : 'Mobility (%)'
                  }
                />
              </LineChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>

      {/* Check-In Entries List */}
      <div>
        <h2 className="text-sm font-bold text-ink mb-3 flex items-center gap-2">
          <Calendar className="w-4 h-4 text-primary" />
          Recorded Daily Check-In Logs
        </h2>

        {reversedHistory.length === 0 ? (
          <div className="card p-8 text-center">
            <p className="text-sm font-semibold text-ink">No check-in entries yet</p>
            <p className="text-xs text-ink-muted mt-1 mb-4">
              Submit your first check-in to start tracking your daily progress curve.
            </p>
            <Link to="/patient/check-in" className="btn-primary inline-flex text-xs">
              Complete Check-in
            </Link>
          </div>
        ) : (
          <div className="space-y-3">
            {reversedHistory.map((item, idx) => (
              <div key={idx} className="card p-4 hover:shadow-soft transition-shadow">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-primary" />
                    <span className="text-sm font-bold text-ink">{item.day}</span>
                    <span className="text-xs text-ink-muted">· Check-in recorded</span>
                  </div>
                  <span className="badge bg-primary-container text-primary text-xs font-semibold">
                    {item.score}% Score
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2 mt-3 pt-3 border-t border-border text-xs">
                  <div className="flex items-center gap-2 text-ink-variant">
                    <HeartPulse className="w-3.5 h-3.5 text-rose-500" />
                    <span>Pain: <strong className="text-ink">{item.pain}/10</strong></span>
                  </div>
                  <div className="flex items-center gap-2 text-ink-variant">
                    <Footprints className="w-3.5 h-3.5 text-primary" />
                    <span>Mobility: <strong className="text-ink">{item.mobility}%</strong></span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
