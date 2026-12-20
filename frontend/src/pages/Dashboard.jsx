import { useEffect, useState } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/useAuth'
import DoctorDashboard from '../role-panels/doctor/DoctorDashboard'
import DepartmentManagement from '../role-panels/hospital-admin/DepartmentManagement'
import DoctorManagement from '../role-panels/hospital-admin/DoctorManagement'
import DoctorAvailabilityManagement from '../role-panels/hospital-admin/DoctorAvailabilityManagement'
import PatientManagement from '../role-panels/hospital-admin/PatientManagement'
import AppointmentManagement from '../role-panels/hospital-admin/AppointmentManagement'
import BedsAmbulancesManagement from '../role-panels/hospital-admin/BedsAmbulancesManagement'
import HospitalReports from '../role-panels/hospital-admin/HospitalReports'
import DonorProfile from '../role-panels/blood-donor/DonorProfile'
import BloodRequests from '../role-panels/blood-donor/BloodRequests'
import DonationHistory from '../role-panels/blood-donor/DonationHistory'
import DonorNotifications from '../role-panels/blood-donor/DonorNotifications'
import BloodDonations from '../role-panels/hospital-admin/BloodDonations'
import BloodInventory from '../role-panels/hospital-admin/BloodInventory'
import HospitalManagement from '../role-panels/super-admin/HospitalManagement'
import UserManagement from '../role-panels/super-admin/UserManagement'
import SystemReports from '../role-panels/super-admin/SystemReports'
import PlatformNotifications from '../role-panels/super-admin/PlatformNotifications'
import {
  getAppointments,
  getHospitals,
  getDoctors,
  getMedicalRecords,
  getPrescriptions,
  getSuperAdminDashboard,
  apiRequest
} from '../services/api'

const dashboardDetails = {
  SUPER_ADMIN: {
    title: 'Super Admin Dashboard',
    description: 'Manage the complete Lifora healthcare network.',
    modules: ['Hospital Management', 'User Management', 'System Reports', 'Platform Notifications'],
  },
  HOSPITAL_ADMIN: {
    title: 'Hospital Admin Dashboard',
    description: 'Manage your hospital and its daily operations.',
    modules: ['Departments', 'Doctors', 'Patients', 'Appointments', 'Doctor Availability', 'Beds and Ambulances', 'Hospital Reports', 'Record Blood Donation', 'Blood Inventory'],
  },
  DOCTOR: {
    title: 'Doctor Dashboard',
    description: 'Manage your appointments and patient care.',
    modules: ['My Appointments', 'Patient Records', 'Prescriptions', 'Availability', 'Emergency Cases'],
  },
  PATIENT: {
    title: 'Patient Dashboard',
    description: 'Your healthcare journey, all in one place.',
    modules: ['Find Hospitals', 'Book Appointments', 'Medical Records', 'Prescriptions', 'Emergency Support'],
  },
  BLOOD_DONOR: {
    title: 'Blood Donor Dashboard',
    description: 'Help patients by responding to blood donation requests.',
    modules: ['My Donor Profile', 'Blood Requests', 'Donation History', 'Notifications'],
  },
}

const patientServices = [
  {
    title: 'Find Hospitals',
    description: 'Explore hospitals in the Lifora network.',
    icon: 'bi-hospital',
    color: 'blue',
    path: '/find-hospitals',
  },
  {
    title: 'Book Appointment',
    description: 'Find hospitals and schedule a doctor visit.',
    icon: 'bi-calendar2-check',
    color: 'teal',
    path: '/find-hospitals',
  },
  {
    title: 'Medical Records',
    description: 'Access your medical history.',
    icon: 'bi-file-medical',
    color: 'purple',
    path: '/medical-records',
  },
  {
    title: 'Prescriptions',
    description: 'View your prescribed medicines.',
    icon: 'bi-capsule',
    color: 'orange',
    path: '/prescriptions',
  },
  {
    title: 'Emergency Support',
    description: 'Access emergency healthcare support.',
    icon: 'bi-heart-pulse',
    color: 'red',
    path: '/emergency-support',
  },
]

function getTodayDate() {
  const today = new Date()
  const year = today.getFullYear()
  const month = String(today.getMonth() + 1).padStart(2, '0')
  const day = String(today.getDate()).padStart(2, '0')

  return `${year}-${month}-${day}`
}
function formatDate(date) {
  if (!date) return 'Date unavailable'

  return new Date(`${date}T00:00:00`).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}

function formatTime(time) {
  if (!time) return 'Time unavailable'

  const [hours, minutes] = time.split(':')
  const date = new Date()
  date.setHours(Number(hours), Number(minutes), 0, 0)

  return date.toLocaleTimeString('en-IN', {
    hour: 'numeric',
    minute: '2-digit',
  })
}

function Dashboard() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  // Appointment information
  const [appointments, setAppointments] = useState([])
  const [hospitals, setHospitals] = useState([])
  const [doctors, setDoctors] = useState([])


  // Super Admin dashboard statistics
