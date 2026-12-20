
import DoctorOverview from './DoctorOverview'
import DoctorAppointments from './DoctorAppointments'
import DoctorMedicalRecords from './DoctorMedicalRecords'
import DoctorPrescriptions from './DoctorPrescriptions'
import {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from 'react'

import { useNavigate, useParams } from 'react-router-dom'
import { useAuth } from '../../context/useAuth'

import {
  getAppointments,
  getMedicalRecords,
  getPrescriptions,
  getDoctorAvailability,
  getEmergencyCases,
  updateAppointment,
  createMedicalRecord,
  createDoctorAvailability,
  updateDoctorAvailability,
  deleteDoctorAvailability,
} from '../../services/api'

// Doctor dashboard services
const services = [
  {
    id: 'appointments',
    title: 'My Appointments',
    icon: 'bi-calendar-check',
    description: 'View and manage patient appointments',
  },
  {
    id: 'records',
    title: 'Patient Records',
    icon: 'bi-file-medical',
    description: 'View your clinical records',
  },
  {
    id: 'prescriptions',
    title: 'Prescriptions',
    icon: 'bi-prescription2',
    description: 'Review patient prescriptions',
  },
  {
    id: 'availability',
    title: 'Availability',
    icon: 'bi-clock-history',
    description: 'View your consultation slots',
  },
  {
    id: 'emergency',
    title: 'Emergency Cases',
    icon: 'bi-heart-pulse',
    description: 'Review assigned emergency cases',
  },
]

const validSections = [
  'overview',
  'appointments',
  'records',
  'prescriptions',
  'availability',
  'emergency',
]

// Convert API response into an array
const getList = (data) => {
  if (Array.isArray(data)) return data
  if (Array.isArray(data?.results)) return data.results
  return []
}

// Get patient name
const getPatientName = (patient) => {
  if (!patient) return 'Patient details unavailable'
  if (typeof patient === 'string') return patient
  if (typeof patient === 'number') return `Patient #${patient}`

  return (
    patient.full_name ||
    patient.name ||
    patient.username ||
    `Patient #${patient.id || '—'}`
  )
}


// Today's date
const getTodayDate = () => {
  const now = new Date()
  const year = now.getFullYear()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')

  return `${year}-${month}-${day}`
}

// Format time
const formatTime = (value) => {
  if (!value) return '—'

  const [hours, minutes] = value.split(':')
  const date = new Date()

  date.setHours(Number(hours), Number(minutes), 0, 0)

  return date.toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
  })
}

// Status colors
const getStatusClass = (status) => {
  switch (status) {
    case 'CONFIRMED':
    case 'COMPLETED':
    case 'STABILIZED':
    case 'ACTIVE':
      return 'success'

    case 'PENDING':
    case 'REPORTED':
    case 'ASSIGNED':
      return 'warning'

    case 'CANCELLED':
    case 'CLOSED':
    case 'REJECTED':
      return 'danger'

    case 'CRITICAL':
    case 'HIGH':
      return 'danger'

    default:
      return 'secondary'
  }
}

// Status badge
function StatusBadge({ status }) {
  return (
    <span className={`doctor-status doctor-status-${getStatusClass(status)}`}>
      {(status || 'UNKNOWN').replaceAll('_', ' ')}
    </span>
  )
}

// Empty state
function EmptyState({
  icon = 'bi-inbox',
  title,
  message,
}) {
  return (
    <div className="doctor-empty-state">
      <i className={`bi ${icon}`} />
      <h5>{title}</h5>
      <p>{message}</p>
    </div>
  )
}

