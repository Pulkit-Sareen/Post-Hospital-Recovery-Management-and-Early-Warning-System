import { useState } from 'react'
import { Navigate } from 'react-router-dom'
import { Stethoscope, UserPlus } from 'lucide-react'
import { RECOVERY_TYPES, createDoctor } from '../../lib/careApi.js'
import { useCare } from '../../contexts/CareContext.jsx'

const INITIAL_FORM = { name: '', email: '', password: '', specialty: '', surgery_type: '', license_number: '', phone: '', address: '' }

export default function Doctors() {
  const { isAdmin, doctors, refresh } = useCare()
  const [form, setForm] = useState(INITIAL_FORM)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  if (!isAdmin) return <Navigate to="/app" replace />

  const update = (key, value) => setForm((current) => ({ ...current, [key]: value }))
  const submit = async (event) => {
    event.preventDefault()
    setSaving(true)
    setError('')
    setMessage('')
    try {
      await createDoctor(form)
      await refresh()
      setForm(INITIAL_FORM)
      setMessage('Doctor account and directory profile created.')
    } catch (requestError) {
      setError(requestError.message || 'Unable to add doctor.')
    } finally {
      setSaving(false)
    }
  }

  return <div className="max-w-5xl mx-auto space-y-6">
    <div><h1 className="text-2xl md:text-3xl font-bold text-ink flex items-center gap-2"><Stethoscope className="w-7 h-7 text-primary" /> Doctor Directory</h1><p className="text-ink-muted mt-1">Add a clinician with their account credentials and professional profile.</p></div>
    <div className="grid lg:grid-cols-[1fr_0.75fr] gap-6">
      <form onSubmit={submit} className="card p-6 space-y-4">
        <h2 className="font-bold text-ink">Add Doctor</h2>
        <div className="grid sm:grid-cols-2 gap-4">
          <Field label="Full name"><input required className="input-field" value={form.name} onChange={(e) => update('name', e.target.value)} placeholder="Dr. Jane Doe" /></Field>
          <Field label="Professional email"><input required type="email" className="input-field" value={form.email} onChange={(e) => update('email', e.target.value)} /></Field>
          <Field label="Temporary password">
            <input required minLength="8" type="password" className="input-field" value={form.password} onChange={(e) => update('password', e.target.value)} />
            <span className="text-xs text-ink-muted mt-1 block">At least 8 characters.</span>
          </Field>
          <Field label="Specialty / department"><input required className="input-field" value={form.specialty} onChange={(e) => update('specialty', e.target.value)} placeholder="Orthopedic Surgery" /></Field>
          <Field label="Recovery specialty"><select required className="input-field" value={form.surgery_type} onChange={(e) => update('surgery_type', e.target.value)}><option value="">Select specialty</option>{RECOVERY_TYPES.map((type) => <option key={type}>{type}</option>)}</select></Field>
          <Field label="License number"><input required className="input-field" value={form.license_number} onChange={(e) => update('license_number', e.target.value)} /></Field>
          <Field label="Phone number"><input required className="input-field" value={form.phone} onChange={(e) => update('phone', e.target.value)} /></Field>
          <Field label="Clinic address"><input required className="input-field" value={form.address} onChange={(e) => update('address', e.target.value)} /></Field>
        </div>
        {error && <p className="text-sm text-danger">{error}</p>}
        {message && <p className="text-sm text-success-text">{message}</p>}
        <button disabled={saving} className="btn-primary disabled:opacity-50"><UserPlus className="w-4 h-4" />{saving ? 'Creating…' : 'Create doctor account'}</button>
      </form>
      <div className="card p-6"><h2 className="font-bold text-ink mb-4">Current Doctors ({doctors?.length || 0})</h2><div className="space-y-3">{doctors?.map((doctor) => <div key={doctor.id} className="border-b border-border pb-3 last:border-0"><p className="font-semibold text-ink text-sm">{doctor.name}</p><p className="text-xs text-ink-muted">{doctor.specialty || doctor.title} · {doctor.surgery_type}</p><p className="text-xs text-ink-muted mt-1">{doctor.email}</p></div>)}</div></div>
    </div>
  </div>
}

function Field({ label, children }) { return <label className="block text-sm font-medium text-ink-variant"><span className="block mb-1.5">{label}</span>{children}</label> }
