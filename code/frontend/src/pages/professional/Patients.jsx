import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Search, SlidersHorizontal, ArrowUpDown } from 'lucide-react'
import { RECOVERY_TYPES } from '../../lib/careApi.js'
import { useCare } from '../../contexts/CareContext.jsx'
import StatusBadge from '../../components/StatusBadge.jsx'

const STATUS_FILTERS = [
  { id: 'all', label: 'All Statuses' },
  { id: 'on-track', label: 'On Track' },
  { id: 'delayed', label: 'Delayed' },
  { id: 'concerning', label: 'Potentially Concerning' },
]

export default function Patients() {
  const { patients, isAdmin, doctorField } = useCare()
  const [query, setQuery] = useState('')
  const [recoveryType, setRecoveryType] = useState('all')
  const [status, setStatus] = useState('all')
  const [sortKey, setSortKey] = useState('name')

  const filtered = useMemo(() => {
    let result = patients.filter((p) => {
      const matchesQuery = p.name.toLowerCase().includes(query.toLowerCase())
      const matchesType = recoveryType === 'all' || p.recoveryType === recoveryType
      const matchesStatus = status === 'all' || p.status === status
      return matchesQuery && matchesType && matchesStatus
    })

    result = [...result].sort((a, b) => {
      if (sortKey === 'name') return a.name.localeCompare(b.name)
      if (sortKey === 'score') return b.score - a.score
      if (sortKey === 'day') return b.day - a.day
      return 0
    })

    return result
  }, [patients, query, recoveryType, status, sortKey])

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold text-ink">Patients</h1>
          <p className="text-ink-muted mt-1">{filtered.length} of {patients.length} patients</p>
        </div>
      </div>

      <div className="card p-4 md:p-5">
        <div className="flex flex-col md:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              className="input-field pl-9"
              placeholder="Search patients by name…"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>

          {isAdmin ? (
            <select
              className="input-field md:w-56"
              value={recoveryType}
              onChange={(e) => setRecoveryType(e.target.value)}
            >
              <option value="all">All Recovery Types (Admin)</option>
              {RECOVERY_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          ) : doctorField ? (
            <div className="input-field md:w-56 bg-slate-50 text-ink font-medium flex items-center justify-between text-xs">
              <span>Field: {doctorField}</span>
              <span className="badge bg-teal-100 text-teal-800 text-[10px]">Locked</span>
            </div>
          ) : null}

          <select className="input-field md:w-52" value={status} onChange={(e) => setStatus(e.target.value)}>
            {STATUS_FILTERS.map((s) => (
              <option key={s.id} value={s.id}>
                {s.label}
              </option>
            ))}
          </select>

          <button
            onClick={() => setSortKey((k) => (k === 'name' ? 'score' : k === 'score' ? 'day' : 'name'))}
            className="btn-ghost border border-border justify-start md:w-44"
          >
            <ArrowUpDown className="w-4 h-4" />
            Sort: {sortKey === 'name' ? 'Name' : sortKey === 'score' ? 'Score' : 'Recovery Day'}
          </button>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="card p-12 text-center">
          <SlidersHorizontal className="w-8 h-8 text-ink-muted mx-auto mb-3" />
          <p className="font-semibold text-ink">No patients match these filters</p>
          <p className="text-sm text-ink-muted mt-1">Try adjusting your search or filters.</p>
        </div>
      ) : (
        <div className="grid md:grid-cols-2 gap-4">
          {filtered.map((p) => (
            <Link
              key={p.id}
              to={`/app/patients/${p.id}/intelligence`}
              className="card p-5 hover:shadow-soft transition-shadow block"
            >
              <div className="flex items-start justify-between mb-3">
                <div>
                  <p className="font-semibold text-ink">{p.name}</p>
                  <p className="text-sm text-ink-muted">{p.age} yrs · {p.recoveryType}</p>
                </div>
                <StatusBadge status={p.status} />
              </div>

              <div className="grid grid-cols-3 gap-3 mt-4">
                <Metric label="Day" value={`${p.day}/${p.duration}`} />
                <Metric label="Score" value={`${p.score}%`} />
                <Metric label="Last Check-in" value={p.lastCheckIn} />
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}

function Metric({ label, value }) {
  return (
    <div>
      <p className="label-caps">{label}</p>
      <p className="text-sm font-semibold text-ink mt-0.5">{value}</p>
    </div>
  )
}
