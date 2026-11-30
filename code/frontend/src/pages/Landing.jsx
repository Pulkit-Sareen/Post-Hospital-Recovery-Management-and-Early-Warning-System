import { Link } from 'react-router-dom'
import {
  Activity,
  ClipboardList,
  Sparkles,
  LayoutDashboard,
  ShieldCheck,
  ArrowRight,
  TrendingUp,
  Bone,
  HeartPulse,
  Wind,
  Brain,
  Stethoscope,
  Baby,
  Ribbon,
  Eye,
  Scissors,
} from 'lucide-react'
import Logo from '../components/Logo.jsx'

const CATEGORIES = [
  { label: 'Orthopedic', icon: Bone },
  { label: 'Cardiac', icon: HeartPulse },
  { label: 'Thoracic', icon: Wind },
  { label: 'Neurological', icon: Brain },
  { label: 'Gastrointestinal', icon: Stethoscope },
  { label: 'Obstetrics', icon: Baby },
  { label: 'Oncology', icon: Ribbon },
  { label: 'Ophthalmology', icon: Eye },
  { label: 'General Surgery', icon: Scissors },
]

const HOW_IT_WORKS = [
  {
    icon: ClipboardList,
    title: '1. Get Your Plan',
    body: 'Receive a tailored recovery plan based on your specific procedure directly from your care team.',
  },
  {
    icon: Activity,
    title: '2. Track Daily',
    body: 'Log your symptoms, pain levels, and milestones through our intuitive daily check-in interface.',
  },
  {
    icon: TrendingUp,
    title: '3. Stay Connected',
    body: 'Your care team monitors your progress and intervenes early if unusual patterns are detected.',
  },
]

function NavBar() {
  return (
    <header className="sticky top-0 z-20 bg-bg/90 backdrop-blur border-b border-border">
      <div className="max-w-6xl mx-auto px-6 md:px-10 h-16 flex items-center justify-between">
        <Logo size="sm" />
        <Link to="/login" className="btn-secondary">
          Sign In
        </Link>
      </div>
    </header>
  )
}

function HeroPreview() {
  return (
    <div className="card shadow-soft p-5 md:p-6 max-w-3xl mx-auto">
      <div className="flex items-center justify-between mb-4">
        <div>
          <p className="text-xs text-ink-muted">Welcome back, John D. · Patient ID: 8301</p>
        </div>
        <span className="badge bg-success-bg text-success-text">On Track</span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="border border-border rounded-md p-4">
          <div className="flex items-center justify-between mb-3">
            <p className="text-sm font-semibold">Recovery Timeline</p>
            <span className="text-xs text-primary font-semibold">Day 26 of 42</span>
          </div>
          <div className="h-1.5 rounded-full bg-slate-100 overflow-hidden">
            <div className="h-full bg-primary rounded-full" style={{ width: '62%' }} />
          </div>
          <div className="flex justify-between mt-2 text-[10px] text-ink-muted">
            <span>Surgery</span>
            <span>Physical Therapy</span>
            <span>Today</span>
            <span>Full Recovery</span>
          </div>
        </div>

        <div className="border border-border rounded-md p-4">
          <p className="text-sm font-semibold mb-3">Pain Management (Last 7 Days)</p>
          <div className="flex items-end gap-1.5 h-14">
            {[7, 6, 5, 5, 4, 3, 2].map((v, i) => (
              <div
                key={i}
                className="flex-1 bg-secondary/70 rounded-t"
                style={{ height: `${(v / 7) * 100}%` }}
              />
            ))}
          </div>
        </div>

        <div className="grid grid-cols-3 gap-3 border border-border rounded-md p-4">
          <div>
            <p className="text-[10px] text-ink-muted uppercase tracking-wide">Health Score</p>
            <p className="text-lg font-bold text-primary">82%</p>
          </div>
          <div>
            <p className="text-[10px] text-ink-muted uppercase tracking-wide">Pain Level</p>
            <p className="text-lg font-bold text-ink">2/10</p>
          </div>
          <div>
            <p className="text-[10px] text-ink-muted uppercase tracking-wide">Mobility</p>
            <p className="text-lg font-bold text-ink">74%</p>
          </div>
        </div>

        <div className="border border-border rounded-md p-4">
          <p className="text-sm font-semibold mb-2">Upcoming</p>
          <div className="flex items-center justify-between text-xs text-ink-variant py-1">
            <span>PT Session @ 10:00 AM</span>
          </div>
          <div className="flex items-center justify-between text-xs text-ink-variant py-1">
            <span>Take Medications</span>
          </div>
        </div>
      </div>
    </div>
  )
}