// Reusable data table
function DataTable({
  columns,
  rows,
  emptyTitle,
  emptyMessage,
}) {
  if (!rows.length) {
    return (
      <EmptyState
        title={emptyTitle}
        message={emptyMessage}
      />
    )
  }

  return (
    <div className="table-responsive doctor-table-wrapper">
      <table className="table doctor-data-table align-middle">
        <thead>
          <tr>
            {columns.map((column) => (
              <th key={column.label}>
                {column.label}
              </th>
            ))}
          </tr>
        </thead>

        <tbody>
          {rows.map((row, index) => (
            <tr key={row.id ?? index}>
              {columns.map((column) => (
                <td key={column.label}>
                  {column.render
                    ? column.render(row)
                    : row[column.key] ?? '—'}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

// Main Doctor Dashboard
function DoctorDashboard() {
  const { user, logout } = useAuth()

  // React Router navigation
  const navigate = useNavigate()
  const { section } = useParams()

  // Validate selected section
  const activeSection = validSections.includes(section)
    ? section
    : 'overview'

  // Navigate between doctor dashboard sections
  const handleNavigate = useCallback(
    (nextSection) => {
      if (!validSections.includes(nextSection)) return

      navigate(`/dashboard/doctor/${nextSection}`)
    },
    [navigate]
  )

  const [appointmentFilter, setAppointmentFilter] = useState('TODAY')

  // Dashboard data
  const [appointments, setAppointments] = useState([])
  const [records, setRecords] = useState([])
  const [prescriptions, setPrescriptions] = useState([])
  const [availability, setAvailability] = useState([])
  // Availability form state
const [availabilityForm, setAvailabilityForm] = useState({
  weekday: 'MON',
  start_time: '09:00',
  end_time: '12:00',
  slot_duration: 30,
  is_available: true,
})

const [editingAvailabilityId, setEditingAvailabilityId] = useState(null)
const [availabilitySaving, setAvailabilitySaving] = useState(false)
const [availabilityMessage, setAvailabilityMessage] = useState('')
  const [emergencyCases, setEmergencyCases] = useState([])

  // Loading and error states
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [error, setError] = useState('')
  const [actionError, setActionError] = useState('')
  const [updatingAppointment, setUpdatingAppointment] = useState(null)

  // Medical record form state
  const [selectedAppointment, setSelectedAppointment] = useState('')

  const [recordForm, setRecordForm] = useState({
    visit_date: getTodayDate(),
    symptoms: '',
    diagnosis: '',
    treatment_notes: '',
    follow_up_date: '',
  })

  const [recordSaving, setRecordSaving] = useState(false)
  const [recordMessage, setRecordMessage] = useState('')

  // Load dashboard data
  const loadDashboard = useCallback(async (isRefresh = false) => {
    if (isRefresh) {
      setRefreshing(true)
    }

    try {
      const results = await Promise.allSettled([
        getAppointments(),
        getMedicalRecords(),
        getPrescriptions(),
        getDoctorAvailability(),
        getEmergencyCases(),
      ])

      setError('')

      const [
        appointmentResult,
        recordResult,
        prescriptionResult,
        availabilityResult,
        emergencyResult,
      ] = results

      const failedRequests = results.filter(
        (result) => result.status === 'rejected'
      )

      if (appointmentResult.status === 'fulfilled') {
        setAppointments(getList(appointmentResult.value))
      }

      if (recordResult.status === 'fulfilled') {
        setRecords(getList(recordResult.value))
      }

      if (prescriptionResult.status === 'fulfilled') {
        setPrescriptions(getList(prescriptionResult.value))
      }

      if (availabilityResult.status === 'fulfilled') {
        setAvailability(getList(availabilityResult.value))
      }

      if (emergencyResult.status === 'fulfilled') {
        setEmergencyCases(getList(emergencyResult.value))
      }

      if (failedRequests.length) {
        setError(
          'Some dashboard information could not be loaded. Please refresh or check your access permissions.'
        )
      }
    } catch {
      setError('Unable to load dashboard information.')
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }, [])

  // Initial dashboard loading
  useEffect(() => {
    const timer = setTimeout(() => {
      loadDashboard()
    }, 0)

    return () => clearTimeout(timer)
  }, [loadDashboard])

  const today = getTodayDate()

  // Appointment counts
  const appointmentCounts = useMemo(() => ({
    total: appointments.length,
    pending: appointments.filter(
      (item) => item.status === 'PENDING'
    ).length,
    completed: appointments.filter(
      (item) => item.status === 'COMPLETED'
    ).length,
    today: appointments.filter(
      (item) => item.appointment_date === today
    ).length,
  }), [appointments, today])

  const todayAppointments = appointments.filter(
    (item) => item.appointment_date === today
  )

  // Update appointment status
  const handleAppointmentUpdate = async (appointment, newStatus) => {
    const confirmed = window.confirm(
      `Are you sure you want to mark this appointment as ${newStatus.toLowerCase()}?`
    )

    if (!confirmed) return

    setUpdatingAppointment(appointment.id)
    setActionError('')

    try {
      await updateAppointment(appointment.id, {
        status: newStatus,
      })

      setAppointments((previous) =>
        previous.map((item) =>
          item.id === appointment.id
            ? { ...item, status: newStatus }
            : item
        )
      )
    } catch (err) {
      setActionError(
        err.message || 'Unable to update appointment.'
      )
    } finally {
      setUpdatingAppointment(null)
    }
  }

  // Create patient medical record
  const handleCreateRecord = async (event) => {
    event.preventDefault()
    setRecordMessage('')

    const appointment = appointments.find(
      (item) => String(item.id) === String(selectedAppointment)
    )

    if (!appointment) {
      setRecordMessage('Please select an appointment.')
      return
    }

    const patientId =
      typeof appointment.patient === 'object'
        ? appointment.patient?.id
        : appointment.patient

    if (!patientId) {
      setRecordMessage(
        'Patient ID is unavailable for this appointment.'
      )
      return
    }

    setRecordSaving(true)

    try {
      await createMedicalRecord({
        patient: patientId,
        visit_date: recordForm.visit_date,
        symptoms: recordForm.symptoms,
        diagnosis: recordForm.diagnosis,
        treatment_notes: recordForm.treatment_notes,
        follow_up_date: recordForm.follow_up_date || null,
      })

      setRecordMessage(
        'Medical record created successfully.'
      )

      setRecordForm({
        visit_date: getTodayDate(),
        symptoms: '',
        diagnosis: '',
        treatment_notes: '',
        follow_up_date: '',
      })

      setSelectedAppointment('')
      await loadDashboard(true)
    } catch (err) {
      setRecordMessage(
        err.message || 'Unable to create medical record.'
      )
    } finally {
      setRecordSaving(false)
    }
  }

  // Create or update doctor availability
const handleAvailabilitySubmit = async (event) => {
  event.preventDefault()
  setAvailabilitySaving(true)
  setAvailabilityMessage('')

  try {
    const payload = {
      ...availabilityForm,
      slot_duration: Number(availabilityForm.slot_duration),
    }

    if (editingAvailabilityId) {
      await updateDoctorAvailability(editingAvailabilityId, payload)
      setAvailabilityMessage('Availability updated successfully.')
    } else {
      await createDoctorAvailability(payload)
      setAvailabilityMessage('Availability created successfully.')
    }

    setAvailabilityForm({
      weekday: 'MON',
      start_time: '09:00',
      end_time: '12:00',
      slot_duration: 30,
      is_available: true,
    })

    setEditingAvailabilityId(null)

    await loadDashboard(true)
  } catch (err) {
    setAvailabilityMessage(
      err.message || 'Unable to save availability.'
    )
  } finally {
    setAvailabilitySaving(false)
  }
}

// Edit availability
const handleEditAvailability = (item) => {
  setEditingAvailabilityId(item.id)

  setAvailabilityForm({
    weekday: item.weekday,
    start_time: item.start_time?.slice(0, 5) || '09:00',
    end_time: item.end_time?.slice(0, 5) || '12:00',
    slot_duration: item.slot_duration || 30,
    is_available: item.is_available,
  })

  setAvailabilityMessage('')
}

// Delete availability
const handleDeleteAvailability = async (id) => {
  const confirmed = window.confirm(
    'Are you sure you want to delete this availability schedule?'
  )

  if (!confirmed) return

  setAvailabilityMessage('')

  try {
    await deleteDoctorAvailability(id)
    setAvailabilityMessage('Availability deleted successfully.')
    await loadDashboard(true)
  } catch (err) {
    setAvailabilityMessage(
      err.message || 'Unable to delete availability.'
    )
  }
}

  // Dashboard statistics
  const stats = [
    {
      label: "Today's Appointments",
      value: appointmentCounts.today,
      icon: 'bi-calendar2-check',
      color: 'blue',
    },
    {
      label: 'Pending Appointments',
      value: appointmentCounts.pending,
      icon: 'bi-hourglass-split',
      color: 'orange',
    },
    {
      label: 'Completed Appointments',
      value: appointmentCounts.completed,
      icon: 'bi-check-circle',
      color: 'teal',
    },
    {
      label: 'Patient Records',
      value: records.length,
      icon: 'bi-file-medical',
      color: 'purple',
    },
    {
      label: 'Prescriptions',
      value: prescriptions.length,
      icon: 'bi-prescription2',
      color: 'blue',
    },
    {
      label: 'Available Slots',
      value: availability.filter(
        (item) => item.is_available
      ).length,
      icon: 'bi-clock',
      color: 'teal',
    },
  ]

  // Logout
  const handleLogout = () => {
    logout()
  }

  // Prescriptions section
  const renderPrescriptions = () => (
  <DoctorPrescriptions
    records={records}
    prescriptions={prescriptions}
    onRefresh={() => loadDashboard(true)}
  />
)


  // Availability section
  
// Availability section
const renderAvailability = () => (
  <>
    <div className="doctor-section-heading">
      <div>
        <h3>My Availability</h3>
        <p>Create and manage your consultation schedules.</p>
      </div>
    </div>

    <form
      className="doctor-availability-form card p-4 mb-4"
      onSubmit={handleAvailabilitySubmit}
    >
      <h5>
        {editingAvailabilityId
          ? 'Edit Availability'
          : 'Add New Availability'}
      </h5>

      {availabilityMessage && (
        <div className="alert alert-info">
          {availabilityMessage}
        </div>
      )}

      <div className="row g-3">
        <div className="col-md-6">
          <label className="form-label">Weekday</label>
          <select
            className="form-select"
            value={availabilityForm.weekday}
            onChange={(e) =>
              setAvailabilityForm({
                ...availabilityForm,
                weekday: e.target.value,
              })
            }
            required
          >
            {[
              ['MON', 'Monday'],
              ['TUE', 'Tuesday'],
              ['WED', 'Wednesday'],
              ['THU', 'Thursday'],
              ['FRI', 'Friday'],
              ['SAT', 'Saturday'],
              ['SUN', 'Sunday'],
            ].map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </div>

        <div className="col-md-6">
          <label className="form-label">Slot Duration (minutes)</label>
          <input
            type="number"
            className="form-control"
            min="10"
            max="120"
            value={availabilityForm.slot_duration}
            onChange={(e) =>
              setAvailabilityForm({
                ...availabilityForm,
                slot_duration: e.target.value,
              })
            }
            required
          />
        </div>

        <div className="col-md-6">
          <label className="form-label">Start Time</label>
          <input
            type="time"
            className="form-control"
            value={availabilityForm.start_time}
            onChange={(e) =>
              setAvailabilityForm({
                ...availabilityForm,
                start_time: e.target.value,
              })
            }
            required
          />
        </div>

        <div className="col-md-6">
          <label className="form-label">End Time</label>
          <input
            type="time"
            className="form-control"
            value={availabilityForm.end_time}
            onChange={(e) =>
              setAvailabilityForm({
                ...availabilityForm,
                end_time: e.target.value,
              })
            }
            required
          />
        </div>

        <div className="col-12">
          <div className="form-check">
            <input
              type="checkbox"
              className="form-check-input"
              id="availabilityActive"
              checked={availabilityForm.is_available}
              onChange={(e) =>
                setAvailabilityForm({
                  ...availabilityForm,
                  is_available: e.target.checked,
                })
              }
            />
            <label
              className="form-check-label"
              htmlFor="availabilityActive"
            >
              Available for appointments
            </label>
          </div>
        </div>
      </div>

      <div className="mt-3 d-flex gap-2">
        <button
          type="submit"
          className="btn btn-primary"
          disabled={availabilitySaving}
        >
          {availabilitySaving
            ? 'Saving...'
            : editingAvailabilityId
              ? 'Update Schedule'
              : 'Add Schedule'}
        </button>

        {editingAvailabilityId && (
          <button
            type="button"
            className="btn btn-outline-secondary"
            onClick={() => {
              setEditingAvailabilityId(null)
              setAvailabilityForm({
                weekday: 'MON',
                start_time: '09:00',
                end_time: '12:00',
                slot_duration: 30,
                is_available: true,
              })
              setAvailabilityMessage('')
            }}
          >
            Cancel
          </button>
        )}
      </div>
    </form>

    <h5 className="mb-3">My Consultation Schedules</h5>

    <DataTable
      rows={availability}
      emptyTitle="No availability schedules"
      emptyMessage="Your consultation schedules will appear here."
      columns={[
        {
          label: 'Day',
          render: (item) => item.weekday || '—',
        },
        {
          label: 'Start Time',
          render: (item) => formatTime(item.start_time),
        },
        {
          label: 'End Time',
          render: (item) => formatTime(item.end_time),
        },
        {
          label: 'Slot Duration',
          render: (item) => `${item.slot_duration || '—'} minutes`,
        },
        {
          label: 'Availability',
          render: (item) => (
            <StatusBadge
              status={item.is_available ? 'AVAILABLE' : 'UNAVAILABLE'}
            />
          ),
        },
        {
          label: 'Actions',
          render: (item) => (
            <div className="d-flex gap-2">
              <button
                type="button"
                className="btn btn-sm btn-outline-primary"
                onClick={() => handleEditAvailability(item)}
              >
                Edit
              </button>

              <button
                type="button"
                className="btn btn-sm btn-outline-danger"
                onClick={() => handleDeleteAvailability(item.id)}
              >
                Delete
              </button>
            </div>
          ),
        },
      ]}
    />
  </>
)


  // Emergency section
  const renderEmergency = () => (
    <>
      <div className="doctor-section-heading">
        <div>
          <h3>Emergency Cases</h3>
          <p>Emergency cases assigned and visible to your account.</p>
        </div>
      </div>

      <DataTable
        rows={emergencyCases}
        emptyTitle="No emergency cases"
        emptyMessage="Assigned emergency cases will appear here."
        columns={[
          {
            label: 'Patient',
            render: (item) => getPatientName(item.patient),
          },
          {
            label: 'Case Type',
            key: 'case_type',
          },
          {
            label: 'Severity',
            render: (item) => (
              <StatusBadge status={item.severity} />
            ),
          },
          {
            label: 'Status',
            render: (item) => (
              <StatusBadge status={item.status} />
            ),
          },
          {
            label: 'Reported',
            render: (item) => {
              if (!item.reported_at) return '—'
              return new Date(item.reported_at).toLocaleString('en-IN')
            },
          },
          {
            label: 'Description',
            key: 'description',
          },
        ]}
      />
    </>
  )

  // Today's appointment queue
  const renderTodayQueue = () => (
    <>
      <div className="doctor-section-heading">
        <div>
          <h3>Today's Appointment Queue</h3>
          <p>Your scheduled consultations for today.</p>
        </div>

        <button
          type="button"
          className="btn btn-outline-primary btn-sm"
          onClick={() => handleNavigate('appointments')}
        >
          View all appointments
        </button>
      </div>

      <DataTable
        rows={todayAppointments}
        emptyTitle="No appointments today"
        emptyMessage="Your appointments scheduled for today will appear here."
        columns={[
          {
            label: 'Patient',
            render: (item) => getPatientName(item.patient),
          },
          {
            label: 'Time',
            render: (item) => formatTime(item.appointment_time),
          },
          {
            label: 'Reason',
            key: 'reason',
          },
          {
            label: 'Status',
            render: (item) => (
              <StatusBadge status={item.status} />
            ),
          },
        ]}
      />
    </>
  )

  // Workspace navigation
  const renderWorkspace = () => {
    switch (activeSection) {
      case 'overview':
        return (
          <DoctorOverview
            appointments={appointments}
            records={records}
            prescriptions={prescriptions}
            onNavigate={handleNavigate}
          />
        )

      case 'appointments':
        return (
          <DoctorAppointments
            appointments={appointments}
            appointmentFilter={appointmentFilter}
            setAppointmentFilter={setAppointmentFilter}
            updatingAppointment={updatingAppointment}
            onUpdateAppointment={handleAppointmentUpdate}
            actionError={actionError}
          />
        )

      case 'records':
        return (
          <DoctorMedicalRecords
            appointments={appointments}
            records={records}
            selectedAppointment={selectedAppointment}
            setSelectedAppointment={setSelectedAppointment}
            recordForm={recordForm}
            setRecordForm={setRecordForm}
            recordSaving={recordSaving}
            recordMessage={recordMessage}
            onCreateRecord={handleCreateRecord}
          />
        )

      case 'prescriptions':
        return renderPrescriptions()

      case 'availability':
        return renderAvailability()

      case 'emergency':
        return renderEmergency()

      default:
        return renderTodayQueue()
    }
  }

  // Loading screen
  if (loading) {
    return (
      <div className="doctor-loading">
        <div className="spinner-border text-primary" />
        <p>Loading your doctor dashboard...</p>
      </div>
    )
  }

  return (
    <div className="lifora-dashboard doctor-dashboard">

      {/* SIDEBAR */}
      <aside className="lifora-sidebar">

        <div className="lifora-sidebar-brand">
          <div className="lifora-sidebar-logo">
            <i className="bi bi-heart-pulse-fill" />
          </div>

          <span>LIFORA</span>
        </div>

        <div className="lifora-sidebar-label">
          DOCTOR WORKSPACE
        </div>

        <nav className="lifora-sidebar-menu">

          <button
            type="button"
            className={`lifora-sidebar-item ${
              activeSection === 'overview' ? 'active' : ''
            }`}
            onClick={() => handleNavigate('overview')}
          >
            <i className="bi bi-grid-1x2" />
            <span>Overview</span>
          </button>

          {services.map((service) => (
            <button
              type="button"
              key={service.id}
              className={`lifora-sidebar-item ${
                activeSection === service.id ? 'active' : ''
              }`}
              onClick={() => handleNavigate(service.id)}
            >
              <i className={`bi ${service.icon}`} />
              <span>{service.title}</span>
            </button>
          ))}

        </nav>

        {/* SIDEBAR USER AND LOGOUT */}
        <div className="lifora-sidebar-bottom">

          <div className="lifora-sidebar-user">
            <div className="lifora-user-avatar">
              <i className="bi bi-person-fill" />
            </div>

            <div className="lifora-user-info">
              <strong>{user?.username || 'Doctor'}</strong>
              <span>Doctor</span>
            </div>
          </div>

          <button
            type="button"
            className="lifora-sidebar-logout"
            onClick={handleLogout}
          >
            <i className="bi bi-box-arrow-right" />
            Logout
          </button>

        </div>
      </aside>

      {/* MAIN DASHBOARD */}
      <main className="lifora-dashboard-main">

        {/* TOPBAR */}
        <header className="lifora-dashboard-topbar">

          <div className="lifora-breadcrumb">
            <span>LIFORA</span>
            <i className="bi bi-chevron-right" />
            <strong>Doctor Dashboard</strong>
          </div>

          <div className="lifora-topbar-right">
            <span className="lifora-role-badge">
              DOCTOR
            </span>

            <div className="lifora-topbar-avatar">
              <i className="bi bi-person-fill" />
            </div>
          </div>

        </header>

        <div className="lifora-dashboard-content">

          {/* WELCOME SECTION */}
          <section className="lifora-welcome-banner">

            <div>
              <span className="lifora-welcome-tag">
                DOCTOR WORKSPACE
              </span>

              <h2>
                Welcome, Dr. {user?.username || 'Doctor'}
              </h2>

              <p>
                Manage your appointments, patient records and clinical
                activities in one place.
              </p>
            </div>

            <div className="lifora-welcome-icon">
              <i className="bi bi-heart-pulse" />
            </div>

          </section>

          {/* ERROR MESSAGE */}
          {error && (
            <div className="alert alert-warning d-flex justify-content-between align-items-center">
              <span>{error}</span>

              <button
                type="button"
                className="btn btn-sm btn-outline-dark"
                onClick={() => loadDashboard(true)}
                disabled={refreshing}
              >
                Retry
              </button>
            </div>
          )}

          {/* OVERVIEW AND SERVICES - ONLY ON OVERVIEW PAGE */}
          {activeSection === 'overview' && (
            <>
              <section className="lifora-overview-section">

                <div className="lifora-section-heading">
                  <div>
                    <h3>Dashboard Overview</h3>
                    <p>Your clinical activity at a glance.</p>
                  </div>

                  <button
                    type="button"
                    className="btn btn-outline-primary btn-sm"
                    onClick={() => loadDashboard(true)}
                    disabled={refreshing}
                  >
                    <i
                      className={`bi ${
                        refreshing
                          ? 'bi-arrow-repeat'
                          : 'bi-arrow-clockwise'
                      } me-1`}
                    />

                    {refreshing ? 'Refreshing...' : 'Refresh'}
                  </button>
                </div>

                <div className="lifora-stat-grid doctor-stat-grid">

                  {stats.map((stat) => (
                    <div
                      className="lifora-stat-card"
                      key={stat.label}
                    >
                      <div className={`lifora-stat-icon ${stat.color}`}>
                        <i className={`bi ${stat.icon}`} />
                      </div>

                      <div>
                        <h3>{stat.value}</h3>
                        <p>{stat.label}</p>
                      </div>
                    </div>
                  ))}

                </div>

              </section>

              {/* DOCTOR SERVICES */}
              <section className="lifora-services-section">

                <div className="lifora-section-heading">
                  <div>
                    <h3>Doctor Services</h3>
                    <p>
                      Select a workspace to manage your clinical activities.
                    </p>
                  </div>
                </div>

                <div className="lifora-service-grid doctor-service-grid">

                  {services.map((service) => (
                    <button
                      type="button"
                      className="lifora-service-card"
                      key={service.id}
                      onClick={() => handleNavigate(service.id)}
                    >
                      <div className="lifora-service-icon">
                        <i className={`bi ${service.icon}`} />
                      </div>

                      <div>
                        <h5>{service.title}</h5>
                        <p>{service.description}</p>
                      </div>

                      <i className="bi bi-arrow-right lifora-service-arrow" />
                    </button>
                  ))}

                </div>

              </section>
            </>
          )}

          {/* SELECTED WORKSPACE */}
          <section className="lifora-appointment-section doctor-workspace">
            {renderWorkspace()}
          </section>

        </div>
      </main>
    </div>
  )
}

export default DoctorDashboard
