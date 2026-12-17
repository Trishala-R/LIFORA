
import {
  CalendarCheck,
  Users,
  ClipboardList,
  Clock,
  ArrowRight,
  Activity,
} from 'lucide-react'

const DoctorOverview = ({
  appointments = [],
  records = [],
  prescriptions = [],
  onNavigate,
}) => {
  const today = new Date().toLocaleDateString('en-CA')

  const todayAppointments = appointments.filter(
    (item) => item.appointment_date === today
  )

  const pendingAppointments = appointments.filter(
    (item) => item.status === 'PENDING'
  )

  const completedAppointments = appointments.filter(
    (item) => item.status === 'COMPLETED'
  )

  const stats = [
  {
    title: "Today's Appointments",
    value: todayAppointments.length,
    icon: <CalendarCheck />,
    color: 'blue',
    section: 'appointments',
  },
  {
    title: 'Pending Appointments',
    value: pendingAppointments.length,
    icon: <Clock />,
    color: 'orange',
    section: 'appointments',
  },
  {
    title: 'Completed Appointments',
    value: completedAppointments.length,
    icon: <Users />,
    color: 'green',
    section: 'appointments',
  },
  {
    title: 'Medical Records',
    value: records.length,
    icon: <ClipboardList />,
    color: 'purple',
    section: 'records',
  },
]

  return (
    <div className="doctor-overview">

      <div className="doctor-page-heading">
        <div>
          <h2>Overview</h2>
          <p>Welcome to your Lifora doctor workspace.</p>
        </div>

        <span className="doctor-date">
          {new Date().toLocaleDateString('en-IN', {
            weekday: 'long',
            day: 'numeric',
            month: 'long',
            year: 'numeric',
          })}
        </span>
      </div>

      {/* STATISTICS */}

      
<div className="doctor-stats-grid">
  {stats.map((stat) => (
    <div
      className="doctor-stat-card"
      key={stat.title}
      role="button"
      tabIndex={0}
      onClick={() => onNavigate?.(stat.section)}
      onKeyDown={(event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault()
          onNavigate?.(stat.section)
        }
      }}
    >
      <div className={`doctor-stat-icon ${stat.color}`}>
        {stat.icon}
      </div>

      <div>
        <p>{stat.title}</p>
        <h3>{stat.value}</h3>
      </div>
    </div>
  ))}
</div>

{/* QUICK ACTIONS */}

<div className="doctor-section-heading">
  <div>
    <h3>Clinical Workspace</h3>
    <p>Access your important healthcare activities.</p>
  </div>
</div>

<div className="doctor-quick-actions">

  <button
    className="doctor-action-card"
    onClick={() => onNavigate?.('appointments')}
  >
    <CalendarCheck />
    <div>
      <h4>Appointments</h4>
      <p>View and manage patient appointments.</p>
    </div>
    <ArrowRight />
  </button>

  <button
    className="doctor-action-card"
    onClick={() => onNavigate?.('records')}
  >
    <ClipboardList />
    <div>
      <h4>Medical Records</h4>
      <p>Access patient clinical records.</p>
    </div>
    <ArrowRight />
  </button>

  <button
    className="doctor-action-card"
    onClick={() => onNavigate?.('prescriptions')}
  >
    <Activity />
    <div>
      <h4>Prescriptions</h4>
      <p>Review prescriptions and medicines.</p>
    </div>
    <ArrowRight />
  </button>

  <button
    className="doctor-action-card"
    onClick={() => onNavigate?.('availability')}
  >
    <Clock />
    <div>
      <h4>Availability</h4>
      <p>View your available time slots.</p>
    </div>
    <ArrowRight />
  </button>

</div>

{/* RECENT APPOINTMENTS */}

<div className="doctor-section-heading">
  <div>
    <h3>Recent Appointments</h3>
    <p>Your latest scheduled patient visits.</p>
  </div>

  <button
    className="doctor-text-button"
    onClick={() => onNavigate?.('appointments')}
  >
    View All <ArrowRight size={16} />
  </button>
</div>


      <div className="doctor-overview-table-wrapper">
        {appointments.length === 0 ? (
          <div className="doctor-empty-state">
            <CalendarCheck size={32} />
            <h4>No appointments yet</h4>
            <p>Your scheduled appointments will appear here.</p>
          </div>
        ) : (
          <table className="doctor-overview-table">
            <thead>
              <tr>
                <th>Patient</th>
                <th>Date</th>
                <th>Time</th>
                <th>Reason</th>
                <th>Status</th>
              </tr>
            </thead>

            <tbody>
              {[...appointments]
                .sort((a, b) =>
                  `${b.appointment_date} ${b.appointment_time}`.localeCompare(
                    `${a.appointment_date} ${a.appointment_time}`
                  )
                )
                .slice(0, 5)
                .map((appointment) => (
                  <tr key={appointment.id}>
                    <td>
                      {appointment.patient_name ||
                        appointment.patient_details?.full_name ||
                        `Patient #${appointment.patient}`}
                    </td>

                    <td>{appointment.appointment_date}</td>

                    <td>{appointment.appointment_time}</td>

                    <td>{appointment.reason || 'General Consultation'}</td>

                    <td>
                      <span
                        className={`doctor-status-badge ${appointment.status?.toLowerCase()}`}
                      >
                        {appointment.status}
                      </span>
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        )}
      </div>

      {/* PRESCRIPTION SUMMARY */}

      <div className="doctor-summary-card">
        <div className="doctor-summary-icon">
          <Activity />
        </div>

        <div>
          <h4>Prescription Overview</h4>
          <p>
            You currently have {prescriptions.length} prescription records
            available in your workspace.
          </p>
        </div>

        <button
          onClick={() => onNavigate?.('prescriptions')}
          className="doctor-text-button"
        >
          View Prescriptions <ArrowRight size={16} />
        </button>
      </div>

    </div>
  )
}

export default DoctorOverview
