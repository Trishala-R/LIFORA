
import { useEffect, useMemo, useState } from 'react'
import { apiRequest } from '../../services/api'

const ROLE_LABELS = {
  SUPER_ADMIN: 'Super Admin',
  HOSPITAL_ADMIN: 'Hospital Admin',
  DOCTOR: 'Doctor',
  PATIENT: 'Patient',
  BLOOD_DONOR: 'Blood Donor',
}

const emptyForm = {
  first_name: '',
  last_name: '',
  email: '',
  phone: '',
  role: 'PATIENT',
  hospital_id: '',
}

function formatDate(value) {
  if (!value) return 'Not available'

  return new Date(value).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })
}

function getUserName(user) {
  return (
    user.full_name ||
    `${user.first_name || ''} ${user.last_name || ''}`.trim() ||
    user.username ||
    'Unnamed User'
  )
}

function UserManagement() {
  const [users, setUsers] = useState([])
  const [hospitals, setHospitals] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const [search, setSearch] = useState('')
  const [roleFilter, setRoleFilter] = useState('ALL')
  const [hospitalFilter, setHospitalFilter] = useState('ALL')
  const [statusFilter, setStatusFilter] = useState('ALL')
  const [currentPage, setCurrentPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)

  const [selectedUser, setSelectedUser] = useState(null)
  const [profileLoading, setProfileLoading] = useState(false)

  const [showEditForm, setShowEditForm] = useState(false)
  const [formData, setFormData] = useState(emptyForm)
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState('')
  const [updatingId, setUpdatingId] = useState(null)

  // LOAD USERS AND HOSPITALS
  const fetchData = async () => {
    try {
      setError('')

      const [userData, hospitalData] = await Promise.all([
        apiRequest('users/'),
        apiRequest('hospitals/'),
      ])

      const userList = Array.isArray(userData)
        ? userData
        : userData.results || []

      const hospitalList = Array.isArray(hospitalData)
        ? hospitalData
        : hospitalData.results || []

      setUsers(userList)
      setHospitals(hospitalList)
    } catch (err) {
      setError(err.message || 'Unable to load user information.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    let cancelled = false

    const load = async () => {
      try {
        const [userData, hospitalData] = await Promise.all([
          apiRequest('users/'),
          apiRequest('hospitals/'),
        ])

        if (cancelled) return

        setUsers(
          Array.isArray(userData) ? userData : userData.results || []
        )

        setHospitals(
          Array.isArray(hospitalData)
            ? hospitalData
            : hospitalData.results || []
        )
      } catch (err) {
        if (!cancelled) {
          setError(err.message || 'Unable to load user information.')
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    load()

    return () => {
      cancelled = true
    }
  }, [])

  // SUMMARY COUNTS
  const totalUsers = users.length
  const activeUsers = users.filter((user) => user.is_active).length
  const inactiveUsers = totalUsers - activeUsers

  const roleCounts = users.reduce((counts, user) => {
    const role = user.role || 'UNKNOWN'
    counts[role] = (counts[role] || 0) + 1
    return counts
  }, {})

  // FILTER USERS
  const filteredUsers = useMemo(() => {
    const searchText = search.trim().toLowerCase()

    return users.filter((user) => {
      const matchesSearch =
        String(user.id).includes(searchText) ||
        user.username?.toLowerCase().includes(searchText) ||
        user.full_name?.toLowerCase().includes(searchText) ||
        user.first_name?.toLowerCase().includes(searchText) ||
        user.last_name?.toLowerCase().includes(searchText) ||
        user.email?.toLowerCase().includes(searchText)

      const matchesRole =
        roleFilter === 'ALL' || user.role === roleFilter

      const matchesHospital =
        hospitalFilter === 'ALL' ||
        user.hospital === hospitalFilter

      const matchesStatus =
        statusFilter === 'ALL' ||
        (statusFilter === 'ACTIVE' && user.is_active) ||
        (statusFilter === 'INACTIVE' && !user.is_active)

      return (
        matchesSearch &&
        matchesRole &&
        matchesHospital &&
        matchesStatus
      )
    })
  }, [users, search, roleFilter, hospitalFilter, statusFilter])

  // PAGINATION
  const totalPages = Math.max(
    1,
    Math.ceil(filteredUsers.length / pageSize)
  )

  const safePage = Math.min(currentPage, totalPages)

  const paginatedUsers = filteredUsers.slice(
    (safePage - 1) * pageSize,
    safePage * pageSize
  )

  // RESET FILTERS
  const resetFilters = () => {
    setSearch('')
    setRoleFilter('ALL')
    setHospitalFilter('ALL')
    setStatusFilter('ALL')
    setCurrentPage(1)
  }

  // OPEN USER PROFILE
  const handleViewUser = async (user) => {
    setSelectedUser(user)
    setProfileLoading(true)
    setShowEditForm(false)

    try {
      const details = await apiRequest(`users/${user.id}/`)
      setSelectedUser(details)
    } catch (err) {
      setError(err.message || 'Unable to load user profile.')
    } finally {
      setProfileLoading(false)
    }
  }

  // OPEN EDIT FORM
  const handleEditUser = () => {
    if (!selectedUser) return

    setFormData({
      first_name: selectedUser.first_name || '',
      last_name: selectedUser.last_name || '',
      email: selectedUser.email || '',
      phone: selectedUser.phone || '',
      role: selectedUser.role || 'PATIENT',
      hospital_id: selectedUser.hospital_id || '',
    })

    setFormError('')
    setShowEditForm(true)
  }

  // FORM INPUT CHANGE
  const handleChange = (event) => {
    const { name, value } = event.target

    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }))
  }

  // SAVE USER DETAILS
  const handleSaveUser = async (event) => {
    event.preventDefault()

    if (!selectedUser) return

    try {
      setSaving(true)
      setFormError('')

      const payload = {
        ...formData,
        hospital_id: formData.hospital_id || null,
      }

      const updatedUser = await apiRequest(
        `users/${selectedUser.id}/`,
        {
          method: 'PATCH',
          body: JSON.stringify(payload),
        }
      )

      setSelectedUser(updatedUser)
      setUsers((previous) =>
        previous.map((user) =>
          user.id === updatedUser.id
            ? { ...user, ...updatedUser }
            : user
        )
      )

      setShowEditForm(false)
    } catch (err) {
      setFormError(err.message || 'Unable to update user.')
    } finally {
      setSaving(false)
    }
  }

  // ACTIVATE OR DEACTIVATE USER
  const handleToggleStatus = async (user) => {
    const action = user.is_active ? 'deactivate' : 'activate'

    const confirmed = window.confirm(
      `Are you sure you want to ${action} ${getUserName(user)}?`
    )

    if (!confirmed) return

    try {
      setUpdatingId(user.id)

      const updatedUser = await apiRequest(`users/${user.id}/`, {
        method: 'PATCH',
        body: JSON.stringify({
          is_active: !user.is_active,
        }),
      })

      setUsers((previous) =>
        previous.map((item) =>
          item.id === user.id
            ? { ...item, ...updatedUser }
            : item
        )
      )

      if (selectedUser?.id === user.id) {
        setSelectedUser(updatedUser)
      }
    } catch (err) {
      setError(err.message || 'Unable to update account status.')
    } finally {
      setUpdatingId(null)
    }
  }

  // PROFILE VIEW
  if (selectedUser) {
    return (
      <div className="container-fluid py-3">

        <button
          className="btn btn-light border mb-4"
          onClick={() => {
            setSelectedUser(null)
            setShowEditForm(false)
          }}
        >
          <i className="bi bi-arrow-left me-2"></i>
          Back to User Management
        </button>

        {profileLoading ? (
          <div className="text-center py-5">
            <div className="spinner-border text-primary"></div>
            <p className="text-muted mt-3">Loading user profile...</p>
          </div>
        ) : (
          <>
            <div className="d-flex justify-content-between align-items-center flex-wrap gap-3 mb-4">
              <div>
                <h3 className="fw-bold mb-1" style={{ color: '#123B5D' }}>
                  User Profile
                </h3>
                <p className="text-muted mb-0">
                  Complete account information and details.
                </p>
              </div>

              <button
                className="btn text-white px-4"
                style={{ backgroundColor: '#176B87' }}
                onClick={handleEditUser}
              >
                <i className="bi bi-pencil me-2"></i>
                Edit User
              </button>
            </div>

            <div className="card border-0 shadow-sm rounded-4 mb-4">
              <div className="card-body p-4">
                <div className="d-flex align-items-center gap-3 flex-wrap">
                  <div
                    className="rounded-circle d-flex align-items-center justify-content-center"
                    style={{
                      width: 65,
                      height: 65,
                      background: '#EAF5F5',
                      color: '#176B87',
                      fontSize: 25,
                      fontWeight: 700,
                    }}
                  >
                    {getUserName(selectedUser).charAt(0).toUpperCase()}
                  </div>

                  <div className="flex-grow-1">
                    <h4 className="fw-bold mb-1" style={{ color: '#123B5D' }}>
                      {getUserName(selectedUser)}
                    </h4>
                    <p className="text-muted mb-1">
                      {selectedUser.email || selectedUser.username}
                    </p>
                    <span className="badge bg-light text-dark border">
                      {ROLE_LABELS[selectedUser.role] || 'Unknown Role'}
                    </span>
                  </div>

                  <span
                    className={`badge rounded-pill ${
                      selectedUser.is_active
                        ? 'bg-success-subtle text-success'
                        : 'bg-danger-subtle text-danger'
                    }`}
                  >
                    {selectedUser.is_active ? 'Active Account' : 'Inactive Account'}
                  </span>
                </div>
              </div>
            </div>

            <div className="card border-0 shadow-sm rounded-4 mb-4">
              <div className="card-body p-4">
                <h5 className="fw-bold mb-4" style={{ color: '#123B5D' }}>
                  Personal Information
                </h5>

                <div className="row g-4">
                  {[
                    ['User ID', selectedUser.id],
                    ['Username', selectedUser.username],
                    ['First Name', selectedUser.first_name],
                    ['Last Name', selectedUser.last_name],
                    ['Email Address', selectedUser.email],
                    ['Phone Number', selectedUser.phone],
                    ['Role', ROLE_LABELS[selectedUser.role]],
                    ['Registration Date', formatDate(selectedUser.created_at)],
                    ['Account Created', formatDate(selectedUser.date_joined)],
                  ].map(([label, value]) => (
                    <div className="col-md-6 col-lg-4" key={label}>
                      <small className="text-muted d-block mb-1">
                        {label}
                      </small>
                      <span className="fw-semibold">
                        {value || 'Not provided'}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {(selectedUser.role === 'DOCTOR' ||
              selectedUser.role === 'HOSPITAL_ADMIN') && (
              <div className="card border-0 shadow-sm rounded-4 mb-4">
                <div className="card-body p-4">
                  <h5 className="fw-bold mb-3" style={{ color: '#123B5D' }}>
                    Hospital Association
                  </h5>

                  <div className="d-flex align-items-center gap-3">
                    <div
                      className="rounded-3 p-3"
                      style={{ background: '#EAF5F5', color: '#176B87' }}
                    >
                      <i className="bi bi-hospital fs-3"></i>
                    </div>
                    <div>
                      <div className="fw-semibold">
                        {selectedUser.hospital || 'No hospital assigned'}
                      </div>
                      <small className="text-muted">
                        Associated hospital
                      </small>
                    </div>
                  </div>
                </div>
              </div>
            )}

            <div className="card border-0 shadow-sm rounded-4 mb-4">
              <div className="card-body p-4">
                <h5 className="fw-bold mb-2" style={{ color: '#123B5D' }}>
                  Account Activity
                </h5>
                <p className="text-muted mb-0">
                  Activity history is not available yet. Lifora needs an
                  activity log system to record user logins and account changes.
                </p>
              </div>
            </div>

            <div className="d-flex justify-content-end">
              <button
                className={`btn ${
                  selectedUser.is_active
                    ? 'btn-outline-danger'
                    : 'btn-outline-success'
                }`}
                disabled={updatingId === selectedUser.id}
                onClick={() => handleToggleStatus(selectedUser)}
              >
                {selectedUser.is_active
                  ? 'Deactivate Account'
                  : 'Activate Account'}
              </button>
            </div>
          </>
        )}

        {showEditForm && (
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
              style={{ maxWidth: 650, maxHeight: '90vh', overflowY: 'auto' }}
            >
              <div className="p-4 border-bottom d-flex justify-content-between">
                <div>
                  <h5 className="fw-bold mb-1">Edit User</h5>
                  <p className="text-muted small mb-0">
                    Update user account information.
                  </p>
                </div>
                <button
                  className="btn-close"
                  onClick={() => setShowEditForm(false)}
                  disabled={saving}
                ></button>
              </div>

              <form onSubmit={handleSaveUser}>
                <div className="p-4">
                  {formError && (
                    <div className="alert alert-danger">{formError}</div>
                  )}

                  <div className="row g-3">
                    {[
                      ['first_name', 'First Name'],
                      ['last_name', 'Last Name'],
                      ['email', 'Email Address'],
                      ['phone', 'Phone Number'],
                    ].map(([name, label]) => (
                      <div className="col-md-6" key={name}>
                        <label className="form-label fw-semibold">
                          {label}
                        </label>
                        <input
                          className="form-control"
                          name={name}
                          value={formData[name]}
                          onChange={handleChange}
                        />
                      </div>
                    ))}

                    <div className="col-md-6">
                      <label className="form-label fw-semibold">Role</label>
                      <select
                        className="form-select"
                        name="role"
                        value={formData.role}
                        onChange={handleChange}
                      >
                        {Object.entries(ROLE_LABELS).map(([value, label]) => (
                          <option key={value} value={value}>
                            {label}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="col-md-6">
                      <label className="form-label fw-semibold">
                        Hospital
                      </label>
                      <select
                        className="form-select"
                        name="hospital_id"
                        value={formData.hospital_id}
                        onChange={handleChange}
                      >
                        <option value="">No hospital assigned</option>
                        {hospitals.map((hospital) => (
                          <option key={hospital.id} value={hospital.id}>
                            {hospital.name}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="alert alert-info small mt-3 mb-0">
                    Changing a user's role or hospital changes their platform
                    access. Make sure the assignment is correct.
                  </div>
                </div>

                <div className="p-4 border-top d-flex justify-content-end gap-2">
                  <button
                    type="button"
                    className="btn btn-light"
                    onClick={() => setShowEditForm(false)}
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
                    {saving ? 'Saving...' : 'Save Changes'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    )
  }

  // MAIN USER MANAGEMENT PAGE
  return (
    <div className="container-fluid py-3">

      <div className="d-flex justify-content-between align-items-center flex-wrap gap-3 mb-4">
        <div>
          <h3 className="fw-bold mb-1" style={{ color: '#123B5D' }}>
            User Management
          </h3>
          <p className="text-muted mb-0">
            Manage accounts across the entire Lifora healthcare network.
          </p>
        </div>
        <button
          className="btn btn-outline-secondary"
          onClick={fetchData}
          disabled={loading}
        >
          <i className="bi bi-arrow-clockwise me-2"></i>
          Refresh
        </button>
      </div>

      {/* SUMMARY CARDS */}
      <div className="row g-3 mb-4">
        {[
          {
            label: 'Total Users',
            value: totalUsers,
            icon: 'bi-people',
            color: '#176B87',
            background: '#EAF5F5',
          },
          {
            label: 'Active Users',
            value: activeUsers,
            icon: 'bi-person-check',
            color: '#198754',
            background: '#E8F5EE',
          },
          {
            label: 'Inactive Users',
            value: inactiveUsers,
            icon: 'bi-person-x',
            color: '#DC3545',
            background: '#FCEBEC',
          },
          {
            label: 'User Roles',
            value: Object.keys(roleCounts).length,
            icon: 'bi-shield-check',
            color: '#6F42C1',
            background: '#F0EBFA',
          },
        ].map((item) => (
          <div className="col-6 col-xl-3" key={item.label}>
            <div className="card border-0 shadow-sm rounded-4 h-100">
              <div className="card-body p-3 p-lg-4">
                <div className="d-flex justify-content-between align-items-center">
                  <div>
                    <p className="text-muted mb-2 small">{item.label}</p>
                    <h3 className="fw-bold mb-0">{item.value}</h3>
                  </div>
                  <div
                    className="rounded-3 p-3"
                    style={{
                      background: item.background,
                      color: item.color,
                    }}
                  >
                    <i className={`bi ${item.icon} fs-4`}></i>
                  </div>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* ROLE OVERVIEW */}
      <div className="card border-0 shadow-sm rounded-4 mb-4">
        <div className="card-body p-3 p-lg-4">
          <h6 className="fw-bold mb-3" style={{ color: '#123B5D' }}>
            User Distribution
          </h6>

          <div className="d-flex flex-wrap gap-2">
            {Object.entries(ROLE_LABELS).map(([role, label]) => (
              <button
                key={role}
                className={`btn btn-sm ${
                  roleFilter === role
                    ? 'text-white'
                    : 'btn-light border'
                }`}
                style={
                  roleFilter === role
                    ? { backgroundColor: '#176B87' }
                    : {}
                }
                onClick={() => {
                  setRoleFilter(roleFilter === role ? 'ALL' : role)
                  setCurrentPage(1)
                }}
              >
                {label}
                <span className="ms-2 fw-bold">
                  {roleCounts[role] || 0}
                </span>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* SEARCH AND FILTERS */}
      <div className="card border-0 shadow-sm rounded-4 mb-4">
        <div className="card-body p-3">
          <div className="row g-3">
            <div className="col-lg-5">
              <div className="input-group">
                <span className="input-group-text bg-white">
                  <i className="bi bi-search"></i>
                </span>
                <input
                  className="form-control"
                  placeholder="Search by name, email or user ID..."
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
                value={roleFilter}
                onChange={(event) => {
                  setRoleFilter(event.target.value)
                  setCurrentPage(1)
                }}
              >
                <option value="ALL">All Roles</option>
                {Object.entries(ROLE_LABELS).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </div>

            <div className="col-lg-3 col-md-4">
              <select
                className="form-select"
                value={hospitalFilter}
                onChange={(event) => {
                  setHospitalFilter(event.target.value)
                  setCurrentPage(1)
                }}
              >
                <option value="ALL">All Hospitals</option>
                {hospitals.map((hospital) => (
                  <option key={hospital.id} value={hospital.name}>
                    {hospital.name}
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
          </div>

          <div className="d-flex justify-content-between align-items-center flex-wrap gap-2 mt-3">
            <small className="text-muted">
              Showing {filteredUsers.length} matching user(s)
            </small>
            <button
              className="btn btn-sm btn-outline-secondary"
              onClick={resetFilters}
            >
              <i className="bi bi-arrow-counterclockwise me-1"></i>
              Reset Filters
            </button>
          </div>
        </div>
      </div>

      {error && (
        <div className="alert alert-danger d-flex justify-content-between align-items-center">
          <span>{error}</span>
          <button
            className="btn btn-sm btn-outline-danger"
            onClick={fetchData}
          >
            Retry
          </button>
        </div>
      )}

      {/* USER TABLE */}
      <div className="card border-0 shadow-sm rounded-4">
        <div className="card-body p-0">
          <div className="p-4 border-bottom">
            <h5 className="fw-bold mb-1">Registered Users</h5>
            <p className="text-muted small mb-0">
              Select a user to view their complete profile.
            </p>
          </div>

          {loading ? (
            <div className="text-center py-5">
              <div className="spinner-border" style={{ color: '#176B87' }}></div>
              <p className="text-muted mt-3">Loading users...</p>
            </div>
          ) : filteredUsers.length === 0 ? (
            <div className="text-center py-5">
              <i className="bi bi-people fs-1 text-muted"></i>
              <h6 className="fw-bold mt-3">No users found</h6>
              <p className="text-muted mb-0">
                Try changing your search or filters.
              </p>
            </div>
          ) : (
            <div className="table-responsive">
              <table className="table align-middle mb-0">
                <thead className="table-light">
                  <tr>
                    <th className="px-4 py-3">User</th>
                    <th>Role</th>
                    <th>Hospital</th>
                    <th>Registered On</th>
                    <th>Status</th>
                    <th className="text-end px-4">View</th>
                  </tr>
                </thead>

                <tbody>
                  {paginatedUsers.map((user) => (
                    <tr key={user.id}>
                      <td className="px-4">
                        <div className="d-flex align-items-center gap-2">
                          <div
                            className="rounded-circle d-flex align-items-center justify-content-center flex-shrink-0"
                            style={{
                              width: 38,
                              height: 38,
                              background: '#EAF5F5',
                              color: '#176B87',
                              fontWeight: 700,
                            }}
                          >
                            {getUserName(user).charAt(0).toUpperCase()}
                          </div>
                          <div>
                            <div className="fw-semibold">
                              {getUserName(user)}
                            </div>
                            <small className="text-muted">
                              {user.email || user.username}
                            </small>
                            <small className="text-muted d-block">
                              ID: {user.id}
                            </small>
                          </div>
                        </div>
                      </td>

                      <td>
                        <span className="badge bg-light text-dark border">
                          {ROLE_LABELS[user.role] || 'Unknown'}
                        </span>
                      </td>

                      <td>
                        {user.hospital || (
                          <span className="text-muted">—</span>
                        )}
                      </td>

                      <td>
                        <small>{formatDate(user.created_at)}</small>
                      </td>

                      <td>
                        {user.is_active ? (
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
                        <button
                          className="btn btn-sm btn-outline-primary"
                          title="View profile"
                          onClick={() => handleViewUser(user)}
                        >
                          <i className="bi bi-arrow-up-right"></i>
                          <span className="ms-1 d-none d-lg-inline">
                            View
                          </span>
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* PAGINATION */}
          {!loading && filteredUsers.length > 0 && (
            <div className="d-flex justify-content-between align-items-center flex-wrap gap-3 p-3 border-top">
              <div className="d-flex align-items-center gap-2">
                <small className="text-muted">Rows per page:</small>
                <select
                  className="form-select form-select-sm"
                  style={{ width: 75 }}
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
                  onClick={() =>
                    setCurrentPage((page) => Math.max(1, page - 1))
                  }
                >
                  Previous
                </button>
                <button
                  className="btn btn-sm btn-outline-secondary"
                  disabled={safePage === totalPages}
                  onClick={() =>
                    setCurrentPage((page) => Math.min(totalPages, page + 1))
                  }
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export default UserManagement
