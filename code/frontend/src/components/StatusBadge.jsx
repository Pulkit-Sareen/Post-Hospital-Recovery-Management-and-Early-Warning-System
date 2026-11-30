import { CheckCircle2, AlertTriangle, AlertCircle, Circle } from 'lucide-react'

const STYLES = {
  'on-track': {
    label: 'On Track',
    icon: CheckCircle2,
    className: 'bg-success-bg text-success-text',
  },
  delayed: {
    label: 'Delayed',
    icon: AlertTriangle,
    className: 'bg-warning-bg text-warning-text',
  },
  concerning: {
    label: 'Potentially Concerning',
    icon: AlertCircle,
    className: 'bg-danger-bg text-danger-text',
  },
  'no-anomaly': {
    label: 'No Anomaly',
    icon: CheckCircle2,
    className: 'bg-success-bg text-success-text',
  },
  anomaly: {
    label: 'Anomaly Detected',
    icon: AlertCircle,
    className: 'bg-danger-bg text-danger-text',
  },
  neutral: {
    label: 'Pending',
    icon: Circle,
    className: 'bg-slate-100 text-ink-variant',
  },
}

export default function StatusBadge({ status = 'neutral', label }) {
  const style = STYLES[status] || STYLES.neutral
  const Icon = style.icon
  return (
    <span className={`badge ${style.className}`}>
      <Icon className="w-3.5 h-3.5" strokeWidth={2.25} />
      {label || style.label}
    </span>
  )
}
