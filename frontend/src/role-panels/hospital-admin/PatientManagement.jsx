
import { useCallback, useEffect, useMemo, useState } from 'react'
import { getPatients } from '../../services/api'
import './PatientManagement.css'

const PatientManagement = () => {
  const [patients, setPatients] = useState([])
  const [search, setSearch] = useState('')
  const [selectedPatient, setSelectedPatient] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const loadPatients = useCallback(async () => {
    try {
      setError('')

      const data = await getPatients()

      setPatients(
        Array.isArray(data)
          ? data
          : data.results || []
      )
    } catch (err) {
      setError(err.message || 'Unable to load patients.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    const timer = setTimeout(() => {
      loadPatients()
    }, 0)

    return () => clearTimeout(timer)
  }, [loadPatients])

  const filteredPatients = useMemo(() => {
    const term = search.toLowerCase().trim()

    return patients.filter((patient) => {
      const name = `${patient.first_name || ''} ${patient.last_name || ''}`

      return (
        name.toLowerCase().includes(term) ||
        (patient.username || '').toLowerCase().includes(term) ||
        (patient.email || '').toLowerCase().includes(term) ||
        (patient.phone || '').toLowerCase().includes(term)
      )
    })
  }, [patients, search])

  const formatDate = (date) => {
    if (!date) return 'Not provided'

    return new Date(`${date}T00:00:00`).toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    })
  }

  if (loading) {
    return (
      <div className="patient-management">
        <p className="text-center py-5">Loading patients...</p>
      </div>
    )
  }

  return (
    <div className="patient-management">
      <div className="patient-management-header">
        <div>
          <h2>Patient Management</h2>
          <p>View and manage patient information for your hospital.</p>
        </div>

        <div className="patient-count">
          <span>{patients.length}</span>
          <small>Total Patients</small>
        </div>
      </div>

      {error && (
        <div className="alert alert-danger">
          {error}
          <button
            className="btn btn-sm btn-outline-danger ms-3"
            onClick={loadPatients}
          >
            Retry
          </button>
        </div>
      )}

      <div className="patient-search-box">
        <i className="bi bi-search"></i>
        <input
          type="text"
          className="form-control"
          placeholder="Search by patient name, username, email or phone..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      <div className="patient-table-card">
        <div className="table-responsive">
          <table className="table align-middle">
            <thead>
              <tr>
                <th>Patient</th>
                <th>Username</th>
                <th>Email</th>
                <th>Phone</th>
                <th>Blood Group</th>
                <th>Action</th>
              </tr>
            </thead>

            <tbody>
              {filteredPatients.map((patient) => (
                <tr key={patient.id}>
                  <td>
                    <strong>
                      {`${patient.first_name || ''} ${patient.last_name || ''}`.trim() || patient.username || 'Patient'}
                    </strong>
                  </td>

                  <td>{patient.username || '—'}</td>
                  <td>{patient.email || '—'}</td>
                  <td>{patient.phone || '—'}</td>
                  <td>
                    <span className="patient-blood-group">
                      {patient.blood_group || '—'}
                    </span>
                  </td>

                  <td>
                    <button
                      className="btn btn-sm btn-outline-primary"
                      onClick={() => setSelectedPatient(patient)}
                    >
                      <i className="bi bi-eye me-1"></i>
                      View Details
                    </button>
                  </td>
                </tr>
              ))}

              {filteredPatients.length === 0 && (
                <tr>
                  <td colSpan="6" className="text-center py-4">
                    {search
                      ? 'No patients match your search.'
                      : 'No patients found for your hospital.'}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {selectedPatient && (
        <div className="patient-details-overlay">
          <div className="patient-details-card">
            <div className="patient-details-header">
              <div>
                <h4>Patient Details</h4>
                <p>Patient ID: {selectedPatient.id}</p>
              </div>

              <button
                className="btn-close"
                onClick={() => setSelectedPatient(null)}
                aria-label="Close"
              ></button>
            </div>

            <div className="patient-details-grid">
              <div>
                <small>First Name</small>
                <strong>{selectedPatient.first_name || '—'}</strong>
              </div>

              <div>
                <small>Last Name</small>
                <strong>{selectedPatient.last_name || '—'}</strong>
              </div>

              <div>
                <small>Username</small>
                <strong>{selectedPatient.username || '—'}</strong>
              </div>

              <div>
                <small>Email</small>
                <strong>{selectedPatient.email || '—'}</strong>
              </div>

              <div>
                <small>Phone</small>
                <strong>{selectedPatient.phone || '—'}</strong>
              </div>

              <div>
                <small>Date of Birth</small>
                <strong>{formatDate(selectedPatient.date_of_birth)}</strong>
              </div>

              <div>
                <small>Gender</small>
                <strong>{selectedPatient.gender || '—'}</strong>
              </div>

              <div>
                <small>Blood Group</small>
                <strong>{selectedPatient.blood_group || '—'}</strong>
              </div>

              <div>
                <small>Address</small>
                <strong>{selectedPatient.address || '—'}</strong>
              </div>

              <div>
                <small>City</small>
                <strong>{selectedPatient.city || '—'}</strong>
              </div>

              <div>
                <small>State</small>
                <strong>{selectedPatient.state || '—'}</strong>
              </div>

              <div>
                <small>Pincode</small>
                <strong>{selectedPatient.pincode || '—'}</strong>
              </div>

              <div>
                <small>Emergency Contact Name</small>
                <strong>{selectedPatient.emergency_contact_name || '—'}</strong>
              </div>

              <div>
                <small>Emergency Contact Phone</small>
                <strong>{selectedPatient.emergency_contact_phone || '—'}</strong>
              </div>
            </div>

            <div className="text-end mt-4">
              <button
                className="btn btn-secondary"
                onClick={() => setSelectedPatient(null)}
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

export default PatientManagement
