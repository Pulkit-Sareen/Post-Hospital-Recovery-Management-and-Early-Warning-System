import { useState } from 'react'
import { Link } from 'react-router-dom'
import { AlertTriangle, Bell, Pill, ClipboardCheck } from 'lucide-react'
import { useCare } from '../../contexts/CareContext.jsx'
import { dismissAlertApi } from '../../lib/careApi.js'

const TABS = [
  { id: 'all', label: 'All' },
  { id: 'Anomaly', label: 'Anomalies' },
  { id: 'Delayed', label: 'Delayed Recovery' },
  { id: 'Rule-based', label: 'Rule-based Alerts' },
  { id: 'Adherence', label: 'Adherence' },
]

const SEVERITY_STYLE = {
  High: 'bg-danger-bg text-danger-text',
  Medium: 'bg-warning-bg text-warning-text',
  Low: 'bg-slate-100 text-ink-variant',
}

const TYPE_ICON = {
  Anomaly: AlertTriangle,
  Adherence: Pill,
  'Rule-based': ClipboardCheck,
}

export default function Alerts() {
  const { alerts, patients, refresh } = useCare()
  const [tab, setTab] = useState('all')
  const [dismissed, setDismissed] = useState([])
  const [dismissing, setDismissing] = useState(null)

  const handleDismiss = async (alertId) => {
    setDismissing(alertId)
    // Optimistic local hide
    setDismissed((d) => [...d, alertId])
    try {
      await dismissAlertApi(alertId)
      await refresh()
    } catch {
      // keep local dismiss even if API fails
    } finally {
      setDismissing(null)
    }
  }

  const visible = alerts.filter((a) => (tab === 'all' ? true : a.type === tab)).filter(
    (a) => !dismissed.includes(a.id),
  )

  const findPatient = (name) => patients.find((p) => p.name === name)

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl md:text-3xl font-bold text-ink">Alerts</h1>
        <p className="text-ink-muted mt-1">Rule-based and ML-flagged items awaiting professional review.</p>
      </div>

      <div className="flex flex-wrap gap-2">
        {TABS.map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`px-4 py-2 rounded-full text-sm font-semibold border transition-colors ${
              tab === t.id
                ? 'bg-primary text-white border-primary'
                : 'border-border text-ink-variant hover:bg-slate-50'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {visible.length === 0 ? (
        <div className="card p-12 text-center">
          <Bell className="w-8 h-8 text-ink-muted mx-auto mb-3" />
          <p className="font-semibold text-ink">No alerts in this category</p>
          <p className="text-sm text-ink-muted mt-1">You&apos;re all caught up.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {visible.map((a) => {
            const Icon = TYPE_ICON[a.type] || Bell
            const patient = findPatient(a.patient)
            return (
              <div key={a.id} className="card p-5">
                <div className="flex items-start gap-4">
                  <div className="w-10 h-10 rounded-control bg-danger-bg flex items-center justify-center shrink-0">
                    <Icon className="w-5 h-5 text-danger" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2 mb-1">
                      <p className="font-semibold text-ink">{a.title}</p>
                      <span className={`badge ${SEVERITY_STYLE[a.severity]}`}>{a.severity} Severity</span>
                    </div>
                    <p className="text-sm text-ink-muted mb-2">
                      {a.patient} · {a.recoveryType} · {a.date}
                    </p>
                    <p className="text-sm text-ink-variant leading-relaxed">{a.description}</p>
                  </div>
                </div>

                <div className="flex items-center gap-2 mt-4 ml-14">
                  {patient && (
                    <Link
                      to={`/app/patients/${patient.id}/intelligence`}
                      className="btn-secondary text-xs px-3 py-1.5"
                    >
                      Review
                    </Link>
                  )}
                  {patient && (
                    <Link to={`/app/patients/${patient.id}/intelligence`} className="btn-ghost text-xs px-3 py-1.5 border border-border">
                      View Patient
                    </Link>
                  )}
                  <button
                    onClick={() => handleDismiss(a.id)}
                    disabled={dismissing === a.id}
                    className="btn-ghost text-xs px-3 py-1.5 text-ink-muted disabled:opacity-50"
                  >
                    {dismissing === a.id ? 'Dismissing…' : 'Dismiss'}
                  </button>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
