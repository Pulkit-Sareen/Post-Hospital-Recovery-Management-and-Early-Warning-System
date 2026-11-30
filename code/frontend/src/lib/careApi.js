/**
 * Care data and patient management API client.
 * All calls go to the FastAPI backend via the Vite /api proxy.
 */

const API_BASE = import.meta.env.VITE_API_URL || '/api'

// ---------------------------------------------------------------------------
// Recovery type templates — mirrors backend SURGERY_TYPES
// ---------------------------------------------------------------------------

export const RECOVERY_TYPES = [
  'Knee Replacement',
  'Appendectomy',
  'C-Section',
  'CABG',
]

const TEMPLATES = {
  'Knee Replacement': [
    { name: 'Pain Level', required: true, frequency: 'Daily', inputType: '0-10 Scale' },
    { name: 'Mobility', required: true, frequency: 'Daily', inputType: 'ROM Degrees' },
    { name: 'Swelling', required: false, frequency: 'Daily', inputType: 'Visual (Mild/Mod/Sev)' },
    { name: 'Exercise / Physiotherapy', required: true, frequency: 'Daily', inputType: 'Completion Status' },
  ],
  Appendectomy: [
    { name: 'Pain Level', required: true, frequency: 'Daily', inputType: '0-10 Scale' },
    { name: 'Wound Site', required: true, frequency: 'Daily', inputType: 'Visual (Mild/Mod/Sev)' },
    { name: 'Activity Level', required: true, frequency: 'Daily', inputType: 'Completion Status' },
    { name: 'Nausea', required: false, frequency: 'Daily', inputType: 'Yes/No' },
  ],
  'C-Section': [
    { name: 'Incision Condition', required: true, frequency: 'Daily', inputType: 'Visual (Mild/Mod/Sev)' },
    { name: 'Pain Level', required: true, frequency: 'Daily', inputType: '0-10 Scale' },
    { name: 'Mobility', required: true, frequency: 'Daily', inputType: 'Completion Status' },
    { name: 'Bleeding', required: true, frequency: 'Daily', inputType: 'Visual (Mild/Mod/Sev)' },
  ],
  CABG: [
    { name: 'Chest Pain', required: true, frequency: 'Daily', inputType: '0-10 Scale' },
    { name: 'Breathing Difficulty', required: true, frequency: 'Daily', inputType: 'Yes/No' },
    { name: 'Exercise / Walking', required: true, frequency: 'Daily', inputType: 'Completion Status' },
    { name: 'Swelling (Legs/Ankles)', required: false, frequency: 'Daily', inputType: 'Visual (Mild/Mod/Sev)' },
  ],
}

export function getTemplateFor(recoveryType) {
  return TEMPLATES[recoveryType] || TEMPLATES['Knee Replacement']
}

// ---------------------------------------------------------------------------
// API helpers
// ---------------------------------------------------------------------------

function authHeaders() {
  const token =
    localStorage.getItem('recovercare_token') ||
    sessionStorage.getItem('recovercare_token') ||
    null
  return token ? { Authorization: `Bearer ${token}` } : {}
}

async function apiFetch(path, options = {}) {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: { 'Content-Type': 'application/json', ...authHeaders(), ...options.headers },
    ...options,
  })
  if (!res.ok) {
    const body = await res.json().catch(() => ({}))
    throw new Error(body.detail || `Request failed (${res.status})`)
  }
  return res.json()
}

// ---------------------------------------------------------------------------
// Care data
// ---------------------------------------------------------------------------

export async function fetchCareData(params = {}) {
  const query = new URLSearchParams()
  if (params.surgery_type) query.set('surgery_type', params.surgery_type)
  if (params.doctor_id) query.set('doctor_id', params.doctor_id)
  const qs = query.toString() ? `?${query.toString()}` : ''
  return apiFetch(`/care${qs}`)
}

// ---------------------------------------------------------------------------
// Patient management
// ---------------------------------------------------------------------------

/**
 * Create a new patient from the professional CreatePlan wizard.
 *
 * @param {object} planData - Form data from the CreatePlan wizard
 * @returns {Promise<object>} The created patient record
 */
export async function createPatient(planData) {
  return apiFetch('/patients', {
    method: 'POST',
    body: JSON.stringify(planData),
  })
}

export async function addCareTeamNote(patientId, message) {
  return apiFetch(`/patients/${patientId}/notes`, {
    method: 'POST',
    body: JSON.stringify({ message }),
  })
}

export async function updatePatientMedications(patientId, medications) {
  return apiFetch(`/patients/${patientId}/medications`, {
    method: 'PUT',
    body: JSON.stringify({ medications }),
  })
}

export async function createDoctor(doctorData) {
  return apiFetch('/doctors', {
    method: 'POST',
    body: JSON.stringify(doctorData),
  })
}

// ---------------------------------------------------------------------------
// Practice Settings & Configuration
// ---------------------------------------------------------------------------

export async function fetchSettings() {
  return apiFetch('/settings')
}

export async function updateSettings(settingsData) {
  return apiFetch('/settings', {
    method: 'PUT',
    body: JSON.stringify(settingsData),
  })
}

// ---------------------------------------------------------------------------
// Appointments
// ---------------------------------------------------------------------------

export async function scheduleAppointment(appointmentData) {
  return apiFetch('/appointments', {
    method: 'POST',
    body: JSON.stringify(appointmentData),
  })
}

// ---------------------------------------------------------------------------
// Alerts
// ---------------------------------------------------------------------------

export async function dismissAlertApi(alertId) {
  return apiFetch(`/alerts/${alertId}/dismiss`, {
    method: 'POST',
  })
}
