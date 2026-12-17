
import { useCallback, useEffect, useState } from 'react'
import { getDepartments, getHospitals, apiRequest } from '../../services/api'

const DepartmentManagement = () => {
  const [departments, setDepartments] = useState([])
  const [hospitals, setHospitals] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const [editingId, setEditingId] = useState(null)

  const [form, setForm] = useState({
    name: '',
    department_code: '',
    description: '',
    hospital: '',
  })

  const currentUser = (() => {
  try {
    return JSON.parse(sessionStorage.getItem('lifora_user') || '{}')
  } catch {
    return {}
  }
})()

const isSuperAdmin = currentUser.role === 'SUPER_ADMIN'

  const loadData = useCallback(async () => {
  try {
    const departmentData = await getDepartments()

    setError('')

    const departmentList = Array.isArray(departmentData)
      ? departmentData
      : departmentData.results || []

    setDepartments(departmentList)

    if (isSuperAdmin) {
      const hospitalData = await getHospitals()

      const hospitalList = Array.isArray(hospitalData)
        ? hospitalData
        : hospitalData.results || []

      setHospitals(hospitalList)
    }
  } catch (err) {
    setError(err.message || 'Unable to load departments.')
  } finally {
    setLoading(false)
  }
}, [isSuperAdmin])

useEffect(() => {
  const timer = setTimeout(() => {
    loadData()
  }, 0)

  return () => clearTimeout(timer)
}, [loadData])
  const handleChange = (e) => {
    setForm({
      ...form,
      [e.target.name]: e.target.value,
    })
  }

  const resetForm = () => {
    setEditingId(null)
    setForm({
      name: '',
      department_code: '',
      description: '',
      hospital: '',
    })
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')

    if (isSuperAdmin && !form.hospital) {
      setError('Please select a hospital.')
      return
    }

    const payload = {
      name: form.name.trim(),
      department_code: form.department_code.trim(),
      description: form.description.trim(),
    }

    if (isSuperAdmin) {
      payload.hospital = Number(form.hospital)
    }

    setSaving(true)

    try {
      if (editingId) {
        await apiRequest(`departments/${editingId}/`, {
          method: 'PATCH',
          body: JSON.stringify(payload),
        })
      } else {
        await apiRequest('departments/', {
          method: 'POST',
          body: JSON.stringify(payload),
        })
      }

      resetForm()
      await loadData()
    } catch (err) {
      setError(err.message || 'Unable to save department.')
    } finally {
      setSaving(false)
    }
  }

  const handleEdit = (department) => {
    setEditingId(department.id)
    setForm({
      name: department.name || '',
      department_code: department.department_code || '',
      description: department.description || '',
      hospital: department.hospital ? String(department.hospital) : '',
    })

    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const handleDeactivate = async (department) => {
    const action = isSuperAdmin ? 'permanently delete' : 'deactivate'

    if (!window.confirm(`Are you sure you want to ${action} "${department.name}"?`)) {
      return
    }

    setError('')

    try {
      await apiRequest(`departments/${department.id}/`, {
        method: 'DELETE',
      })

      await loadData()
    } catch (err) {
      setError(err.message || 'Unable to update department.')
    }
  }

  return (
    <div className="container-fluid py-3">
      <div className="d-flex justify-content-between align-items-center mb-4">
        <div>
          <h3 className="fw-bold mb-1">Department Management</h3>
          <p className="text-muted mb-0">
            {isSuperAdmin
              ? 'Manage departments across all hospitals.'
              : 'Manage departments in your assigned hospital.'}
          </p>
        </div>

        <button
          className="btn btn-outline-primary"
          onClick={loadData}
          type="button"
        >
          Refresh
        </button>
      </div>

      {error && (
        <div className="alert alert-danger" role="alert">
          {error}
        </div>
      )}

      <div className="card border-0 shadow-sm mb-4">
        <div className="card-body p-4">
          <h5 className="fw-bold mb-3">
            {editingId ? 'Edit Department' : 'Add Department'}
          </h5>

          <form onSubmit={handleSubmit}>
            {isSuperAdmin && (
              <div className="mb-3">
                <label className="form-label">Hospital</label>
                <select
                  className="form-select"
                  name="hospital"
                  value={form.hospital}
                  onChange={handleChange}
                  required
                >
                  <option value="">Select hospital</option>
                  {hospitals.map((hospital) => (
                    <option key={hospital.id} value={hospital.id}>
                      {hospital.name}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="row">
              <div className="col-md-6 mb-3">
                <label className="form-label">Department Name</label>
                <input
                  className="form-control"
                  name="name"
                  value={form.name}
                  onChange={handleChange}
                  placeholder="Example: Cardiology"
                  required
                />
              </div>

              <div className="col-md-6 mb-3">
                <label className="form-label">Department Code</label>
                <input
                  className="form-control"
                  name="department_code"
                  value={form.department_code}
                  onChange={handleChange}
                  placeholder="Example: CARD"
                  required
                />
              </div>
            </div>

            <div className="mb-3">
              <label className="form-label">Description</label>
              <textarea
                className="form-control"
                name="description"
                value={form.description}
                onChange={handleChange}
                rows="3"
                placeholder="Enter department description"
              />
            </div>

            <button
              className="btn btn-primary me-2"
              type="submit"
              disabled={saving}
            >
              {saving
                ? 'Saving...'
                : editingId
                  ? 'Update Department'
                  : 'Add Department'}
            </button>

            {editingId && (
              <button
                className="btn btn-secondary"
                type="button"
                onClick={resetForm}
              >
                Cancel
              </button>
            )}
          </form>
        </div>
      </div>

      <div className="card border-0 shadow-sm">
        <div className="card-body p-4">
          <h5 className="fw-bold mb-3">Departments</h5>

          {loading ? (
            <p className="text-muted">Loading departments...</p>
          ) : departments.length === 0 ? (
            <p className="text-muted">No departments found.</p>
          ) : (
            <div className="table-responsive">
              <table className="table table-hover align-middle">
                <thead>
                  <tr>
                    <th>Department</th>
                    <th>Code</th>
                    {isSuperAdmin && <th>Hospital ID</th>}
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>

                <tbody>
                  {departments.map((department) => (
                    <tr key={department.id}>
                      <td>
                        <strong>{department.name}</strong>
                        <div className="small text-muted">
                          {department.description}
                        </div>
                      </td>

                      <td>{department.department_code}</td>

                      {isSuperAdmin && (
                        <td>{department.hospital}</td>
                      )}

                      <td>
                        <span
                          className={`badge ${
                            department.is_active
                              ? 'bg-success'
                              : 'bg-secondary'
                          }`}
                        >
                          {department.is_active ? 'Active' : 'Inactive'}
                        </span>
                      </td>

                      <td>
                        <button
                          className="btn btn-sm btn-outline-primary me-2"
                          onClick={() => handleEdit(department)}
                          type="button"
                        >
                          Edit
                        </button>

                        {department.is_active && (
                          <button
                            className="btn btn-sm btn-outline-danger"
                            onClick={() => handleDeactivate(department)}
                            type="button"
                          >
                            {isSuperAdmin ? 'Delete' : 'Deactivate'}
                          </button>
                        )}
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

export default DepartmentManagement
