import { HeartPulse } from 'lucide-react'

export default function Logo({ size = 'md', subtitle }) {
  const dims = size === 'sm' ? 'w-7 h-7' : 'w-9 h-9'
  const text = size === 'sm' ? 'text-lg' : 'text-xl'

  return (
    <div className="flex items-center gap-2.5">
      <div className={`${dims} rounded-control bg-primary flex items-center justify-center shrink-0`}>
        <HeartPulse className="w-[55%] h-[55%] text-white" strokeWidth={2.25} />
      </div>
      <div className="leading-tight">
        <div className={`${text} font-bold text-ink tracking-tight`}>RecoverCare</div>
        {subtitle && <div className="text-xs text-ink-muted font-medium">{subtitle}</div>}
      </div>
    </div>
  )
}
