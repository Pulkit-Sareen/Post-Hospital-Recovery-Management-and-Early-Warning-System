import { useState } from 'react'
import { useParams, Link, Navigate } from 'react-router-dom'
import { ArrowLeft, TrendingUp, AlertTriangle, CheckCircle2, HeartPulse, Footprints, Dumbbell, Pill, MapPin, Phone, Droplets, FileText } from 'lucide-react'
import { useCare } from '../../contexts/CareContext.jsx'
import StatusBadge from '../../components/StatusBadge.jsx'
import { addCareTeamNote, updatePatientMedications } from '../../lib/careApi.js'

// ---------------------------------------------------------------------------
// Helpers — derive anomaly signals from real ML prediction data
// ---------------------------------------------------------------------------

const METRIC_META = {
  pain: { icon: HeartPulse, label: 'Pain Level', higherIsBad: true },
  mobility: { icon: Footprints, label: 'Mobility', higherIsBad: false },
  exercise_adherence: { icon: Dumbbell, label: 'Exercise Adherence', higherIsBad: false },
  medication_adherence: { icon: Pill, label: 'Medication Adherence', higherIsBad: false },
}

/** Build anomaly signal rows from real metric_deltas stored in latest_prediction. */
function deriveAnomalySignals(patient) {
  const prediction = patient?.latest_prediction
  if (!prediction?.metric_deltas) return []

  const { metric_deltas, current_metrics } = prediction
  const signals = []

  for (const [metric, meta] of Object.entries(METRIC_META)) {
    const delta = metric_deltas[metric]
    if (delta === undefined) continue
    const current = current_metrics?.[metric] ?? 0
    const previous = current - delta

    // Flag as anomalous when change is meaningful (>= 10 units or >= 1.5 on 0-10 scale)
    const threshold = metric === 'pain' ? 1.5 : 10
    const isWorsening = meta.higherIsBad ? delta > threshold : delta < -threshold

    if (isWorsening) {
      signals.push({
        icon: meta.icon,
        label: meta.label,
        from: `${Math.round(previous)}`,
        to: `${Math.round(current)}`,
        direction: delta > 0 ? 'up' : 'down',
      })
    }
  }
  return signals
}

// ---------------------------------------------------------------------------
// Trajectory display config — derived from real status/confidence
// ---------------------------------------------------------------------------

