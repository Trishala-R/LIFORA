
import { useCallback, useEffect, useState } from 'react'
import {
  getAppointments,
  getPatients,
  getDoctors,
  apiRequest,
} from '../../services/api'
import './AppointmentManagement.css'

const STATUS_OPTIONS = [
  'PENDING',
  'CONFIRMED',
  'COMPLETED',
  'CANCELLED',
]

const getList = (data) => {
  if (Array.isArray(data)) return data
  return data?.results || []
}

const getPatientName = (patient) => {
  if (!patient) return 'Unknown patient'

  if (typeof patient === 'object') {
    const name = [patient.first_name, patient.last_name]
      .filter(Boolean)
      .join(' ')

    return name || patient.username || patient.name || 'Unknown patient'
  }

  return `Patient #${patient}`
}

const getDoctorName = (doctor) => {
  if (!doctor) return 'Unknown doctor'

  if (typeof doctor === 'object') {
    return doctor.full_name || doctor.name || 'Unknown doctor'
  }

  return `Doctor #${doctor}`
}

const formatDate = (date) => {
  if (!date) return 'Date unavailable'

  return new Date(`${date}T00:00:00`).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })
}

const formatTime = (time) => {
  if (!time) return 'Time unavailable'

  const [hours, minutes] = time.split(':')
  const date = new Date()
  date.setHours(Number(hours), Number(minutes), 0, 0)

  return date.toLocaleTimeString('en-IN', {
    hour: 'numeric',
    minute: '2-digit',
  })
}

