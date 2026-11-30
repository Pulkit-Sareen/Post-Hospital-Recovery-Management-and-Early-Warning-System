import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  CalendarDays,
  Clock,
  User,
  Phone,
  Building2,
  AlertCircle,
  FileText,
  ChevronLeft,
  CheckCircle2,
  Calendar,
  ShieldCheck,
} from 'lucide-react'
import { useAuth } from '../../contexts/AuthContext.jsx'
import { useCare } from '../../contexts/CareContext.jsx'
import { addCareTeamNote } from '../../lib/careApi.js'

export default function PatientAppointments() {
  const { user } = useAuth()
  const { patients, settings, refresh } = useCare()
  const [message, setMessage] = useState('')
  const [sending, setSending] = useState(false)
  const [sendError, setSendError] = useState('')
  const [sent, setSent] = useState(false)

  const patient = useMemo(() => {
    return patients.find((p) => p.id === user?.id || p.email === user?.email) || patients[0]
  }, [patients, user])

  if (!patient) {
    return <p className="text-ink-muted">Loading your care team details…</p>
  }

  const appt = patient.nextAppointment || {}
  const clinicPhone = settings?.emergency_phone || '+1 (800) 555-CARE'
  const clinicName = settings?.clinic_name || 'RecoverCare Surgical Recovery Center'

  const sendNote = async () => {
    if (!message.trim()) return
    setSending(true)
    setSendError('')
    try {
      await addCareTeamNote(patient.id, message.trim())
      setMessage('')
      setSent(true)
      await refresh()
    } catch (error) {
      setSendError(error.message || 'Your note could not be sent. Please try again.')
    } finally {
      setSending(false)
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <Link
          to="/patient"
          className="inline-flex items-center gap-1.5 text-xs text-ink-muted hover:text-ink mb-1.5"
        >
          <ChevronLeft className="w-3.5 h-3.5" />
          Back to Dashboard
        </Link>
        <h1 className="text-2xl font-bold text-ink">Care Team & Appointments</h1>
        <p className="text-xs text-ink-muted mt-0.5">
          Your scheduled post-operative reviews, attending surgical team, and recovery guidelines.
        </p>
      </div>

      {/* Upcoming Appointment Card */}
      <div className="card p-5 border-l-4 border-l-primary">
        <div className="flex items-center gap-2 mb-3">
          <CalendarDays className="w-5 h-5 text-primary" />
          <h2 className="font-bold text-ink text-base">Next Scheduled Visit</h2>
        </div>

        {appt.date ? (
          <div className="space-y-3">
            <div className="bg-slate-50 border border-border rounded-md p-4 space-y-2">
              <div className="flex items-center gap-2 text-base font-bold text-ink">
                <Calendar className="w-4 h-4 text-primary" />
                <span>{appt.date}</span>
                <span className="text-ink-muted font-normal text-sm">at</span>
                <Clock className="w-4 h-4 text-primary" />
                <span>{appt.time || '10:00 AM'}</span>
              </div>
              <p className="text-sm font-semibold text-ink-variant">
                Purpose: <span className="text-ink">{appt.purpose}</span>
              </p>
              <p className="text-xs text-ink-muted flex items-center gap-1.5">
                <User className="w-3.5 h-3.5" />
                Attending Clinician: {appt.professional || 'Assigned Surgeon'}
              </p>
            </div>

            <div className="flex items-start gap-2.5 text-xs text-ink-muted bg-primary-container/40 p-3 rounded-md">
              <CheckCircle2 className="w-4 h-4 text-primary shrink-0 mt-0.5" />
              <span>
                Please complete your daily check-in on the morning of your appointment so your surgeon can inspect your latest recovery scores and photos.
              </span>
            </div>
          </div>
        ) : (
          <p className="text-sm text-ink-muted">No upcoming consultation scheduled at this time.</p>
        )}
      </div>

      {/* Attending Surgical Provider */}
      <div className="card p-5">
        <h2 className="font-bold text-ink text-base mb-3 flex items-center gap-2">
          <Building2 className="w-4 h-4 text-primary" />
          Clinical Practice & Hospital
        </h2>

        <div className="space-y-3 text-sm">
          <div>
            <p className="font-semibold text-ink">{clinicName}</p>
            <p className="text-xs text-ink-muted">Post-Operative Recovery & Monitoring Clinic</p>
          </div>

          <div className="pt-3 border-t border-border flex items-center justify-between">
            <div>
              <p className="text-xs text-ink-muted">Procedure Managed</p>
              <p className="font-semibold text-ink">{patient.recoveryType}</p>
            </div>
            <div>
              <p className="text-xs text-ink-muted">Current Recovery Window</p>
              <p className="font-semibold text-ink">Day {patient.day} of {patient.duration}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Persistent non-urgent care team messaging */}
      <div className="card p-5">
        <h2 className="font-bold text-ink text-base mb-1 flex items-center gap-2">
          <FileText className="w-4 h-4 text-primary" />
          Send a Note to Your Care Team
        </h2>
        <p className="text-xs text-ink-muted mb-3">
          Use this anytime for non-urgent questions or updates. Your care team can reply here in your recovery profile.
        </p>
        <textarea
          className="input-field min-h-[110px] resize-y"
          placeholder="For example: I have a question about my medication schedule."
          value={message}
          onChange={(event) => {
            setMessage(event.target.value)
            setSent(false)
          }}
          maxLength={2000}
        />
        {sendError && <p className="text-xs text-danger mt-2">{sendError}</p>}
        {sent && <p className="text-xs text-success-text mt-2">Your note was sent to the care team.</p>}
        <button onClick={sendNote} disabled={!message.trim() || sending} className="btn-primary mt-3 disabled:opacity-50">
          {sending ? 'Sending…' : 'Send note'}
        </button>
        {patient.care_team_notes?.length > 0 && (
          <div className="mt-5 pt-4 border-t border-border space-y-3">
            <p className="label-caps">Conversation</p>
            {[...patient.care_team_notes].reverse().map((note) => {
              const fromTeam = note.sender === 'Care team'
              return (
                <div key={note.id} className={`rounded-md p-3 text-sm ${fromTeam ? 'bg-primary-container/50 border border-primary/20' : 'bg-slate-50 border border-border'}`}>
                  <p className="font-semibold text-ink">{note.sender_name || note.sender || 'Patient'}</p>
                  <p className="text-ink-variant mt-1 whitespace-pre-wrap">{note.message}</p>
                  <p className="text-xs text-ink-muted mt-2">{new Date(note.created_at).toLocaleString()}</p>
                </div>
              )
            })}
          </div>
        )}
      </div>

      {/* Emergency Assistance Notice */}
      <div className="card p-5 bg-rose-50/60 border border-rose-200">
        <div className="flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
          <div>
            <h3 className="font-bold text-rose-800 text-sm">Urgent Clinical Support</h3>
            <p className="text-xs text-rose-700 mt-1 leading-relaxed">
              If you develop a sudden fever above 38.0°C (100.4°F), acute worsening pain, wound discharge, or difficulty breathing, contact your clinical care team immediately.
            </p>
            <div className="mt-3 flex items-center gap-2">
              <a
                href={`tel:${clinicPhone}`}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-control text-xs font-bold bg-rose-600 text-white hover:bg-rose-700 transition-colors"
              >
                <Phone className="w-3.5 h-3.5" />
                Call Care Team: {clinicPhone}
              </a>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
