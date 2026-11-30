import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  LineChart,
  Line,
} from 'recharts'
import {
  BarChart3,
  TrendingUp,
  AlertTriangle,
  CheckCircle2,
  Users,
  HeartPulse,
  Activity,
  ShieldAlert,
  Dumbbell,
  Pill,
  UserCheck,
  Calendar,
  Thermometer,
  ArrowRight,
  ShieldCheck,
  Stethoscope,
  ChevronRight,
  Search,
} from 'lucide-react'
import { useCare } from '../../contexts/CareContext.jsx'
import StatusBadge from '../../components/StatusBadge.jsx'

const TRAJECTORY_COLORS = {
  Normal: '#0D9488',
  'On Track': '#14B8A6',
  Delayed: '#F59E0B',
  Concerning: '#EF4444',
}

const SURGERY_TYPES = ['Appendectomy', 'C-Section', 'CABG', 'Knee Replacement']

export default function Analytics() {
  const { patients, isAdmin, doctorField, allPatients } = useCare()

  // View mode: 'individual' (per-patient analytics) or 'cohort' (aggregate trends)
  const [activeTab, setActiveTab] = useState('individual')

  // Selected procedure filter (for Admin view)
  const [selectedSurgery, setSelectedSurgery] = useState('all')

  // Selected patient for individual deep-dive
  const [selectedPatientId, setSelectedPatientId] = useState(null)
  const [patientSearch, setPatientSearch] = useState('')

  // Patients available in the current clinician view
  const scopedPatients = useMemo(() => {
    let list = patients
    if (isAdmin && selectedSurgery !== 'all') {
      list = allPatients.filter((p) => p.recoveryType === selectedSurgery)
    }
    return list
  }, [patients, isAdmin, selectedSurgery, allPatients])

  // Active patient object (defaults to first patient if none selected)
  const activePatient = useMemo(() => {
    if (!scopedPatients || scopedPatients.length === 0) return null
    if (selectedPatientId) {
      const found = scopedPatients.find((p) => p.id === selectedPatientId)
      if (found) return found
    }
    return scopedPatients[0]
  }, [scopedPatients, selectedPatientId])

  // Filtered patient list for selector dropdown/search
  const filteredSearchPatients = useMemo(() => {
    if (!patientSearch.trim()) return scopedPatients
    const q = patientSearch.toLowerCase()
    return scopedPatients.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.recoveryType.toLowerCase().includes(q) ||
        p.id.toLowerCase().includes(q)
    )
  }, [scopedPatients, patientSearch])

  // Cohort Benchmark Metrics for active patient's surgery type
  const cohortBenchmark = useMemo(() => {
    if (!activePatient) return { avgScore: 75, avgPain: 3.5, avgMobility: 70 }
    const cohort = allPatients.filter((p) => p.recoveryType === activePatient.recoveryType)
    if (cohort.length === 0) return { avgScore: 75, avgPain: 3.5, avgMobility: 70 }

    const avgScore = Math.round(cohort.reduce((acc, p) => acc + (p.score || 0), 0) / cohort.length)
    const avgPain = +(
      cohort.reduce((acc, p) => acc + (p.latest_prediction?.current_metrics?.pain || 3), 0) /
      cohort.length
    ).toFixed(1)
    const avgMobility = Math.round(
      cohort.reduce((acc, p) => acc + (p.latest_prediction?.current_metrics?.mobility || 70), 0) /
        cohort.length
    )

    return { avgScore, avgPain, avgMobility }
  }, [activePatient, allPatients])

  // Summary Metrics for Cohort Tab
  const summary = useMemo(() => {
    const total = scopedPatients.length
    if (total === 0) return { total: 0, onTrack: 0, delayed: 0, concerning: 0, avgScore: 0 }

    const onTrack = scopedPatients.filter((p) => p.status === 'on-track').length
    const delayed = scopedPatients.filter((p) => p.status === 'delayed').length
    const concerning = scopedPatients.filter((p) => p.status === 'concerning').length
    const avgScore = Math.round(
      scopedPatients.reduce((acc, p) => acc + (p.score || 0), 0) / total
    )

    return { total, onTrack, delayed, concerning, avgScore }
  }, [scopedPatients])

  // Trajectory Breakdown for Pie Chart
  const trajectoryData = useMemo(() => {
    const counts = { Normal: 0, 'On Track': 0, Delayed: 0, Concerning: 0 }
    for (const p of scopedPatients) {
      const insight = p.mlInsight?.toLowerCase() || ''
      if (insight.includes('concerning')) counts['Concerning']++
      else if (insight.includes('delayed')) counts['Delayed']++
      else if (insight.includes('on track')) counts['On Track']++
      else counts['Normal']++
    }
    return Object.entries(counts)
      .map(([name, value]) => ({ name, value }))
      .filter((d) => d.value > 0)
  }, [scopedPatients])

  // Procedure Cohort Comparison
  const surgeryComparisonData = useMemo(() => {
    const dataSource = isAdmin ? allPatients : scopedPatients
    return SURGERY_TYPES.map((type) => {
      const cohort = dataSource.filter((p) => p.recoveryType === type)
      const count = cohort.length
      const avgScore = count
        ? Math.round(cohort.reduce((acc, p) => acc + (p.score || 0), 0) / count)
        : 0
      const concerningCount = cohort.filter((p) => p.status === 'concerning').length
      return {
        name: type,
        patients: count,
        avgScore,
        anomalies: concerningCount,
      }
    })
  }, [isAdmin, allPatients, scopedPatients])

  // Aggregate 14-day Curve for Cohort Tab
  const timelineAggregate = useMemo(() => {
    const dayMap = {}
    for (const p of scopedPatients) {
      if (Array.isArray(p.history)) {
        p.history.forEach((h) => {
          if (!dayMap[h.day]) {
            dayMap[h.day] = { count: 0, scoreSum: 0, painSum: 0, mobilitySum: 0 }
          }
          dayMap[h.day].count++
          dayMap[h.day].scoreSum += h.score || 0
          dayMap[h.day].painSum += h.pain || 0
          dayMap[h.day].mobilitySum += h.mobility || 0
        })
      }
    }
    return Object.entries(dayMap).map(([day, val]) => ({
      day,
      avgScore: Math.round(val.scoreSum / val.count),
      avgPain: +(val.painSum / val.count).toFixed(1),
      avgMobility: Math.round(val.mobilitySum / val.count),
    }))
  }, [scopedPatients])

  // Patient-specific Timeline Data
  const patientTimeline = useMemo(() => {
    if (!activePatient || !Array.isArray(activePatient.history)) return []
    return activePatient.history.map((h) => ({
      day: h.day,
      score: h.score,
      pain: h.pain,
      mobility: h.mobility,
    }))
  }, [activePatient])

  // Patient adherence calculations
  const patientAdherence = useMemo(() => {
    if (!activePatient) return { meds: 100, exercises: 100 }
    const meds = activePatient.medications || []
    const exercises = activePatient.exercises || []

    const takenMeds = meds.filter((m) => m.status === 'Taken').length
    const medsPct = meds.length > 0 ? Math.round((takenMeds / meds.length) * 100) : 100

    const doneEx = exercises.filter((e) => e.status === 'Completed').length
    const exPct = exercises.length > 0 ? Math.round((doneEx / exercises.length) * 100) : 100

    return { meds: medsPct, exercises: exPct }
  }, [activePatient])

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      {/* Page Header with Scope Indicator */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <h1 className="text-2xl md:text-3xl font-bold text-ink flex items-center gap-2.5">
              <BarChart3 className="w-7 h-7 text-primary" />
              Recovery Intelligence Analytics
            </h1>
            {isAdmin ? (
              <span className="badge bg-purple-100 text-purple-800 border border-purple-200 text-xs font-semibold flex items-center gap-1">
                <ShieldCheck className="w-3.5 h-3.5" />
                Admin: All Fields
              </span>
            ) : doctorField ? (
              <span className="badge bg-teal-100 text-teal-800 border border-teal-200 text-xs font-semibold flex items-center gap-1">
                <Stethoscope className="w-3.5 h-3.5" />
                Specialty: {doctorField}
              </span>
            ) : null}
          </div>
          <p className="text-ink-muted text-sm">
            {isAdmin
              ? 'Complete institutional analytics across all surgical specialties with individual patient trajectory monitoring.'
              : `Clinical analytics and individual recovery tracking for your ${doctorField || 'assigned'} patient cohort (${scopedPatients.length} patients).`}
          </p>
        </div>

        {/* Admin Specialty Switcher */}
        {isAdmin && (
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold text-ink-muted">Cohort:</span>
            <select
              value={selectedSurgery}
              onChange={(e) => setSelectedSurgery(e.target.value)}
              className="input-field sm:w-56 text-sm"
            >
              <option value="all">All Procedures ({allPatients.length} Patients)</option>
              {SURGERY_TYPES.map((type) => (
                <option key={type} value={type}>
                  {type} (
                  {allPatients.filter((p) => p.recoveryType === type).length})
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {/* Main Mode Tabs: Individual Patient Analytics vs. Cohort Overview */}
      <div className="flex border-b border-border gap-2">
        <button
          onClick={() => setActiveTab('individual')}
          className={`pb-3 px-4 font-semibold text-sm transition-colors border-b-2 flex items-center gap-2 ${
            activeTab === 'individual'
              ? 'border-primary text-primary'
              : 'border-transparent text-ink-muted hover:text-ink'
          }`}
        >
          <UserCheck className="w-4 h-4" />
          Every Patient Analytics ({scopedPatients.length})
        </button>
        <button
          onClick={() => setActiveTab('cohort')}
          className={`pb-3 px-4 font-semibold text-sm transition-colors border-b-2 flex items-center gap-2 ${
            activeTab === 'cohort'
              ? 'border-primary text-primary'
              : 'border-transparent text-ink-muted hover:text-ink'
          }`}
        >
          <TrendingUp className="w-4 h-4" />
          Cohort Overview & Trends
        </button>
      </div>

      {/* ========================================================================= */}
      {/* MODE 1: EVERY PATIENT ANALYTICS DEEP DIVE                                 */}
      {/* ========================================================================= */}
      {activeTab === 'individual' && (
        <div className="space-y-6">
          {/* Patient Selection Bar */}
          <div className="card p-4">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div>
                <p className="text-xs font-semibold text-ink-muted uppercase tracking-wider mb-1">
                  Select Patient to Inspect
                </p>
                <p className="text-sm font-semibold text-ink">
                  Detailed longitudinal recovery curves, ML confidence, and adherence breakdown
                </p>
              </div>

              {/* Patient Selector Dropdown */}
              <div className="flex items-center gap-2">
                <select
                  value={activePatient?.id || ''}
                  onChange={(e) => setSelectedPatientId(e.target.value)}
                  className="input-field text-sm font-medium w-full md:w-72"
                >
                  {scopedPatients.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} — {p.recoveryType} (Day {p.day}, {p.score}%)
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Quick-Click Patient Chips */}
            <div className="flex flex-wrap gap-2 mt-4 pt-3 border-t border-border">
              {scopedPatients.map((p) => {
                const isSelected = activePatient?.id === p.id
                return (
                  <button
                    key={p.id}
                    onClick={() => setSelectedPatientId(p.id)}
                    className={`px-3 py-1.5 rounded-full text-xs font-medium transition-all flex items-center gap-2 border ${
                      isSelected
                        ? 'bg-primary text-white border-primary shadow-sm'
                        : 'border-border text-ink-variant hover:bg-slate-50'
                    }`}
                  >
                    <span>{p.name}</span>
                    <span
                      className={`w-2 h-2 rounded-full ${
                        p.status === 'concerning'
                          ? 'bg-rose-500'
                          : p.status === 'delayed'
                          ? 'bg-amber-400'
                          : 'bg-emerald-400'
                      }`}
                    />
                    <span className="opacity-80">Day {p.day}</span>
                  </button>
                )
              })}
            </div>
          </div>

          {activePatient ? (
            <>
              {/* Active Patient Diagnostic Profile Header */}
              <div className="card p-6 border-l-4 border-l-primary">
                <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                  <div className="flex items-start gap-4">
                    <div className="w-14 h-14 rounded-full bg-primary-container text-primary font-bold text-xl flex items-center justify-center shrink-0">
                      {activePatient.name
                        .split(' ')
                        .map((p) => p[0])
                        .join('')}
                    </div>
                    <div>
                      <div className="flex flex-wrap items-center gap-2.5 mb-1">
                        <h2 className="text-xl font-bold text-ink">{activePatient.name}</h2>
                        <StatusBadge status={activePatient.status} />
                        <span className="badge bg-slate-100 text-ink-variant font-medium text-xs">
                          {activePatient.recoveryType}
                        </span>
                      </div>
                      <p className="text-xs text-ink-muted">
                        Age: <strong className="text-ink">{activePatient.age}</strong> · Post-Op:{' '}
                        <strong className="text-ink">
                          Day {activePatient.day} of {activePatient.duration}
                        </strong>{' '}
                        · Last Checked In:{' '}
                        <strong className="text-ink">{activePatient.lastCheckIn}</strong>
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-4">
                    <div className="text-right">
                      <p className="text-xs font-semibold text-ink-muted uppercase">
                        Current Recovery Score
                      </p>
                      <p className="text-3xl font-extrabold text-primary">
                        {activePatient.score}%
                      </p>
                    </div>
                    <Link
                      to={`/app/patients/${activePatient.id}/intelligence`}
                      className="btn-primary text-xs px-3.5 py-2 flex items-center gap-1.5"
                    >
                      <span>Full Intelligence</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </div>
              </div>

              {/* Patient Core Metric Cards */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="card p-4">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-semibold text-ink-muted uppercase">
                      Reported Pain
                    </span>
                    <HeartPulse className="w-4 h-4 text-rose-500" />
                  </div>
                  <p className="text-2xl font-bold text-ink">
                    {activePatient.latest_prediction?.current_metrics?.pain ??
                      activePatient.history?.slice(-1)[0]?.pain ??
                      3}
                    <span className="text-xs font-normal text-ink-muted ml-1">/ 10</span>
                  </p>
                  <p className="text-[11px] text-ink-muted mt-1">
                    Delta:{' '}
                    {activePatient.latest_prediction?.metric_deltas?.pain !== undefined ? (
                      <span
                        className={
                          activePatient.latest_prediction.metric_deltas.pain > 0
                            ? 'text-rose-600 font-bold'
                            : 'text-emerald-600 font-bold'
                        }
                      >
                        {activePatient.latest_prediction.metric_deltas.pain > 0 ? '+' : ''}
                        {activePatient.latest_prediction.metric_deltas.pain} pts
                      </span>
                    ) : (
                      'Stable'
                    )}
                  </p>
                </div>

                <div className="card p-4">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-semibold text-ink-muted uppercase">
                      Mobility Index
                    </span>
                    <Activity className="w-4 h-4 text-primary" />
                  </div>
                  <p className="text-2xl font-bold text-ink">
                    {activePatient.latest_prediction?.current_metrics?.mobility ??
                      activePatient.history?.slice(-1)[0]?.mobility ??
                      70}
                    <span className="text-xs font-normal text-ink-muted ml-1">%</span>
                  </p>
                  <p className="text-[11px] text-ink-muted mt-1">
                    Delta:{' '}
                    {activePatient.latest_prediction?.metric_deltas?.mobility !== undefined ? (
                      <span
                        className={
                          activePatient.latest_prediction.metric_deltas.mobility >= 0
                            ? 'text-emerald-600 font-bold'
                            : 'text-rose-600 font-bold'
                        }
                      >
                        {activePatient.latest_prediction.metric_deltas.mobility > 0 ? '+' : ''}
                        {activePatient.latest_prediction.metric_deltas.mobility}%
                      </span>
                    ) : (
                      'Tracking'
                    )}
                  </p>
                </div>

                <div className="card p-4">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-semibold text-ink-muted uppercase">
                      Med Adherence
                    </span>
                    <Pill className="w-4 h-4 text-emerald-600" />
                  </div>
                  <p className="text-2xl font-bold text-emerald-600">
                    {patientAdherence.meds}%
                  </p>
                  <p className="text-[11px] text-ink-muted mt-1">
                    {activePatient.medications?.length || 0} prescribed medications
                  </p>
                </div>

                <div className="card p-4">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-semibold text-ink-muted uppercase">
                      PT Exercise Done
                    </span>
                    <Dumbbell className="w-4 h-4 text-indigo-600" />
                  </div>
                  <p className="text-2xl font-bold text-indigo-600">
                    {patientAdherence.exercises}%
                  </p>
                  <p className="text-[11px] text-ink-muted mt-1">
                    {activePatient.exercises?.length || 0} daily rehab routines
                  </p>
                </div>
              </div>

              {/* Patient's Individual Longitudinal Recovery Trajectory Curve */}
              <div className="card p-6">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-4">
                  <div>
                    <h3 className="font-bold text-ink text-base">
                      {activePatient.name} — Longitudinal Progress Timeline
                    </h3>
                    <p className="text-xs text-ink-muted">
                      Day-by-day score progression, pain level, and mobility measurements
                    </p>
                  </div>
                  <div className="flex items-center gap-4 text-xs font-semibold">
                    <span className="flex items-center gap-1.5 text-primary">
                      <span className="w-3 h-3 rounded-full bg-primary inline-block" />
                      Recovery Score (0–100)
                    </span>
                    <span className="flex items-center gap-1.5 text-rose-500">
                      <span className="w-3 h-3 rounded-full bg-rose-500 inline-block" />
                      Pain (0–10)
                    </span>
                    <span className="flex items-center gap-1.5 text-teal-500">
                      <span className="w-3 h-3 rounded-full bg-teal-500 inline-block" />
                      Mobility (%)
                    </span>
                  </div>
                </div>

                <div className="h-72">
                  {patientTimeline.length === 0 ? (
                    <div className="h-full flex items-center justify-center text-sm text-ink-muted">
                      No longitudinal check-in snapshots recorded for this patient yet.
                    </div>
                  ) : (
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={patientTimeline}>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
                        <XAxis dataKey="day" tick={{ fontSize: 11, fill: '#64748B' }} />
                        <YAxis
                          yAxisId="left"
                          domain={[0, 100]}
                          tick={{ fontSize: 11, fill: '#64748B' }}
                        />
                        <YAxis
                          yAxisId="right"
                          orientation="right"
                          domain={[0, 10]}
                          tick={{ fontSize: 11, fill: '#EF4444' }}
                        />
                        <Tooltip />
                        <Line
                          yAxisId="left"
                          type="monotone"
                          dataKey="score"
                          stroke="#0D9488"
                          strokeWidth={2.5}
                          dot={{ r: 4, fill: '#0D9488' }}
                          name="Recovery Score"
                        />
                        <Line
                          yAxisId="left"
                          type="monotone"
                          dataKey="mobility"
                          stroke="#14B8A6"
                          strokeWidth={2}
                          strokeDasharray="3 3"
                          dot={{ r: 3, fill: '#14B8A6' }}
                          name="Mobility (%)"
                        />
                        <Line
                          yAxisId="right"
                          type="monotone"
                          dataKey="pain"
                          stroke="#EF4444"
                          strokeWidth={2}
                          dot={{ r: 4, fill: '#EF4444' }}
                          name="Pain (0-10)"
                        />
                      </LineChart>
                    </ResponsiveContainer>
                  )}
                </div>
              </div>

              {/* Patient ML Diagnostics & Cohort Comparison */}
              <div className="grid lg:grid-cols-2 gap-5">
                {/* ML Trajectory Breakdown */}
                <div className="card p-6">
                  <h3 className="font-bold text-ink text-base mb-1">
                    Machine Learning Trajectory Probabilities
                  </h3>
                  <p className="text-xs text-ink-muted mb-4">
                    Random Forest model classification with confidence scoring
                  </p>

                  <div className="space-y-3">
                    <div className="p-3 bg-slate-50 rounded-control flex items-center justify-between">
                      <div>
                        <p className="text-xs font-semibold text-ink-muted">Assigned Trajectory</p>
                        <p className="font-bold text-ink text-sm">
                          {activePatient.latest_prediction?.trajectory || activePatient.mlInsight}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-xs font-semibold text-ink-muted">Confidence</p>
                        <p className="font-bold text-primary text-sm">
                          {Math.round(
                            (activePatient.latest_prediction?.confidence ||
                              activePatient.score / 100) *
                              100
                          )}
                          %
                        </p>
                      </div>
                    </div>

                    {/* Class probabilities */}
                    {activePatient.latest_prediction?.probabilities ? (
                      Object.entries(activePatient.latest_prediction.probabilities).map(
                        ([className, prob]) => {
                          const pct = Math.round(prob * 100)
                          return (
                            <div key={className}>
                              <div className="flex justify-between text-xs mb-1">
                                <span className="font-semibold text-ink-variant">{className}</span>
                                <span className="font-mono text-ink-muted">{pct}%</span>
                              </div>
                              <div className="w-full bg-slate-100 rounded-full h-2">
                                <div
                                  className="h-2 rounded-full transition-all"
                                  style={{
                                    width: `${pct}%`,
                                    backgroundColor: TRAJECTORY_COLORS[className] || '#0D9488',
                                  }}
                                />
                              </div>
                            </div>
                          )
                        }
                      )
                    ) : (
                      <p className="text-xs text-ink-muted py-4 text-center">
                        Trajectory probabilities available on first post-op check-in.
                      </p>
                    )}
                  </div>
                </div>

                {/* Patient vs. Cohort Benchmark Comparison */}
                <div className="card p-6">
                  <h3 className="font-bold text-ink text-base mb-1">
                    Patient vs. {activePatient.recoveryType} Cohort Benchmark
                  </h3>
                  <p className="text-xs text-ink-muted mb-4">
                    Comparative variance against peer patient average in this surgical field
                  </p>

                  <div className="space-y-4">
                    {/* Recovery Score Comparison */}
                    <div>
                      <div className="flex justify-between text-xs font-semibold mb-1">
                        <span>Recovery Score</span>
                        <span>
                          Patient: <strong className="text-primary">{activePatient.score}%</strong>{' '}
                          · Cohort Avg: {cohortBenchmark.avgScore}%
                        </span>
                      </div>
                      <div className="w-full bg-slate-100 rounded-full h-3 flex overflow-hidden">
                        <div
                          className="bg-primary h-full rounded-full transition-all"
                          style={{ width: `${Math.min(100, activePatient.score)}%` }}
                        />
                      </div>
                    </div>

                    {/* Reported Pain Comparison */}
                    <div>
                      <div className="flex justify-between text-xs font-semibold mb-1">
                        <span>Pain Level (Lower is Better)</span>
                        <span>
                          Patient:{' '}
                          <strong className="text-rose-500">
                            {activePatient.latest_prediction?.current_metrics?.pain || 3}/10
                          </strong>{' '}
                          · Cohort Avg: {cohortBenchmark.avgPain}/10
                        </span>
                      </div>
                      <div className="w-full bg-slate-100 rounded-full h-3 flex overflow-hidden">
                        <div
                          className="bg-rose-500 h-full rounded-full transition-all"
                          style={{
                            width: `${Math.min(
                              100,
                              ((activePatient.latest_prediction?.current_metrics?.pain || 3) / 10) *
                                100
                            )}%`,
                          }}
                        />
                      </div>
                    </div>

                    {/* Mobility Index Comparison */}
                    <div>
                      <div className="flex justify-between text-xs font-semibold mb-1">
                        <span>Mobility Measurement</span>
                        <span>
                          Patient:{' '}
                          <strong className="text-teal-600">
                            {activePatient.latest_prediction?.current_metrics?.mobility || 70}%
                          </strong>{' '}
                          · Cohort Avg: {cohortBenchmark.avgMobility}%
                        </span>
                      </div>
                      <div className="w-full bg-slate-100 rounded-full h-3 flex overflow-hidden">
                        <div
                          className="bg-teal-500 h-full rounded-full transition-all"
                          style={{
                            width: `${Math.min(
                              100,
                              activePatient.latest_prediction?.current_metrics?.mobility || 70
                            )}%`,
                          }}
                        />
                      </div>
                    </div>

                    <div className="p-3 rounded-control bg-slate-50 text-xs text-ink-muted">
                      {activePatient.score >= cohortBenchmark.avgScore ? (
                        <p className="text-emerald-700 font-medium">
                          ✓ This patient is performing above the standard benchmark for{' '}
                          {activePatient.recoveryType}.
                        </p>
                      ) : (
                        <p className="text-amber-700 font-medium">
                          ⚠ Patient is currently tracking below the peer benchmark for{' '}
                          {activePatient.recoveryType}. Clinical therapy reassessment suggested.
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </>
          ) : (
            <div className="card p-12 text-center text-ink-muted">
              No patient records found in this scope.
            </div>
          )}

          {/* ALL PATIENTS PERFORMANCE & ANOMALY MATRIX TABLE */}
          <div className="card">
            <div className="px-5 md:px-6 py-4 border-b border-border flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
              <div>
                <h3 className="font-bold text-ink text-base">
                  All Patient Recovery Performance Matrix
                </h3>
                <p className="text-xs text-ink-muted">
                  Click &apos;Inspect&apos; on any patient to examine their individual recovery
                  curves and ML diagnostics above
                </p>
              </div>
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Filter by name..."
                  value={patientSearch}
                  onChange={(e) => setPatientSearch(e.target.value)}
                  className="input-field text-xs pl-8 py-1.5 w-48"
                />
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-sm min-w-[750px]">
                <thead>
                  <tr className="label-caps text-left border-b border-border bg-slate-50/50">
                    <th className="py-3 px-4">Patient</th>
                    <th className="py-3 px-4">Procedure</th>
                    <th className="py-3 px-4">Post-Op Day</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4">Score</th>
                    <th className="py-3 px-4">Pain / 10</th>
                    <th className="py-3 px-4">Mobility</th>
                    <th className="py-3 px-4">Adherence</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {filteredSearchPatients.map((p) => {
                    const isSelected = activePatient?.id === p.id
                    const currentPain =
                      p.latest_prediction?.current_metrics?.pain ??
                      p.history?.slice(-1)[0]?.pain ??
                      '-'
                    const currentMobility =
                      p.latest_prediction?.current_metrics?.mobility ??
                      p.history?.slice(-1)[0]?.mobility ??
                      '-'

                    return (
                      <tr
                        key={p.id}
                        className={`transition-colors hover:bg-slate-50/80 ${
                          isSelected ? 'bg-primary-container/20 font-medium' : ''
                        }`}
                      >
                        <td className="py-3 px-4 font-semibold text-ink">
                          <div className="flex items-center gap-2">
                            <span>{p.name}</span>
                            {isSelected && (
                              <span className="text-[10px] font-bold uppercase text-primary bg-primary-container px-1.5 py-0.5 rounded">
                                Active
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="py-3 px-4 text-ink-variant text-xs">{p.recoveryType}</td>
                        <td className="py-3 px-4 text-ink font-mono text-xs">
                          Day {p.day} of {p.duration}
                        </td>
                        <td className="py-3 px-4">
                          <StatusBadge status={p.status} />
                        </td>
                        <td className="py-3 px-4 font-bold text-ink">{p.score}%</td>
                        <td className="py-3 px-4 font-mono text-xs">{currentPain}</td>
                        <td className="py-3 px-4 font-mono text-xs">{currentMobility}%</td>
                        <td className="py-3 px-4 text-xs">
                          <span
                            className={
                              p.status === 'concerning'
                                ? 'text-rose-600 font-semibold'
                                : 'text-emerald-600 font-semibold'
                            }
                          >
                            {p.status === 'concerning' ? 'Low' : 'Good'}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-right">
                          <div className="flex items-center justify-end gap-2">
                            <button
                              onClick={() => {
                                setSelectedPatientId(p.id)
                                window.scrollTo({ top: 120, behavior: 'smooth' })
                              }}
                              className={`text-xs px-2.5 py-1 rounded-control font-semibold transition-colors ${
                                isSelected
                                  ? 'bg-primary text-white'
                                  : 'btn-secondary'
                              }`}
                            >
                              Inspect
                            </button>
                            <Link
                              to={`/app/patients/${p.id}/intelligence`}
                              className="btn-ghost text-xs px-2 py-1 text-ink-muted hover:text-primary"
                              title="Open Intelligence"
                            >
                              <ChevronRight className="w-4 h-4" />
                            </Link>
                          </div>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODE 2: COHORT OVERVIEW & TRENDS                                          */}
      {/* ========================================================================= */}
      {activeTab === 'cohort' && (
        <div className="space-y-6">
          {/* KPI Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="card p-5">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-semibold text-ink-muted uppercase tracking-wider">
                  Cohort Size
                </span>
                <Users className="w-4 h-4 text-primary" />
              </div>
              <p className="text-3xl font-bold text-ink">{summary.total}</p>
              <p className="text-xs text-ink-muted mt-1">Active tracked patients</p>
            </div>

            <div className="card p-5">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-semibold text-ink-muted uppercase tracking-wider">
                  On-Track Rate
                </span>
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              </div>
              <p className="text-3xl font-bold text-emerald-600">
                {summary.total ? Math.round((summary.onTrack / summary.total) * 100) : 0}%
              </p>
              <p className="text-xs text-ink-muted mt-1">
                {summary.onTrack} of {summary.total} progressing normally
              </p>
            </div>

            <div className="card p-5">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-semibold text-ink-muted uppercase tracking-wider">
                  Delayed Trajectory
                </span>
                <AlertTriangle className="w-4 h-4 text-amber-500" />
              </div>
              <p className="text-3xl font-bold text-amber-500">
                {summary.total ? Math.round((summary.delayed / summary.total) * 100) : 0}%
              </p>
              <p className="text-xs text-ink-muted mt-1">
                {summary.delayed} patients require recovery support
              </p>
            </div>

            <div className="card p-5">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-semibold text-ink-muted uppercase tracking-wider">
                  High Anomaly Risk
                </span>
                <ShieldAlert className="w-4 h-4 text-rose-500" />
              </div>
              <p className="text-3xl font-bold text-rose-500">{summary.concerning}</p>
              <p className="text-xs text-ink-muted mt-1">
                {summary.concerning ? 'Flagged for urgent clinician review' : 'No acute anomalies'}
              </p>
            </div>
          </div>

          {/* Trajectory Breakdown & Cohort Comparisons */}
          <div className="grid lg:grid-cols-2 gap-5">
            <div className="card p-6">
              <h2 className="font-bold text-ink text-base mb-1">
                Recovery Trajectory Distribution
              </h2>
              <p className="text-xs text-ink-muted mb-4">
                Machine Learning classification split across current patient cohort
              </p>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={trajectoryData}
                      cx="50%"
                      cy="50%"
                      innerRadius={60}
                      outerRadius={90}
                      paddingAngle={4}
                      dataKey="value"
                      label={({ name, percent }) => `${name} (${(percent * 100).toFixed(0)}%)`}
                    >
                      {trajectoryData.map((entry) => (
                        <Cell
                          key={`cell-${entry.name}`}
                          fill={TRAJECTORY_COLORS[entry.name] || '#0D9488'}
                        />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="card p-6">
              <h2 className="font-bold text-ink text-base mb-1">
                Average Recovery Score by Procedure
              </h2>
              <p className="text-xs text-ink-muted mb-4">
                Performance comparison across active surgical specialties
              </p>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={surgeryComparisonData}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
                    <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#64748B' }} />
                    <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#64748B' }} />
                    <Tooltip />
                    <Bar
                      dataKey="avgScore"
                      fill="#0D9488"
                      radius={[4, 4, 0, 0]}
                      name="Avg Recovery Score (%)"
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* Longitudinal Recovery Trends */}
          <div className="card p-6">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-4">
              <div>
                <h2 className="font-bold text-ink text-base">Longitudinal Progress Benchmarks</h2>
                <p className="text-xs text-ink-muted">
                  Aggregate pain levels vs. recovery scores across the 14-day timeline
                </p>
              </div>
              <div className="flex items-center gap-4 text-xs font-semibold">
                <span className="flex items-center gap-1.5 text-primary">
                  <span className="w-3 h-3 rounded-full bg-primary inline-block" />
                  Recovery Score
                </span>
                <span className="flex items-center gap-1.5 text-rose-500">
                  <span className="w-3 h-3 rounded-full bg-rose-500 inline-block" />
                  Pain Level (0–10)
                </span>
              </div>
            </div>

            <div className="h-72">
              {timelineAggregate.length === 0 ? (
                <div className="h-full flex items-center justify-center text-sm text-ink-muted">
                  Awaiting check-in data to plot timeline curve.
                </div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={timelineAggregate}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
                    <XAxis dataKey="day" tick={{ fontSize: 11, fill: '#64748B' }} />
                    <YAxis
                      yAxisId="left"
                      domain={[0, 100]}
                      tick={{ fontSize: 11, fill: '#64748B' }}
                    />
                    <YAxis
                      yAxisId="right"
                      orientation="right"
                      domain={[0, 10]}
                      tick={{ fontSize: 11, fill: '#EF4444' }}
                    />
                    <Tooltip />
                    <Line
                      yAxisId="left"
                      type="monotone"
                      dataKey="avgScore"
                      stroke="#0D9488"
                      strokeWidth={2.5}
                      dot={false}
                      name="Recovery Score"
                    />
                    <Line
                      yAxisId="right"
                      type="monotone"
                      dataKey="avgPain"
                      stroke="#EF4444"
                      strokeWidth={2}
                      strokeDasharray="4 4"
                      dot={false}
                      name="Avg Pain (0-10)"
                    />
                  </LineChart>
                </ResponsiveContainer>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
