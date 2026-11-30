import { useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { AlertTriangle, Check, ChevronLeft, ImagePlus, X } from 'lucide-react'
import { getTemplateFor } from '../../lib/careApi.js'
import { useCare } from '../../contexts/CareContext.jsx'
import { useAuth } from '../../contexts/AuthContext.jsx'
import { submitCheckIn, uploadCheckInImage } from '../../lib/checkInApi.js'

const DUPLICATE_LATER_NAMES = ['Pain Level', 'Fatigue', 'Energy']
const FEVER_THRESHOLD_C = 38.0 // ~100.4°F clinical fever threshold

function filterSpecificVariables(recoveryType) {
  return getTemplateFor(recoveryType)
    .filter((v) => !DUPLICATE_LATER_NAMES.some((d) => v.name.toLowerCase() === d.toLowerCase()))
    .slice(0, 4)
}

export default function CheckIn() {
  const { user } = useAuth()
  const { patients, refresh } = useCare()
  const patient = patients.find((p) => p.id === user?.id || p.email === user?.email) || patients[0]
  const navigate = useNavigate()
  const [step, setStep] = useState(0)
  const [submitted, setSubmitted] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState('')
  const [prediction, setPrediction] = useState(null)

  const [feeling, setFeeling] = useState(7)
  const [pain, setPain] = useState(2)
  const [energy, setEnergy] = useState(6)

  const [medsTaken, setMedsTaken] = useState('')
  const [exercisesDone, setExercisesDone] = useState('')
  const [sleep, setSleep] = useState('')

  const specificVariables = filterSpecificVariables(patient?.recoveryType || 'Knee Replacement')
  const [specificValues, setSpecificValues] = useState({})
  const [swellingImage, setSwellingImage] = useState(null)
  const [swellingImagePreview, setSwellingImagePreview] = useState(null)

  const [temperature, setTemperature] = useState('')
  const [hasSymptoms, setHasSymptoms] = useState('')
  const [symptoms, setSymptoms] = useState([])
  const [symptomImage, setSymptomImage] = useState(null)
  const [symptomImagePreview, setSymptomImagePreview] = useState(null)
  const [note, setNote] = useState('')

  const swellingInputRef = useRef(null)
  const symptomInputRef = useRef(null)

  const symptomOptions = ['Fever', 'Increased redness', 'Discharge', 'Numbness', 'Shortness of breath']
  const stepTitles = ['General Recovery', 'Recovery Activities', `${patient?.recoveryType || 'Knee Replacement'} Check-in`, 'Symptoms']
  const totalSteps = stepTitles.length

  const parsedTemperature = temperature === '' ? null : Number(temperature)
  const hasFever =
    parsedTemperature !== null && !Number.isNaN(parsedTemperature) && parsedTemperature > FEVER_THRESHOLD_C

  const toggleSymptom = (s) => {
    setSymptoms((prev) => (prev.includes(s) ? prev.filter((x) => x !== s) : [...prev, s]))
  }

  const handleImageSelect = (file, setFile, setPreview) => {
    if (!file || !file.type.startsWith('image/')) return
    setFile(file)
    setPreview(URL.createObjectURL(file))
  }

  const clearImage = (setFile, setPreview, preview) => {
    setFile(null)
    if (preview) URL.revokeObjectURL(preview)
    setPreview(null)
  }

  const canProceed = () => {
    if (step === 1) return medsTaken && exercisesDone && sleep
    if (step === 3) return hasSymptoms
    return true
  }

  const handleSubmit = async () => {
    setSubmitting(true)
    setSubmitError('')

    try {
      let swellingImageUrl = null
      let symptomImageUrl = null

      if (swellingImage) {
        const upload = await uploadCheckInImage(swellingImage, 'swelling')
        swellingImageUrl = upload.url
      }
      if (symptomImage) {
        const upload = await uploadCheckInImage(symptomImage, 'symptom')
        symptomImageUrl = upload.url
      }

      const payload = {
        patient_id: patient.id,
        surgery_type: patient.recoveryType,
        recovery_day: patient.day,
        feeling,
        pain,
        energy,
        meds_taken: medsTaken,
        exercises_done: exercisesDone,
        sleep,
        specific_values: specificValues,
        temperature_celsius: parsedTemperature,
        has_symptoms: hasSymptoms,
        symptoms,
        note,
        swelling_image: swellingImageUrl,
        symptom_image: symptomImageUrl,
      }

      const result = await submitCheckIn(payload)
      await refresh()
      setPrediction(result)
      setSubmitted(true)
    } catch (err) {
      setSubmitError(err.message || 'Something went wrong. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  const goNext = () => {
    if (step < totalSteps - 1) {
      setStep((s) => s + 1)
    } else {
      handleSubmit()
    }
  }

  const goBack = () => (step === 0 ? navigate('/patient') : setStep((s) => s - 1))

  if (submitted) {
    return (
      <div className="text-center py-16">
        <div className="w-16 h-16 rounded-full bg-success-bg flex items-center justify-center mx-auto mb-5">
          <Check className="w-8 h-8 text-success-text" />
        </div>
        <h1 className="text-xl font-bold text-ink mb-2">Check-in completed</h1>
        <p className="text-sm text-ink-muted mb-4">Your recovery data has been updated.</p>

        {prediction && (
          <div className="card p-5 text-left mb-6 max-w-md mx-auto">
            <p className="text-xs font-semibold text-ink-muted uppercase tracking-wide mb-1">Recovery trajectory</p>
            <p className="text-lg font-bold text-primary mb-1">{prediction.trajectory}</p>
            <p className="text-sm text-ink-muted">
              Confidence: {Math.round(prediction.confidence * 100)}%
            </p>
            {prediction.fever_alert && (
              <div className="mt-3 flex items-start gap-2 rounded-control bg-red-50 border border-red-200 p-3 text-sm text-red-700">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>Elevated temperature detected. Your care team has been notified.</span>
              </div>
            )}
          </div>
        )}

        <button onClick={() => navigate('/patient')} className="btn-primary px-8">
          Back to Dashboard
        </button>
      </div>
    )
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <button onClick={goBack} className="text-ink-muted hover:text-ink flex items-center gap-1 text-sm">
          <ChevronLeft className="w-4 h-4" />
          {step === 0 ? 'Cancel' : 'Back'}
        </button>
        <span className="text-xs font-semibold text-ink-muted">
          Step {step + 1} of {totalSteps}
        </span>
      </div>

      <div className="h-1.5 rounded-full bg-slate-100 overflow-hidden mb-7">
        <div
          className="h-full bg-primary rounded-full transition-all"
          style={{ width: `${((step + 1) / totalSteps) * 100}%` }}
        />
      </div>

      <h1 className="text-xl font-bold text-ink mb-6">{stepTitles[step]}</h1>

      {step === 0 && (
        <div className="space-y-8">
          <SliderQuestion
            label="How are you feeling about your recovery today?"
            help="Choose 0 if you feel very unwell and 10 if you feel as well as you could expect during recovery."
            value={feeling}
            onChange={setFeeling}
          />
          <SliderQuestion label="How much pain are you experiencing?" help="Choose 0 for no pain and 10 for the worst pain you can imagine right now." value={pain} onChange={setPain} inverted />
          <SliderQuestion label="How is your energy today?" help="Choose 0 if you have no energy and 10 if your energy feels close to normal." value={energy} onChange={setEnergy} />
        </div>
      )}

      {step === 1 && (
        <div className="space-y-7">
          <ChoiceQuestion
            label="Did you take your medications as prescribed?"
            options={['Yes', 'Partially', 'No', 'Not applicable']}
            help="Choose Yes if you took every prescribed dose, Partially if you missed or delayed one or more doses, No if you took none, or Not applicable if you have no medication due today."
            value={medsTaken}
            onChange={setMedsTaken}
          />
          <ChoiceQuestion
            label="Did you complete your prescribed exercises?"
            options={['Completed', 'Partially', 'Not completed', 'Not applicable']}
            help="Choose Completed if you finished the planned activity, Partially if you did some of it, Not completed if you did none, or Not applicable if none was scheduled today."
            value={exercisesDone}
            onChange={setExercisesDone}
          />
          <ChoiceQuestion
            label="How well did you sleep?"
            options={['Very Poor', 'Poor', 'Average', 'Good', 'Very Good']}
            help="Very Poor means almost no restful sleep; Average means some interruptions; Very Good means you slept soundly and woke feeling rested."
            value={sleep}
            onChange={setSleep}
          />
        </div>
      )}

      {step === 2 && (
        <div className="space-y-7">
          <p className="text-sm text-ink-muted -mt-3">
            These questions are specific to your {patient?.recoveryType} recovery plan.
          </p>
          {specificVariables.map((v) => (
            <SpecificQuestion
              key={v.name}
              variable={v}
              value={specificValues[v.name]}
              onChange={(val) => setSpecificValues((prev) => ({ ...prev, [v.name]: val }))}
              showImageUpload={v.name.toLowerCase().includes('swelling')}
              imagePreview={swellingImagePreview}
              onImageSelect={(file) => handleImageSelect(file, setSwellingImage, setSwellingImagePreview)}
              onImageClear={() => clearImage(setSwellingImage, setSwellingImagePreview, swellingImagePreview)}
              inputRef={swellingInputRef}
            />
          ))}
        </div>
      )}

      {step === 3 && (
        <div className="space-y-6">
          <div>
            <label className="block text-sm font-medium text-ink-variant mb-2">
              Body temperature (°C)
            </label>
            <p className="text-xs text-ink-muted mb-2">Enter the reading from your thermometer; 38.0°C (100.4°F) or higher can indicate a fever.</p>
            <input
              type="number"
              step="0.1"
              min="35"
              max="45"
              className="input-field"
              placeholder="e.g. 36.8"
              value={temperature}
              onChange={(e) => setTemperature(e.target.value)}
            />
            {hasFever && (
              <div className="mt-2 flex items-start gap-2 rounded-control bg-red-50 border border-red-200 p-3 text-sm text-red-700">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>
                  Temperature above {FEVER_THRESHOLD_C}°C (~100°F) — this may indicate a fever. Please contact your care
                  team if you feel unwell.
                </span>
              </div>
            )}
          </div>

          <ChoiceQuestion
            label="Have you experienced any new or worsening symptoms?"
            options={['No', 'Yes']}
            help="Choose Yes if a symptom is new, getting worse, or worrying you; choose No if nothing has changed or worsened."
            value={hasSymptoms}
            onChange={setHasSymptoms}
          />

          {hasSymptoms === 'Yes' && (
            <div className="space-y-4">
              <div>
                <p className="text-sm font-medium text-ink-variant mb-1">Select any that apply</p>
                <p className="text-xs text-ink-muted mb-2.5">Tap every symptom you have noticed today. Leave unselected anything you do not have.</p>
                <div className="flex flex-wrap gap-2">
                  {symptomOptions.map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => toggleSymptom(s)}
                      className={`px-3.5 py-2 rounded-full text-sm font-medium border transition-colors ${
                        symptoms.includes(s)
                          ? 'bg-primary text-white border-primary'
                          : 'border-border text-ink-variant hover:bg-slate-50'
                      }`}
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>

              <ImageUploadField
                label="Upload a photo of swelling or other symptoms (optional)"
                preview={symptomImagePreview}
                onSelect={(file) => handleImageSelect(file, setSymptomImage, setSymptomImagePreview)}
                onClear={() => clearImage(setSymptomImage, setSymptomImagePreview, symptomImagePreview)}
                inputRef={symptomInputRef}
              />
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-ink-variant mb-1">Add a note (optional)</label>
            <p className="text-xs text-ink-muted mb-2">Share details that may help explain your answers, such as a change in pain or a missed dose.</p>
            <textarea
              className="input-field min-h-[100px] resize-none"
              placeholder="Anything else you'd like your care team to know…"
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
          </div>
        </div>
      )}

      {submitError && (
        <p className="text-sm text-red-600 mt-6">{submitError}</p>
      )}

      <button
        onClick={goNext}
        disabled={!canProceed() || submitting}
        className="btn-primary w-full py-3.5 mt-10 justify-center disabled:opacity-50"
      >
        {submitting ? 'Submitting…' : step === totalSteps - 1 ? 'Submit Check-in' : 'Continue'}
      </button>
    </div>
  )
}

function SliderQuestion({ label, help, value, onChange, inverted }) {
  return (
    <div>
      <p className="text-sm font-medium text-ink mb-3">{label}</p>
      <p className="text-xs text-ink-muted -mt-2 mb-3">{help}</p>
      <input
        type="range"
        min={0}
        max={10}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full accent-primary"
      />
      <div className="flex items-center justify-between mt-1">
        <span className="text-xs text-ink-muted">{inverted ? 'No pain' : '0'}</span>
        <span className="text-lg font-bold text-primary">{value}</span>
        <span className="text-xs text-ink-muted">{inverted ? 'Worst pain' : '10'}</span>
      </div>
    </div>
  )
}

function ChoiceQuestion({ label, options, help, value, onChange }) {
  return (
    <div>
      <p className="text-sm font-medium text-ink mb-3">{label}</p>
      {help && <p className="text-xs text-ink-muted -mt-2 mb-3">{help}</p>}
      <div className="flex flex-wrap gap-2">
        {options.map((opt) => (
          <button
            key={opt}
            type="button"
            onClick={() => onChange(opt)}
            className={`px-4 py-2.5 rounded-control text-sm font-medium border-2 transition-colors ${
              value === opt
                ? 'border-primary bg-primary-container/40 text-primary'
                : 'border-border text-ink-variant hover:border-primary/40'
            }`}
          >
            {opt}
          </button>
        ))}
      </div>
    </div>
  )
}

function ImageUploadField({ label, preview, onSelect, onClear, inputRef }) {
  return (
    <div>
      <p className="text-sm font-medium text-ink-variant mb-2">{label}</p>
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0]
          if (file) onSelect(file)
        }}
      />
      {preview ? (
        <div className="relative inline-block">
          <img src={preview} alt="Upload preview" className="max-h-40 rounded-control border border-border" />
          <button
            type="button"
            onClick={onClear}
            className="absolute -top-2 -right-2 w-6 h-6 rounded-full bg-ink text-white flex items-center justify-center"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          className="flex items-center gap-2 px-4 py-3 rounded-control border-2 border-dashed border-border text-sm text-ink-variant hover:border-primary/40 hover:bg-slate-50 transition-colors"
        >
          <ImagePlus className="w-4 h-4" />
          Choose image
        </button>
      )}
    </div>
  )
}

function SpecificQuestion({
  variable,
  value,
  onChange,
  showImageUpload,
  imagePreview,
  onImageSelect,
  onImageClear,
  inputRef,
}) {
  const isScale =
    variable.inputType.includes('Scale') ||
    variable.inputType.includes('Degrees') ||
    variable.inputType.includes('BPM')

  return (
    <div className="space-y-4">
      {isScale ? (
        <div>
          <p className="text-sm font-medium text-ink mb-3">{variable.name}</p>
          <p className="text-xs text-ink-muted -mt-2 mb-3">Move the slider to the measured value or best estimate. A higher number means more of this measurement.</p>
          <input
            type="range"
            min={0}
            max={100}
            value={value ?? 50}
            onChange={(e) => onChange(Number(e.target.value))}
            className="w-full accent-primary"
          />
          <div className="flex justify-between mt-1 text-xs text-ink-muted">
            <span>0</span>
            <span className="text-sm font-bold text-primary">{value ?? 50}</span>
            <span>100</span>
          </div>
        </div>
      ) : variable.inputType === 'Yes/No' ? (
        <ChoiceQuestion label={variable.name} options={['Yes', 'No']} help="Choose Yes if this applies today; choose No if it does not." value={value} onChange={onChange} />
      ) : (
        <ChoiceQuestion
          label={variable.name}
          options={['None', 'Mild', 'Moderate', 'Severe']}
          help="None means not present; Mild is noticeable but does not limit you; Moderate is clearly present and affects activity; Severe is intense or significantly limits normal activity."
          value={value}
          onChange={onChange}
        />
      )}

      {showImageUpload && (
        <ImageUploadField
          label="Upload a photo of the swelling (optional)"
          preview={imagePreview}
          onSelect={onImageSelect}
          onClear={onImageClear}
          inputRef={inputRef}
        />
      )}
    </div>
  )
}