export default function Landing() {
  return (
    <div className="min-h-screen bg-bg">
      <NavBar />

      {/* Hero */}
      <section className="max-w-5xl mx-auto px-6 md:px-10 pt-16 pb-14 text-center">
        <h1 className="text-3xl md:text-5xl font-bold tracking-tight text-ink leading-tight">
          Recover with confidence.
          <br />
          Stay connected to your care.
        </h1>
        <p className="mt-5 text-base md:text-lg text-ink-variant max-w-2xl mx-auto">
          Track your post-hospital recovery, understand your progress, and help your healthcare
          team identify unusual recovery patterns early.
        </p>
        <div className="mt-7 flex items-center justify-center gap-3">
          <Link to="/login" className="btn-primary px-6 py-3 text-base">
            Get Started
            <ArrowRight className="w-4 h-4" />
          </Link>
          <a href="#how-it-works" className="btn-secondary px-6 py-3 text-base">
            How It Works
          </a>
        </div>

        <div className="mt-12">
          <HeroPreview />
        </div>
      </section>

      {/* How it works */}
      <section id="how-it-works" className="bg-primary-container/40 py-16">
        <div className="max-w-5xl mx-auto px-6 md:px-10">
          <h2 className="text-2xl font-bold text-center text-ink mb-10">How it works</h2>
          <div className="grid md:grid-cols-3 gap-6">
            {HOW_IT_WORKS.map((step) => (
              <div key={step.title} className="card p-6">
                <div className="w-10 h-10 rounded-control bg-primary-container flex items-center justify-center mb-4">
                  <step.icon className="w-5 h-5 text-primary" strokeWidth={2} />
                </div>
                <p className="font-semibold text-ink mb-1.5">{step.title}</p>
                <p className="text-sm text-ink-variant leading-relaxed">{step.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Feature grid */}
      <section className="py-16">
        <div className="max-w-5xl mx-auto px-6 md:px-10">
          <h2 className="text-2xl font-bold text-center text-ink mb-10">
            Comprehensive Recovery Management
          </h2>
          <div className="grid md:grid-cols-2 gap-6">
            <FeatureCard
              icon={ClipboardList}
              title="Personalized recovery plans"
              body="Tailored protocols adapting to your specific health profile and surgical history."
            />
            <FeatureCard
              icon={Activity}
              title="Daily tracking"
              body="Simple, fast daily check-ins for vitals and symptoms."
            />
            <FeatureCard
              icon={Sparkles}
              title="ML-powered insights"
              body="Decision-support algorithms surface subtle deviations from expected recovery trajectories for professional review."
            />
            <FeatureCard
              icon={LayoutDashboard}
              title="Healthcare professional dashboard"
              body="A unified view for care teams to monitor patient cohorts and prioritize interventions."
            />
          </div>
        </div>
      </section>

      {/* Categories */}
      <section className="bg-primary-container/40 py-16">
        <div className="max-w-5xl mx-auto px-6 md:px-10 text-center">
          <h2 className="text-2xl font-bold text-ink mb-10">Supported Recovery Categories</h2>
          <div className="flex flex-wrap justify-center gap-3">
            {CATEGORIES.map((cat) => (
              <span
                key={cat.label}
                className="inline-flex items-center gap-2 bg-surface border border-border rounded-full px-4 py-2 text-sm font-medium text-ink-variant"
              >
                <cat.icon className="w-4 h-4 text-primary" strokeWidth={2} />
                {cat.label}
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-14">
        <div className="max-w-3xl mx-auto px-6 md:px-10 text-center">
          <Logo size="sm" />
          <div className="mt-4 inline-flex items-center gap-2 text-xs font-semibold text-ink-muted uppercase tracking-wide">
            <ShieldCheck className="w-4 h-4 text-primary" />
            Enterprise-Grade Security &amp; Privacy
          </div>
          <p className="mt-4 text-sm text-ink-muted leading-relaxed">
            This platform is a decision-support and recovery-management prototype. It does not
            provide medical diagnosis or replace professional medical advice. Always consult a
            qualified healthcare provider for medical concerns.
          </p>
          <p className="mt-6 text-xs text-ink-muted">© 2026 RecoverCare. All rights reserved.</p>
        </div>
      </footer>
    </div>
  )
}

function FeatureCard({ icon: Icon, title, body }) {
  return (
    <div className="card p-6">
      <div className="w-9 h-9 rounded-control bg-primary-container flex items-center justify-center mb-3">
        <Icon className="w-4.5 h-4.5 text-primary" strokeWidth={2} />
      </div>
      <p className="font-semibold text-ink mb-1.5">{title}</p>
      <p className="text-sm text-ink-variant leading-relaxed">{body}</p>
    </div>
  )
}
