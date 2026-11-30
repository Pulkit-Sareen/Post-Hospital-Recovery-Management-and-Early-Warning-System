import { Link } from 'react-router-dom'
import { LineChart, Line, ResponsiveContainer, Tooltip, XAxis, YAxis, CartesianGrid } from 'recharts'
import { CheckCircle2, AlertTriangle, Pill, Dumbbell, CalendarDays, ClipboardEdit, ChevronRight } from 'lucide-react'
import { useAuth } from '../../contexts/AuthContext.jsx'
import { useCare } from '../../contexts/CareContext.jsx'

export default function Dashboard() {
  const { user } = useAuth()
  const { patients } = useCare()
  const patient = patients.find((p) => p.id === user?.id || p.email === user?.email) || patients[0]
  if (!patient) return <p className="text-ink-muted">Loading your recovery record…</p>
  const firstName = user?.name?.split(' ')[0] || patient.name.split(' ')[0]

  // Derive status display from real backend data
  const STATUS_DISPLAY = {
    'on-track': {
      label: 'ON TRACK',
      cardClass: 'card p-6 bg-primary text-white border-0',
      icon: CheckCircle2,
      description: 'Your recent recovery pattern is progressing consistently.',
    },
    delayed: {
      label: 'DELAYED',
      cardClass: 'card p-6 bg-warning text-white border-0',
      icon: AlertTriangle,
      description: 'Your recovery is progressing slower than expected. Please follow up with your care team.',
    },
    concerning: {
      label: 'NEEDS ATTENTION',
      cardClass: 'card p-6 bg-danger text-white border-0',
      icon: AlertTriangle,
      description: 'Your care team has been alerted. Please contact them or follow the guidance provided.',
    },
  }
  const display = STATUS_DISPLAY[patient.status] || STATUS_DISPLAY['on-track']
  const StatusIcon = display.icon

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-ink">Good morning, {firstName}</h1>
        <p className="text-ink-muted mt-1">
          Recovery Day {patient.day} of {patient.duration}
        </p>
      </div>

      {/* Status card — driven by real ML prediction */}
      <div className={display.cardClass}>
        <div className="flex items-center gap-2 mb-3">
          <StatusIcon className="w-5 h-5" />
          <span className="font-bold text-lg tracking-wide">{display.label}</span>
        </div>
        <p className="text-sm opacity-90 mb-4">
          {display.description}
        </p>
        <div className="flex items-end gap-2">
          <span className="text-4xl font-extrabold">{patient.score}</span>
          <span className="text-sm opacity-80 mb-1">/ 100 Recovery Score</span>
        </div>
      </div>

      <Link
        to="/patient/check-in"
        className="btn-primary w-full py-4 text-base justify-center"
      >
        <ClipboardEdit className="w-5 h-5" />
        Complete Today&apos;s Check-in
      </Link>

      {/* Today's items */}
      <div className="grid grid-cols-2 gap-3">
        <SummaryTile
          icon={Pill}
          label="Medications"
          value={`${patient.medications.filter((m) => m.status === 'Taken').length}/${patient.medications.length} taken`}
        />
        <SummaryTile
          icon={Dumbbell}
          label="Exercises"
          value={`${patient.exercises.filter((e) => e.status === 'Completed').length}/${patient.exercises.length} done`}
        />
      </div>

      {/* Appointment */}
      <div className="card p-5">
        <div className="flex items-center gap-2 mb-3">
          <CalendarDays className="w-4 h-4 text-primary" />
          <p className="font-semibold text-ink text-sm">Upcoming Appointment</p>
        </div>
        <p className="font-semibold text-ink">{patient.nextAppointment.purpose}</p>
        <p className="text-sm text-ink-muted mt-0.5">
          {patient.nextAppointment.date} at {patient.nextAppointment.time} ·{' '}
          {patient.nextAppointment.professional}
        </p>
      </div>

      {/* Recovery progress chart */}
      <div className="card p-5">
        <div className="flex items-center justify-between mb-4">
          <p className="font-semibold text-ink text-sm">Recovery Progress</p>
          <span className="text-xs text-ink-muted">Last 14 days</span>
        </div>
        <div className="h-44">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={patient.history} margin={{ top: 5, right: 10, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
              <XAxis dataKey="day" tick={{ fontSize: 10, fill: '#64748B' }} axisLine={false} tickLine={false} interval={2} />
              <YAxis tick={{ fontSize: 10, fill: '#64748B' }} axisLine={false} tickLine={false} width={30} />
              <Tooltip
                contentStyle={{ borderRadius: 8, border: '1px solid #E2E8F0', fontSize: 12 }}
                labelStyle={{ fontWeight: 600 }}
              />
              <Line type="monotone" dataKey="score" stroke="#0D9488" strokeWidth={2.5} dot={false} name="Recovery Score" />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Today's meds & exercises detail */}
      <ListCard title="Today's Medications" icon={Pill}>
        {patient.medications.map((m) => (
          <div key={m.name} className="flex items-center justify-between py-2.5 border-b border-border last:border-0">
            <div>
              <p className="text-sm font-medium text-ink">{m.name}</p>
              <p className="text-xs text-ink-muted">{m.time}</p>
            </div>
            <span className={`badge ${m.status === 'Taken' ? 'bg-success-bg text-success-text' : 'bg-slate-100 text-ink-variant'}`}>
              {m.status}
            </span>
          </div>
        ))}
      </ListCard>

      <ListCard title="Today's Exercises" icon={Dumbbell}>
        {patient.exercises.map((ex) => (
          <div key={ex.name} className="flex items-center justify-between py-2.5 border-b border-border last:border-0">
            <div>
              <p className="text-sm font-medium text-ink">{ex.name}</p>
              <p className="text-xs text-ink-muted">{ex.detail}</p>
            </div>
            <span className={`badge ${ex.status === 'Completed' ? 'bg-success-bg text-success-text' : 'bg-slate-100 text-ink-variant'}`}>
              {ex.status}
            </span>
          </div>
        ))}
      </ListCard>
    </div>
  )
}

function SummaryTile({ icon: Icon, label, value }) {
  return (
    <div className="card p-4">
      <div className="w-8 h-8 rounded-control bg-primary-container flex items-center justify-center mb-2.5">
        <Icon className="w-4 h-4 text-primary" />
      </div>
      <p className="text-xs text-ink-muted">{label}</p>
      <p className="text-sm font-semibold text-ink mt-0.5">{value}</p>
    </div>
  )
}

function ListCard({ title, icon: Icon, children }) {
  return (
    <div className="card p-5">
      <div className="flex items-center gap-2 mb-1">
        <Icon className="w-4 h-4 text-primary" />
        <p className="font-semibold text-ink text-sm">{title}</p>
      </div>
      <div className="mt-2">{children}</div>
    </div>
  )
}