const AppointmentManagement = () => {
  const [appointments, setAppointments] = useState([])
  const [patients, setPatients] = useState([])
  const [doctors, setDoctors] = useState([])

  const [searchTerm, setSearchTerm] = useState('')
  const [statusFilter, setStatusFilter] = useState('ALL')
  const [selectedAppointment, setSelectedAppointment] = useState(null)
const [editingAppointment, setEditingAppointment] = useState(null)
const [editForm, setEditForm] = useState({
  doctor: '',
  appointment_date: '',
  appointment_time: '',
  reason: '',
})
const [editSlots, setEditSlots] = useState([])
const [editSlotsLoading, setEditSlotsLoading] = useState(false)
const [savingEdit, setSavingEdit] = useState(false)
  const [showCreateModal, setShowCreateModal] = useState(false)
const [patientType, setPatientType] = useState('existing')
const [selectedPatientId, setSelectedPatientId] = useState('')
const [savingAppointment, setSavingAppointment] = useState(false)
const [availableSlots, setAvailableSlots] = useState([])
const [slotsLoading, setSlotsLoading] = useState(false)
const [slotsMessage, setSlotsMessage] = useState('')
const [appointmentForm, setAppointmentForm] = useState({
  doctor: '',
  appointment_date: '',
  appointment_time: '',
  reason: '',
})

const [newPatient, setNewPatient] = useState({
  username: '',
  password: '',
  first_name: '',
  last_name: '',
  email: '',
  phone: '',
})
  const [loading, setLoading] = useState(true)
  const [updatingId, setUpdatingId] = useState(null)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const loadAppointments = useCallback(async () => {
    try {
      setLoading(true)
      setError('')

      const [appointmentData, patientData, doctorData] =
        await Promise.all([
          getAppointments(),
          getPatients(),
          getDoctors(),
        ])

      setAppointments(getList(appointmentData))
      setPatients(getList(patientData))
      setDoctors(getList(doctorData))
    } catch (err) {
      setError(err.message || 'Unable to load appointments.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    const timer = setTimeout(() => {
      loadAppointments()
    }, 0)

    return () => clearTimeout(timer)
  }, [loadAppointments])



useEffect(() => {
  const doctorId = appointmentForm.doctor
  const selectedDate = appointmentForm.appointment_date

  if (!doctorId || !selectedDate) return

  let cancelled = false

  const loadAvailableSlots = async () => {
    try {
      const data = await apiRequest(
        `availability/slots/?doctor_id=${doctorId}&date=${selectedDate}`
      )

      if (cancelled) return

      setAvailableSlots(data.available_slots || [])
      setSlotsMessage(
        data.message || 'Available slots loaded.'
      )
    } catch (err) {
      if (!cancelled) {
        setAvailableSlots([])
        setSlotsMessage(
          err.message || 'Unable to load available slots.'
        )
      }
    } finally {
      if (!cancelled) {
        setSlotsLoading(false)
      }
    }
  }

  loadAvailableSlots()

  return () => {
    cancelled = true
  }
},
  [appointmentForm.doctor, appointmentForm.appointment_date])

  useEffect(() => {
  if (!editingAppointment || !editForm.doctor || !editForm.appointment_date) {
    return
  }

    let cancelled = false

    const loadEditSlots = async () => {
      try {
        setEditSlotsLoading(true)
        const data = await apiRequest(
          `availability/slots/?doctor_id=${editForm.doctor}&date=${editForm.appointment_date}`
        )
        if (cancelled) return

        const slots = [...(data.available_slots || [])]
        const originalDoctorId =
          typeof editingAppointment.doctor === 'object'
            ? editingAppointment.doctor.id
            : editingAppointment.doctor
        const originalTime = (editingAppointment.appointment_time || '').slice(0, 5)

        const isOriginalBooking =
          String(originalDoctorId) === String(editForm.doctor) &&
          editingAppointment.appointment_date === editForm.appointment_date

        if (
          isOriginalBooking &&
          originalTime &&
          !slots.some((slot) => slot.time.slice(0, 5) === originalTime)
        ) {
          slots.push({ time: editingAppointment.appointment_time, available: true })
        }

        setEditSlots(slots)
      } catch (err) {
        if (!cancelled) {
          setEditSlots([])
          setError(err.message || 'Unable to load available times.')
        }
      } finally {
        if (!cancelled) setEditSlotsLoading(false)
      }
    }

    loadEditSlots()
    return () => { cancelled = true }
  }, [editingAppointment, editForm.doctor, editForm.appointment_date])



  const getPatient = (patientValue) => {
    if (typeof patientValue === 'object' && patientValue !== null) {
      return patientValue
    }

    return patients.find(
      (patient) => String(patient.id) === String(patientValue)
    )
  }

  const getDoctor = (doctorValue) => {
    if (typeof doctorValue === 'object' && doctorValue !== null) {
      return doctorValue
    }

    return doctors.find(
      (doctor) => String(doctor.id) === String(doctorValue)
    )
  }

  const getAppointmentPatientName = (appointment) => {
    return getPatientName(getPatient(appointment.patient))
  }

  const getAppointmentDoctorName = (appointment) => {
    return getDoctorName(getDoctor(appointment.doctor))
  }

  const filteredAppointments = appointments.filter((appointment) => {
  const patientName = getAppointmentPatientName(appointment)
  const doctorName = getAppointmentDoctorName(appointment)

  const searchMatch =
    patientName.toLowerCase().includes(searchTerm.toLowerCase()) ||
    doctorName.toLowerCase().includes(searchTerm.toLowerCase())

  const statusMatch =
    statusFilter === 'ALL' || appointment.status === statusFilter

  return searchMatch && statusMatch
})

  const handleStatusChange = async (appointment, newStatus) => {
    if (appointment.status === newStatus) return

    try {
      setUpdatingId(appointment.id)
      setError('')
      setSuccess('')

      await apiRequest(`appointments/${appointment.id}/`, {
        method: 'PATCH',
        body: JSON.stringify({ status: newStatus }),
      })

      setAppointments((previous) =>
        previous.map((item) =>
          item.id === appointment.id
            ? { ...item, status: newStatus }
            : item
        )
      )

      setSelectedAppointment((previous) =>
        previous?.id === appointment.id
          ? { ...previous, status: newStatus }
          : previous
      )

      setSuccess('Appointment status updated successfully.')
    } catch (err) {
      setError(err.message || 'Unable to update appointment status.')
    } finally {
      setUpdatingId(null)
    }
  }
  const handleCreateAppointment = async (e) => {
  e.preventDefault()

  try {
    setSavingAppointment(true)
    setError('')
    setSuccess('')

    let patientId = selectedPatientId

    // Register a new patient if selected
    if (patientType === 'new') {
      const patientResponse = await apiRequest('patients/register/', {
        method: 'POST',
        body: JSON.stringify(newPatient),
      })

      patientId = patientResponse.id
    }

    if (!patientId) {
      throw new Error('Please select or register a patient.')
    }

    const selectedDoctor = doctors.find(
      (doctor) => String(doctor.id) === String(appointmentForm.doctor)
    )

    if (!selectedDoctor) {
      throw new Error('Please select a doctor.')
    }

    // Create appointment using the selected doctor's hospital
    await apiRequest('appointments/', {
      method: 'POST',
      body: JSON.stringify({
        patient: patientId,
        doctor: selectedDoctor.id,
        hospital:
          typeof selectedDoctor.hospital === 'object'
            ? selectedDoctor.hospital.id
            : selectedDoctor.hospital,
        appointment_date: appointmentForm.appointment_date,
        appointment_time: appointmentForm.appointment_time,
        reason: appointmentForm.reason,
        status: 'PENDING',
      }),
    })

    setSuccess('Appointment created successfully.')
    setShowCreateModal(false)

    setPatientType('existing')
    setSelectedPatientId('')

    setAppointmentForm({
      doctor: '',
      appointment_date: '',
      appointment_time: '',
      reason: '',
    })

    setNewPatient({
      username: '',
      password: '',
      first_name: '',
      last_name: '',
      email: '',
      phone: '',
    })

    await loadAppointments()
  } catch (err) {
    setError(err.message || 'Unable to create appointment.')
  } finally {
    setSavingAppointment(false)
  }
}


  const openEditAppointment = (appointment) => {
    setEditingAppointment(appointment)
    setEditForm({
      doctor: String(
        typeof appointment.doctor === 'object'
          ? appointment.doctor.id
          : appointment.doctor
      ),
      appointment_date: appointment.appointment_date || '',
      appointment_time: (appointment.appointment_time || '').slice(0, 5),
      reason: appointment.reason || '',
    })
    setEditSlots([])
    setError('')
    setSuccess('')
  }

  const handleEditAppointment = async (e) => {
    e.preventDefault()
    if (!editingAppointment) return

    const doctor = getDoctor(editForm.doctor)
    if (!doctor) {
      setError('Please select a valid doctor.')
      return
    }

    const hospitalId =
      typeof doctor.hospital === 'object'
        ? doctor.hospital?.id
        : doctor.hospital

    if (!hospitalId) {
      setError('The selected doctor has no hospital assigned.')
      return
    }

    try {
      setSavingEdit(true)
      setError('')
      setSuccess('')

      await apiRequest(`appointments/${editingAppointment.id}/`, {
        method: 'PATCH',
        body: JSON.stringify({
          doctor: Number(doctor.id),
          hospital: Number(hospitalId),
          appointment_date: editForm.appointment_date,
          appointment_time: editForm.appointment_time.length === 5
            ? `${editForm.appointment_time}:00`
            : editForm.appointment_time,
          reason: editForm.reason,
        }),
      })

      setSuccess('Appointment updated successfully.')
      setEditingAppointment(null)
      await loadAppointments()
    } catch (err) {
      setError(err.message || 'Unable to update appointment. Check doctor availability and selected time.')
    } finally {
      setSavingEdit(false)
    }
  }

  const getStatusClass = (status) => {
    return `appointment-status status-${(status || 'PENDING').toLowerCase()}`
  }

  const pendingCount = appointments.filter(
    (item) => item.status === 'PENDING'
  ).length

  const confirmedCount = appointments.filter(
    (item) => item.status === 'CONFIRMED'
  ).length

  const completedCount = appointments.filter(
    (item) => item.status === 'COMPLETED'
  ).length

  return (
    <div className="appointment-management">

      <div className="appointment-page-heading">
  <div>
    <h2>Appointment Management</h2>
    <p>View and manage your hospital appointments.</p>
  </div>

  <div className="appointment-heading-actions">
    <button
      type="button"
      className="appointment-create-btn"
      onClick={() => setShowCreateModal(true)}
    >
      <i className="bi bi-plus-lg me-2"></i>
      Create Appointment
    </button>

    <button
      type="button"
      className="appointment-refresh-btn"
      onClick={loadAppointments}
      disabled={loading}
    >
      <i className="bi bi-arrow-clockwise me-2"></i>
      Refresh
    </button>
  </div>
</div>

      <div className="appointment-stats">
        <div className="appointment-stat-card">
          <span>Total Appointments</span>
          <h3>{appointments.length}</h3>
        </div>

        <div className="appointment-stat-card pending-card">
          <span>Pending</span>
          <h3>{pendingCount}</h3>
        </div>

        <div className="appointment-stat-card confirmed-card">
          <span>Confirmed</span>
          <h3>{confirmedCount}</h3>
        </div>

        <div className="appointment-stat-card completed-card">
          <span>Completed</span>
          <h3>{completedCount}</h3>
        </div>
      </div>

      {error && (
        <div className="appointment-alert appointment-error">
          {error}
        </div>
      )}

      {success && (
        <div className="appointment-alert appointment-success">
          {success}
        </div>
      )}

      <div className="appointment-toolbar">
        <div className="appointment-search">
          <i className="bi bi-search"></i>
          <input
            type="text"
            placeholder="Search patient or doctor..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>

        <select
          className="appointment-filter"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
        >
          <option value="ALL">All Statuses</option>
          {STATUS_OPTIONS.map((status) => (
            <option key={status} value={status}>
              {status}
            </option>
          ))}
        </select>
      </div>

      {loading ? (
        <div className="appointment-empty">
          <div className="spinner-border text-primary"></div>
          <p>Loading appointments...</p>
        </div>
      ) : filteredAppointments.length === 0 ? (
        <div className="appointment-empty">
          <i className="bi bi-calendar-x"></i>
          <h5>No appointments found</h5>
          <p>Try changing your search or status filter.</p>
        </div>
      ) : (
        <div className="appointment-table-wrapper">
          <table className="appointment-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Patient</th>
                <th>Doctor</th>
                <th>Date</th>
                <th>Time</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>

            <tbody>
              {filteredAppointments.map((appointment) => (
                <tr key={appointment.id}>
                  <td>#{appointment.id}</td>

                  <td>
                    <strong>
                      {getAppointmentPatientName(appointment)}
                    </strong>
                  </td>

                  <td>{getAppointmentDoctorName(appointment)}</td>

                  <td>{formatDate(appointment.appointment_date)}</td>

                  <td>{formatTime(appointment.appointment_time)}</td>

                  <td>
                    <span className={getStatusClass(appointment.status)}>
                      {appointment.status}
                    </span>
                  </td>

                  <td>
                    <div className="d-flex gap-2">
                      <button
                        type="button"
                        className="appointment-view-btn"
                        onClick={() => setSelectedAppointment(appointment)}
                      >
                        <i className="bi bi-eye me-1"></i>
                        View
                      </button>
                      {appointment.status !== 'CANCELLED' &&
                        appointment.status !== 'COMPLETED' && (
                          <button
                            type="button"
                            className="appointment-view-btn"
                            onClick={() => openEditAppointment(appointment)}
                          >
                            <i className="bi bi-pencil me-1"></i>
                            Edit
                          </button>
                        )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {showCreateModal && (
  <div className="appointment-modal-backdrop">
    <div className="appointment-modal">
      <div className="appointment-modal-header">
        <div>
          <h4>Create Appointment</h4>
          <p>Register a patient or select an existing patient.</p>
        </div>

        <button
          type="button"
          className="appointment-close-btn"
          onClick={() => setShowCreateModal(false)}
        >
          &times;
        </button>
      </div>

      <form onSubmit={handleCreateAppointment}>
        <div className="appointment-form-body">

          <label>Patient Type</label>
          <select
            value={patientType}
            onChange={(e) => setPatientType(e.target.value)}
            required
          >
            <option value="existing">Existing Patient</option>
            <option value="new">Register New Patient</option>
          </select>

          {patientType === 'existing' ? (
            <>
              <label>Select Patient</label>
              <select
                value={selectedPatientId}
                onChange={(e) => setSelectedPatientId(e.target.value)}
                required
              >
                <option value="">Choose patient</option>
                {patients.map((patient) => (
                  <option key={patient.id} value={patient.id}>
                    {getPatientName(patient)}
                  </option>
                ))}
              </select>
            </>
          ) : (
            <>
              <h5>New Patient Details</h5>

              <label>First Name *</label>
              <input
                required
                value={newPatient.first_name}
                onChange={(e) =>
                  setNewPatient({
                    ...newPatient,
                    first_name: e.target.value,
                  })
                }
              />

              <label>Last Name</label>
              <input
                value={newPatient.last_name}
                onChange={(e) =>
                  setNewPatient({
                    ...newPatient,
                    last_name: e.target.value,
                  })
                }
              />

              <label>Username *</label>
              <input
                required
                value={newPatient.username}
                onChange={(e) =>
                  setNewPatient({
                    ...newPatient,
                    username: e.target.value,
                  })
                }
              />

              <label>Password * (minimum 8 characters)</label>
              <input
                type="password"
                required
                minLength={8}
                value={newPatient.password}
                onChange={(e) =>
                  setNewPatient({
                    ...newPatient,
                    password: e.target.value,
                  })
                }
              />

              <label>Email</label>
              <input
                type="email"
                value={newPatient.email}
                onChange={(e) =>
                  setNewPatient({
                    ...newPatient,
                    email: e.target.value,
                  })
                }
              />

              <label>Phone</label>
              <input
                value={newPatient.phone}
                onChange={(e) =>
                  setNewPatient({
                    ...newPatient,
                    phone: e.target.value,
                  })
                }
              />
            </>
          )}

          <hr />

          <h5>Appointment Details</h5>

          <label>Select Doctor *</label>
          <select
  required
  value={appointmentForm.doctor}
  onChange={(e) => {
    const doctorId = e.target.value

    setAvailableSlots([])
    setSlotsMessage('')
    setSlotsLoading(
      Boolean(doctorId && appointmentForm.appointment_date)
    )

    setAppointmentForm({
      ...appointmentForm,
      doctor: doctorId,
      appointment_time: '',
    })
  }}
>
            <option value="">Choose doctor</option>
            {doctors
              .filter((doctor) => doctor.is_active !== false)
              .map((doctor) => (
                <option key={doctor.id} value={doctor.id}>
                  {doctor.full_name || doctor.name}
                </option>
              ))}
          </select>

          <label>Appointment Date *</label>
          <input
            type="date"
            required
            min={new Date().toLocaleDateString('en-CA')}
            value={appointmentForm.appointment_date}
           onChange={(e) => {
  const selectedDate = e.target.value

  setAvailableSlots([])
  setSlotsMessage('')
  setSlotsLoading(
    Boolean(appointmentForm.doctor && selectedDate)
  )

  setAppointmentForm({
    ...appointmentForm,
    appointment_date: selectedDate,
    appointment_time: '',
  })
}}
          />

          
<label>Available Appointment Times *</label>

<select
  required
  value={appointmentForm.appointment_time}
  onChange={(e) =>
    setAppointmentForm({
      ...appointmentForm,
      appointment_time: e.target.value,
    })
  }
  disabled={
    !appointmentForm.doctor ||
    !appointmentForm.appointment_date ||
    slotsLoading ||
    availableSlots.length === 0
  }
>
  <option value="">
    {slotsLoading
      ? 'Loading available slots...'
      : 'Select an available time'}
  </option>

  {availableSlots.map((slot) => (
    <option key={slot.time} value={slot.time}>
      {formatTime(slot.time)}
    </option>
  ))}
</select>

{slotsMessage && (
  <small className="appointment-slot-message">
    {slotsMessage}
  </small>
)}


          <label>Reason for Appointment</label>
          <textarea
            rows="3"
            value={appointmentForm.reason}
            onChange={(e) =>
              setAppointmentForm({
                ...appointmentForm,
                reason: e.target.value,
              })
            }
          />

        </div>

        <div className="appointment-modal-footer">
          <button
            type="button"
            onClick={() => setShowCreateModal(false)}
          >
            Cancel
          </button>

          <button type="submit" disabled={savingAppointment}>
            {savingAppointment ? 'Saving...' : 'Create Appointment'}
          </button>
        </div>
      </form>
    </div>
  </div>
)}

      {editingAppointment && (
        <div className="appointment-modal-backdrop">
          <div className="appointment-modal">
            <div className="appointment-modal-header">
              <div>
                <h4>Edit Appointment</h4>
                <p>Update appointment #{editingAppointment.id}</p>
              </div>
              <button
                type="button"
                className="appointment-close-btn"
                onClick={() => setEditingAppointment(null)}
              >
                &times;
              </button>
            </div>

            <form onSubmit={handleEditAppointment}>
              <div className="appointment-form-body">
                <label>Select Doctor *</label>
                <select
                  required
                  value={editForm.doctor}
                  onChange={(e) => setEditForm({
                    ...editForm,
                    doctor: e.target.value,
                    appointment_time: '',
                  })}
                >
                  <option value="">Choose doctor</option>
                  {doctors.filter((doctor) => doctor.is_active !== false).map((doctor) => (
                    <option key={doctor.id} value={doctor.id}>
                      {doctor.full_name || doctor.name}
                    </option>
                  ))}
                </select>

                <label>Appointment Date *</label>
                <input
                  type="date"
                  required
                  min={new Date().toLocaleDateString('en-CA')}
                  value={editForm.appointment_date}
                  onChange={(e) => setEditForm({
                    ...editForm,
                    appointment_date: e.target.value,
                    appointment_time: '',
                  })}
                />

                <label>Available Appointment Times *</label>
                <select
                  required
                  value={editForm.appointment_time}
                  disabled={!editForm.doctor || !editForm.appointment_date || editSlotsLoading || editSlots.length === 0}
                  onChange={(e) => setEditForm({
                    ...editForm,
                    appointment_time: e.target.value,
                  })}
                >
                  <option value="">
                    {editSlotsLoading ? 'Loading available times...' : 'Select an available time'}
                  </option>
                  {editSlots.map((slot) => (
                    <option key={slot.time} value={slot.time.slice(0, 5)}>
                      {formatTime(slot.time)}
                    </option>
                  ))}
                </select>

                {!editSlotsLoading && editForm.doctor && editForm.appointment_date && editSlots.length === 0 && (
                  <small className="appointment-slot-message">
                    No available slots for this doctor on this date.
                  </small>
                )}

                <label>Reason for Appointment</label>
                <textarea
                  rows="3"
                  value={editForm.reason}
                  onChange={(e) => setEditForm({
                    ...editForm,
                    reason: e.target.value,
                  })}
                />
              </div>

              <div className="appointment-modal-footer">
                <button type="button" onClick={() => setEditingAppointment(null)} disabled={savingEdit}>
                  Cancel
                </button>
                <button type="submit" disabled={savingEdit}>
                  {savingEdit ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {selectedAppointment && (
        <div
          className="appointment-modal-backdrop"
          onClick={() => setSelectedAppointment(null)}
        >
          <div
            className="appointment-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="appointment-modal-header">
              <div>
                <h4>Appointment Details</h4>
                <p>Appointment #{selectedAppointment.id}</p>
              </div>

              <button
                type="button"
                className="appointment-close-btn"
                onClick={() => setSelectedAppointment(null)}
                aria-label="Close"
              >
                &times;
              </button>
            </div>

            <div className="appointment-details-grid">
              <div>
                <span>Patient</span>
                <strong>
                  {getAppointmentPatientName(selectedAppointment)}
                </strong>
              </div>

              <div>
                <span>Doctor</span>
                <strong>
                  {getAppointmentDoctorName(selectedAppointment)}
                </strong>
              </div>

              <div>
                <span>Date</span>
                <strong>
                  {formatDate(selectedAppointment.appointment_date)}
                </strong>
              </div>

              <div>
                <span>Time</span>
                <strong>
                  {formatTime(selectedAppointment.appointment_time)}
                </strong>
              </div>

              <div>
                <span>Hospital ID</span>
                <strong>{selectedAppointment.hospital ?? 'N/A'}</strong>
              </div>

              <div>
                <span>Reason</span>
                <strong>
                  {selectedAppointment.reason || 'Not provided'}
                </strong>
              </div>
            </div>

            <div className="appointment-status-editor">
              <label htmlFor="appointment-status">
                Update Appointment Status
              </label>

              <select
                id="appointment-status"
                value={selectedAppointment.status}
                disabled={updatingId === selectedAppointment.id}
                onChange={(e) =>
                  handleStatusChange(selectedAppointment, e.target.value)
                }
              >
                {STATUS_OPTIONS.map((status) => (
                  <option key={status} value={status}>
                    {status}
                  </option>
                ))}
              </select>

              {updatingId === selectedAppointment.id && (
                <small>Updating status...</small>
              )}
            </div>

            <div className="appointment-modal-footer">
              <button
                type="button"
                onClick={() => setSelectedAppointment(null)}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  )
}

export default AppointmentManagement
