import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Check,
  ChevronLeft,
  ChevronRight,
  GripVertical,
  Plus,
  Sparkles,
  X,
  CheckCircle2,
} from 'lucide-react'
import { RECOVERY_TYPES, getTemplateFor, createPatient } from '../../lib/careApi.js'
import { useCare } from '../../contexts/CareContext.jsx'
import { useAuth } from '../../contexts/AuthContext.jsx'

const STEPS = ['Patient', 'Recovery Type', 'Variables', 'Duration', 'Review']
const FREQUENCIES = ['Daily', 'Every 2 Days', 'Weekly']

export default function CreatePlan() {
  const navigate = useNavigate()
  const { patients, refresh, doctorField } = useCare()
  const { user } = useAuth()
  const [step, setStep] = useState(0)

  const [patientId, setPatientId] = useState('')
  const [newPatientName, setNewPatientName] = useState('')
  const [newPatientAge, setNewPatientAge] = useState('')
  const [patientDetails, setPatientDetails] = useState({ email: '', address: '', phone: '', blood_group: '', allergies: '' })
  const [medications, setMedications] = useState([{ name: '', time: '' }])
  const [recoveryType, setRecoveryType] = useState(doctorField || '')
  const [variables, setVariables] = useState(
    doctorField ? getTemplateFor(doctorField).map((v) => ({ ...v, enabled: true })) : []
  )
  const [duration, setDuration] = useState(42)
  const [checkInFrequency, setCheckInFrequency] = useState('Daily')
  const [created, setCreated] = useState(false)
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState('')

  const selectedPatient = patients.find((p) => p.id === patientId)
  const effectivePatientName =
    patientId === 'new' || !selectedPatient ? newPatientName.trim() : selectedPatient.name
  const effectivePatientAge =
    patientId === 'new' || !selectedPatient ? Number(newPatientAge) : selectedPatient.age

  const applyTemplate = (type) => {
    setRecoveryType(type)
    setVariables(getTemplateFor(type).map((v) => ({ ...v, enabled: true })))
  }

  const canProceed = useMemo(() => {
    if (step === 0) {
      if (patients.length === 0 || patientId === 'new') {
        return newPatientName.trim().length >= 2 && Number(newPatientAge) > 0
      }
      return !!patientId || (newPatientName.trim().length >= 2 && Number(newPatientAge) > 0)
    }
    if (step === 1) return !!recoveryType
    if (step === 2) return variables.some((v) => v.enabled)
    if (step === 3) return duration > 0
    return true
  }, [step, patientId, patients.length, newPatientName, newPatientAge, recoveryType, variables, duration])

  const updateVariable = (index, patch) => {
    setVariables((prev) => prev.map((v, i) => (i === index ? { ...v, ...patch } : v)))
  }

  const addCustomVariable = () => {
    setVariables((prev) => [
      ...prev,
      { name: 'New Variable', required: false, frequency: 'Daily', inputType: '0–10 Scale', enabled: true, custom: true },
    ])
  }

  const removeVariable = (index) => {
    setVariables((prev) => prev.filter((_, i) => i !== index))
  }

  const goNext = () => (step < STEPS.length - 1 ? setStep((s) => s + 1) : handleCreate())
  const goBack = () => setStep((s) => Math.max(0, s - 1))

  const handleCreate = async () => {
    setSaving(true)
    setSaveError('')
    try {
      await createPatient({
        name: effectivePatientName || 'New Patient',
        age: effectivePatientAge || 30,
        recovery_type: recoveryType,
        duration,
        doctor_id: user?.id || '',
        ...patientDetails,
        medications: medications.filter((medication) => medication.name.trim()).map((medication) => ({ ...medication, status: 'Pending' })),
        exercises: variables
          .filter((v) => v.enabled)
          .map((v) => ({ name: v.name, detail: v.inputType, status: 'Pending' })),
        next_appointment: {},
      })
      await refresh()
      setCreated(true)
    } catch (err) {
      setSaveError(err.message || 'Failed to create recovery plan. Please try again.')
    } finally {
      setSaving(false)
    }
  }

  if (created) {
    return (
      <div className="max-w-lg mx-auto card p-10 text-center mt-10">
        <div className="w-14 h-14 rounded-full bg-success-bg flex items-center justify-center mx-auto mb-5">
          <CheckCircle2 className="w-7 h-7 text-success-text" />
        </div>
        <h1 className="text-xl font-bold text-ink mb-2">Recovery plan created</h1>
        <p className="text-sm text-ink-muted mb-6">
          {effectivePatientName}&apos;s {recoveryType} recovery plan is now active and check-in
          reminders have been scheduled.
        </p>
        <div className="flex gap-3 justify-center">
          <button onClick={() => navigate('/app/patients')} className="btn-secondary">
            View Patients
          </button>
          <button onClick={() => navigate('/app')} className="btn-primary">
            Back to Dashboard
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="max-w-4xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div className="flex items-center gap-3">
          <button onClick={() => navigate('/app')} className="text-ink-muted hover:text-ink" aria-label="Close">
            <X className="w-5 h-5" />
          </button>
          <h1 className="text-lg font-bold text-ink">Create Recovery Plan</h1>
        </div>
        <button className="text-sm font-semibold text-primary hover:underline">Save as Draft</button>
      </div>

      {/* Stepper */}
      <div className="flex items-center mb-10 px-2">
        {STEPS.map((label, i) => (
          <div key={label} className="flex items-center flex-1 last:flex-none">
            <div className="flex flex-col items-center gap-2">
              <div
                className={`w-9 h-9 rounded-full flex items-center justify-center text-sm font-semibold shrink-0 border-2 ${
                  i < step
                    ? 'bg-primary border-primary text-white'
                    : i === step
                    ? 'border-primary text-primary bg-primary-container'
                    : 'border-border text-ink-muted bg-surface'
                }`}
              >
                {i < step ? <Check className="w-4 h-4" /> : i + 1}
              </div>
              <span className={`text-xs font-semibold ${i <= step ? 'text-primary' : 'text-ink-muted'}`}>
                {label}
              </span>
            </div>
            {i < STEPS.length - 1 && (
              <div className={`flex-1 h-0.5 mx-2 mb-5 ${i < step ? 'bg-primary' : 'bg-border'}`} />
            )}
          </div>
        ))}
      </div>

      {/* Step content */}
      <div className="card p-6 md:p-8 min-h-[420px]">
        {step === 0 && (
          <StepPatient
            patients={patients}
            patientId={patientId}
            setPatientId={setPatientId}
            newPatientName={newPatientName}
            setNewPatientName={setNewPatientName}
            newPatientAge={newPatientAge}
            setNewPatientAge={setNewPatientAge}
            patientDetails={patientDetails}
            setPatientDetails={setPatientDetails}
            medications={medications}
            setMedications={setMedications}
          />
        )}
        {step === 1 && (
          <StepRecoveryType recoveryType={recoveryType} onSelect={applyTemplate} />
        )}
        {step === 2 && (
          <StepVariables
            recoveryType={recoveryType}
            variables={variables}
            updateVariable={updateVariable}
            addCustomVariable={addCustomVariable}
            removeVariable={removeVariable}
          />
        )}
        {step === 3 && (
          <StepDuration
            duration={duration}
            setDuration={setDuration}
            checkInFrequency={checkInFrequency}
            setCheckInFrequency={setCheckInFrequency}
          />
        )}
        {step === 4 && (
          <StepReview
            patientName={effectivePatientName}
            recoveryType={recoveryType}
            variables={variables}
            duration={duration}
            checkInFrequency={checkInFrequency}
          />
        )}
      </div>

      {/* Footer nav */}
      {saveError && (
        <p className="text-sm text-red-600 mt-4 text-center">{saveError}</p>
      )}
      <div className="flex items-center justify-between mt-6">
        <button onClick={goBack} disabled={step === 0 || saving} className="btn-ghost border border-border disabled:opacity-40">
          <ChevronLeft className="w-4 h-4" />
          Back
        </button>
        <span className="text-sm text-ink-muted">
          Step {step + 1} of {STEPS.length}
        </span>
        <button onClick={goNext} disabled={!canProceed || saving} className="btn-primary disabled:opacity-50">
          {saving ? 'Creating…' : step === STEPS.length - 1 ? 'Create Recovery Plan' : `Next: ${STEPS[step + 1]}`}
          {step < STEPS.length - 1 && !saving && <ChevronRight className="w-4 h-4" />}
        </button>
      </div>
    </div>
  )
}

function StepPatient({
  patients,
  patientId,
  setPatientId,
  newPatientName,
  setNewPatientName,
  newPatientAge,
  setNewPatientAge,
  patientDetails,
  setPatientDetails,
  medications,
  setMedications,
}) {
  const isNew = patientId === 'new' || patients.length === 0

  return (
    <div>
      <h2 className="text-xl font-bold text-ink mb-1">Select Patient</h2>
      <p className="text-sm text-ink-muted mb-6">Choose an existing patient or register a new one for this recovery plan.</p>

      {patients.length > 0 && (
        <div className="mb-6">
          <p className="text-sm font-semibold text-ink mb-3">Existing Patients</p>
          <div className="grid sm:grid-cols-2 gap-3 mb-4">
            {patients.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => setPatientId(p.id)}
                className={`text-left p-4 rounded-md border-2 transition-colors ${
                  patientId === p.id ? 'border-primary bg-primary-container/40' : 'border-border hover:border-primary/40'
                }`}
              >
                <p className="font-semibold text-ink">{p.name}</p>
                <p className="text-sm text-ink-muted">{p.age} yrs · Currently: {p.recoveryType}</p>
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setPatientId('new')}
            className={`w-full py-2.5 px-4 text-sm font-semibold rounded-md border-2 transition-colors text-center ${
              patientId === 'new'
                ? 'border-primary bg-primary-container/40 text-primary'
                : 'border-dashed border-border text-ink-muted hover:border-primary/40'
            }`}
          >
            + Or create plan for a new patient
          </button>
        </div>
      )}

      {isNew && (
        <div className="space-y-4 max-w-md pt-2">
          {patients.length === 0 && (
            <p className="text-sm text-ink-variant bg-slate-50 border border-border p-3.5 rounded-md mb-2">
              No patients registered yet. Enter the patient details below to create their recovery profile.
            </p>
          )}
          <div>
            <label className="block text-sm font-medium text-ink-variant mb-1.5">Patient Full Name</label>
            <input
              type="text"
              className="input-field"
              placeholder="e.g. Jane Doe"
              value={newPatientName}
              onChange={(e) => setNewPatientName(e.target.value)}
            />
          </div>
          <div className="grid sm:grid-cols-2 gap-4">
            <Field label="Email"><input type="email" className="input-field" value={patientDetails.email} onChange={(e) => setPatientDetails({ ...patientDetails, email: e.target.value })} /></Field>
            <Field label="Phone number"><input className="input-field" value={patientDetails.phone} onChange={(e) => setPatientDetails({ ...patientDetails, phone: e.target.value })} /></Field>
          </div>
          <Field label="Address"><input className="input-field" value={patientDetails.address} onChange={(e) => setPatientDetails({ ...patientDetails, address: e.target.value })} /></Field>
          <div className="grid sm:grid-cols-2 gap-4">
            <Field label="Blood group"><input className="input-field" placeholder="e.g. O+" value={patientDetails.blood_group} onChange={(e) => setPatientDetails({ ...patientDetails, blood_group: e.target.value })} /></Field>
            <Field label="Allergies"><input className="input-field" placeholder="None known" value={patientDetails.allergies} onChange={(e) => setPatientDetails({ ...patientDetails, allergies: e.target.value })} /></Field>
          </div>
          <div className="border-t border-border pt-4">
            <p className="text-sm font-semibold text-ink mb-1">Current medications</p>
            <p className="text-xs text-ink-muted mb-3">Add medicines the patient is currently prescribed, including their scheduled time.</p>
            <div className="space-y-2">
              {medications.map((medication, index) => (
                <div key={index} className="flex gap-2">
                  <input className="input-field flex-1" placeholder="Medication name and dose" value={medication.name} onChange={(e) => setMedications(medications.map((item, i) => i === index ? { ...item, name: e.target.value } : item))} />
                  <input className="input-field w-28" placeholder="Time" value={medication.time} onChange={(e) => setMedications(medications.map((item, i) => i === index ? { ...item, time: e.target.value } : item))} />
                  {medications.length > 1 && <button type="button" className="btn-ghost border border-border px-3" onClick={() => setMedications(medications.filter((_, i) => i !== index))}>Remove</button>}
                </div>
              ))}
            </div>
            <button type="button" className="text-sm font-semibold text-primary mt-3" onClick={() => setMedications([...medications, { name: '', time: '' }])}>+ Add medication</button>
          </div>
          <div>
            <label className="block text-sm font-medium text-ink-variant mb-1.5">Patient Age</label>
            <input
              type="number"
              min={1}
              max={120}
              className="input-field"
              placeholder="e.g. 45"
              value={newPatientAge}
              onChange={(e) => setNewPatientAge(e.target.value)}
            />
          </div>
        </div>
      )}
    </div>
  )
}

