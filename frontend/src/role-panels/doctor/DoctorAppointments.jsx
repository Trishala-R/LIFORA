
import { useMemo } from 'react'

const getTodayDate = () => {
  const today = new Date()
  const year = today.getFullYear()
  const month = String(today.getMonth() + 1).padStart(2, '0')
  const day = String(today.getDate()).padStart(2, '0')

  return `${year}-${month}-${day}`
}

const formatDate = (date) => {
  if (!date) return '—'

  return new Date(`${date}T00:00:00`).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })
}

const formatTime = (time) => {
  if (!time) return '—'

  const [hours, minutes] = time.split(':')
  const date = new Date()
  date.setHours(Number(hours), Number(minutes), 0, 0)

  return date.toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  })
}

const getPatientName = (patient) => {
  if (!patient) return 'Unknown Patient'

  if (typeof patient === 'string' || typeof patient === 'number') {
    return `Patient #${patient}`
  }

  return (
    patient.full_name ||
    patient.name ||
    patient.username ||
    patient.first_name ||
    `Patient #${patient.id || 'N/A'}`
  )
}

const getStatusClass = (status) => {
  const classes = {
    PENDING: 'warning',
    CONFIRMED: 'primary',
    COMPLETED: 'success',
    CANCELLED: 'danger',
  }

  return classes[status] || 'secondary'
}

const StatusBadge = ({ status }) => (
  <span className={`badge text-bg-${getStatusClass(status)}`}>
    {status || 'UNKNOWN'}
  </span>
)

const DoctorAppointments = ({
  appointments = [],
  appointmentFilter,
  setAppointmentFilter,
  updatingAppointment,
  onUpdateAppointment,
  actionError,
}) => {
  const today = getTodayDate()

  const filteredAppointments = useMemo(() => {
    const sorted = [...appointments].sort((a, b) => {
      const first = `${a.appointment_date || ''} ${a.appointment_time || ''}`
      const second = `${b.appointment_date || ''} ${b.appointment_time || ''}`

      return first.localeCompare(second)
    })

    switch (appointmentFilter) {
      case 'TODAY':
        return sorted.filter(
          (item) => item.appointment_date === today
        )

      case 'UPCOMING':
        return sorted.filter(
          (item) =>
            item.appointment_date > today &&
            ['PENDING', 'CONFIRMED'].includes(item.status)
        )

      case 'COMPLETED':
        return sorted.filter(
          (item) => item.status === 'COMPLETED'
        )

      case 'ALL':
      default:
        return sorted
    }
  }, [appointments, appointmentFilter, today])

  const filters = [
    ['TODAY', 'Today'],
    ['UPCOMING', 'Upcoming'],
    ['COMPLETED', 'Completed'],
    ['ALL', 'All Appointments'],
  ]

  return (
    <div className="doctor-appointments-page">

      {/* Page Heading */}
      <div className="doctor-section-heading">
        <div>
          <h3>My Appointments</h3>
          <p>
            Manage your patient consultations and appointments.
          </p>
        </div>

        <div className="doctor-appointment-total">
          <span>Total Appointments</span>
          <strong>{appointments.length}</strong>
        </div>
      </div>

      {/* Appointment Summary */}
      <div className="row g-3 mb-4">

        <div className="col-md-4">
          <div className="doctor-appointment-stat">
            <span>Today's Appointments</span>
            <h4>
              {
                appointments.filter(
                  (item) => item.appointment_date === today
                ).length
              }
            </h4>
          </div>
        </div>

        <div className="col-md-4">
          <div className="doctor-appointment-stat">
            <span>Pending</span>
            <h4>
              {
                appointments.filter(
                  (item) => item.status === 'PENDING'
                ).length
              }
            </h4>
          </div>
        </div>

        <div className="col-md-4">
          <div className="doctor-appointment-stat">
            <span>Completed</span>
            <h4>
              {
                appointments.filter(
                  (item) => item.status === 'COMPLETED'
                ).length
              }
            </h4>
          </div>
        </div>

      </div>

      {/* Filter Tabs */}
      <div className="doctor-filter-tabs">
        {filters.map(([value, label]) => (
          <button
            key={value}
            type="button"
            className={appointmentFilter === value ? 'active' : ''}
            onClick={() => setAppointmentFilter(value)}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Error Message */}
      {actionError && (
        <div className="alert alert-danger" role="alert">
          {actionError}
        </div>
      )}

      {/* Appointments Table */}
      <div className="doctor-table-card">

        <div className="doctor-table-header">
          <div>
            <h4>Appointment List</h4>
            <p>
              {filteredAppointments.length} appointment(s) found
            </p>
          </div>
        </div>

        <div className="table-responsive">
          <table className="table align-middle doctor-appointments-table">

            <thead>
              <tr>
                <th>Patient</th>
                <th>Date</th>
                <th>Time</th>
                <th>Reason</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>

            <tbody>
              {filteredAppointments.length > 0 ? (
                filteredAppointments.map((item) => (
                  <tr key={item.id}>

                    <td>
                      <strong>
                        {getPatientName(item.patient)}
                      </strong>
                    </td>

                    <td>
                      {formatDate(item.appointment_date)}
                    </td>

                    <td>
                      {formatTime(item.appointment_time)}
                    </td>

                    <td>
                      {item.reason || '—'}
                    </td>

                    <td>
                      <StatusBadge status={item.status} />
                    </td>

                    <td>
                      <div className="doctor-action-buttons">

                        {item.status === 'PENDING' && (
                          <button
                            type="button"
                            className="btn btn-sm btn-outline-primary"
                            disabled={updatingAppointment === item.id}
                            onClick={() =>
                              onUpdateAppointment(item, 'CONFIRMED')
                            }
                          >
                            {updatingAppointment === item.id
                              ? 'Updating...'
                              : 'Confirm'}
                          </button>
                        )}

                        {item.status === 'CONFIRMED' && (
                          <button
                            type="button"
                            className="btn btn-sm btn-primary"
                            disabled={updatingAppointment === item.id}
                            onClick={() =>
                              onUpdateAppointment(item, 'COMPLETED')
                            }
                          >
                            {updatingAppointment === item.id
                              ? 'Updating...'
                              : 'Complete'}
                          </button>
                        )}

                        {['PENDING', 'CONFIRMED'].includes(item.status) && (
                          <button
                            type="button"
                            className="btn btn-sm btn-outline-danger"
                            disabled={updatingAppointment === item.id}
                            onClick={() =>
                              onUpdateAppointment(item, 'CANCELLED')
                            }
                          >
                            Cancel
                          </button>
                        )}

                      </div>
                    </td>

                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="6" className="text-center py-5">
                    <div className="doctor-empty-state">
                      <h5>No appointments found</h5>
                      <p>
                        Appointments matching this filter will appear here.
                      </p>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>

          </table>
        </div>

      </div>

    </div>
  )
}

export default DoctorAppointments
