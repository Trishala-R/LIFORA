
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { getHospitals } from '../services/api'

function FindHospitals() {
  const navigate = useNavigate()

  const [hospitals, setHospitals] = useState([])
  const [search, setSearch] = useState('')

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  // Load hospitals
  useEffect(() => {
    let isMounted = true

    const fetchHospitals = async () => {
      try {
        setLoading(true)
        setError('')

        const data = await getHospitals()

        const hospitalList = Array.isArray(data)
          ? data
          : data.results || []

        if (isMounted) {
          setHospitals(hospitalList)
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

    fetchHospitals()

    return () => {
      isMounted = false
    }
  }, [])

  // Search hospitals
  const filteredHospitals = hospitals.filter((hospital) => {
    const searchText = search.toLowerCase()

    const hospitalInformation = [
      hospital.name,
      hospital.city,
      hospital.address,
      hospital.state,
      hospital.code,
    ]
      .filter(Boolean)
      .join(' ')
      .toLowerCase()

    return hospitalInformation.includes(searchText)
  })

  return (
    <div className="container py-4">

      {/* HEADER */}
      <div className="d-flex justify-content-between align-items-center flex-wrap gap-3 mb-4">
        <div>
          <span className="text-uppercase small fw-semibold text-primary">
            LIFORA HEALTHCARE NETWORK
          </span>

          <h2 className="fw-bold mt-2">Find Hospitals</h2>

          <p className="text-muted mb-0">
            Explore hospitals available in the Lifora network.
          </p>
        </div>

        <button
          className="btn btn-outline-primary"
          onClick={() => navigate('/dashboard')}
        >
          <i className="bi bi-arrow-left me-2"></i>
          Back to Dashboard
        </button>
      </div>

      {/* SEARCH */}
      <div className="card border-0 shadow-sm rounded-4 mb-4">
        <div className="card-body p-4">
          <label className="form-label fw-semibold">
            Search hospitals
          </label>

          <div className="input-group">
            <span className="input-group-text bg-white">
              <i className="bi bi-search text-primary"></i>
            </span>

            <input
              type="text"
              className="form-control"
              placeholder="Search by hospital name, city or address..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </div>
        </div>
      </div>

      {/* LOADING */}
      {loading && (
        <div className="text-center py-5">
          <div className="spinner-border text-primary"></div>
          <p className="text-muted mt-3">
            Loading hospitals...
          </p>
        </div>
      )}

      {/* ERROR */}
      {!loading && error && (
        <div className="alert alert-danger">
          Unable to load hospitals: {error}
        </div>
      )}

      {/* EMPTY */}
      {!loading && !error && filteredHospitals.length === 0 && (
        <div className="text-center py-5">
          <i className="bi bi-hospital display-4 text-secondary"></i>

          <h5 className="mt-3">
            No hospitals found
          </h5>

          <p className="text-muted">
            Try another hospital name or city.
          </p>
        </div>
      )}

      {/* HOSPITAL LIST */}
      {!loading && !error && filteredHospitals.length > 0 && (
        <div className="row g-4">
          {filteredHospitals.map((hospital) => (
            <div
              className="col-12 col-md-6 col-xl-4"
              key={hospital.id}
            >
              <div className="card border-0 shadow-sm rounded-4 h-100">
                <div className="card-body p-4">

                  {/* HOSPITAL ICON AND NAME */}
                  <div className="d-flex align-items-center gap-3 mb-3">
                    <div
                      className="rounded-3 d-flex align-items-center justify-content-center"
                      style={{
                        width: '52px',
                        height: '52px',
                        backgroundColor: '#EAF5F5',
                        color: '#176B87',
                        fontSize: '24px',
                      }}
                    >
                      <i className="bi bi-hospital"></i>
                    </div>

                    <div>
                      <h5 className="fw-bold mb-1">
                        {hospital.name || 'Hospital'}
                      </h5>

                      <small className="text-muted">
                        {hospital.code || `Hospital ID: ${hospital.id}`}
                      </small>
                    </div>
                  </div>

                  {/* LOCATION */}
                  <p className="text-muted mb-2">
                    <i className="bi bi-geo-alt me-2 text-primary"></i>

                    {[
                      hospital.city,
                      hospital.state,
                    ]
                      .filter(Boolean)
                      .join(', ') ||
                      hospital.address ||
                      'Location not available'}
                  </p>

                  {/* ADDRESS */}
                  {hospital.address && (
                    <p className="text-muted small mb-2">
                      {hospital.address}
                    </p>
                  )}

                  {/* PHONE */}
                  {hospital.phone && (
                    <p className="text-muted mb-2">
                      <i className="bi bi-telephone me-2 text-primary"></i>
                      {hospital.phone}
                    </p>
                  )}

                  {/* EMAIL */}
                  {hospital.email && (
                    <p className="text-muted mb-3">
                      <i className="bi bi-envelope me-2 text-primary"></i>
                      {hospital.email}
                    </p>
                  )}

                  {/* VIEW HOSPITAL DETAILS BUTTON */}
                  <button
                    className="btn btn-outline-primary w-100 mt-3"
                    onClick={() =>
                      navigate(`/hospital/${hospital.id}`)
                    }
                  >
                    View Hospital Details
                    <i className="bi bi-arrow-right ms-2"></i>
                  </button>

                </div>
              </div>
            </div>
          ))}
        </div>
      )}

    </div>
  )
}

export default FindHospitals