function Field({ label, children }) {
  return <label className="block text-sm font-medium text-ink-variant mb-1.5"><span className="block mb-1.5">{label}</span>{children}</label>
}

function StepRecoveryType({ recoveryType, onSelect }) {
  return (
    <div>
      <h2 className="text-xl font-bold text-ink mb-1">Recovery Type</h2>
      <p className="text-sm text-ink-muted mb-6">
        Selecting a recovery type will pre-populate a default set of monitoring variables in the
        next step.
      </p>
      <div className="grid sm:grid-cols-2 gap-3">
        {RECOVERY_TYPES.map((type) => (
          <button
            key={type}
            type="button"
            onClick={() => onSelect(type)}
            className={`text-left px-4 py-3.5 rounded-md border-2 font-medium transition-colors ${
              recoveryType === type
                ? 'border-primary bg-primary-container/40 text-primary'
                : 'border-border text-ink-variant hover:border-primary/40'
            }`}
          >
            {type}
          </button>
        ))}
      </div>
    </div>
  )
}

function StepVariables({ recoveryType, variables, updateVariable, addCustomVariable, removeVariable }) {
  return (
    <div>
      <h2 className="text-xl font-bold text-ink mb-1">Monitoring Variables</h2>
      <p className="text-sm text-ink-muted mb-5">
        Select and configure the specific metrics to track for this recovery plan.
      </p>

      {recoveryType && (
        <div className="flex items-start gap-3 bg-primary-container/40 border border-primary/20 rounded-md p-4 mb-5">
          <Sparkles className="w-5 h-5 text-primary shrink-0 mt-0.5" />
          <p className="text-sm text-ink-variant">
            <span className="font-semibold text-ink">Default template applied.</span> Based on your
            selection of <span className="font-semibold text-ink">{recoveryType}</span>, standard
            monitoring variables have been pre-populated. Adjust them below as needed.
          </p>
        </div>
      )}

      <div className="space-y-3">
        {variables.map((v, i) => (
          <div key={`${v.name}-${i}`} className="border border-border rounded-md p-4 flex flex-wrap items-center gap-3">
            <GripVertical className="w-4 h-4 text-ink-muted shrink-0" />

            <button
              type="button"
              role="switch"
              aria-checked={v.enabled}
              onClick={() => updateVariable(i, { enabled: !v.enabled })}
              className={`w-10 h-5.5 rounded-full relative transition-colors shrink-0 ${v.enabled ? 'bg-primary' : 'bg-slate-300'}`}
              style={{ height: 22 }}
            >
              <span
                className="absolute top-0.5 w-4.5 h-4.5 bg-white rounded-full shadow transition-transform"
                style={{ width: 18, height: 18, transform: v.enabled ? 'translateX(20px)' : 'translateX(2px)' }}
              />
            </button>

            {v.custom ? (
              <input
                className="input-field flex-1 min-w-[140px] font-semibold"
                value={v.name}
                onChange={(e) => updateVariable(i, { name: e.target.value })}
              />
            ) : (
              <span className="font-semibold text-ink flex-1 min-w-[140px]">{v.name}</span>
            )}

            <select
              className="input-field w-auto py-1.5 text-xs font-semibold"
              value={v.required ? 'Required' : 'Optional'}
              onChange={(e) => updateVariable(i, { required: e.target.value === 'Required' })}
              disabled={!v.enabled}
            >
              <option>Required</option>
              <option>Optional</option>
            </select>

            <select
              className="input-field w-auto py-1.5 text-xs font-semibold"
              value={v.frequency}
              onChange={(e) => updateVariable(i, { frequency: e.target.value })}
              disabled={!v.enabled}
            >
              {FREQUENCIES.map((f) => (
                <option key={f}>{f}</option>
              ))}
            </select>

            <span className="text-xs font-semibold text-ink-variant bg-slate-100 rounded-full px-3 py-1.5">
              {v.inputType}
            </span>

            <button
              onClick={() => removeVariable(i)}
              className="text-ink-muted hover:text-danger ml-auto"
              aria-label={`Remove ${v.name}`}
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        ))}

        <button
          type="button"
          onClick={addCustomVariable}
          className="w-full border-2 border-dashed border-border rounded-md py-3.5 flex items-center justify-center gap-2 text-primary font-semibold text-sm hover:bg-primary-container/30"
        >
          <Plus className="w-4 h-4" />
          Add Custom Variable
        </button>
      </div>
    </div>
  )
}

