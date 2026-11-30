import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  CalendarDays,
  Clock,
  User,
  Plus,
  Search,
  CheckCircle2,
  Calendar,
  X,
  MapPin,
  ChevronRight,
  Filter,
} from 'lucide-react'
import { useCare } from '../../contexts/CareContext.jsx'
import { useAuth } from '../../contexts/AuthContext.jsx'
import { scheduleAppointment } from '../../lib/careApi.js'
import StatusBadge from '../../components/StatusBadge.jsx'

export default function Appointments() {
  const { patients, refresh } = useCare()
  const { user } = useAuth()

  const [query, setQuery] = useState('')
  const [surgeryFilter, setSurgeryFilter] = useState('all')
  const [modalOpen, setModalOpen] = useState(false)
  const [scheduling, setScheduling] = useState(false)
  const [scheduleError, setScheduleError] = useState('')

  // New appointment form state
  const [selectedPatientId, setSelectedPatientId] = useState(patients[0]?.id || '')
  const [apptDate, setApptDate] = useState('')
  const [apptTime, setApptTime] = useState('10:00 AM')
  const [apptPurpose, setApptPurpose] = useState('Post-operative clinical review')

  // Collect all appointments from patients
  const allAppointments = useMemo(() => {
    const list = []
    for (const p of patients) {
      if (p.nextAppointment && p.nextAppointment.date) {
        list.push({
          id: `${p.id}_next`,
          patientId: p.id,
          patientName: p.name,
          patientAge: p.age,
          recoveryType: p.recoveryType,
          status: p.status,
          score: p.score,
          day: p.day,
          date: p.nextAppointment.date,
          time: p.nextAppointment.time || '10:00 AM',
          purpose: p.nextAppointment.purpose || 'Follow-up consultation',
          professional: p.nextAppointment.professional || user?.name || 'Care Team',
        })
      }
    }
    return list
  }, [patients, user])

  const filteredAppointments = useMemo(() => {
    return allAppointments.filter((a) => {
      const matchesQuery =
        a.patientName.toLowerCase().includes(query.toLowerCase()) ||
        a.purpose.toLowerCase().includes(query.toLowerCase())
      const matchesSurgery =
        surgeryFilter === 'all' || a.recoveryType === surgeryFilter
      return matchesQuery && matchesSurgery
    })
  }, [allAppointments, query, surgeryFilter])

  const handleCreateAppointment = async (e) => {
    e.preventDefault()
    if (!selectedPatientId || !apptDate) {
      setScheduleError('Please select a patient and appointment date.')
      return
    }

    setScheduling(true)
    setScheduleError('')

    try {
      await scheduleAppointment({
        patient_id: selectedPatientId,
        date: apptDate,
        time: apptTime,
        purpose: apptPurpose,
        professional: user?.name || 'Healthcare Professional',
      })
      await refresh()
      setModalOpen(false)
      setApptDate('')
    } catch (err) {
      setScheduleError(err.message || 'Failed to schedule appointment.')
    } finally {
      setScheduling(false)
    }
  }

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold text-ink">Appointments</h1>
          <p className="text-ink-muted mt-1">
            Review and schedule clinical follow-ups and post-operative consultations.
          </p>
        </div>
        <button
          onClick={() => {
            setSelectedPatientId(patients[0]?.id || '')
            setModalOpen(true)
          }}
          className="btn-primary"
        >
          <Plus className="w-4 h-4" />
          Schedule Appointment
        </button>
      </div>

      {/* Filter and Search Bar */}
      <div className="card p-4">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search by patient name or consultation purpose…"
              className="input-field pl-9"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
          <div className="flex items-center gap-2">
            <Filter className="w-4 h-4 text-ink-muted hidden sm:block" />
            <select
              value={surgeryFilter}
              onChange={(e) => setSurgeryFilter(e.target.value)}
              className="input-field sm:w-56"
            >
              <option value="all">All Procedures</option>
              <option value="Appendectomy">Appendectomy</option>
              <option value="C-Section">C-Section</option>
              <option value="CABG">CABG</option>
              <option value="Knee Replacement">Knee Replacement</option>
            </select>
          </div>
        </div>
      </div>

      {/* Appointments List */}
      {filteredAppointments.length === 0 ? (
        <div className="card p-12 text-center">
          <CalendarDays className="w-10 h-10 text-ink-muted mx-auto mb-3" />
          <h3 className="font-semibold text-ink text-base">No appointments found</h3>
          <p className="text-sm text-ink-muted mt-1">
            {query || surgeryFilter !== 'all'
              ? 'Try modifying your search or procedure filters.'
              : 'No upcoming consultations scheduled yet. Click "Schedule Appointment" to book one.'}
          </p>
        </div>
      ) : (
        <div className="grid md:grid-cols-2 gap-4">
          {filteredAppointments.map((appt) => (
            <div key={appt.id} className="card p-5 hover:shadow-soft transition-shadow flex flex-col justify-between">
              <div>
                <div className="flex items-start justify-between gap-3 mb-3">
                  <div>
                    <h3 className="font-bold text-ink text-base">{appt.patientName}</h3>
                    <p className="text-xs text-ink-muted">
                      {appt.recoveryType} · Post-Op Day {appt.day}
                    </p>
                  </div>
                  <StatusBadge status={appt.status} />
                </div>

                <div className="bg-slate-50 border border-border rounded-md p-3.5 mb-4 space-y-2">
                  <div className="flex items-center gap-2 text-sm font-semibold text-ink">
                    <Calendar className="w-4 h-4 text-primary" />
                    <span>{appt.date}</span>
                    <span className="text-ink-muted">at</span>
                    <Clock className="w-4 h-4 text-primary" />
                    <span>{appt.time}</span>
                  </div>
                  <p className="text-xs text-ink-variant font-medium">
                    Purpose: <span className="text-ink font-semibold">{appt.purpose}</span>
                  </p>
                  <p className="text-xs text-ink-muted flex items-center gap-1.5">
                    <User className="w-3.5 h-3.5 text-ink-muted" />
                    Attending: {appt.professional}
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-between pt-3 border-t border-border">
                <span className="text-xs text-ink-muted">
                  Recovery Score: <span className="font-bold text-ink">{appt.score}%</span>
                </span>
                <Link
                  to={`/app/patients/${appt.patientId}/intelligence`}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
                >
                  View Intelligence
                  <ChevronRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Schedule Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="card shadow-modal max-w-lg w-full p-6 animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between pb-4 border-b border-border mb-5">
              <h2 className="text-lg font-bold text-ink flex items-center gap-2">
                <CalendarDays className="w-5 h-5 text-primary" />
                Schedule Consultation
              </h2>
              <button
                onClick={() => setModalOpen(false)}
                className="text-ink-muted hover:text-ink"
                aria-label="Close"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateAppointment} className="space-y-4">
              {scheduleError && (
                <p className="text-xs text-danger-text bg-danger-bg p-3 rounded-md">
                  {scheduleError}
                </p>
              )}

              <div>
                <label className="block text-xs font-semibold text-ink-variant uppercase tracking-wider mb-1.5">
                  Select Patient
                </label>
                <select
                  value={selectedPatientId}
                  onChange={(e) => setSelectedPatientId(e.target.value)}
                  className="input-field"
                  required
                >
                  {patients.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} ({p.recoveryType} — Day {p.day})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-ink-variant uppercase tracking-wider mb-1.5">
                    Date
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. October 28, 2026"
                    className="input-field"
                    value={apptDate}
                    onChange={(e) => setApptDate(e.target.value)}
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-ink-variant uppercase tracking-wider mb-1.5">
                    Time
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. 10:30 AM"
                    className="input-field"
                    value={apptTime}
                    onChange={(e) => setApptTime(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-ink-variant uppercase tracking-wider mb-1.5">
                  Consultation Purpose
                </label>
                <input
                  type="text"
                  placeholder="e.g. Suture removal and wound inspection"
                  className="input-field"
                  value={apptPurpose}
                  onChange={(e) => setApptPurpose(e.target.value)}
                  required
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-border mt-5">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="btn-ghost border border-border"
                  disabled={scheduling}
                >
                  Cancel
                </button>
                <button type="submit" className="btn-primary" disabled={scheduling}>
                  {scheduling ? 'Scheduling…' : 'Confirm Appointment'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
