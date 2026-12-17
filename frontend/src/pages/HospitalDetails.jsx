
import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { getHospitalDetails } from '../services/api'

function HospitalDetails() {
  const { hospitalId } = useParams()
  const navigate = useNavigate()

  const [hospital, setHospital] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let isMounted = true

    const fetchHospital = async () => {
      try {
        setLoading(true)
        setError('')

        const data = await getHospitalDetails(hospitalId)

        if (isMounted) {
          setHospital(data)
        }
      } catch (err) {
        if (isMounted) {
          setError(err.message)
        }
      } finally {
        if (isMounted) {
          setLoading(false)
        }
      }
    }

    fetchHospital()

    return () => {
      isMounted = false
    }
  }, [hospitalId])

  if (loading) {
    return (
      <div className="container text-center py-5">
        <div className="spinner-border text-primary"></div>
        <p className="text-muted mt-3">Loading hospital details...</p>
      </div>
    )
  }

  if (error || !hospital) {
    return (
      <div className="container py-5">
        <div className="alert alert-danger">
          {error || 'Hospital not found.'}
        </div>

        <button
          className="btn btn-outline-primary"
          onClick={() => navigate('/find-hospitals')}
        >
          Back to Hospitals
        </button>
      </div>
    )
  }

  return (
    <div className="container py-4">

      <button
        className="btn btn-outline-primary mb-4"
        onClick={() => navigate('/find-hospitals')}
      >
        <i className="bi bi-arrow-left me-2"></i>
        Back to Hospitals
      </button>

      {/* HOSPITAL INFORMATION */}
      <div className="card border-0 shadow-sm rounded-4">
        <div className="card-body p-4 p-md-5">

          <div className="d-flex align-items-center gap-3 mb-4">
            <div
              className="rounded-3 d-flex align-items-center justify-content-center"
              style={{
                width: '65px',
                height: '65px',
                backgroundColor: '#EAF5F5',
                color: '#176B87',
                fontSize: '30px'
              }}
            >
              <i className="bi bi-hospital"></i>
            </div>

            <div>
              <span className="text-primary small fw-semibold">
                LIFORA HEALTHCARE NETWORK
              </span>

              <h2 className="fw-bold mb-0">{hospital.name}</h2>
            </div>
          </div>

          <div className="row g-3">

            <div className="col-md-6">
              <strong>Hospital ID</strong>
              <p className="text-muted">{hospital.id}</p>
            </div>

            <div className="col-md-6">
              <strong>Hospital Code</strong>
              <p className="text-muted">
                {hospital.code || 'Not available'}
              </p>
            </div>

            <div className="col-md-6">
              <strong>Address</strong>
              <p className="text-muted">
                {hospital.address || 'Not available'}
              </p>
            </div>

            <div className="col-md-6">
              <strong>City</strong>
              <p className="text-muted">
                {hospital.city || 'Not available'}
              </p>
            </div>

            <div className="col-md-6">
              <strong>State</strong>
              <p className="text-muted">
                {hospital.state || 'Not available'}
              </p>
            </div>

            <div className="col-md-6">
              <strong>Phone</strong>
              <p className="text-muted">
                {hospital.phone || 'Not available'}
              </p>
            </div>

            <div className="col-md-6">
              <strong>Email</strong>
              <p className="text-muted">
                {hospital.email || 'Not available'}
              </p>
            </div>

          </div>

          <hr className="my-4" />

          <div className="d-flex justify-content-between align-items-center flex-wrap gap-3">
            <div>
              <h5 className="fw-bold mb-1">Ready to explore departments?</h5>
              <p className="text-muted mb-0">
                View the medical departments available at this hospital.
              </p>
            </div>

            <button
              className="btn btn-primary px-4"
              onClick={() =>
                navigate(`/hospital/${hospital.id}/departments`)
              }
            >
              View Departments
              <i className="bi bi-arrow-right ms-2"></i>
            </button>
          </div>

        </div>
      </div>

    </div>
  )
}

export default HospitalDetails
