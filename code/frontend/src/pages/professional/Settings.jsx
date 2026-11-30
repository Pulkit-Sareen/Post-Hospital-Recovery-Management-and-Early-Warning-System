import { useEffect, useState } from 'react'
import {
  Settings as SettingsIcon,
  Save,
  CheckCircle2,
  AlertTriangle,
  Cpu,
  Bell,
  Building2,
  Phone,
  Thermometer,
  ShieldCheck,
  Flame,
  Info,
} from 'lucide-react'
import { useAuth } from '../../contexts/AuthContext.jsx'
import { fetchSettings, updateSettings } from '../../lib/careApi.js'
import { fetchModelFeatures } from '../../lib/checkInApi.js'

export default function Settings() {
  const { user } = useAuth()

  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [saveSuccess, setSaveSuccess] = useState(false)
  const [error, setError] = useState('')

  // Settings state
  const [clinicName, setClinicName] = useState('RecoverCare Surgical Recovery Center')
  const [feverThreshold, setFeverThreshold] = useState(38.0)
  const [painSpikeThreshold, setPainSpikeThreshold] = useState(2.0)
  const [mobilityDropThreshold, setMobilityDropThreshold] = useState(15.0)
  const [mlConfidenceThreshold, setMlConfidenceThreshold] = useState(0.75)
  const [emailNotifications, setEmailNotifications] = useState(true)
  const [smsAlerts, setSmsAlerts] = useState(false)
  const [emergencyPhone, setEmergencyPhone] = useState('+1 (800) 555-CARE')

  // Model features metadata
  const [modelMeta, setModelMeta] = useState(null)

  useEffect(() => {
    let mounted = true
    async function loadData() {
      try {
        const [settingsData, featuresData] = await Promise.all([
          fetchSettings().catch(() => ({})),
          fetchModelFeatures().catch(() => null),
        ])

        if (mounted) {
          if (settingsData.clinic_name) setClinicName(settingsData.clinic_name)
          if (settingsData.fever_threshold_c != null) setFeverThreshold(settingsData.fever_threshold_c)
          if (settingsData.pain_spike_threshold != null) setPainSpikeThreshold(settingsData.pain_spike_threshold)
          if (settingsData.mobility_drop_threshold != null) setMobilityDropThreshold(settingsData.mobility_drop_threshold)
          if (settingsData.ml_confidence_threshold != null) setMlConfidenceThreshold(settingsData.ml_confidence_threshold)
          if (settingsData.email_notifications != null) setEmailNotifications(settingsData.email_notifications)
          if (settingsData.sms_alerts != null) setSmsAlerts(settingsData.sms_alerts)
          if (settingsData.emergency_phone) setEmergencyPhone(settingsData.emergency_phone)

          setModelMeta(featuresData)
        }
      } catch (err) {
        if (mounted) setError('Failed to load settings.')
      } finally {
        if (mounted) setLoading(false)
      }
    }
    loadData()
    return () => {
      mounted = false
    }
  }, [])

  const handleSave = async (e) => {
    e.preventDefault()
    setSaving(true)
    setError('')
    setSaveSuccess(false)

    try {
      await updateSettings({
        clinic_name: clinicName,
        fever_threshold_c: Number(feverThreshold),
        pain_spike_threshold: Number(painSpikeThreshold),
        mobility_drop_threshold: Number(mobilityDropThreshold),
        ml_confidence_threshold: Number(mlConfidenceThreshold),
        email_notifications: emailNotifications,
        sms_alerts: smsAlerts,
        emergency_phone: emergencyPhone,
      })
      setSaveSuccess(true)
      setTimeout(() => setSaveSuccess(false), 3000)
    } catch (err) {
      setError(err.message || 'Failed to save settings.')
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return <p className="text-ink-muted">Loading settings and configuration…</p>
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold text-ink flex items-center gap-2.5">
            <SettingsIcon className="w-7 h-7 text-primary" />
            Clinical Practice & Decision Settings
          </h1>
          <p className="text-ink-muted mt-1">
            Configure clinical complication alert limits, ML confidence triggers, and practice details.
          </p>
        </div>

        {saveSuccess && (
          <div className="flex items-center gap-2 px-4 py-2 rounded-control bg-emerald-50 text-emerald-700 text-sm font-semibold border border-emerald-200 animate-in fade-in">
            <CheckCircle2 className="w-4 h-4" />
            Settings saved successfully!
          </div>
        )}
      </div>

      {error && (
        <div className="bg-danger-bg text-danger-text p-4 rounded-md text-sm font-semibold">
          {error}
        </div>
      )}

      <form onSubmit={handleSave} className="space-y-6">
        {/* Clinician Profile Overview */}
        <div className="card p-6">
          <h2 className="text-base font-bold text-ink mb-1 flex items-center gap-2">
            <Building2 className="w-4 h-4 text-primary" />
            Attending Clinician & Practice Profile
          </h2>
          <p className="text-xs text-ink-muted mb-4">
            Practice credentials associated with your active professional session.
          </p>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-ink-variant uppercase tracking-wider mb-1.5">
                Practitioner Name
              </label>
              <input
                type="text"
                disabled
                className="input-field bg-slate-50 cursor-not-allowed"
                value={user?.name || 'Dr. Practitioner'}
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-ink-variant uppercase tracking-wider mb-1.5">
                Specialty / Department
              </label>
              <input
                type="text"
                disabled
                className="input-field bg-slate-50 cursor-not-allowed"
                value={user?.title || 'Surgery Department'}
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-ink-variant uppercase tracking-wider mb-1.5">
                Clinic / Hospital Name
              </label>
              <input
                type="text"
                className="input-field"
                value={clinicName}
                onChange={(e) => setClinicName(e.target.value)}
                required
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-ink-variant uppercase tracking-wider mb-1.5">
                Emergency On-Call Phone
              </label>
              <input
                type="text"
                className="input-field"
                value={emergencyPhone}
                onChange={(e) => setEmergencyPhone(e.target.value)}
                required
              />
            </div>
          </div>
        </div>

        {/* Clinical Warning & Early Alert Thresholds */}
        <div className="card p-6">
          <h2 className="text-base font-bold text-ink mb-1 flex items-center gap-2">
            <Thermometer className="w-4 h-4 text-primary" />
            Clinical Early-Warning Thresholds
          </h2>
          <p className="text-xs text-ink-muted mb-4">
            Configure automated triage flags that trigger clinician reviews upon check-in submission.
          </p>

          <div className="grid sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-ink-variant uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
                <Flame className="w-3.5 h-3.5 text-rose-500" />
                Fever Limit (°C)
              </label>
              <input
                type="number"
                step="0.1"
                min="36.5"
                max="41.0"
                className="input-field font-semibold"
                value={feverThreshold}
                onChange={(e) => setFeverThreshold(e.target.value)}
                required
              />
              <span className="text-[11px] text-ink-muted mt-1 block">
                Default: 38.0°C (~100.4°F)
              </span>
            </div>

            <div>
              <label className="block text-xs font-semibold text-ink-variant uppercase tracking-wider mb-1.5">
                Pain Spike Trigger (Delta)
              </label>
              <input
                type="number"
                step="0.5"
                min="1.0"
                max="5.0"
                className="input-field font-semibold"
                value={painSpikeThreshold}
                onChange={(e) => setPainSpikeThreshold(e.target.value)}
                required
              />
              <span className="text-[11px] text-ink-muted mt-1 block">
                Flag when pain jumps ≥ {painSpikeThreshold} pts
              </span>
            </div>

            <div>
              <label className="block text-xs font-semibold text-ink-variant uppercase tracking-wider mb-1.5">
                Mobility Drop Trigger (%)
              </label>
              <input
                type="number"
                step="1"
                min="5"
                max="30"
                className="input-field font-semibold"
                value={mobilityDropThreshold}
                onChange={(e) => setMobilityDropThreshold(e.target.value)}
                required
              />
              <span className="text-[11px] text-ink-muted mt-1 block">
                Flag when mobility drops ≥ {mobilityDropThreshold}%
              </span>
            </div>
          </div>
        </div>

        {/* Machine Learning Model Decision-Support Settings */}
        <div className="card p-6">
          <div className="flex items-start justify-between gap-3 mb-4">
            <div>
              <h2 className="text-base font-bold text-ink flex items-center gap-2">
                <Cpu className="w-4 h-4 text-primary" />
                ML Trajectory Intelligence & Guardrails
              </h2>
              <p className="text-xs text-ink-muted mt-0.5">
                Model confidence parameters and decision-support verification safeguards.
              </p>
            </div>
            <span className="badge bg-primary-container text-primary font-semibold text-xs">
              Model v1.0.0
            </span>
          </div>

          <div className="grid sm:grid-cols-2 gap-4 mb-4">
            <div>
              <label className="block text-xs font-semibold text-ink-variant uppercase tracking-wider mb-1.5">
                ML Confidence Flag Threshold
              </label>
              <div className="flex items-center gap-3">
                <input
                  type="range"
                  min="0.5"
                  max="0.95"
                  step="0.05"
                  value={mlConfidenceThreshold}
                  onChange={(e) => setMlConfidenceThreshold(Number(e.target.value))}
                  className="w-full accent-primary"
                />
                <span className="text-sm font-bold text-primary min-w-[45px]">
                  {Math.round(mlConfidenceThreshold * 100)}%
                </span>
              </div>
              <span className="text-[11px] text-ink-muted mt-1 block">
                Flags classification for secondary clinician audit if confidence is under {Math.round(mlConfidenceThreshold * 100)}%.
              </span>
            </div>

            <div className="bg-slate-50 border border-border rounded-md p-3.5 text-xs text-ink-variant space-y-1">
              <p className="font-semibold text-ink flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-primary" />
                Active Model Pipeline
              </p>
              <p>Architecture: Random Forest (300 estimators)</p>
              <p>Supported Procedures: 4 procedures (Appendectomy, C-Section, CABG, Knee)</p>
              <p>Feature Vectors: {modelMeta?.features?.length || 17} engineered variables</p>
            </div>
          </div>
        </div>

        {/* Alert Notifications */}
        <div className="card p-6">
          <h2 className="text-base font-bold text-ink mb-1 flex items-center gap-2">
            <Bell className="w-4 h-4 text-primary" />
            Notification Preferences
          </h2>
          <p className="text-xs text-ink-muted mb-4">
            Automated alerts dispatched when acute recovery anomalies are detected.
          </p>

          <div className="space-y-3">
            <label className="flex items-center gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={emailNotifications}
                onChange={(e) => setEmailNotifications(e.target.checked)}
                className="w-4 h-4 accent-primary rounded"
              />
              <span className="text-sm font-medium text-ink">
                Email Alert Summaries for High-Severity Trajectory Deviations
              </span>
            </label>

            <label className="flex items-center gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={smsAlerts}
                onChange={(e) => setSmsAlerts(e.target.checked)}
                className="w-4 h-4 accent-primary rounded"
              />
              <span className="text-sm font-medium text-ink">
                SMS Urgent Pager for Elevated Fever (&gt; {feverThreshold}°C)
              </span>
            </label>
          </div>
        </div>

        <div className="flex justify-end pt-2">
          <button type="submit" disabled={saving} className="btn-primary px-8">
            <Save className="w-4 h-4" />
            {saving ? 'Saving changes…' : 'Save Settings'}
          </button>
        </div>
      </form>
    </div>
  )
}
