
import { Navigate, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/useAuth'

const dashboardDetails = {
  SUPER_ADMIN: {
    title: 'Super Admin Dashboard',
    description: 'Manage the complete Lifora healthcare network.',
    modules: [
      'Hospital Management',
      'User Management',
      'System Reports',
      'Platform Notifications',
    ],
  },

  HOSPITAL_ADMIN: {
    title: 'Hospital Admin Dashboard',
    description: 'Manage your hospital and its daily operations.',
    modules: [
      'Departments',
      'Doctors',
      'Patients',
      'Appointments',
      'Beds and Ambulances',
      'Hospital Reports',
    ],
  },

  DOCTOR: {
    title: 'Doctor Dashboard',
    description: 'Manage your appointments and patient care.',
    modules: [
      'My Appointments',
      'Patient Records',
      'Prescriptions',
      'Availability',
      'Emergency Cases',
    ],
  },

  PATIENT: {
    title: 'Patient Dashboard',
    description: 'Access your healthcare services in one place.',
    modules: [
      'Find Hospitals',
      'Book Appointments',
      'Medical Records',
      'Prescriptions',
      'Emergency Support',
    ],
  },

  BLOOD_DONOR: {
    title: 'Blood Donor Dashboard',
    description: 'Help patients by responding to blood donation requests.',
    modules: [
      'My Donor Profile',
      'Blood Requests',
      'Donation History',
      'Notifications',
    ],
  },
}

function Dashboard() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  if (!user) {
    return <Navigate to="/login" replace />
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

  return (
    <div className="min-vh-100 bg-light">
      <nav className="navbar navbar-dark bg-primary px-4">
        <span className="navbar-brand fw-bold">LIFORA</span>

        <button className="btn btn-light" onClick={handleLogout}>
          <i className="bi bi-box-arrow-right me-2"></i>
          Logout
        </button>
      </nav>

      <main className="container py-5">
        <p className="text-primary fw-semibold">LIFORA / DASHBOARD</p>

        <h2 className="fw-bold">{details.title}</h2>

        <p className="text-muted">{details.description}</p>

        <div className="card border-0 shadow-sm rounded-4 p-4 mt-4">
          <h5 className="fw-bold">Welcome, {user.username}!</h5>
          <p className="text-muted mb-0">
            Your account role: {user.role}
          </p>
        </div>

        <h4 className="fw-bold mt-5 mb-3">Your Modules</h4>

        <div className="row g-3">
          {details.modules.map((module, index) => (
            <div className="col-md-6 col-lg-4" key={index}>
              <div className="card border-0 shadow-sm rounded-4 h-100 p-3">
                <div className="d-flex align-items-center gap-3">
                  <i className="bi bi-grid text-primary fs-3"></i>
                  <span className="fw-semibold">{module}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </main>
    </div>
  )
}

export default Dashboard
