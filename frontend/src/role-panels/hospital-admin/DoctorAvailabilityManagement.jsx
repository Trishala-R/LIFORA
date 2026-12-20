
import { useEffect, useState } from 'react'
import {
  getDoctors,
  getDoctorAvailability,
  createDoctorAvailability,
  updateDoctorAvailability,
  deleteDoctorAvailability,
} from '../../services/api'

const initialForm = {
  weekday: 'MON',
  start_time: '09:00',
  end_time: '17:00',
  slot_duration: 30,
  is_available: true,
}

const weekdays = [
  ['MON', 'Monday'],
  ['TUE', 'Tuesday'],
  ['WED', 'Wednesday'],
  ['THU', 'Thursday'],
  ['FRI', 'Friday'],
  ['SAT', 'Saturday'],
  ['SUN', 'Sunday'],
]

const getList = (data) =>
  Array.isArray(data) ? data : data?.results || []

function DoctorAvailabilityManagement() {
  const [doctors, setDoctors] = useState([])
  const [availability, setAvailability] = useState([])
  const [selectedDoctor, setSelectedDoctor] = useState('')
  const [form, setForm] = useState(initialForm)
  const [editingId, setEditingId] = useState(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')

  const loadData = async () => {
    try {
      setLoading(true)

      const [doctorData, availabilityData] = await Promise.all([
        getDoctors(),
        getDoctorAvailability(),
      ])

      setDoctors(getList(doctorData))
      setAvailability(getList(availabilityData))
    } catch (error) {
      setMessage(error.message || 'Unable to load data.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
  const timer = setTimeout(() => {
    loadData()
  }, 0)

  return () => clearTimeout(timer)
}, [])

  const handleSubmit = async (event) => {
    event.preventDefault()

    if (!selectedDoctor) {
      setMessage('Please select a doctor.')
      return
    }

    setSaving(true)
    setMessage('')

    try {
      const payload = {
        ...form,
        doctor: Number(selectedDoctor),
        slot_duration: Number(form.slot_duration),
      }

      if (editingId) {
        await updateDoctorAvailability(editingId, payload)
        setMessage('Availability updated successfully.')
      } else {
        await createDoctorAvailability(payload)
        setMessage('Availability added successfully.')
      }

      setForm(initialForm)
      setEditingId(null)
      await loadData()
    } catch (error) {
      setMessage(error.message || 'Unable to save availability.')
    } finally {
      setSaving(false)
    }
  }

  const handleEdit = (item) => {
    setSelectedDoctor(String(item.doctor))
    setForm({
      weekday: item.weekday,
      start_time: item.start_time?.slice(0, 5) || '09:00',
      end_time: item.end_time?.slice(0, 5) || '17:00',
      slot_duration: item.slot_duration || 30,
      is_available: item.is_available,
    })
    setEditingId(item.id)
    setMessage('')
  }

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this availability schedule?')) return

    try {
      setMessage('')
      await deleteDoctorAvailability(id)
      setMessage('Availability deleted successfully.')
      await loadData()
    } catch (error) {
      setMessage(error.message || 'Unable to delete schedule.')
    }
  }

  const selectedDoctorName = (doctorId) =>
    doctors.find((doctor) => doctor.id === Number(doctorId))?.full_name ||
    `Doctor #${doctorId}`

  return (
    <div className="container-fluid py-3">
      <div className="mb-4">
        <h3>Doctor Availability</h3>
        <p className="text-muted">
          Manage consultation schedules for doctors in your hospital.
        </p>
      </div>

      <div className="card border-0 shadow-sm rounded-4 mb-4">
        <div className="card-body p-4">
          <h5 className="mb-3">
            {editingId ? 'Edit Availability' : 'Add New Availability'}
          </h5>

          {message && (
            <div className="alert alert-info">{message}</div>
          )}

          <form onSubmit={handleSubmit}>
            <div className="row g-3">
              <div className="col-md-6">
                <label className="form-label">Select Doctor</label>
                <select
                  className="form-select"
                  value={selectedDoctor}
                  onChange={(event) => setSelectedDoctor(event.target.value)}
                  required
                >
                  <option value="">Choose Doctor</option>
                  {doctors.map((doctor) => (
                    <option key={doctor.id} value={doctor.id}>
                      {doctor.full_name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="col-md-6">
                <label className="form-label">Weekday</label>
                <select
                  className="form-select"
                  value={form.weekday}
                  onChange={(event) =>
                    setForm({ ...form, weekday: event.target.value })
                  }
                >
                  {weekdays.map(([value, label]) => (
                    <option key={value} value={value}>{label}</option>
                  ))}
                </select>
              </div>

              <div className="col-md-6">
                <label className="form-label">Start Time</label>
                <input
                  type="time"
                  className="form-control"
                  value={form.start_time}
                  onChange={(event) =>
                    setForm({ ...form, start_time: event.target.value })
                  }
                  required
                />
              </div>

              <div className="col-md-6">
                <label className="form-label">End Time</label>
                <input
                  type="time"
                  className="form-control"
                  value={form.end_time}
                  onChange={(event) =>
                    setForm({ ...form, end_time: event.target.value })
                  }
                  required
                />
              </div>

              <div className="col-md-6">
                <label className="form-label">Slot Duration (minutes)</label>
                <input
                  type="number"
                  className="form-control"
                  min="10"
                  max="120"
                  value={form.slot_duration}
                  onChange={(event) =>
                    setForm({ ...form, slot_duration: event.target.value })
                  }
                  required
                />
              </div>

              <div className="col-md-6 d-flex align-items-center">
                <div className="form-check mt-4">
                  <input
                    className="form-check-input"
                    type="checkbox"
                    checked={form.is_available}
                    onChange={(event) =>
                      setForm({ ...form, is_available: event.target.checked })
                    }
                    id="isAvailable"
                  />
                  <label className="form-check-label" htmlFor="isAvailable">
                    Available for appointments
                  </label>
                </div>
              </div>
            </div>

            <div className="mt-4 d-flex gap-2">
              <button className="btn btn-primary" type="submit" disabled={saving}>
                {saving ? 'Saving...' : editingId ? 'Update Schedule' : 'Add Schedule'}
              </button>

              {editingId && (
                <button
                  type="button"
                  className="btn btn-outline-secondary"
                  onClick={() => {
                    setEditingId(null)
                    setForm(initialForm)
                    setMessage('')
                  }}
                >
                  Cancel
                </button>
              )}
            </div>
          </form>
        </div>
      </div>

      <div className="card border-0 shadow-sm rounded-4">
        <div className="card-body p-4">
          <h5 className="mb-3">Existing Schedules</h5>

          {loading ? (
            <p>Loading schedules...</p>
          ) : availability.length === 0 ? (
            <p className="text-muted">No availability schedules found.</p>
          ) : (
            <div className="table-responsive">
              <table className="table align-middle">
                <thead>
                  <tr>
                    <th>Doctor</th>
                    <th>Day</th>
                    <th>Start</th>
                    <th>End</th>
                    <th>Slot</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {availability.map((item) => (
                    <tr key={item.id}>
                      <td>{selectedDoctorName(item.doctor)}</td>
                      <td>
                        {weekdays.find(([value]) => value === item.weekday)?.[1] ||
                          item.weekday}
                      </td>
                      <td>{item.start_time?.slice(0, 5)}</td>
                      <td>{item.end_time?.slice(0, 5)}</td>
                      <td>{item.slot_duration} min</td>
                      <td>
                        <span className={`badge ${item.is_available ? 'bg-success' : 'bg-secondary'}`}>
                          {item.is_available ? 'Available' : 'Unavailable'}
                        </span>
                      </td>
                      <td>
                        <button
                          className="btn btn-sm btn-outline-primary me-2"
                          onClick={() => handleEdit(item)}
                        >
                          Edit
                        </button>
                        <button
                          className="btn btn-sm btn-outline-danger"
                          onClick={() => handleDelete(item.id)}
                        >
                          Delete
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export default DoctorAvailabilityManagement
