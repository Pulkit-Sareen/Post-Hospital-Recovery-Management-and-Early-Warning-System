import { Routes, Route, Navigate } from 'react-router-dom'
import Landing from './pages/Landing.jsx'
import Login from './pages/Login.jsx'
import ProtectedRoute from './components/ProtectedRoute.jsx'

import ProfessionalLayout from './pages/professional/ProfessionalLayout.jsx'
import ProfessionalDashboard from './pages/professional/Dashboard.jsx'
import Patients from './pages/professional/Patients.jsx'
import CreatePlan from './pages/professional/CreatePlan.jsx'
import RecoveryIntelligence from './pages/professional/RecoveryIntelligence.jsx'
import Alerts from './pages/professional/Alerts.jsx'
import Appointments from './pages/professional/Appointments.jsx'
import Analytics from './pages/professional/Analytics.jsx'
import Settings from './pages/professional/Settings.jsx'
import Doctors from './pages/professional/Doctors.jsx'

import PatientLayout from './pages/patient/PatientLayout.jsx'
import PatientDashboard from './pages/patient/Dashboard.jsx'
import CheckIn from './pages/patient/CheckIn.jsx'
import PatientHistory from './pages/patient/History.jsx'
import PatientAppointments from './pages/patient/Appointments.jsx'

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route path="/login" element={<Login />} />

      <Route
        path="/app"
        element={
          <ProtectedRoute role="professional">
            <ProfessionalLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<ProfessionalDashboard />} />
        <Route path="patients" element={<Patients />} />
        <Route path="plans/new" element={<CreatePlan />} />
        <Route path="patients/:patientId/intelligence" element={<RecoveryIntelligence />} />
        <Route path="alerts" element={<Alerts />} />
        <Route path="appointments" element={<Appointments />} />
        <Route path="analytics" element={<Analytics />} />
        <Route path="settings" element={<Settings />} />
        <Route path="doctors" element={<Doctors />} />
      </Route>

      <Route
        path="/patient"
        element={
          <ProtectedRoute role="patient">
            <PatientLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<PatientDashboard />} />
        <Route path="check-in" element={<CheckIn />} />
        <Route path="history" element={<PatientHistory />} />
        <Route path="appointments" element={<PatientAppointments />} />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
