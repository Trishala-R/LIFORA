
import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import {
  getHospitalDetails,
  getDepartments
} from '../services/api'

function HospitalDepartments() {
  const { hospitalId } = useParams()
  const navigate = useNavigate()

  const [hospital, setHospital] = useState(null)
  const [departments, setDepartments] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let isMounted = true

    const fetchDepartments = async () => {
      try {
        setLoading(true)
        setError('')

        const [hospitalData, departmentData] = await Promise.all([
          getHospitalDetails(hospitalId),
          getDepartments()
        ])

        const departmentList = Array.isArray(departmentData)
          ? departmentData
          : departmentData.results || []

        const hospitalDepartments = departmentList.filter(
          (department) =>
            Number(department.hospital) === Number(hospitalId) &&
            department.is_active
        )

        if (isMounted) {
          setHospital(hospitalData)
          setDepartments(hospitalDepartments)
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

    fetchDepartments()

    return () => {
      isMounted = false
    }
  }, [hospitalId])

  if (loading) {
    return (
      <div className="container text-center py-5">
        <div className="spinner-border text-primary"></div>
        <p className="text-muted mt-3">Loading departments...</p>
      </div>
    )
  }

  if (error) {
    return (
      <div className="container py-5">
        <div className="alert alert-danger">
          Unable to load departments: {error}
        </div>

        <button
          className="btn btn-outline-primary"
          onClick={() => navigate(`/hospital/${hospitalId}`)}
        >
          Back to Hospital
        </button>
      </div>
    )
  }

  return (
    <div className="container py-4">

      <button
        className="btn btn-outline-primary mb-4"
        onClick={() => navigate(`/hospital/${hospitalId}`)}
      >
        <i className="bi bi-arrow-left me-2"></i>
        Back to Hospital Details
      </button>

      <div className="mb-4">
        <span className="text-primary small fw-semibold">
          LIFORA HEALTHCARE NETWORK
        </span>

        <h2 className="fw-bold mt-2">Select a Department</h2>

        <p className="text-muted">
          Choose a department at {hospital?.name}.
        </p>
      </div>

      {departments.length === 0 ? (
        <div className="alert alert-info">
          No active departments are currently available at this hospital.
        </div>
      ) : (
        <div className="row g-4">
          {departments.map((department) => (
            <div
              className="col-12 col-md-6 col-lg-4"
              key={department.id}
            >
              <div className="card border-0 shadow-sm rounded-4 h-100">
                <div className="card-body p-4">

                  <div className="mb-3">
                    <i className="bi bi-heart-pulse text-primary fs-2"></i>
                  </div>

                  <h5 className="fw-bold">{department.name}</h5>

                  <p className="text-muted small">
                    Department Code: {department.department_code}
                  </p>

                  {department.description && (
                    <p className="text-muted">
                      {department.description}
                    </p>
                  )}

                  <button
                    className="btn btn-outline-primary w-100"
                    onClick={() =>
                      navigate(
                        `/hospital/${hospitalId}/departments/${department.id}/doctors`
                      )
                    }
                  >
                    Select Department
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

export default HospitalDepartments