const TRAJECTORY_CONFIG = {
  'on-track': { label: 'ON TRACK', color: 'text-primary', barColor: 'bg-primary' },
  delayed: { label: 'DELAYED', color: 'text-warning', barColor: 'bg-warning' },
  concerning: { label: 'POTENTIALLY CONCERNING', color: 'text-danger', barColor: 'bg-danger' },
}

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export default function RecoveryIntelligence() {
  const { patientId } = useParams()
  const { patients, refresh } = useCare()
  const patient = patients.find((p) => p.id === patientId)

  if (!patient) return <Navigate to="/app/patients" replace />

  const trajectoryConfig = TRAJECTORY_CONFIG[patient.status] || TRAJECTORY_CONFIG['on-track']

  // Real confidence from latest_prediction; fall back to score if not yet available
  const confidence = patient.latest_prediction
    ? Math.round(patient.latest_prediction.confidence * 100)
    : patient.score ?? 0

  const anomalySignals = deriveAnomalySignals(patient)
  const hasAnomaly = anomalySignals.length > 0

  const hasPrediction = !!patient.latest_prediction
  const submittedAt = patient.latest_prediction?.submitted_at
  const lastUpdated = submittedAt
    ? new Date(submittedAt).toLocaleString()
    : 'No check-in yet'

  return (
    <div className="max-w-5xl mx-auto">
      <Link
        to={`/app/patients`}
        className="inline-flex items-center gap-1.5 text-sm text-ink-muted hover:text-ink mb-4"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to Patients
      </Link>

      <div className="mb-6">
        <h1 className="text-2xl md:text-3xl font-bold text-ink">Recovery Intelligence — {patient.name}</h1>
        <p className="text-ink-muted mt-1">
          {patient.recoveryType} · Post-Op Day {patient.day} · Last updated: {lastUpdated}
        </p>
      </div>

      <div className="grid md:grid-cols-2 gap-5 mb-5">
        <div className="card p-5">
          <h2 className="font-bold text-ink text-base mb-3">Patient Details</h2>
          <div className="grid sm:grid-cols-2 gap-3 text-sm">
            <Detail icon={Phone} label="Phone" value={patient.phone || 'Not recorded'} />
            <Detail icon={Droplets} label="Blood group" value={patient.blood_group || 'Not recorded'} />
            <Detail icon={MapPin} label="Address" value={patient.address || 'Not recorded'} />
            <Detail icon={FileText} label="Allergies" value={patient.allergies || 'No known allergies recorded'} />
          </div>
          <MedicationManager patient={patient} onSaved={refresh} />
        </div>

        <CareTeamConversation patient={patient} onSaved={refresh} />
      </div>

      {!hasPrediction && (
        <div className="card p-6 mb-5 bg-slate-50 border border-border text-center">
          <p className="text-ink-muted text-sm">
            No check-in data yet. Recovery Intelligence will populate after the patient submits their first daily check-in.
          </p>
        </div>
      )}

      <div className="grid lg:grid-cols-2 gap-5">
        {/* Trajectory card */}
        <div className="card p-6">
          <div className="flex items-start justify-between mb-6">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-control bg-primary-container flex items-center justify-center shrink-0">
                <TrendingUp className="w-5 h-5 text-primary" />
              </div>
              <div>
                <h2 className="font-bold text-ink text-lg leading-tight">Recovery Trajectory Classification</h2>
                <p className="text-xs text-ink-muted mt-0.5">ML model analysis based on daily check-ins</p>
              </div>
            </div>
            {hasPrediction && (
              <span className="text-xs font-semibold text-primary bg-primary-container rounded-control px-3 py-1.5 whitespace-nowrap">
                Confidence: {confidence}%
              </span>
            )}
          </div>

          <div className="flex items-center gap-2 mb-4">
            {patient.status === 'on-track' ? (
              <CheckCircle2 className={`w-8 h-8 ${trajectoryConfig.color}`} />
            ) : (
              <AlertTriangle className={`w-8 h-8 ${trajectoryConfig.color}`} />
            )}
            <span className={`text-3xl font-extrabold ${trajectoryConfig.color}`}>{trajectoryConfig.label}</span>
          </div>

          <p className="text-sm text-ink-variant leading-relaxed mb-6">
            {hasPrediction
              ? patient.status === 'on-track'
                ? 'Recent recovery measurements indicate a trajectory consistent with expected improvement for this recovery plan.'
                : 'Recent recovery measurements indicate a trajectory that differs from the expected pattern for this recovery plan. This is a decision-support signal, not a diagnosis.'
              : 'Awaiting first patient check-in to generate trajectory classification.'}
          </p>

          {hasPrediction && patient.history?.length > 0 && (
            <div className="pt-4 border-t border-border">
              <p className="label-caps mb-2.5">Last {patient.history.length} Days Classification</p>
              <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                <div className={`h-full ${trajectoryConfig.barColor} rounded-full`} style={{ width: `${confidence}%` }} />
              </div>
              <div className="flex justify-between text-xs text-ink-muted mt-2">
                <span>Day 1</span>
                <span>Day {Math.ceil(patient.history.length / 2)}</span>
                <span>Day {patient.history.length}</span>
              </div>
            </div>
          )}
        </div>

        {/* Anomaly card */}
        <div className={`card p-6 ${hasAnomaly ? 'border-danger/40 border-2' : ''}`}>
          <div className="flex items-center gap-3 mb-5">
            <AlertTriangle className={`w-5 h-5 ${hasAnomaly ? 'text-danger' : 'text-ink-muted'}`} />
            <h2 className="font-bold text-ink text-lg">Anomaly Detection</h2>
          </div>

          {!hasPrediction ? (
            <div className="bg-slate-50 rounded-md p-5 flex items-start gap-3">
              <p className="text-sm text-ink-muted">Anomaly detection requires at least one check-in.</p>
            </div>
          ) : hasAnomaly ? (
            <>
              <div className="bg-danger-bg rounded-md p-4 mb-5">
                <p className="font-semibold text-danger-text text-sm">
                  Unusual recovery pattern detected — professional review recommended
                </p>
                <p className="text-sm text-danger-text/80 mt-1.5">
                  Significant deviation from recent recovery pattern across {anomalySignals.length} tracked variable{anomalySignals.length !== 1 ? 's' : ''}.
                </p>
              </div>

              <div className="space-y-3.5 mb-6">
                {anomalySignals.map((s) => (
                  <div key={s.label} className="flex items-center justify-between">
                    <span className="flex items-center gap-2 text-sm text-ink-variant">
                      <s.icon className="w-4 h-4 text-ink-muted" />
                      {s.label}
                    </span>
                    <span className="text-sm font-semibold text-ink">
                      {s.from} <span className="text-ink-muted mx-1">→</span>
                      <span className="text-danger-text">
                        {s.to} {s.direction === 'up' ? '↑' : '↓'}
                      </span>
                    </span>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <div className="bg-success-bg rounded-md p-5 flex items-start gap-3">
              <CheckCircle2 className="w-5 h-5 text-success-text shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold text-success-text text-sm">No anomaly detected</p>
                <p className="text-sm text-success-text/80 mt-1">
                  Recent check-in data is consistent with this patient&apos;s established recovery pattern.
                </p>
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="mt-5 card p-5 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <StatusBadge status={patient.status} />
          <span className="text-sm text-ink-muted">
            Recovery Score: <span className="font-semibold text-ink">{patient.score}%</span>
          </span>
        </div>
        <p className="text-xs text-ink-muted max-w-md text-right">
          ML outputs are decision-support indicators only. The healthcare professional makes the final clinical judgment.
        </p>
      </div>
    </div>
  )
}

function Detail({ icon: Icon, label, value }) {
  return (
    <div className="flex items-start gap-2">
      <Icon className="w-4 h-4 text-primary shrink-0 mt-0.5" />
      <div><p className="text-xs text-ink-muted">{label}</p><p className="text-sm font-medium text-ink break-words">{value}</p></div>
    </div>
  )
}

function MedicationManager({ patient, onSaved }) {
  const [medications, setMedications] = useState(() => patient.medications?.map((medication) => ({ ...medication })) || [])
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const update = (index, key, value) => setMedications((current) => current.map((medication, i) => i === index ? { ...medication, [key]: value } : medication))
  const save = async () => {
    setSaving(true)
    setError('')
    try {
      await updatePatientMedications(patient.id, medications)
      await onSaved()
    } catch (requestError) {
      setError(requestError.message || 'Unable to save medications.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="mt-4 pt-3 border-t border-border">
      <p className="label-caps mb-2">Current medications</p>
      <div className="space-y-2">
        {medications.map((medication, index) => (
          <div key={`${medication.name}-${index}`} className="flex flex-wrap gap-2">
            <input className="input-field flex-1 min-w-36 py-2 text-sm" aria-label="Medication name" value={medication.name} onChange={(event) => update(index, 'name', event.target.value)} />
            <input className="input-field w-28 py-2 text-sm" aria-label="Medication time" placeholder="Time" value={medication.time || ''} onChange={(event) => update(index, 'time', event.target.value)} />
            <button type="button" className="text-xs font-semibold text-danger px-1" onClick={() => setMedications((current) => current.filter((_, i) => i !== index))}>Remove</button>
          </div>
        ))}
      </div>
      <button type="button" className="text-xs font-semibold text-primary mt-3" onClick={() => setMedications((current) => [...current, { name: '', time: '', status: 'Pending' }])}>+ Add medication</button>
      <button type="button" className="btn-primary text-xs py-2 px-3 mt-3 ml-3 disabled:opacity-50" disabled={saving} onClick={save}>{saving ? 'Saving…' : 'Save medications'}</button>
      {error && <p className="text-xs text-danger mt-2">{error}</p>}
    </div>
  )
}

function CareTeamConversation({ patient, onSaved }) {
  const [message, setMessage] = useState('')
  const [sending, setSending] = useState(false)
  const [error, setError] = useState('')
  const send = async () => {
    if (!message.trim()) return
    setSending(true)
    setError('')
    try {
      await addCareTeamNote(patient.id, message.trim())
      setMessage('')
      await onSaved()
    } catch (requestError) {
      setError(requestError.message || 'Unable to send reply.')
    } finally {
      setSending(false)
    }
  }
  return (
    <div className="card p-5">
      <h2 className="font-bold text-ink text-base mb-3 flex items-center gap-2"><FileText className="w-4 h-4 text-primary" /> Patient Messages</h2>
      <div className="space-y-3 max-h-52 overflow-y-auto pr-1">
        {patient.care_team_notes?.length ? [...patient.care_team_notes].reverse().map((note) => (
          <div key={note.id} className={`rounded-md border p-3 ${note.sender === 'Care team' ? 'bg-primary-container/50 border-primary/20' : 'bg-slate-50 border-border'}`}>
            <p className="text-xs font-semibold text-ink">{note.sender_name || note.sender || 'Patient'}</p>
            <p className="text-sm text-ink mt-1 whitespace-pre-wrap">{note.message}</p>
            <p className="text-xs text-ink-muted mt-2">{new Date(note.created_at).toLocaleString()}</p>
          </div>
        )) : <p className="text-sm text-ink-muted">No patient messages yet.</p>}
      </div>
      <textarea className="input-field min-h-20 resize-y mt-4 text-sm" placeholder="Reply to the patient…" value={message} onChange={(event) => setMessage(event.target.value)} maxLength={2000} />
      {error && <p className="text-xs text-danger mt-2">{error}</p>}
      <button type="button" className="btn-primary text-xs py-2 px-3 mt-3 disabled:opacity-50" disabled={!message.trim() || sending} onClick={send}>{sending ? 'Sending…' : 'Send reply'}</button>
    </div>
  )
}