function StepDuration({ duration, setDuration, checkInFrequency, setCheckInFrequency }) {
  return (
    <div>
      <h2 className="text-xl font-bold text-ink mb-1">Recovery Duration</h2>
      <p className="text-sm text-ink-muted mb-6">
        Set the expected recovery window and how often the patient should check in.
      </p>

      <div className="max-w-sm space-y-6">
        <label className="block">
          <span className="block text-sm font-medium text-ink-variant mb-1.5">Recovery duration (days)</span>
          <input
            type="number"
            min={1}
            className="input-field"
            value={duration}
            onChange={(e) => setDuration(Number(e.target.value))}
          />
        </label>

        <div>
          <span className="block text-sm font-medium text-ink-variant mb-2">Check-in frequency</span>
          <div className="flex gap-2">
            {FREQUENCIES.map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => setCheckInFrequency(f)}
                className={`flex-1 py-2.5 rounded-control border-2 text-sm font-semibold transition-colors ${
                  checkInFrequency === f
                    ? 'border-primary bg-primary-container/40 text-primary'
                    : 'border-border text-ink-variant hover:border-primary/40'
                }`}
              >
                {f}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

function StepReview({ patientName, recoveryType, variables, duration, checkInFrequency }) {
  const enabledVariables = variables.filter((v) => v.enabled)
  return (
    <div>
      <h2 className="text-xl font-bold text-ink mb-1">Review Plan</h2>
      <p className="text-sm text-ink-muted mb-6">Confirm the details before creating this recovery plan.</p>

      <div className="space-y-5">
        <ReviewRow label="Patient" value={patientName || '—'} />
        <ReviewRow label="Recovery Type" value={recoveryType || '—'} />
        <ReviewRow label="Duration" value={`${duration} days`} />
        <ReviewRow label="Check-in Frequency" value={checkInFrequency} />

        <div>
          <p className="label-caps mb-2">Monitoring Variables ({enabledVariables.length})</p>
          <div className="flex flex-wrap gap-2">
            {enabledVariables.map((v) => (
              <span
                key={v.name}
                className="inline-flex items-center gap-1.5 bg-slate-100 rounded-full px-3 py-1.5 text-xs font-medium text-ink-variant"
              >
                {v.name}
                {v.required && <span className="text-primary font-semibold">· Required</span>}
              </span>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

function ReviewRow({ label, value }) {
  return (
    <div className="flex items-center justify-between border-b border-border pb-3">
      <span className="text-sm text-ink-muted">{label}</span>
      <span className="text-sm font-semibold text-ink">{value}</span>
    </div>
  )
}
