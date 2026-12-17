
import { useEffect, useState } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/useAuth'


import {
  getHospitals,
  getEmergencyCases,
  createEmergencyCase,
  getAmbulanceRequests,
  createAmbulanceRequest,
} from '../services/api'

function getList(data) {
  return Array.isArray(data) ? data : data?.results || []
}

function formatDateTime(value) {
  if (!value) return 'Not available'

  return new Date(value).toLocaleString('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short',
  })
}

function EmergencySupport() {
  const { user } = useAuth()
  const navigate = useNavigate()

  const [hospitals, setHospitals] = useState([])
  const [emergencyCases, setEmergencyCases] = useState([])
  const [ambulanceRequests, setAmbulanceRequests] = useState([])

  const [loading, setLoading] = useState(true)
  const [pageError, setPageError] = useState('')
  const [successMessage, setSuccessMessage] = useState('')

  const [caseSubmitting, setCaseSubmitting] = useState(false)
  const [ambulanceSubmitting, setAmbulanceSubmitting] = useState(false)

  const [caseError, setCaseError] = useState('')
  const [ambulanceError, setAmbulanceError] = useState('')

  const [caseForm, setCaseForm] = useState({
    hospital: '',
    case_type: 'ACCIDENT',
    severity: 'HIGH',
    description: '',
  })

 const [ambulanceForm, setAmbulanceForm] = useState(() => ({
  requester_name: user?.username || '',
  requester_phone: '',
  emergency_type: 'ACCIDENT',
  location: '',
  description: '',
  hospital: '',
}))
  useEffect(() => {
    if (user?.role !== 'PATIENT') return

    let active = true

    const loadEmergencyData = async () => {

      try {
        const results = await Promise.allSettled([
          getHospitals(),
          getEmergencyCases(),
          getAmbulanceRequests(),
        ])

        if (!active) return

        const [hospitalResult, caseResult, ambulanceResult] = results

        if (hospitalResult.status === 'fulfilled') {
          const hospitalList = getList(hospitalResult.value)
          setHospitals(hospitalList.filter(h => h.is_active !== false))
        } else {
          setPageError(
            'Unable to load hospitals. Please refresh the page and try again.'
          )
        }

        if (caseResult.status === 'fulfilled') {
          setEmergencyCases(getList(caseResult.value))
        } else {
          setPageError(previous =>
            previous || 'Unable to load your emergency cases.'
          )
        }

        if (ambulanceResult.status === 'fulfilled') {
          setAmbulanceRequests(getList(ambulanceResult.value))
        } else {
          setPageError(previous =>
            previous || 'Unable to load your ambulance requests.'
          )
        }
      } finally {
        if (active) setLoading(false)
      }
    }

    loadEmergencyData()

    return () => {
      active = false
    }
  }, [user])


  if (!user) {
    return <Navigate to="/login" replace />
  }

  if (user.role !== 'PATIENT') {
    return <Navigate to="/dashboard" replace />
  }

  const handleCaseChange = (event) => {
    const { name, value } = event.target

    setCaseForm(previous => ({
      ...previous,
      [name]: value,
    }))
  }

  const handleAmbulanceChange = (event) => {
    const { name, value } = event.target

    setAmbulanceForm(previous => ({
      ...previous,
      [name]: value,
    }))
  }

  const handleEmergencySubmit = async (event) => {
    event.preventDefault()

    setCaseError('')
    setSuccessMessage('')

    if (!caseForm.hospital) {
      setCaseError('Please select a hospital.')
      return
    }

    try {
      setCaseSubmitting(true)

      const createdCase = await createEmergencyCase({
        ...caseForm,
        hospital: Number(caseForm.hospital),
      })

      setEmergencyCases(previous => [createdCase, ...previous])

      setCaseForm({
        hospital: '',
        case_type: 'ACCIDENT',
        severity: 'HIGH',
        description: '',
      })

      setSuccessMessage('Your emergency case has been reported successfully.')
    } catch (error) {
      setCaseError(error.message)
    } finally {
      setCaseSubmitting(false)
    }
  }

  const handleAmbulanceSubmit = async (event) => {
    event.preventDefault()

    setAmbulanceError('')
    setSuccessMessage('')

    if (!ambulanceForm.hospital) {
      setAmbulanceError('Please select a hospital.')
      return
    }

    try {
      setAmbulanceSubmitting(true)

      const createdRequest = await createAmbulanceRequest({
        ...ambulanceForm,
        hospital: Number(ambulanceForm.hospital),
      })

      setAmbulanceRequests(previous => [
        createdRequest,
        ...previous,
      ])

      setAmbulanceForm({
        requester_name: user.username || '',
        requester_phone: '',
        emergency_type: 'ACCIDENT',
        location: '',
        description: '',
        hospital: '',
      })

      setSuccessMessage(
        'Your ambulance request has been submitted successfully.'
      )
    } catch (error) {
      setAmbulanceError(error.message)
    } finally {
      setAmbulanceSubmitting(false)
    }
  }

  const getHospitalName = (hospitalId) => {
    return hospitals.find(
      hospital => hospital.id === hospitalId
    )?.name || `Hospital ID: ${hospitalId || 'Not available'}`
  }

  const getStatusClass = (status) => {
    const classes = {
      PENDING: 'bg-warning text-dark',
      REPORTED: 'bg-warning text-dark',
      ACCEPTED: 'bg-info text-dark',
      ASSIGNED: 'bg-info text-dark',
      DISPATCHED: 'bg-primary',
      RESPONDING: 'bg-primary',
      TREATMENT: 'bg-primary',
      STABILIZED: 'bg-success',
      COMPLETED: 'bg-success',
      RESOLVED: 'bg-success',
      CLOSED: 'bg-secondary',
      TRANSFERRED: 'bg-secondary',
      CANCELLED: 'bg-secondary',
    }


    return classes[status] || 'bg-secondary'
  }

const getStatusLabel = (status) => {
  const labels = {
    PENDING: 'Waiting for hospital',
    ACCEPTED: 'Ambulance assigned',
    DISPATCHED: 'Ambulance dispatched',
    COMPLETED: 'Request completed',
    CANCELLED: 'Request cancelled',
  }

  return labels[status] || status
}


  return (
    <div className="min-vh-100" style={{ background: '#F7F9FC' }}>

      {/* HEADER */}
      <header
        className="bg-white border-bottom py-3"
        style={{ borderColor: '#EAF5F5' }}
      >
        <div className="container d-flex justify-content-between align-items-center">
          <div>
            <h4 className="mb-0 fw-bold" style={{ color: '#123B5D' }}>
              <i className="bi bi-heart-pulse-fill me-2"></i>
              LIFORA
            </h4>
            <small className="text-muted">
              One Platform. Multiple Hospitals. Connected Healthcare.
            </small>
          </div>

          <button
            className="btn btn-outline-primary"
            onClick={() => navigate('/dashboard')}
          >
            <i className="bi bi-arrow-left me-2"></i>
            Dashboard
          </button>
        </div>
      </header>

      <main className="container py-4 py-md-5">

        {/* PAGE INTRO */}
        <div className="mb-4">
          <span
            className="badge rounded-pill mb-2"
            style={{ background: '#EAF5F5', color: '#176B87' }}
          >
            PATIENT SERVICES
          </span>

          <h2 className="fw-bold" style={{ color: '#123B5D' }}>
            Emergency Support
          </h2>

          <p className="text-muted mb-0">
            Report an emergency, request ambulance assistance and view
            your submitted request statuses.
          </p>
        </div>

        <div className="alert alert-danger rounded-4">
          <i className="bi bi-exclamation-triangle-fill me-2"></i>
          <strong>Important:</strong> If someone is in immediate danger,
          contact local emergency services directly. Submitting a request
          here does not guarantee immediate ambulance dispatch.
        </div>

        {successMessage && (
          <div className="alert alert-success rounded-4">
            <i className="bi bi-check-circle-fill me-2"></i>
            {successMessage}
          </div>
        )}

        {pageError && (
          <div className="alert alert-warning rounded-4">
            <i className="bi bi-exclamation-circle me-2"></i>
            {pageError}
          </div>
        )}

        {/* REPORT EMERGENCY */}
        <section className="card border-0 shadow-sm rounded-4 mb-4">
          <div className="card-body p-4 p-md-5">

            <div className="d-flex align-items-center mb-4">
              <div
                className="rounded-3 p-3 me-3"
                style={{ background: '#FCE8E8', color: '#C0392B' }}
              >
                <i className="bi bi-clipboard2-pulse fs-3"></i>
              </div>

              <div>
                <h4 className="fw-bold mb-1" style={{ color: '#123B5D' }}>
                  Report an Emergency
                </h4>
                <p className="text-muted mb-0">
                  Submit an emergency case to a hospital.
                </p>
              </div>
            </div>

            {caseError && (
              <div className="alert alert-danger">{caseError}</div>
            )}

            <form onSubmit={handleEmergencySubmit}>
              <div className="row g-3">

                <div className="col-md-6">
                  <label className="form-label fw-semibold">
                    Select Hospital *
                  </label>

                  <select
                    className="form-select"
                    name="hospital"
                    value={caseForm.hospital}
                    onChange={handleCaseChange}
                    required
                  >
                    <option value="">Choose a hospital</option>
                    {hospitals.map(hospital => (
                      <option key={hospital.id} value={hospital.id}>
                        {hospital.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="col-md-6">
                  <label className="form-label fw-semibold">
                    Emergency Type *
                  </label>

                  <select
                    className="form-select"
                    name="case_type"
                    value={caseForm.case_type}
                    onChange={handleCaseChange}
                    required
                  >
                    <option value="ACCIDENT">Accident</option>
                    <option value="HEAD_INJURY">Head Injury</option>
                    <option value="SPINE_INJURY">Spine Injury</option>
                    <option value="CARDIAC">Cardiac</option>
                    <option value="BREATHING">Breathing Difficulty</option>
                    <option value="OTHER">Other</option>
                  </select>
                </div>

                <div className="col-md-6">
                  <label className="form-label fw-semibold">
                    Severity *
                  </label>

                  <select
                    className="form-select"
                    name="severity"
                    value={caseForm.severity}
                    onChange={handleCaseChange}
                    required
                  >
                    <option value="CRITICAL">Critical</option>
                    <option value="HIGH">High</option>
                    <option value="MEDIUM">Medium</option>
                    <option value="LOW">Low</option>
                  </select>
                </div>

                <div className="col-12">
                  <label className="form-label fw-semibold">
                    Emergency Description *
                  </label>

                  <textarea
                    className="form-control"
                    rows="4"
                    name="description"
                    value={caseForm.description}
                    onChange={handleCaseChange}
                    placeholder="Describe the emergency and relevant details..."
                    required
                  ></textarea>
                </div>

                <div className="col-12">
                  <button
                    type="submit"
                    className="btn btn-danger px-4"
                    disabled={caseSubmitting || hospitals.length === 0}
                  >
                    {caseSubmitting ? (
                      <>
                        <span className="spinner-border spinner-border-sm me-2"></span>
                        Submitting...
                      </>
                    ) : (
                      <>
                        <i className="bi bi-send me-2"></i>
                        Report Emergency
                      </>
                    )}
                  </button>
                </div>

              </div>
            </form>
          </div>
        </section>

        {/* AMBULANCE REQUEST */}
        <section className="card border-0 shadow-sm rounded-4 mb-4">
          <div className="card-body p-4 p-md-5">

            <div className="d-flex align-items-center mb-4">
              <div
                className="rounded-3 p-3 me-3"
                style={{ background: '#EAF5F5', color: '#176B87' }}
              >
                <i className="bi bi-truck-front fs-3"></i>
              </div>

              <div>
                <h4 className="fw-bold mb-1" style={{ color: '#123B5D' }}>
                  Request an Ambulance
                </h4>
                <p className="text-muted mb-0">
                  Provide your contact details and emergency location.
                </p>
              </div>
            </div>

            {ambulanceError && (
              <div className="alert alert-danger">{ambulanceError}</div>
            )}

            <form onSubmit={handleAmbulanceSubmit}>
              <div className="row g-3">

                <div className="col-md-6">
                  <label className="form-label fw-semibold">
                    Requester Name *
                  </label>

                  <input
                    className="form-control"
                    name="requester_name"
                    value={ambulanceForm.requester_name}
                    onChange={handleAmbulanceChange}
                    required
                  />
                </div>

                <div className="col-md-6">
                  <label className="form-label fw-semibold">
                    Contact Number *
                  </label>

                  <input
                    className="form-control"
                    type="tel"
                    name="requester_phone"
                    value={ambulanceForm.requester_phone}
                    onChange={handleAmbulanceChange}
                    placeholder="Enter contact number"
                    pattern="[0-9 +()-]{10,20}"
                    required
                  />
                </div>

                <div className="col-md-6">
                  <label className="form-label fw-semibold">
                    Emergency Type *
                  </label>

                  <select
                    className="form-select"
                    name="emergency_type"
                    value={ambulanceForm.emergency_type}
                    onChange={handleAmbulanceChange}
                    required
                  >
                    <option value="ACCIDENT">Accident</option>
                    <option value="CARDIAC">Cardiac</option>
                    <option value="BREATHING">Breathing Difficulty</option>
                    <option value="INJURY">Injury</option>
                    <option value="OTHER">Other</option>
                  </select>
                </div>

                <div className="col-md-6">
                  <label className="form-label fw-semibold">
                    Hospital *
                  </label>

                  <select
                    className="form-select"
                    name="hospital"
                    value={ambulanceForm.hospital}
                    onChange={handleAmbulanceChange}
                    required
                  >
                    <option value="">Choose a hospital</option>
                    {hospitals.map(hospital => (
                      <option key={hospital.id} value={hospital.id}>
                        {hospital.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="col-12">
                  <label className="form-label fw-semibold">
                    Emergency Location *
                  </label>

                  <input
                    className="form-control"
                    name="location"
                    value={ambulanceForm.location}
                    onChange={handleAmbulanceChange}
                    placeholder="Enter the location where assistance is needed"
                    required
                  />
                </div>

                <div className="col-12">
                  <label className="form-label fw-semibold">
                    Additional Details
                  </label>

                  <textarea
                    className="form-control"
                    rows="3"
                    name="description"
                    value={ambulanceForm.description}
                    onChange={handleAmbulanceChange}
                    placeholder="Provide additional emergency information..."
                  ></textarea>
                </div>

                <div className="col-12">
                  <button
                    type="submit"
                    className="btn text-white px-4"
                    style={{ background: '#176B87' }}
                    disabled={ambulanceSubmitting || hospitals.length === 0}
                  >
                    {ambulanceSubmitting ? (
                      <>
                        <span className="spinner-border spinner-border-sm me-2"></span>
                        Submitting...
                      </>
                    ) : (
                      <>
                        <i className="bi bi-truck-front me-2"></i>
                        Submit Ambulance Request
                      </>
                    )}
                  </button>
                </div>

              </div>
            </form>
          </div>
        </section>

        {/* EMERGENCY CASE HISTORY */}
        <section className="card border-0 shadow-sm rounded-4 mb-4">
          <div className="card-body p-4 p-md-5">

            <h4 className="fw-bold mb-1" style={{ color: '#123B5D' }}>
              <i className="bi bi-clipboard2-check me-2"></i>
              My Emergency Cases
            </h4>

            <p className="text-muted mb-4">
              View the emergency cases you have reported.
            </p>

            {loading ? (
              <p className="text-muted">
                <span className="spinner-border spinner-border-sm me-2"></span>
                Loading emergency cases...
              </p>
            ) : emergencyCases.length === 0 ? (
              <p className="text-muted mb-0">
                No emergency cases have been reported yet.
              </p>
            ) : (
              <div className="row g-3">
                {emergencyCases.map(item => (
                  <div className="col-12 col-lg-6" key={item.id}>
                    <div className="border rounded-4 p-3 h-100">
                      <div className="d-flex justify-content-between gap-2 mb-3">
                        <strong style={{ color: '#176B87' }}>
                          Case #{item.id}
                        </strong>

                        <span className={`badge ${getStatusClass(item.status)}`}>
                          {getStatusLabel(item.status)}
                        </span>
                      </div>

                      <p className="mb-2">
                        <strong>Type:</strong> {item.case_type}
                      </p>

                      <p className="mb-2">
                        <strong>Severity:</strong> {item.severity}
                      </p>

                      <p className="mb-2">
                        <strong>Hospital:</strong> {getHospitalName(item.hospital)}
                      </p>

                      <p className="mb-2">
                        <strong>Description:</strong> {item.description}
                      </p>

                      <small className="text-muted">
                        Reported: {formatDateTime(item.reported_at)}
                      </small>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* AMBULANCE REQUEST HISTORY */}
        <section className="card border-0 shadow-sm rounded-4">
          <div className="card-body p-4 p-md-5">

            <h4 className="fw-bold mb-1" style={{ color: '#123B5D' }}>
              <i className="bi bi-truck me-2"></i>
              My Ambulance Requests
            </h4>

            <p className="text-muted mb-4">
              Check the current status of your ambulance requests.
            </p>

            {loading ? (
              <p className="text-muted">
                <span className="spinner-border spinner-border-sm me-2"></span>
                Loading ambulance requests...
              </p>
            ) : ambulanceRequests.length === 0 ? (
              <p className="text-muted mb-0">
                You have not submitted any ambulance requests yet.
              </p>
            ) : (
              <div className="row g-3">
                {ambulanceRequests.map(item => (
                  <div className="col-12 col-lg-6" key={item.id}>
                    <div className="border rounded-4 p-3 h-100">

                      <div className="d-flex justify-content-between gap-2 mb-3">
                        <strong style={{ color: '#176B87' }}>
                          Request #{item.id}
                        </strong>

                        <span className={`badge ${getStatusClass(item.status)}`}>
                          {item.status}
                        </span>
                      </div>

                      <p className="mb-2">
                        <strong>Emergency:</strong> {item.emergency_type}
                      </p>

                      <p className="mb-2">
                        <strong>Location:</strong> {item.location}
                      </p>

                      <p className="mb-2">
                        <strong>Hospital:</strong> {getHospitalName(item.hospital)}
                      </p>

                      <p className="mb-2">
                        <strong>Ambulance:</strong>{' '}
                        {item.ambulance || 'Not assigned yet'}
                      </p>

                      <small className="text-muted">
                        Requested: {formatDateTime(item.created_at)}
                      </small>

                    </div>
                  </div>
                ))}
              </div>
            )}

            <p className="small text-muted mt-4 mb-0">
              Request statuses update when hospital staff process your request.
              This page does not provide live ambulance GPS tracking.
            </p>

          </div>
        </section>

      </main>
    </div>
  )
}

export default EmergencySupport