const [superAdminStats, setSuperAdminStats] = useState(null)
const [superAdminLoading, setSuperAdminLoading] = useState(false)
const [superAdminError, setSuperAdminError] = useState('')
  // Medical records information
  const [recentHospitals, setRecentHospitals] = useState([])
  const [registrationActivity, setRegistrationActivity] = useState([])
  const [medicalRecords, setMedicalRecords] = useState([])

  // Prescription information
  const [prescriptions, setPrescriptions] = useState([])

  // Loading and error states
  const [appointmentsLoading, setAppointmentsLoading] = useState(false)
  const [appointmentError, setAppointmentError] = useState('')

  const [medicalRecordsLoading, setMedicalRecordsLoading] = useState(false)
  const [medicalRecordsError, setMedicalRecordsError] = useState('')

  const [prescriptionsLoading, setPrescriptionsLoading] = useState(false)
  const [prescriptionsError, setPrescriptionsError] = useState('')

  // Appointment cancellation states
  const [cancellingAppointment, setCancellingAppointment] = useState(null)
  const [cancellationError, setCancellationError] = useState('')
  const [activeModule, setActiveModule] = useState('Dashboard')
  // Fetch Super Admin dashboard statistics
  useEffect(() => {
    if (user?.role !== 'SUPER_ADMIN') return

    let isMounted = true

    const fetchSuperAdminStats = async () => {
      try {
        setSuperAdminLoading(true)
        setSuperAdminError('')

        const data = await getSuperAdminDashboard()
const hospitalData = await getHospitals()

if (isMounted) {
  setSuperAdminStats(data)
  setRegistrationActivity(data.hospital_registration_activity || [])

  const hospitalList = Array.isArray(hospitalData)
    ? hospitalData
    : hospitalData.results || []

  const sortedHospitals = [...hospitalList].sort(
    (a, b) => new Date(b.created_at) - new Date(a.created_at)
  )

  setRecentHospitals(sortedHospitals.slice(0, 5))
}
      } catch (error) {
        console.error('Super Admin dashboard error:', error)
        if (isMounted) {
          setSuperAdminError('Unable to load dashboard statistics.')
        }
      } finally {
        if (isMounted) {
          setSuperAdminLoading(false)
        }
      }
    }

    fetchSuperAdminStats()

    return () => {
      isMounted = false
    }
  }, [user])

  // Fetch patient dashboard information
  useEffect(() => {
    if (user?.role !== 'PATIENT') return

    let isMounted = true
    const fetchPatientData = async () => {

      // Fetch appointments
      setAppointmentsLoading(true)
      setAppointmentError('')

      try {
        const appointmentData = await getAppointments()

        if (isMounted) {
          setAppointments(
            Array.isArray(appointmentData)
              ? appointmentData
              : appointmentData.results || []
          )
        }
      } catch (error) {
        if (isMounted) {
          setAppointmentError(error.message)
        }
      } finally {
        if (isMounted) {
          setAppointmentsLoading(false)
        }
      }

      // Fetch hospitals
      try {
        const hospitalData = await getHospitals()

        if (isMounted) {
          setHospitals(
            Array.isArray(hospitalData)
              ? hospitalData
              : hospitalData.results || []
          )
        }
      } catch (error) {
        console.log('Hospitals could not be loaded:', error.message)
      }

      // Fetch doctors
      try {
        const doctorData = await getDoctors()

        if (isMounted) {
          setDoctors(
            Array.isArray(doctorData)
              ? doctorData
              : doctorData.results || []
            )
          }
        } catch (error) {
          console.log('Doctors could not be loaded:', error.message)
        }
  
        // Fetch medical records
        setMedicalRecordsLoading(true)
        setMedicalRecordsError('')
  
        try {
          const medicalRecordData = await getMedicalRecords()
  
          if (isMounted) {
            setMedicalRecords(
              Array.isArray(medicalRecordData)
                ? medicalRecordData
                : medicalRecordData.results || []
            )
          }
        } catch (error) {
          if (isMounted) {
            setMedicalRecordsError(error.message)
          }
        } finally {
          if (isMounted) {
            setMedicalRecordsLoading(false)
          }
        }
  
        // Fetch prescriptions
        setPrescriptionsLoading(true)
        setPrescriptionsError('')
  
        try {
          const prescriptionData = await getPrescriptions()
  
          if (isMounted) {
            setPrescriptions(
              Array.isArray(prescriptionData)
                ? prescriptionData
                : prescriptionData.results || []
            )
          }
        } catch (error) {
          if (isMounted) {
            setPrescriptionsError(error.message)
          }
        } finally {
          if (isMounted) {
            setPrescriptionsLoading(false)
          }
        }
      }
      fetchPatientData()

      return () => {
        isMounted = false
      }
    }, [user])
  
    // Logout
    const handleLogout = () => {
      logout()
      navigate('/login')
    }
  
    // Cancel appointment
    const handleCancelAppointment = async (appointmentId) => {
      const confirmed = window.confirm(
        'Are you sure you want to cancel this appointment?'
      )
  
      if (!confirmed) return
  
      try {
        setCancellingAppointment(appointmentId)
        setCancellationError('')
  
        await apiRequest(`appointments/${appointmentId}/`, {
          method: 'PATCH',
          body: JSON.stringify({
            status: 'CANCELLED'
          }),
        })
  
        setAppointments((previousAppointments) =>
          previousAppointments.map((appointment) =>
            appointment.id === appointmentId
              ? { ...appointment, status: 'CANCELLED' }
              : appointment
          )
        )
  
      } catch (error) {
        setCancellationError(error.message)
      } finally {
        setCancellingAppointment(null)
      }
    }
    if (!user) {
      return <Navigate to="/login" replace />
    }
  
    if (user.role === 'DOCTOR') {
    return <DoctorDashboard />
  }
  
    const details = dashboardDetails[user.role]
  
    if (!details) {
      return (
        <div className="container py-5">
          <h3>Account role not recognised</h3>
          <button className="btn btn-danger" onClick={handleLogout}>
            Logout
          </button>
        </div>
      )
    }
  
    const isPatient = user.role === 'PATIENT'
  
    // Appointment calculations
    const totalAppointments = appointments.length
  
    const upcomingAppointments = appointments
      .filter((appointment) => {
        return (
          appointment.appointment_date >= getTodayDate() &&
          ['PENDING', 'CONFIRMED'].includes(appointment.status)
        )
      })
      .sort((a, b) => {
        const dateA = `${a.appointment_date}T${a.appointment_time}`
        const dateB = `${b.appointment_date}T${b.appointment_time}`
  
        return dateA.localeCompare(dateB)
      })
  
    // All appointments, including completed and cancelled
    const allAppointments = [...appointments].sort((a, b) => {
      const dateA = `${a.appointment_date}T${a.appointment_time}`
      const dateB = `${b.appointment_date}T${b.appointment_time}`
  
      return dateB.localeCompare(dateA)
    })
  
    return (
      <div className="lifora-dashboard">
      {/* SIDEBAR */}
      <aside className="lifora-sidebar">

        <div className="lifora-sidebar-brand">
          <span className="lifora-sidebar-logo">
            <i className="bi bi-heart-pulse-fill"></i>
          </span>
          <span>LIFORA</span>
        </div>

        <p className="lifora-sidebar-label">MAIN MENU</p>

        <div className="lifora-sidebar-menu">

        <div
  className={`lifora-sidebar-item ${
    activeModule === 'Dashboard' ? 'active' : ''
  }`}
  onClick={() => setActiveModule('Dashboard')}
  style={{ cursor: 'pointer' }}
>
  <i className="bi bi-grid-1x2-fill"></i>
  <span>Dashboard</span>
</div>

          {details.modules.map((module, index) => (
  <div
    className={`lifora-sidebar-item ${
      activeModule === module ? 'active' : ''
    }`}
    key={module}
    onClick={() => setActiveModule(module)}
    style={{ cursor: 'pointer' }}
  >
    <i className={`bi ${
      ['bi-hospital', 'bi-calendar2-check', 'bi-file-medical', 'bi-capsule', 'bi-heart-pulse'][index % 5]
    }`}></i>
    <span>{module}</span>
  </div>
))}

        </div>

        <div className="lifora-sidebar-bottom">

          <div className="lifora-sidebar-user">
            <div className="lifora-user-avatar">
              {(user.username || 'U').charAt(0).toUpperCase()}
            </div>

            <div className="lifora-user-info">
              <strong>{user.username}</strong>
              <span>{user.role.replace('_', ' ')}</span>
            </div>
          </div>

          <button className="lifora-sidebar-logout" onClick={handleLogout}>
            <i className="bi bi-box-arrow-left"></i>
            Logout
          </button>

        </div>
      </aside>

      {/* MAIN DASHBOARD */}
      <main className="lifora-dashboard-main">

        {/* TOPBAR */}
        <header className="lifora-dashboard-topbar">

          <div>
            <span className="lifora-breadcrumb">LIFORA / DASHBOARD</span>
            <h5>{details.title}</h5>
          </div>

          <div className="lifora-topbar-right">

<span className="lifora-role-badge">
  <i className="bi bi-shield-check me-2"></i>
  {user.role.replace('_', ' ')}
</span>

<div className="lifora-topbar-avatar">
  {(user.username || 'U').charAt(0).toUpperCase()}
</div>

</div>
</header>
<div className="lifora-dashboard-content">


{user.role === 'HOSPITAL_ADMIN' &&
activeModule === 'Departments' ? (
<>
<button
type="button"
className="btn btn-outline-primary mb-3"
onClick={() => setActiveModule('Dashboard')}
>
<i className="bi bi-arrow-left me-2"></i>
Back to Dashboard
</button>
<DepartmentManagement />
</>
) : user.role === 'HOSPITAL_ADMIN' &&
activeModule === 'Doctors' ? (
<>
<button
type="button"
className="btn btn-outline-primary mb-3"
onClick={() => setActiveModule('Dashboard')}
>
<i className="bi bi-arrow-left me-2"></i>
Back to Dashboard
</button>
<DoctorManagement />
</>
) : user.role === 'HOSPITAL_ADMIN' &&
activeModule === 'Patients' ? (
<>
<button
type="button"
className="btn btn-outline-primary mb-3"
onClick={() => setActiveModule('Dashboard')}
>
<i className="bi bi-arrow-left me-2"></i>
Back to Dashboard
</button>
<PatientManagement />
</>

) : user.role === 'HOSPITAL_ADMIN' &&
activeModule === 'Appointments' ? (
<>
<button
type="button"
className="btn btn-outline-primary mb-3"
onClick={() => setActiveModule('Dashboard')}
>
<i className="bi bi-arrow-left me-2"></i>
      Back to Dashboard
    </button>

   <AppointmentManagement />
  </>
) : user.role === 'HOSPITAL_ADMIN' &&
  activeModule === 'Doctor Availability' ? (
  <>
    <button
      type="button"
      className="btn btn-outline-primary mb-3"
      onClick={() => setActiveModule('Dashboard')}
    >
      <i className="bi bi-arrow-left me-2"></i>
      Back to Dashboard
    </button>

    <DoctorAvailabilityManagement />
  </>

) : user.role === 'HOSPITAL_ADMIN' &&
  activeModule === 'Beds and Ambulances' ? (
  <>
    <button
      type="button"
      className="btn btn-outline-primary mb-3"
      onClick={() => setActiveModule('Dashboard')}
    >
      <i className="bi bi-arrow-left me-2"></i>
      Back to Dashboard
    </button>

    <BedsAmbulancesManagement />
  </>
) : user.role === 'HOSPITAL_ADMIN' &&
  activeModule === 'Hospital Reports' ? (

  <>
    <button
      type="button"
      className="btn btn-outline-primary mb-3"
      onClick={() => setActiveModule('Dashboard')}
    >
      <i className="bi bi-arrow-left me-2"></i>
      Back to Dashboard
    </button>

    <HospitalReports />
  </>
  ) : user.role === 'BLOOD_DONOR' &&
  activeModule === 'My Donor Profile' ? (
  <>
    <button
      type="button"
      className="btn btn-outline-primary mb-3"
      onClick={() => setActiveModule('Dashboard')}
    >
      <i className="bi bi-arrow-left me-2"></i>
      Back to Dashboard
    </button>

    <DonorProfile />
  </>
  ) : user.role === 'BLOOD_DONOR' &&
  activeModule === 'My Donor Profile' ? (
    <>
    <button
      type="button"
      className="btn btn-outline-primary mb-3"
      onClick={() => setActiveModule('Dashboard')}
    >
      <i className="bi bi-arrow-left me-2"></i>
      Back to Dashboard
    </button>

    <DonorProfile />
  </>
  ) : user.role === 'BLOOD_DONOR' &&
  activeModule === 'Blood Requests' ? (
    <>
    <button
      type="button"
      className="btn btn-outline-primary mb-3"
      onClick={() => setActiveModule('Dashboard')}
    >
      <i className="bi bi-arrow-left me-2"></i>
      Back to Dashboard
    </button>

    <BloodRequests />
  </>
  ) : user.role === 'BLOOD_DONOR' &&
  activeModule === 'Donation History' ? (
    <>
    <button
      type="button"
      className="btn btn-outline-primary mb-3"
      onClick={() => setActiveModule('Dashboard')}
    >
      <i className="bi bi-arrow-left me-2"></i>
      Back to Dashboard
    </button>

    <DonationHistory />
  </>
  ) : user.role === 'BLOOD_DONOR' &&
  activeModule === 'Notifications' ? (
    <>
    <button
      type="button"
      className="btn btn-outline-primary mb-3"
      onClick={() => setActiveModule('Dashboard')}
    >
      <i className="bi bi-arrow-left me-2"></i>
      Back to Dashboard
    </button>

    <DonorNotifications />
  </>
  ) : user.role === 'HOSPITAL_ADMIN' &&
  activeModule === 'Record Blood Donation' ? (
    <>
    <button
      type="button"
      className="btn btn-outline-primary mb-3"
      onClick={() => setActiveModule('Dashboard')}
    >
      <i className="bi bi-arrow-left me-2"></i>
      Back to Dashboard
    </button>


    <BloodDonations />
  </>
  ) : user.role === 'HOSPITAL_ADMIN' &&
  activeModule === 'Blood Inventory' ? (
    <>
    <button
      type="button"
      className="btn btn-outline-primary mb-3"
      onClick={() => setActiveModule('Dashboard')}
    >
      <i className="bi bi-arrow-left me-2"></i>
      Back to Dashboard
    </button>

    <BloodInventory />
  </>
  ) : user.role === 'SUPER_ADMIN' &&
  activeModule === 'Hospital Management' ? (
  <>
    <button
      type="button"
      className="btn btn-outline-primary mb-3"
      onClick={() => setActiveModule('Dashboard')}
    >
      <i className="bi bi-arrow-left me-2"></i>
      Back to Dashboard
    </button>

    <HospitalManagement />
  </>


) : user.role === 'SUPER_ADMIN' &&
   activeModule === 'User Management' ? (
  <UserManagement />

) : user.role === 'SUPER_ADMIN' &&
   activeModule === 'System Reports' ? (
  <>
    <button
      type="button"
      className="btn btn-outline-primary mb-3"
      onClick={() => setActiveModule('Dashboard')}
    >
      <i className="bi bi-arrow-left me-2"></i>
      Back to Dashboard
    </button>

    <SystemReports />
    </>


) : user.role === 'SUPER_ADMIN' &&
   activeModule === 'Platform Notifications' ? (
  <>
    <button
      type="button"
      className="btn btn-outline-primary mb-3"
      onClick={() => setActiveModule('Dashboard')}
    >
      <i className="bi bi-arrow-left me-2"></i>
      Back to Dashboard
    </button>

    <PlatformNotifications />
  </>
) : (

          <>
          {/* WELCOME SECTION */}
          <section className="lifora-welcome-banner">

            <div>
              <span className="lifora-welcome-tag">YOUR HEALTHCARE, CONNECTED</span>
              <h1>Welcome back, {user.username}!</h1>
              <p>{details.description}</p>
            </div>

            <div className="lifora-welcome-icon">
              <i className="bi bi-heart-pulse-fill"></i>
            </div>

          </section>

          {isPatient ? (

            <>

              {/* PATIENT OVERVIEW */}
              <section className="lifora-overview-section">

                <div className="lifora-section-heading">
                  <div>
                    <h4>Your Overview</h4>
                    <p>A quick look at your healthcare activities.</p>
                  </div>
                </div>

                <div className="lifora-stat-grid">

                  {/* APPOINTMENTS COUNT */}
                  <div className="lifora-stat-card">
                    <div className="lifora-stat-icon blue">
                      <i className="bi bi-calendar-check"></i>
                    </div>

                    <span>Total Appointments</span>

                    <strong>
                      {appointmentsLoading ? '...' : appointmentError ? '—' : totalAppointments}
                    </strong>

                    <small>Appointment records</small>
                  </div>

                  {/* UPCOMING APPOINTMENTS COUNT */}
                  <div className="lifora-stat-card">
                    <div className="lifora-stat-icon teal">
                      <i className="bi bi-calendar-event"></i>
                    </div>

                    <span>Upcoming Visits</span>

                    <strong>
                      {appointmentsLoading ? '...' : appointmentError ? '—' : upcomingAppointments.length}
                    </strong>

                    <small>Pending and confirmed visits</small>
                  </div>

                  {/* MEDICAL RECORDS COUNT */}
                  <div className="lifora-stat-card">
                    <div className="lifora-stat-icon purple">
                      <i className="bi bi-file-medical"></i>
                    </div>

                    <span>Medical Records</span>

                    <strong>
                      {medicalRecordsLoading
                        ? '...'
                        : medicalRecordsError
                          ? '—'
                          : medicalRecords.length}
                    </strong>

                    <small>Available medical records</small>
                  </div>

                  {/* PRESCRIPTIONS COUNT */}
                  <div className="lifora-stat-card">
                    <div className="lifora-stat-icon orange">
                      <i className="bi bi-capsule"></i>
                    </div>

                    <span>Prescriptions</span>

                    <strong>
                      {prescriptionsLoading
                        ? '...'
                        : prescriptionsError
                          ? '—'
                          : prescriptions.length}
                    </strong>

                    <small>Available prescriptions</small>
                  </div>

                </div>

                {appointmentError ? (
                  <p className="lifora-data-note text-danger">
                    <i className="bi bi-exclamation-circle me-2"></i>
                    Unable to load appointments: {appointmentError}
                  </p>
                ) : (
                  <p className="lifora-data-note">
                    <i className="bi bi-check-circle me-2"></i>
                    Appointment information is connected to your Lifora account.
                  </p>
                )}

              </section>

              {/* HEALTHCARE SERVICES */}
              <section className="lifora-services-section">

                <div className="lifora-section-heading">
                  <div>
                    <h4>Healthcare Services</h4>
                    <p>Everything you need, in one connected platform.</p>
                  </div>
                </div>

                <div className="lifora-service-grid">

                  {patientServices.map((service) => (
                    <div
                      className="lifora-service-card"
                      key={service.title}
                      onClick={() => service.path && navigate(service.path)}
                      style={{ cursor: service.path ? 'pointer' : 'default' }}
                    >

                      <div className={`lifora-service-icon ${service.color}`}>
                        <i className={`bi ${service.icon}`}></i>
                      </div>

                      <h5>{service.title}</h5>
                      <p>{service.description}</p>

                      <span className="lifora-service-arrow">
                        <i className="bi bi-arrow-right"></i>
                      </span>

                    </div>
                  ))}

                </div>

              </section>

              {/* MY APPOINTMENTS SECTION */}
              <section className="lifora-appointment-section">

                <div className="mb-3">
                  <h4>My Appointments</h4>
                  <p>View and manage all your hospital appointments.</p>
                </div>
                {cancellationError && (
                  <div className="alert alert-danger" role="alert">
                    <i className="bi bi-exclamation-circle me-2"></i>
                    {cancellationError}
                  </div>
                )}

                {appointmentsLoading ? (

                  <div className="lifora-empty-appointments">
                    <div className="spinner-border text-primary" role="status"></div>
                    <h5>Loading appointments...</h5>
                  </div>

                ) : appointmentError ? (

                  <div className="lifora-empty-appointments">
                    <i className="bi bi-exclamation-circle"></i>
                    <h5>Could not load appointments</h5>
                    <p>{appointmentError}</p>
                  </div>

                ) : allAppointments.length === 0 ? (

                  <div className="lifora-empty-appointments">
                    <i className="bi bi-calendar2-week"></i>
                    <h5>No appointments available</h5>
                    <p>Your hospital appointments will appear here after booking.</p>
                  </div>

                ) : (

                  <div className="row g-3 mt-2">

                    {allAppointments.map((appointment) => (

                      <div className="col-12 col-lg-6" key={appointment.id}>

                        <div className="card border-0 shadow-sm rounded-4 h-100">

                          <div className="card-body p-4">

                            <div className="d-flex justify-content-between align-items-center mb-3">

                              <span className="fw-semibold text-primary">
                                Appointment #{appointment.id}
                              </span>

                              <span className={`badge ${
                                appointment.status === 'CONFIRMED'
                                ? 'bg-success'
                                : appointment.status === 'PENDING'
                                  ? 'bg-warning text-dark'
                                  : appointment.status === 'COMPLETED'
                                    ? 'bg-primary'
                                    : 'bg-secondary'
                            }`}>
                              {appointment.status}
                            </span>

                          </div>

                          <p className="mb-2">
                            <i className="bi bi-hospital me-2 text-primary"></i>
                            {hospitals.find(
                              hospital => hospital.id === appointment.hospital
                            )?.name || `Hospital ID: ${appointment.hospital}`}
                          </p>

                          <p className="mb-2">
                            <i className="bi bi-person-badge me-2 text-primary"></i>
                            {doctors.find(
                              doctor => doctor.id === appointment.doctor
                            )?.full_name || `Doctor ID: ${appointment.doctor}`}
                          </p>

                          <p className="mb-2">
                            <i className="bi bi-calendar3 me-2 text-primary"></i>
                            {formatDate(appointment.appointment_date)}
                          </p>

                          <p className="mb-2">
                            <i className="bi bi-clock me-2 text-primary"></i>
                            {formatTime(appointment.appointment_time)}
                          </p>

                          {appointment.reason && (
                            <p className="text-muted small mt-3 mb-0">
                              Reason: {appointment.reason}
                            </p>
                          )}

                          {/* CANCEL APPOINTMENT BUTTON */}
                          {['PENDING', 'CONFIRMED'].includes(appointment.status) && (
                            <button
                              className="btn btn-outline-danger btn-sm mt-3"
                              disabled={cancellingAppointment === appointment.id}
                              onClick={() => handleCancelAppointment(appointment.id)}
                            >

                              {cancellingAppointment === appointment.id ? (
                                <>
                                  <span className="spinner-border spinner-border-sm me-2"></span>
                                  Cancelling...
                                </>
                              ) : (
                                <>
                                  <i className="bi bi-x-circle me-2"></i>
                                  Cancel Appointment
                                </>
                              )}


</button>
                            )}

                          </div>
                        </div>

                      </div>

                    ))}

                  </div>

                )}

              </section>

              {/* MEDICAL RECORDS SECTION */}
              <section className="lifora-appointment-section">

                <div className="mb-4">
                  <h4>My Medical Records</h4>
                  <p>Your medical history and consultation details.</p>
                </div>

                {medicalRecordsLoading ? (

                  <div className="lifora-empty-appointments">
                    <div className="spinner-border text-primary" role="status"></div>
                    <h5>Loading medical records...</h5>
                  </div>

                ) : medicalRecordsError ? (

                  <div className="lifora-empty-appointments">
                    <i className="bi bi-exclamation-circle"></i>
                    <h5>Could not load medical records</h5>
                    <p>{medicalRecordsError}</p>
                  </div>

                ) : medicalRecords.length === 0 ? (

                  <div className="lifora-empty-appointments">
                    <i className="bi bi-file-medical"></i>
                    <h5>No medical records available</h5>
                    <p>Your consultation records will appear here when your doctor adds them.</p>
                  </div>

                ) : (

                  <div className="row g-3 mt-2">

                    {medicalRecords.map((record) => (

                      <div className="col-12 col-lg-6" key={record.id}>

                        <div className="card border-0 shadow-sm rounded-4 h-100">
                          
                        <div className="card-body p-4">

<div className="d-flex justify-content-between align-items-center mb-3">

  <span className="fw-semibold text-primary">
    Medical Record #{record.id}
  </span>

  <span className="badge bg-success">
    Consultation
  </span>

</div>

<p className="mb-2">
  <i className="bi bi-calendar3 me-2 text-primary"></i>
  {formatDate(record.visit_date)}
</p>

<hr />

<h6>Symptoms</h6>
<p className="text-muted">
  {record.symptoms || 'No symptoms recorded.'}
</p>

<h6>Diagnosis</h6>
<p>{record.diagnosis}</p>

<h6>Treatment Notes</h6>
<p className="text-muted">
  {record.treatment_notes || 'No treatment notes available.'}
</p>

<hr />

<h6>Follow-up Date</h6>

<p className="mb-0">
  <i className="bi bi-calendar-check me-2 text-primary"></i>

  {record.follow_up_date
    ? formatDate(record.follow_up_date)
    : 'No follow-up scheduled'}
</p>

</div>
</div>

</div>
                    ))}

                    </div>
  
                  )}
  
                </section>
  
                {/* PRESCRIPTIONS SECTION */}
                <section className="lifora-appointment-section">
  
                  <div className="mb-4">
                    <h4>My Prescriptions</h4>
                    <p>View the medicines prescribed by your doctors.</p>
                  </div>
  
                  {prescriptionsLoading ? (
  
                    <div className="lifora-empty-appointments">
                      <div className="spinner-border text-primary" role="status"></div>
                      <h5>Loading prescriptions...</h5>
                    </div>
  
                  ) : prescriptionsError ? (
  
                    <div className="lifora-empty-appointments">
                      <i className="bi bi-exclamation-circle"></i>
                      <h5>Could not load prescriptions</h5>
                      <p>{prescriptionsError}</p>
                    </div>
  
                  ) : prescriptions.length === 0 ? (
  
                    <div className="lifora-empty-appointments">
                      <i className="bi bi-capsule"></i>
                      <h5>No prescriptions available</h5>
                      <p>Your prescriptions will appear here when your doctor creates one.</p>
                    </div>
  
                  ) : (
  
                    <div className="row g-3 mt-2">
  
                      {prescriptions.map((prescription) => {
  
                        const prescriptionDoctor = doctors.find(
                          doctor => doctor.id === prescription.doctor
                        )
  
                        const relatedRecord = medicalRecords.find(
                          record => record.id === prescription.medical_record
                        )
  
                        return (
  
                          <div className="col-12 col-lg-6" key={prescription.id}>

                          <div className="card border-0 shadow-sm rounded-4 h-100">

                            <div className="card-body p-4">

                              <div className="d-flex justify-content-between align-items-center mb-3">

                                <span className="fw-semibold text-primary">
                                  Prescription #{prescription.id}
                                </span>

                                <span className={`badge ${
                                  prescription.status === 'ACTIVE'
                                    ? 'bg-success'
                                    : prescription.status === 'COMPLETED'
                                      ? 'bg-primary'
                                      : 'bg-secondary'
                                }`}>
                                  {prescription.status}
                                </span>

                              </div>

                              <p className="mb-2">
                                <i className="bi bi-calendar3 me-2 text-primary"></i>
                                Prescription Date: {formatDate(prescription.prescription_date)}
                              </p>

                              <p className="mb-2">
                                <i className="bi bi-calendar-check me-2 text-primary"></i>
                                Expiry Date: {
                                  prescription.expiry_date
                                    ? formatDate(prescription.expiry_date)
                                    : 'Not specified'
                                }
                              </p>

                              <p className="mb-2">
                                <i className="bi bi-person-badge me-2 text-primary"></i>
                                Doctor: {
                                  prescriptionDoctor?.full_name ||
                                  `Doctor ID: ${prescription.doctor}`
                                }
                              </p>

                              <p className="mb-2">
                                <i className="bi bi-file-medical me-2 text-primary"></i>
                                Medical Record: {
                                  relatedRecord
                                    ? `Record #${relatedRecord.id} - ${relatedRecord.diagnosis}`
                                    : `Record ID: ${prescription.medical_record}`
                                }
                              </p>

{prescription.notes && (
  <div className="mt-3">
    <h6>Prescription Notes</h6>
    <p className="text-muted">{prescription.notes}</p>
  </div>
)}

<hr />

<h6 className="mb-3">
  <i className="bi bi-capsule me-2 text-primary"></i>
  Prescribed Medicines
</h6>

{prescription.medicines?.length > 0 ? (

  prescription.medicines.map((medicine) => (

    <div
      className="bg-light rounded-3 p-3 mb-3"
      key={medicine.id}
    >

      <h6 className="text-primary mb-2">
        {medicine.medicine_name}
      </h6>

      <p className="mb-1">
        <strong>Dosage:</strong> {medicine.dosage}
      </p>

      <p className="mb-1">
        <strong>Frequency:</strong> {medicine.frequency}
      </p>

      <p className="mb-1">
        <strong>Duration:</strong> {medicine.duration}
      </p>

      <p className="mb-0">
        <strong>Instructions:</strong>{' '}
        {medicine.instructions || 'No additional instructions.'}
      </p>

    </div>
                                ))

                              ) : (

                                <p className="text-muted">
                                  No medicines have been added to this prescription yet.
                                </p>

                              )}

                            </div>
                          </div>

                        </div>

                      )
                    })}

                  </div>

                )}

              </section>

            </>

          ) : user.role === 'SUPER_ADMIN' ? (

            /* SUPER ADMIN DASHBOARD */
            <>
              <section className="lifora-overview-section">
                <div className="lifora-section-heading">
                  <div>
                    <h4>Platform Overview</h4>
                    <p>Live statistics across the Lifora healthcare network.</p>
                  </div>
                </div>

                {superAdminLoading ? (
                  <div className="lifora-empty-appointments">
                    <div className="spinner-border text-primary" role="status"></div>
                    <h5>Loading platform statistics...</h5>
                  </div>
                ) : superAdminError ? (
                  <div className="alert alert-danger" role="alert">
                    {superAdminError}
                  </div>
                                  ) : superAdminStats ? (
                                    <div className="lifora-stat-grid">
                                      <div className="lifora-stat-card">
                                        <div className="lifora-stat-icon blue"><i className="bi bi-hospital"></i></div>
                                        <span>Total Hospitals</span>
                                        <strong>{superAdminStats.total_hospitals ?? 0}</strong>
                                        <small>Registered hospitals</small>
                                      </div>
                  
                                      <div className="lifora-stat-card">
                                        <div className="lifora-stat-icon teal"><i className="bi bi-building-check"></i></div>
                                        <span>Active Hospitals</span>
                                        <strong>{superAdminStats.active_hospitals ?? 0}</strong>
                                        <small>Currently active hospitals</small>
                                      </div>
                  
                                      <div className="lifora-stat-card">
                                        <div className="lifora-stat-icon purple"><i className="bi bi-people"></i></div>
                                        <span>Total Users</span>
                                        <strong>{superAdminStats.total_users ?? 0}</strong>
                                        <small>Registered platform users</small>
                                      </div>
                  
                                      <div className="lifora-stat-card">
                                        <div className="lifora-stat-icon orange"><i className="bi bi-person-badge"></i></div>
                                        <span>Total Doctors</span>
                                        <strong>{superAdminStats.total_doctors ?? 0}</strong>
                                        <small>Across all hospitals</small>
                                      </div>
                  
                                      <div className="lifora-stat-card">
                                        <div className="lifora-stat-icon blue"><i className="bi bi-calendar-check"></i></div>
                                        <span>Appointments</span>
                                        <strong>{superAdminStats.total_appointments ?? 0}</strong>
                                        <small>Platform-wide appointments</small>
                                      </div>
                  
                                      <div className="lifora-stat-card">
                      <div className="lifora-stat-icon teal"><i className="bi bi-heart-pulse"></i></div>
                      <span>Emergency Cases</span>
                      <strong>{superAdminStats.total_emergency_cases ?? 0}</strong>
                      <small>Total emergency cases</small>
                    </div>
                  </div>
                ) : (
                  <div className="alert alert-warning" role="alert">
                    Dashboard statistics are not available.
                  </div>
                               )}

                {/* Recently Added Hospitals */}
                <div className="lifora-recent-hospitals mt-4">
                  <div className="lifora-section-heading">
                    <div>
                      <h4>Recently Added Hospitals</h4>
                      <p>Latest hospitals registered on the Lifora platform.</p>
                    </div>
                  </div>

                  <div className="table-responsive">
                    <table className="table table-hover align-middle">
                      <thead>
                        <tr>
                          <th>Hospital Name</th>
                          <th>Hospital Code</th>
                          <th>Location</th>
                          <th>Registered Date</th>
                          <th>Status</th>
                        </tr>
                      </thead>

                      <tbody>
                        {recentHospitals.length > 0 ? (
                          recentHospitals.map((hospital) => (
                            <tr key={hospital.id}>
                              <td><strong>{hospital.name}</strong></td>
                              <td>{hospital.hospital_code || '-'}</td>
                              <td>
                                {[hospital.city, hospital.state].filter(Boolean).join(', ') || '-'}
                              </td>
                              <td>
                                {hospital.created_at
                                  ? new Date(hospital.created_at).toLocaleDateString('en-IN')
                                  : '-'}
                              </td>
                              <td>
                                <span className={`badge ${hospital.is_active ? 'bg-success' : 'bg-secondary'}`}>
                                  {hospital.is_active ? 'Active' : 'Inactive'}
                                </span>
                              </td>
                            </tr>
                          ))
                        ) : (
                          <tr>
                            <td colSpan="5" className="text-center text-muted py-4">
                              No hospitals found.
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                 </div>

                {/* Hospital Registration Activity */}
                <div className="lifora-registration-activity mt-4">
                  <div className="lifora-section-heading">
                    <div>
                      <h4>Hospital Registration Activity</h4>
                      <p>Monthly hospital registrations across the Lifora network.</p>
                    </div>
                  </div>

                  <div className="card border-0 shadow-sm p-4">
                    {registrationActivity.length > 0 ? (
                      <div className="d-flex flex-column gap-3">
                        {registrationActivity.map((item, index) => {
                          const maxCount = Math.max(
                            ...registrationActivity.map(
                              (activity) => activity.total_hospitals
                            ),
                            1
                          )

                          const percentage =
                            (item.total_hospitals / maxCount) * 100

                          return (
                            <div key={`${item.month}-${index}`}>
                              <div className="d-flex justify-content-between mb-2">
                                <span>{item.month}</span>
                                <strong>{item.total_hospitals}</strong>
                              </div>

                              <div className="progress" style={{ height: '10px' }}>
                                <div
                                  className="progress-bar"
                                  role="progressbar"
                                  style={{
                                    width: `${percentage}%`,
                                    backgroundColor: '#176B87',
                                  }}
                                ></div>
                              </div>
                            </div>
                          )
                        })}
                      </div>
                    ) : (
                      <p className="text-muted text-center mb-0">
                        No hospital registration activity available yet.
                      </p>
                    )}
                  </div>
                </div>

                {/* Appointment Statistics */}
                <div className="lifora-appointment-statistics mt-4">
                  <div className="lifora-section-heading">
                    <div>
                      <h4>Appointment Statistics</h4>
                      <p>Appointment status overview across all hospitals.</p>
                    </div>
                  </div>

                  <div className="row g-3">
                    <div className="col-12 col-sm-6 col-xl-3">
                      <div className="lifora-stat-card h-100">
                        <div className="lifora-stat-icon orange">
                          <i className="bi bi-hourglass-split"></i>
                        </div>
                        <span>Pending</span>
                        <strong>
                          {superAdminStats?.appointment_statistics?.pending ?? 0}
                        </strong>
                        <small>Awaiting confirmation</small>
                      </div>
                    </div>

                    <div className="col-12 col-sm-6 col-xl-3">
                      <div className="lifora-stat-card h-100">
                        <div className="lifora-stat-icon blue">
                          <i className="bi bi-calendar-check"></i>
                        </div>
                        <span>Confirmed</span>
                        <strong>
                          {superAdminStats?.appointment_statistics?.confirmed ?? 0}
                        </strong>
                        <small>Confirmed appointments</small>
                      </div>
                    </div>

                    <div className="col-12 col-sm-6 col-xl-3">
                      <div className="lifora-stat-card h-100">
                        <div className="lifora-stat-icon teal">
                          <i className="bi bi-check-circle"></i>
                        </div>
                        <span>Completed</span>
                        <strong>
                          {superAdminStats?.appointment_statistics?.completed ?? 0}
                        </strong>
                        <small>Successfully completed</small>
                      </div>
                    </div>

                    <div className="col-12 col-sm-6 col-xl-3">
                      <div className="lifora-stat-card h-100">
                        <div className="lifora-stat-icon purple">
                          <i className="bi bi-x-circle"></i>
                        </div>
                        <span>Cancelled</span>
                        <strong>
                          {superAdminStats?.appointment_statistics?.cancelled ?? 0}
                        </strong>
                        <small>Cancelled appointments</small>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Emergency Overview */}
                <div className="lifora-emergency-overview mt-4">
                  <div className="lifora-section-heading">
                    <div>
                      <h4>Emergency Overview</h4>
                      <p>Emergency case status across the Lifora hospital network.</p>
                    </div>
                  </div>

                  <div className="row g-3">
                    <div className="col-12 col-sm-6 col-xl-3">
                      <div className="lifora-stat-card h-100">
                        <div className="lifora-stat-icon red">
                          <i className="bi bi-heart-pulse"></i>
                        </div>
                        <span>Total Emergency Cases</span>
                        <strong>
                          {superAdminStats?.emergency_overview?.total ?? 0}
                        </strong>
                        <small>All registered emergency cases</small>
                      </div>
                    </div>

                    <div className="col-12 col-sm-6 col-xl-3">
                      <div className="lifora-stat-card h-100">
                        <div className="lifora-stat-icon orange">
                          <i className="bi bi-exclamation-triangle"></i>
                        </div>
                        <span>Critical Cases</span>
                        <strong>
                          {superAdminStats?.emergency_overview?.critical ?? 0}
                        </strong>
                        <small>Cases marked as critical</small>
                      </div>
                    </div>

                    <div className="col-12 col-sm-6 col-xl-3">
                      <div className="lifora-stat-card h-100">
                        <div className="lifora-stat-icon blue">
                          <i className="bi bi-hourglass-split"></i>
                        </div>
                        <span>Pending Cases</span>
                        <strong>
                          {superAdminStats?.emergency_overview?.pending ?? 0}
                        </strong>
                        <small>Awaiting resolution</small>
                      </div>
                    </div>

                    <div className="col-12 col-sm-6 col-xl-3">
                      <div className="lifora-stat-card h-100">
                        <div className="lifora-stat-icon teal">
                          <i className="bi bi-check-circle"></i>
                        </div>
                        <span>Resolved Cases</span>
                        <strong>
                          {superAdminStats?.emergency_overview?.resolved ?? 0}
                        </strong>
                        <small>Successfully resolved cases</small>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Blood Request Overview */}
                <div className="lifora-blood-overview mt-4">
                  <div className="lifora-section-heading">
                    <div>
                      <h4>Blood Request Overview</h4>
                      <p>Blood donation requests across the Lifora network.</p>
                    </div>
                  </div>

                  <div className="row g-3">
                    <div className="col-12 col-sm-6 col-xl-3">
                      <div className="lifora-stat-card h-100">
                        <div className="lifora-stat-icon blue">
                          <i className="bi bi-droplet-half"></i>
                        </div>
                        <span>Total Requests</span>
                        <strong>
                          {superAdminStats?.blood_request_overview?.total ?? 0}
                        </strong>
                        <small>All blood requests</small>
                      </div>
                    </div>

                    <div className="col-12 col-sm-6 col-xl-3">
                      <div className="lifora-stat-card h-100">
                        <div className="lifora-stat-icon orange">
                          <i className="bi bi-hourglass-split"></i>
                        </div>
                        <span>Pending Requests</span>
                        <strong>
                          {superAdminStats?.blood_request_overview?.pending ?? 0}
                        </strong>
                        <small>Awaiting donor response</small>
                      </div>
                    </div>

                    <div className="col-12 col-sm-6 col-xl-3">
                      <div className="lifora-stat-card h-100">
                        <div className="lifora-stat-icon teal">
                          <i className="bi bi-check-circle"></i>
                        </div>
                        <span>Fulfilled Requests</span>
                        <strong>
                          {superAdminStats?.blood_request_overview?.fulfilled ?? 0}
                        </strong>
                        <small>Successfully fulfilled</small>
                      </div>
                    </div>

                    <div className="col-12 col-sm-6 col-xl-3">
                      <div className="lifora-stat-card h-100">
                        <div className="lifora-stat-icon red">
                          <i className="bi bi-exclamation-triangle"></i>
                        </div>
                        <span>Critical Requests</span>
                        <strong>
                          {superAdminStats?.blood_request_overview?.critical ?? 0}
                        </strong>
                        <small>Urgent blood requirements</small>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Recent Platform Activities */}
                <div className="lifora-recent-activities mt-4">
                  <div className="lifora-section-heading">
                    <div>
                      <h4>Recent Platform Activities</h4>
                      <p>Latest activities across the Lifora healthcare network.</p>
                    </div>
                  </div>

                  <div className="card border-0 shadow-sm p-3">
                    {superAdminStats?.recent_activities?.length > 0 ? (
                      <div className="table-responsive">
                        <table className="table table-hover align-middle mb-0">
                          <thead>
                            <tr>
                              <th>Activity Type</th>
                              <th>Description</th>
                              <th>Date & Time</th>
                            </tr>
                          </thead>

                          <tbody>
                            {superAdminStats.recent_activities.map((activity, index) => (
                              <tr key={`${activity.type}-${index}`}>
                                <td>
                                  <span className="badge bg-primary">
                                    {activity.type}
                                  </span>
                                </td>

                                <td>{activity.description}</td>

                                <td>
                                  {activity.date
                                    ? new Date(activity.date).toLocaleString('en-IN', {
                                        day: 'numeric',
                                        month: 'short',
                                        year: 'numeric',
                                        hour: '2-digit',
                                        minute: '2-digit',
                                      })
                                    : '-'}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    ) : (
                      <p className="text-muted text-center mb-0 py-3">
                        No recent platform activities available.
                      </p>
                    )}
                  </div>
                </div>

              </section>
            </>

          ) : (

            /* OTHER ROLE DASHBOARDS */
            <section className="lifora-services-section">

              <div className="lifora-section-heading">
                <div>
                  <h4>Your Modules</h4>
                  <p>Access the tools available for your account.</p>
                </div>
              </div>

              <div className="lifora-service-grid">

                {details.modules.map((module) => (

  <div
    className="lifora-service-card"
    key={module}
    onClick={() => setActiveModule(module)}
    style={{ cursor: 'pointer' }}
  >

                    <div className="lifora-service-icon blue">
                      <i className="bi bi-grid"></i>
                    </div>

                    <h5>{module}</h5>
                    <p>Access and manage this section.</p>

                  </div>

                ))}

              </div>

            </section>

          )}
         </>
)}
        </div>
      </main>
    </div>
  )
}

export default Dashboard

