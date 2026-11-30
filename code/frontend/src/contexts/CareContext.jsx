import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import { fetchCareData } from '../lib/careApi.js'
import { useAuth } from './AuthContext.jsx'

const CareContext = createContext(undefined)

export function CareProvider({ children }) {
  const { user } = useAuth()
  const [care, setCare] = useState({ doctor: null, doctors: [], patients: [], alerts: [], settings: null })
  const [loading, setLoading] = useState(true)
  const [adminFilter, setAdminFilter] = useState('all')

  const refresh = async () => {
    try {
      const data = await fetchCareData()
      setCare(data)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    refresh()
  }, [])

  // Determine if the current user has system-wide administrator privileges
  const isAdmin = useMemo(() => {
    if (!user) return false
    return Boolean(
      user.is_admin ||
      user.email === 'admin@recovercare.local' ||
      user.title?.toLowerCase().includes('admin') ||
      user.title?.toLowerCase().includes('director') ||
      user.surgery_type === 'All'
    )
  }, [user])

  // Determine the doctor's specific specialty / field if they are a specialized doctor
  const doctorField = useMemo(() => {
    if (!user) return null
    if (user.surgery_type && user.surgery_type !== 'All') return user.surgery_type
    // Look up in care doctors list
    const doc = care.doctors?.find(
      (d) => d.email === user.email || d.id === user.id
    )
    if (doc?.surgery_type && doc.surgery_type !== 'All') return doc.surgery_type

    // Check title keywords
    const title = (user.title || '').toLowerCase()
    if (title.includes('cardio') || title.includes('cabg')) return 'CABG'
    if (title.includes('ortho') || title.includes('knee')) return 'Knee Replacement'
    if (title.includes('ob') || title.includes('gyn') || title.includes('section')) return 'C-Section'
    if (title.includes('general') || title.includes('append')) return 'Appendectomy'

    return null
  }, [user, care.doctors])

  // Raw arrays from backend
  const allPatients = care.patients || []
  const allAlerts = care.alerts || []

  // Filter patients and alerts based on user role and specialty
  const { patients, alerts } = useMemo(() => {
    // If Admin: can see all patients, or optionally filter by adminFilter
    if (isAdmin) {
      if (adminFilter === 'all') {
        return { patients: allPatients, alerts: allAlerts }
      }
      const filteredP = allPatients.filter((p) => p.recoveryType === adminFilter)
      const filteredA = allAlerts.filter((a) => a.recoveryType === adminFilter)
      return { patients: filteredP, alerts: filteredA }
    }

    // If Specialized Doctor: strictly filter to their own field/specialty
    if (doctorField) {
      const fieldPatients = allPatients.filter(
        (p) => p.recoveryType === doctorField || p.doctor_id === user?.id
      )
      const patientIds = new Set(fieldPatients.map((p) => p.id))
      const patientNames = new Set(fieldPatients.map((p) => p.name))

      const fieldAlerts = allAlerts.filter(
        (a) =>
          a.recoveryType === doctorField ||
          (a.patient_id && patientIds.has(a.patient_id)) ||
          patientNames.has(a.patient)
      )
      return { patients: fieldPatients, alerts: fieldAlerts }
    }

    // Default fallback
    return { patients: allPatients, alerts: allAlerts }
  }, [isAdmin, adminFilter, doctorField, allPatients, allAlerts, user?.id])

  const messagePatientIds = useMemo(() => {
    if (!user) return []
    return user.role === 'patient' ? [user.id] : patients.map((patient) => patient.id)
  }, [user, patients])
  const messagePatientKey = messagePatientIds.join(',')

  useEffect(() => {
    if (!user || !messagePatientIds.length) return undefined
    const token = localStorage.getItem('recovercare_token') || sessionStorage.getItem('recovercare_token')
    if (!token) return undefined
    const apiUrl = import.meta.env.VITE_API_URL
    const wsOrigin = apiUrl
      ? apiUrl.replace(/^http/, 'ws').replace(/\/$/, '')
      : `${window.location.protocol === 'https:' ? 'wss:' : 'ws:'}//${window.location.host}`
    const sockets = messagePatientIds.map((patientId) => {
      const socket = new WebSocket(`${wsOrigin}/ws/patients/${patientId}?token=${encodeURIComponent(token)}`)
      socket.onmessage = () => refresh()
      return socket
    })
    return () => sockets.forEach((socket) => socket.close())
  }, [user?.id, messagePatientKey])

  const value = useMemo(
    () => ({
      ...care,
      patients,
      alerts,
      allPatients,
      allAlerts,
      isAdmin,
      doctorField,
      adminFilter,
      setAdminFilter,
      loading,
      refresh,
    }),
    [care, patients, alerts, allPatients, allAlerts, isAdmin, doctorField, adminFilter, loading]
  )

  return <CareContext.Provider value={value}>{children}</CareContext.Provider>
}

export function useCare() {
  const context = useContext(CareContext)
  if (!context) throw new Error('useCare must be used within CareProvider')
  return context
}
