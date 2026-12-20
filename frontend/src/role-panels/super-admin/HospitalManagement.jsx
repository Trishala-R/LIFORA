
import { useEffect, useMemo, useState } from 'react'
import { apiRequest } from '../../services/api'

const emptyForm = {
  name: '',
  hospital_code: '',
  address: '',
  city: '',
  state: '',
  pincode: '',
  phone: '',
  email: '',
  registration_number: '',
  established_date: '',

  admin_username: '',
  admin_password: '',
  admin_phone: '',
}

function HospitalManagement() {
  const [hospitals, setHospitals] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  // SEARCH AND FILTERS
  const [search, setSearch] = useState('')
  const [cityFilter, setCityFilter] = useState('ALL')
  const [stateFilter, setStateFilter] = useState('ALL')
  const [statusFilter, setStatusFilter] = useState('ALL')

  // SORTING AND PAGINATION
  const [sortOrder, setSortOrder] = useState('NEWEST')
  const [currentPage, setCurrentPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)

  // ADD / EDIT FORM
  const [showForm, setShowForm] = useState(false)
  const [editingHospital, setEditingHospital] = useState(null)
  const [formData, setFormData] = useState(emptyForm)
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState('')

  // DETAILS AND STATUS
  const [selectedHospital, setSelectedHospital] = useState(null)
  const [updatingId, setUpdatingId] = useState(null)

  // LOAD HOSPITALS
  const fetchHospitals = async () => {
    try {
      setLoading(true)
      setError('')

      const data = await apiRequest('hospitals/')

      const hospitalList = Array.isArray(data)
        ? data
        : data.results || []

      setHospitals(hospitalList)
    } catch (err) {
      setError(err.message || 'Unable to load hospitals.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
  const timer = setTimeout(() => {
    fetchHospitals()
  }, 0)

  return () => clearTimeout(timer)
}, [])

  // HOSPITAL COUNTS
  const totalHospitals = hospitals.length

  const activeHospitals = hospitals.filter(
    (hospital) => hospital.is_active
  ).length

  const inactiveHospitals = totalHospitals - activeHospitals

  // CITY FILTER OPTIONS
  const cities = useMemo(() => {
    return [
      ...new Set(
        hospitals
          .map((hospital) => hospital.city)
          .filter(Boolean)
      ),
    ].sort()
  }, [hospitals])

  // STATE FILTER OPTIONS
  const states = useMemo(() => {
    return [
      ...new Set(
        hospitals
          .map((hospital) => hospital.state)
          .filter(Boolean)
      ),
    ].sort()
  }, [hospitals])

  // SEARCH, FILTER AND SORT
  const filteredHospitals = useMemo(() => {
    let result = hospitals.filter((hospital) => {
      const searchText = search.trim().toLowerCase()

      const matchesSearch =
        hospital.name?.toLowerCase().includes(searchText) ||
        hospital.hospital_code?.toLowerCase().includes(searchText) ||
        hospital.city?.toLowerCase().includes(searchText)

      const matchesCity =
        cityFilter === 'ALL' || hospital.city === cityFilter

      const matchesState =
        stateFilter === 'ALL' || hospital.state === stateFilter

      const matchesStatus =
        statusFilter === 'ALL' ||
        (statusFilter === 'ACTIVE' && hospital.is_active) ||
        (statusFilter === 'INACTIVE' && !hospital.is_active)

      return (
        matchesSearch &&
        matchesCity &&
        matchesState &&
        matchesStatus
      )
    })

    result.sort((a, b) => {
      if (sortOrder === 'NAME') {
        return (a.name || '').localeCompare(b.name || '')
      }

      if (sortOrder === 'OLDEST') {
        return new Date(a.created_at || 0) -
          new Date(b.created_at || 0)
      }

      return new Date(b.created_at || 0) -
        new Date(a.created_at || 0)
    })

    return result
  }, [
    hospitals,
    search,
    cityFilter,
    stateFilter,
    statusFilter,
    sortOrder,
  ])

  // PAGINATION
  const totalPages = Math.max(
    1,
    Math.ceil(filteredHospitals.length / pageSize)
  )

  const safePage = Math.min(currentPage, totalPages)

  const paginatedHospitals = filteredHospitals.slice(
    (safePage - 1) * pageSize,
    safePage * pageSize
  )

  // OPEN ADD FORM
  const handleAddHospital = () => {
    setEditingHospital(null)
    setFormData(emptyForm)
    setFormError('')
    setShowForm(true)
  }

  // OPEN EDIT FORM
  const handleEditHospital = (hospital) => {
    setEditingHospital(hospital)

    setFormData({
      name: hospital.name || '',
      hospital_code: hospital.hospital_code || '',
      address: hospital.address || '',
      city: hospital.city || '',
      state: hospital.state || '',
      pincode: hospital.pincode || '',
      phone: hospital.phone || '',
      email: hospital.email || '',
      registration_number: hospital.registration_number || '',
      established_date: hospital.established_date || '',
    })

    setFormError('')
    setShowForm(true)
    setSelectedHospital(null)
  }

  // FORM INPUT CHANGE
  const handleChange = (event) => {
    const { name, value } = event.target

    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }))
  }

  // CREATE OR UPDATE HOSPITAL
  const handleSubmit = async (event) => {
    event.preventDefault()

    try {
      setSaving(true)
      setFormError('')

      const payload = {
        ...formData,
        established_date: formData.established_date || null,
      }

      if (editingHospital) {
        await apiRequest(`hospitals/${editingHospital.id}/`, {
          method: 'PATCH',
          body: JSON.stringify(payload),
        })
      } else {
        await apiRequest('hospitals/', {
          method: 'POST',
          body: JSON.stringify(payload),
        })
      }

      setShowForm(false)
      setEditingHospital(null)
      setFormData(emptyForm)

      await fetchHospitals()
    } catch (err) {
      setFormError(err.message || 'Unable to save hospital.')
    } finally {
      setSaving(false)
    }
  }

  // ACTIVATE OR DEACTIVATE HOSPITAL
  const handleToggleStatus = async (hospital) => {
    const action = hospital.is_active ? 'deactivate' : 'activate'

    const confirmed = window.confirm(
      `Are you sure you want to ${action} ${hospital.name}?`
    )

    if (!confirmed) return

    try {
      setUpdatingId(hospital.id)
      setError('')

      await apiRequest(`hospitals/${hospital.id}/`, {
        method: 'PATCH',
        body: JSON.stringify({
          is_active: !hospital.is_active,
        }),
      })

      await fetchHospitals()

      setSelectedHospital((previous) => {
        if (previous?.id !== hospital.id) return previous

        return {
          ...previous,
          is_active: !hospital.is_active,
        }
      })
    } catch (err) {
      setError(err.message || 'Unable to update hospital status.')
    } finally {
      setUpdatingId(null)
    }
  }

  // FORMAT DATE
  const formatDate = (date) => {
    if (!date) return 'Not provided'

    return new Date(date).toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    })
  }

  // RESET FILTERS
  const handleResetFilters = () => {
    setSearch('')
    setCityFilter('ALL')
    setStateFilter('ALL')
    setStatusFilter('ALL')
    setSortOrder('NEWEST')
    setPageSize(10)
    setCurrentPage(1)
  }

  return (
    <div className="container-fluid py-3">

      {/* PAGE HEADING */}
      <div className="d-flex justify-content-between align-items-center flex-wrap gap-3 mb-4">
        <div>
          <h3 className="fw-bold mb-1" style={{ color: '#123B5D' }}>
            Hospital Management
          </h3>

          <p className="text-muted mb-0">
            Manage all hospitals connected to the Lifora healthcare network.
          </p>
        </div>

        <button
          className="btn text-white px-4"
          style={{ backgroundColor: '#176B87' }}
          onClick={handleAddHospital}
        >
          <i className="bi bi-plus-circle me-2"></i>
          Add Hospital
        </button>
      </div>

      {/* SUMMARY CARDS */}
      <div className="row g-3 mb-4">

        <div className="col-md-4">
          <div className="card border-0 shadow-sm rounded-4 h-100">
            <div className="card-body p-4">
              <div className="d-flex justify-content-between align-items-center">
                <div>
                  <p className="text-muted mb-2">Total Hospitals</p>
                  <h3 className="fw-bold mb-0">{totalHospitals}</h3>
                </div>

                <div
                  className="rounded-3 p-3"
                  style={{ background: '#EAF5F5', color: '#176B87' }}
                >
                  <i className="bi bi-hospital fs-3"></i>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="col-md-4">
          <div className="card border-0 shadow-sm rounded-4 h-100">
            <div className="card-body p-4">
              <div className="d-flex justify-content-between align-items-center">
                <div>
                  <p className="text-muted mb-2">Active Hospitals</p>
                  <h3 className="fw-bold text-success mb-0">
                    {activeHospitals}
                  </h3>
                </div>

                <div className="rounded-3 p-3 bg-success-subtle text-success">
                  <i className="bi bi-check-circle fs-3"></i>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="col-md-4">
          <div className="card border-0 shadow-sm rounded-4 h-100">
            <div className="card-body p-4">
              <div className="d-flex justify-content-between align-items-center">
                <div>
                  <p className="text-muted mb-2">Inactive Hospitals</p>
                  <h3 className="fw-bold text-danger mb-0">
                    {inactiveHospitals}
                  </h3>
                </div>

                <div className="rounded-3 p-3 bg-danger-subtle text-danger">
                  <i className="bi bi-hospital fs-3"></i>
                </div>
              </div>
            </div>
          </div>
        </div>

      </div>

      {/* SEARCH AND FILTERS */}
      <div className="card border-0 shadow-sm rounded-4 mb-4">
        <div className="card-body p-3">
          <div className="row g-3">

            <div className="col-lg-4">
              <div className="input-group">
                <span className="input-group-text bg-white">
                  <i className="bi bi-search"></i>
                </span>

                <input
                  type="text"
                  className="form-control"
                  placeholder="Search hospital, code or city..."
                  value={search}
                  onChange={(event) => {
                    setSearch(event.target.value)
                    setCurrentPage(1)
                  }}
                />
              </div>
            </div>

            <div className="col-lg-2 col-md-4">
              <select
                className="form-select"
                value={cityFilter}
                onChange={(event) => {
                  setCityFilter(event.target.value)
                  setCurrentPage(1)
                }}
              >
                <option value="ALL">All Cities</option>
                {cities.map((city) => (
                  <option key={city} value={city}>
                    {city}
                  </option>
                ))}
              </select>
            </div>

            <div className="col-lg-2 col-md-4">
              <select
                className="form-select"
                value={stateFilter}
                onChange={(event) => {
                  setStateFilter(event.target.value)
                  setCurrentPage(1)
                }}
              >
                <option value="ALL">All States</option>
                {states.map((state) => (
                  <option key={state} value={state}>
                    {state}
                  </option>
                ))}
              </select>
            </div>

            <div className="col-lg-2 col-md-4">
              <select
                className="form-select"
                value={statusFilter}
                onChange={(event) => {
                  setStatusFilter(event.target.value)
                  setCurrentPage(1)
                }}
              >
                <option value="ALL">All Statuses</option>
                <option value="ACTIVE">Active</option>
                <option value="INACTIVE">Inactive</option>
              </select>
            </div>

            <div className="col-lg-2">
              <select
                className="form-select"
                value={sortOrder}
                onChange={(event) => {
                  setSortOrder(event.target.value)
                  setCurrentPage(1)
                }}
              >
                <option value="NEWEST">Newest First</option>
                <option value="OLDEST">Oldest First</option>
                <option value="NAME">Name A-Z</option>
              </select>
            </div>

          </div>

          <div className="d-flex justify-content-between align-items-center flex-wrap gap-2 mt-3">
            <small className="text-muted">
              Showing {filteredHospitals.length} matching hospital(s)
            </small>

            <button
              className="btn btn-sm btn-outline-secondary"
              onClick={handleResetFilters}
            >
              <i className="bi bi-arrow-counterclockwise me-1"></i>
              Reset Filters
            </button>
          </div>
        </div>
      </div>

      {/* ERROR MESSAGE */}
      {error && (
        <div className="alert alert-danger d-flex justify-content-between align-items-center">
          <span>{error}</span>

          <button
            className="btn btn-sm btn-outline-danger"
            onClick={fetchHospitals}
          >
            Retry
          </button>
        </div>
      )}

      {/* HOSPITAL TABLE */}
      <div className="card border-0 shadow-sm rounded-4">
        <div className="card-body p-0">

          <div className="p-4 border-bottom">
            <h5 className="fw-bold mb-1">Registered Hospitals</h5>
            <p className="text-muted small mb-0">
              {filteredHospitals.length} hospital(s) found
            </p>
          </div>

          {loading ? (
            <div className="text-center py-5">
              <div
                className="spinner-border"
                style={{ color: '#176B87' }}
              ></div>
              <p className="text-muted mt-3 mb-0">
                Loading hospitals...
              </p>
            </div>
          ) : filteredHospitals.length === 0 ? (
            <div className="text-center py-5">
              <i className="bi bi-hospital fs-1 text-muted"></i>
              <h6 className="fw-bold mt-3">No hospitals found</h6>
              <p className="text-muted mb-0">
                Try changing your search or filters.
              </p>
            </div>
          ) : (
            <div className="table-responsive">
              <table className="table align-middle mb-0">
                <thead className="table-light">
                  <tr>
                    <th className="px-4 py-3">Hospital</th>
                    <th>Code</th>
                    <th>Location</th>
                    <th>Contact</th>
                    <th>Registered On</th>
                    <th>Status</th>
                    <th className="text-end px-4">Actions</th>
                  </tr>
                </thead>

                <tbody>
                  {paginatedHospitals.map((hospital) => (
                    <tr key={hospital.id}>
                      <td className="px-4">
                        <div className="fw-semibold">
                          {hospital.name}
                        </div>
                        <small className="text-muted">
                          ID: {hospital.id}
                        </small>
                      </td>

                      <td>
                        <span className="badge bg-light text-dark border">
                          {hospital.hospital_code}
                        </span>
                      </td>

                      <td>
                        <div>{hospital.city || '—'}</div>
                        <small className="text-muted">
                          {hospital.state || ''}
                        </small>
                      </td>

                      <td>
                        <div>{hospital.phone || '—'}</div>
                        <small className="text-muted">
                          {hospital.email || ''}
                        </small>
                      </td>

                      <td>
                        <small>
                          {formatDate(hospital.created_at)}
                        </small>
                      </td>

                      <td>
                        {hospital.is_active ? (
                          <span className="badge rounded-pill bg-success-subtle text-success">
                            Active
                          </span>
                        ) : (
                          <span className="badge rounded-pill bg-danger-subtle text-danger">
                            Inactive
                          </span>
                        )}
                      </td>

                      <td className="text-end px-4">
                        <div className="d-flex justify-content-end gap-2">

                          <button
                            className="btn btn-sm btn-outline-primary"
                            title="View details"
                            onClick={() => setSelectedHospital(hospital)}
                          >
                            <i className="bi bi-eye"></i>
                          </button>

                          <button
                            className="btn btn-sm btn-outline-secondary"
                            title="Edit hospital"
                            onClick={() => handleEditHospital(hospital)}
                          >
                            <i className="bi bi-pencil"></i>
                          </button>

                          <button
                            className={`btn btn-sm ${
                              hospital.is_active
                                ? 'btn-outline-danger'
                                : 'btn-outline-success'
                            }`}
                            title={
                              hospital.is_active
                                ? 'Deactivate'
                                : 'Activate'
                            }
                            disabled={updatingId === hospital.id}
                            onClick={() => handleToggleStatus(hospital)}
                          >
                            {updatingId === hospital.id ? (
                              <span className="spinner-border spinner-border-sm"></span>
                            ) : (
                              <i
                                className={`bi ${
                                  hospital.is_active
                                    ? 'bi-toggle-on'
                                    : 'bi-toggle-off'
                                }`}
                              ></i>
                            )}
                          </button>

                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* PAGINATION */}
          {!loading && filteredHospitals.length > 0 && (
            <div className="d-flex justify-content-between align-items-center flex-wrap gap-3 p-3 border-top">

              <div className="d-flex align-items-center gap-2">
                <small className="text-muted">Rows per page:</small>

                <select
                  className="form-select form-select-sm"
                  style={{ width: '75px' }}
                  value={pageSize}
                  onChange={(event) => {
                    setPageSize(Number(event.target.value))
                    setCurrentPage(1)
                  }}
                >
                  <option value={5}>5</option>
                  <option value={10}>10</option>
                  <option value={20}>20</option>
                </select>
              </div>

              <div className="d-flex align-items-center gap-3">
                <small className="text-muted">
                  Page {safePage} of {totalPages}
                </small>

                <button
                  className="btn btn-sm btn-outline-secondary"
                  disabled={safePage === 1}
                  onClick={() => setCurrentPage((page) => Math.max(1, page - 1))}
                >
                  <i className="bi bi-chevron-left"></i>
                  Previous
                </button>

                <button
                  className="btn btn-sm btn-outline-secondary"
                  disabled={safePage === totalPages}
                  onClick={() => setCurrentPage((page) => Math.min(totalPages, page + 1))}
                >
                  Next
                  <i className="bi bi-chevron-right ms-1"></i>
                </button>
              </div>

            </div>
          )}

        </div>
      </div>

      {/* ADD / EDIT HOSPITAL MODAL */}
      {showForm && (
        <div
          className="position-fixed top-0 start-0 w-100 h-100 d-flex align-items-center justify-content-center p-3"
          style={{
            background: 'rgba(0,0,0,0.5)',
            zIndex: 1050,
            overflowY: 'auto',
          }}
        >
          <div
            className="bg-white rounded-4 shadow-lg w-100"
            style={{
              maxWidth: '750px',
              maxHeight: '90vh',
              overflowY: 'auto',
            }}
          >
            <div className="d-flex justify-content-between align-items-center p-4 border-bottom">
              <div>
                <h5 className="fw-bold mb-1">
                  {editingHospital
                    ? 'Edit Hospital'
                    : 'Register New Hospital'}
                </h5>
                <p className="text-muted small mb-0">
                  Enter the hospital's registration and contact information.
                </p>
              </div>

              <button
                className="btn-close"
                onClick={() => setShowForm(false)}
                disabled={saving}
              ></button>
            </div>

            <form onSubmit={handleSubmit}>
              <div className="p-4">
                {formError && (
                  <div className="alert alert-danger">
                    {formError}
                  </div>
                )}

                <div className="row g-3">
                  {[
                    ['name', 'Hospital Name', 'text'],
                    ['hospital_code', 'Hospital Code', 'text'],
                    ['registration_number', 'Registration Number', 'text'],
                    ['phone', 'Phone Number', 'tel'],
                    ['email', 'Email Address', 'email'],
                    ['city', 'City', 'text'],
                    ['state', 'State', 'text'],
                    ['pincode', 'Pincode', 'text'],
                  ].map(([name, label, type]) => (
                    <div className="col-md-6" key={name}>
                      <label className="form-label fw-semibold">
                        {label}
                      </label>
                      <input
                        type={type}
                        name={name}
                        className="form-control"
                        value={formData[name]}
                        onChange={handleChange}
                        required
                      />
                    </div>
                  ))}

                  <div className="col-12">
                    <label className="form-label fw-semibold">
                      Hospital Address
                    </label>
                    <textarea
                      name="address"
                      className="form-control"
                      rows="3"
                      value={formData.address}
                      onChange={handleChange}
                      required
                    ></textarea>
                  </div>

                  <div className="col-md-6">
                    <label className="form-label fw-semibold">
                      Established Date
                    </label>
                    <input
                      type="date"
                      name="established_date"
                      className="form-control"
                      value={formData.established_date}
                      onChange={handleChange}
                    />
                  </div>
                </div>
              </div>


{!editingHospital && (
  <>
    <div className="col-12 mt-4">
      <hr />
      <h6 className="fw-bold" style={{ color: '#123B5D' }}>
        Hospital Admin Account
      </h6>
      <p className="text-muted small">
        Create login credentials for this hospital's administrator.
      </p>
    </div>

    <div className="col-md-6">
      <label className="form-label fw-semibold">
        Admin Username
      </label>
      <input
        type="text"
        name="admin_username"
        className="form-control"
        value={formData.admin_username}
        onChange={handleChange}
        required
      />
    </div>

    <div className="col-md-6">
      <label className="form-label fw-semibold">
        Temporary Password
      </label>
      <input
        type="password"
        name="admin_password"
        className="form-control"
        value={formData.admin_password}
        onChange={handleChange}
        minLength={8}
        required
      />
    </div>

    <div className="col-md-6">
      <label className="form-label fw-semibold">
        Admin Phone Number
      </label>
      <input
        type="tel"
        name="admin_phone"
        className="form-control"
        value={formData.admin_phone}
        onChange={handleChange}
      />
    </div>
  </>
)}


              <div className="p-4 border-top d-flex justify-content-end gap-2">
                <button
                  type="button"
                  className="btn btn-light"
                  onClick={() => setShowForm(false)}
                  disabled={saving}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="btn text-white px-4"
                  style={{ backgroundColor: '#176B87' }}
                  disabled={saving}
                >
                  {saving ? (
                    <>
                      <span className="spinner-border spinner-border-sm me-2"></span>
                      Saving...
                    </>
                  ) : (
                    editingHospital
                      ? 'Save Changes'
                      : 'Register Hospital'
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* HOSPITAL DETAILS MODAL */}
      {selectedHospital && (
        <div
          className="position-fixed top-0 start-0 w-100 h-100 d-flex align-items-center justify-content-center p-3"
          style={{
            background: 'rgba(0,0,0,0.5)',
            zIndex: 1050,
            overflowY: 'auto',
          }}
        >
          <div
            className="bg-white rounded-4 shadow-lg w-100"
            style={{
              maxWidth: '650px',
              maxHeight: '90vh',
              overflowY: 'auto',
            }}
          >
            <div className="d-flex justify-content-between align-items-center p-4 border-bottom">
              <div>
                <small
                  className="fw-semibold"
                  style={{ color: '#176B87' }}
                >
                  LIFORA HEALTHCARE NETWORK
                </small>

                <h5 className="fw-bold mb-0 mt-1">
                  {selectedHospital.name}
                </h5>
              </div>

              <button
                className="btn-close"
                onClick={() => setSelectedHospital(null)}
              ></button>
            </div>

            <div className="p-4">
              <div className="row g-4">
                {[
                  ['Hospital ID', selectedHospital.id],
                  ['Hospital Code', selectedHospital.hospital_code],
                  ['Registration Number', selectedHospital.registration_number],
                  ['Address', selectedHospital.address],
                  ['City', selectedHospital.city],
                  ['State', selectedHospital.state],
                  ['Pincode', selectedHospital.pincode],
                  ['Phone', selectedHospital.phone],
                  ['Email', selectedHospital.email],
                  ['Established Date', formatDate(selectedHospital.established_date)],
                  ['Registered On', formatDate(selectedHospital.created_at)],
                ].map(([label, value]) => (
                  <div className="col-md-6" key={label}>
                    <small className="text-muted d-block">
                      {label}
                    </small>
                    <span className="fw-semibold">
                      {value || 'Not provided'}
                    </span>
                  </div>
                ))}

                <div className="col-md-6">
                  <small className="text-muted d-block">
                    Current Status
                  </small>

                  {selectedHospital.is_active ? (
                    <span className="badge bg-success-subtle text-success">
                      Active
                    </span>
                  ) : (
                    <span className="badge bg-danger-subtle text-danger">
                      Inactive
                    </span>
                  )}
                </div>
              </div>
            </div>

            <div className="p-4 border-top d-flex justify-content-end gap-2">
              <button
                className="btn btn-light"
                onClick={() => setSelectedHospital(null)}
              >
                Close
              </button>

              <button
                className="btn text-white"
                style={{ backgroundColor: '#176B87' }}
                onClick={() => handleEditHospital(selectedHospital)}
              >
                <i className="bi bi-pencil me-2"></i>
                Edit Hospital
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  )
}

export default HospitalManagement
