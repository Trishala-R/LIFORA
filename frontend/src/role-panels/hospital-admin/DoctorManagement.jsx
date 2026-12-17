
import { useCallback, useEffect, useState } from 'react'
import { getDoctors, getDepartments, apiRequest } from '../../services/api'

const initialForm = {
  full_name: '',
  qualification: '',
  specialization: '',
  experience_years: 0,
  phone: '',
  email: '',
  consultation_fee: 0,
  department: '',
  username: '',
  password: '',
}

const DoctorManagement = () => {
  const [doctors, setDoctors] = useState([])
  const activeDoctors = doctors.filter((doctor) => doctor.is_active)
  const inactiveDoctors = doctors.filter((doctor) => !doctor.is_active)
  const [departments, setDepartments] = useState([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [editingId, setEditingId] = useState(null)
  const [form, setForm] = useState(initialForm)

  const loadData = useCallback(async () => {
    try {
      setError('')

      const [doctorData, departmentData] = await Promise.all([
        getDoctors(),
        getDepartments(),
      ])

      setDoctors(
        Array.isArray(doctorData)
          ? doctorData
          : doctorData.results || []
      )

      setDepartments(
        Array.isArray(departmentData)
          ? departmentData
          : departmentData.results || []
      )
    } catch (err) {
      setError(err.message || 'Unable to load doctor information.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    const timer = setTimeout(() => {
      loadData()
    }, 0)

    return () => clearTimeout(timer)
  }, [loadData])

  const handleChange = (e) => {
    const { name, value } = e.target

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }))
  }

  const resetForm = () => {
    setForm(initialForm)
    setEditingId(null)
  }

  const handleEdit = (doctor) => {
    setEditingId(doctor.id)

    setForm({
      full_name: doctor.full_name || '',
      qualification: doctor.qualification || '',
      specialization: doctor.specialization || '',
      experience_years: doctor.experience_years ?? 0,
      phone: doctor.phone || '',
      email: doctor.email || '',
      consultation_fee: doctor.consultation_fee ?? 0,
      department: doctor.department || '',
      username: '',
      password: '',
    })

    setSuccess('')
    setError('')

    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const handleSubmit = async (e) => {
    e.preventDefault()

    try {
      setSaving(true)
      setError('')
      setSuccess('')

      const payload = {
        full_name: form.full_name.trim(),
        qualification: form.qualification.trim(),
        specialization: form.specialization.trim(),
        experience_years: Number(form.experience_years),
        phone: form.phone.trim(),
        email: form.email.trim(),
        consultation_fee: Number(form.consultation_fee),
        department: Number(form.department),
      }

      if (editingId) {
        await apiRequest(`doctors/${editingId}/`, {
          method: 'PATCH',
          body: JSON.stringify(payload),
        })

        setSuccess('Doctor details updated successfully.')
      } else {
        payload.username = form.username.trim()
        payload.password = form.password

        await apiRequest('doctors/', {
          method: 'POST',
          body: JSON.stringify(payload),
        })

        setSuccess('Doctor added successfully.')
      }

      resetForm()
      await loadData()
    } catch (err) {
      setError(err.message || 'Unable to save doctor details.')
    } finally {
      setSaving(false)
    }
  }

  

  const handleReactivate = async (doctor) => {
    const confirmed = window.confirm(
      `Are you sure you want to reactivate Dr. ${doctor.full_name}?`
    )

    if (!confirmed) return

    try {
      setError('')
      setSuccess('')

      await apiRequest(`doctors/${doctor.id}/`, {
        method: 'PATCH',
        body: JSON.stringify({
          is_active: true,
          is_available: true,
        }),
      })

      setSuccess('Doctor reactivated successfully.')
      await loadData()
    } catch (err) {
      setError(err.message || 'Unable to reactivate doctor.')
    }
  }

const handleDeactivate = async (doctor) => {
  const confirmed = window.confirm(
    `Are you sure you want to deactivate Dr. ${doctor.full_name}?`
  )

  if (!confirmed) return

  try {
    setError('')
    setSuccess('')

    await apiRequest(`doctors/${doctor.id}/`, {
      method: 'DELETE',
    })

    setSuccess('Doctor deactivated successfully.')
    await loadData()
  } catch (err) {
    setError(err.message || 'Unable to deactivate doctor.')
  }
}

  const handleAvailability = async (doctor) => {
    try {
      setError('')
      setSuccess('')

      await apiRequest(`doctors/${doctor.id}/`, {
        method: 'PATCH',
        body: JSON.stringify({
          is_available: !doctor.is_available,
        }),
      })

      setSuccess('Doctor availability updated.')
      await loadData()
    } catch (err) {
      setError(err.message || 'Unable to update availability.')
    }
  }

  return (
    <div className="container-fluid py-3">

      <div className="d-flex justify-content-between align-items-center flex-wrap gap-3 mb-4">
        <div>
          <h3 className="fw-bold mb-1">Doctor Management</h3>
          <p className="text-muted mb-0">
            Add and manage doctors in your hospital.
          </p>
        </div>

        <span className="badge bg-primary fs-6">
          Total Doctors: {doctors.length}
        </span>
      </div>

      {error && (
        <div className="alert alert-danger">{error}</div>
      )}

      {success && (
        <div className="alert alert-success">{success}</div>
      )}

      <div className="card border-0 shadow-sm rounded-4 mb-4">
        <div className="card-body p-4">

          <h5 className="fw-bold mb-3">
            {editingId ? 'Edit Doctor Details' : 'Add New Doctor'}
          </h5>

          <form onSubmit={handleSubmit}>
            <div className="row g-3">

              <div className="col-md-6">
                <label className="form-label">Doctor Full Name</label>
                <input
                  className="form-control"
                  name="full_name"
                  value={form.full_name}
                  onChange={handleChange}
                  required
                />
              </div>

              <div className="col-md-6">
                <label className="form-label">Qualification</label>
                <input
                  className="form-control"
                  name="qualification"
                  value={form.qualification}
                  onChange={handleChange}
                  placeholder="Example: MBBS, MD"
                  required
                />
              </div>

              <div className="col-md-6">
                <label className="form-label">Specialization</label>
                <input
                  className="form-control"
                  name="specialization"
                  value={form.specialization}
                  onChange={handleChange}
                  placeholder="Example: Cardiologist"
                  required
                />
              </div>

              <div className="col-md-6">
                <label className="form-label">Department</label>
                <select
                  className="form-select"
                  name="department"
                  value={form.department}
                  onChange={handleChange}
                  required
                >
                  <option value="">Select Department</option>

                  {departments
                    .filter((department) => department.is_active)
                    .map((department) => (
                      <option key={department.id} value={department.id}>
                        {department.name}
                      </option>
                    ))}
                </select>
              </div>

              <div className="col-md-6">
                <label className="form-label">Experience (Years)</label>
                <input
                  type="number"
                  min="0"
                  className="form-control"
                  name="experience_years"
                  value={form.experience_years}
                  onChange={handleChange}
                  required
                />
              </div>

              <div className="col-md-6">
                <label className="form-label">Phone</label>
                <input
                  type="tel"
                  className="form-control"
                  name="phone"
                  value={form.phone}
                  onChange={handleChange}
                  maxLength="15"
                  required
                />
              </div>

              <div className="col-md-6">
                <label className="form-label">Email</label>
                <input
                  type="email"
                  className="form-control"
                  name="email"
                  value={form.email}
                  onChange={handleChange}
                  required
                />
              </div>

              <div className="col-md-6">
                <label className="form-label">Consultation Fee</label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  className="form-control"
                  name="consultation_fee"
                  value={form.consultation_fee}
                  onChange={handleChange}
                  required
                />
              </div>

              {!editingId && (
                <>
                  <div className="col-md-6">
                    <label className="form-label">Doctor Username</label>
                    <input
                      className="form-control"
                      name="username"
                      value={form.username}
                      onChange={handleChange}
                      required
                    />
                  </div>

                  <div className="col-md-6">
                    <label className="form-label">Login Password</label>
                    <input
                      type="password"
                      className="form-control"
                      name="password"
                      value={form.password}
                      onChange={handleChange}
                      minLength="8"
                      required
                    />
                    <small className="text-muted">
                      Minimum 8 characters.
                    </small>
                  </div>
                </>
              )}

            </div>

            <div className="d-flex gap-2 mt-4">
              <button
                type="submit"
                className="btn btn-primary"
                disabled={saving}
              >
                {saving
                  ? 'Saving...'
                  : editingId
                    ? 'Update Doctor'
                    : 'Add Doctor'}
              </button>

              {editingId && (
                <button
                  type="button"
                  className="btn btn-outline-secondary"
                  onClick={resetForm}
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

          <h5 className="fw-bold mb-3">Doctors List</h5>

          {loading ? (
            <p className="text-muted">Loading doctors...</p>
          ) : activeDoctors.length === 0 ? (
            <p className="text-muted">
              No active doctors found in your hospital.
            </p>
          ) : (
            <div className="table-responsive">
              <table className="table table-hover align-middle">
                <thead>
                  <tr>
                    <th>Doctor</th>
                    <th>Specialization</th>
                    <th>Department</th>
                    <th>Experience</th>
                    <th>Availability</th>
                    <th>Actions</th>
                  </tr>
                </thead>

                <tbody>
                  {activeDoctors.map((doctor) => (
                    <tr key={doctor.id}>
                      <td>
                        <strong>Dr. {doctor.full_name}</strong>
                        <div className="small text-muted">
                          {doctor.email}
                        </div>
                      </td>

                      <td>{doctor.specialization}</td>

                      <td>
                        {departments.find(
                          (department) =>
                            department.id === doctor.department
                        )?.name || `Department ID: ${doctor.department}`}
                      </td>

                      <td>{doctor.experience_years} years</td>

                      <td>
                        <span
                          className={`badge ${
                            doctor.is_available
                              ? 'bg-success'
                              : 'bg-secondary'
                          }`}
                        >
                          {doctor.is_available ? 'Available' : 'Unavailable'}
                        </span>
                      </td>

                      <td>
                        <div className="d-flex flex-wrap gap-2">
                          <button
                            className="btn btn-sm btn-outline-primary"
                            onClick={() => handleEdit(doctor)}
                          >
                            Edit
                          </button>

                          <button
                            className="btn btn-sm btn-outline-info"
                            onClick={() => handleAvailability(doctor)}
                          >
                            {doctor.is_available
                              ? 'Set Unavailable'
                              : 'Set Available'}
                          </button>

                          <button
                            className="btn btn-sm btn-outline-danger"
                            onClick={() => handleDeactivate(doctor)}
                          >
                            Deactivate
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              
              
              </table>
            </div>
          )}

        </div>
      </div>

      {/* PASTE INACTIVE DOCTORS SECTION HERE */}

      <div className="card border-0 shadow-sm rounded-4 mt-4">
        <div className="card-body p-4">
          <h5 className="fw-bold mb-3">Inactive Doctors</h5>

          {inactiveDoctors.length === 0 ? (
            <p className="text-muted mb-0">
              No inactive doctors found.
            </p>
          ) : (
            <div className="table-responsive">
              <table className="table table-hover align-middle">
                <thead>
                  <tr>
                    <th>Doctor</th>
                    <th>Specialization</th>
                    <th>Department</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {inactiveDoctors.map((doctor) => (
                    <tr key={doctor.id}>
                      <td>
                        <strong>Dr. {doctor.full_name}</strong>
                        <div className="small text-muted">
                          {doctor.email}
                        </div>
                      </td>
                      <td>{doctor.specialization}</td>
                      <td>
                        {departments.find(
                          (department) =>
                            department.id === doctor.department
                        )?.name || `Department ID: ${doctor.department}`}
                      </td>
                      <td>
                        <button
                          className="btn btn-sm btn-success"
                          onClick={() => handleReactivate(doctor)}
                        >
                          Reactivate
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

export default DoctorManagement

