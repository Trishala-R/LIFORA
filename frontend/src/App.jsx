
import { Routes, Route, Link, Navigate } from 'react-router-dom'

import Login from './pages/Login'
import Register from './pages/Register'
import Dashboard from './pages/Dashboard'
import Home from './pages/Home'
import FindHospitals from './pages/FindHospitals'
import HospitalDetails from './pages/HospitalDetails'
import HospitalDepartments from './pages/HospitalDepartments'
import DoctorsList from './pages/DoctorsList'
import EmergencySupport from './pages/EmergencySupport'
import MedicalRecords from './pages/MedicalRecords'
import ProtectedRoute from './components/ProtectedRoute'
import Prescriptions from './pages/Prescriptions'

function NotFound() {
  return (
    <div className="container py-5">
      <h2>404 - Page not found</h2>
      <Link to="/">Go Home</Link>
    </div>
  )
}

function App() {
  return (
    <Routes>
      {/* Public pages */}
      <Route path="/" element={<Home />} />
      <Route path="/login" element={<Login />} />

      {/* Public pages */}
<Route path="/" element={<Home />} />
<Route path="/login" element={<Login />} />
<Route path="/register" element={<Register />} />

      {/* Protected pages */}
      <Route element={<ProtectedRoute />}>
        <Route path="/dashboard" element={<Dashboard />} />

        {/* Doctor dashboard */}
        <Route
          path="/dashboard/doctor"
          element={<Navigate to="/dashboard/doctor/overview" replace />}
        />

        <Route
          path="/dashboard/doctor/:section"
          element={<Dashboard />}
        />

        {/* Hospital pages */}
        <Route path="/find-hospitals" element={<FindHospitals />} />
        <Route path="/hospital/:hospitalId" element={<HospitalDetails />} />
        <Route
          path="/hospital/:hospitalId/departments"
          element={<HospitalDepartments />}
        />
        <Route
          path="/hospital/:hospitalId/departments/:departmentId/doctors"
          element={<DoctorsList />}
        />

        {/* Emergency support */}
        <Route path="/emergency-support" element={<EmergencySupport />} />

        {/* Patient medical records */}
        <Route path="/medical-records" element={<MedicalRecords />} />

        {/* Prescriptions */}
        <Route path="/prescriptions" element={<Prescriptions />} />
      </Route>

      {/* Not found */}
      <Route path="*" element={<NotFound />} />
    </Routes>
  )
}

export default App
