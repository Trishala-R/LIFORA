
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'

import {
  getMedicalRecords,
  getHospitals,
  getDoctors,
} from '../services/api'

function getList(data) {
  if (Array.isArray(data)) return data
  if (Array.isArray(data?.results)) return data.results
  return []
}

function MedicalRecords() {
  const navigate = useNavigate()

  const [records, setRecords] = useState([])
  const [hospitals, setHospitals] = useState([])
  const [doctors, setDoctors] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    const loadMedicalRecords = async () => {
      try {
        setLoading(true)
        setError('')

        const [recordsData, hospitalsData, doctorsData] =
          await Promise.all([
            getMedicalRecords(),
            getHospitals(),
            getDoctors(),
          ])

        setRecords(getList(recordsData))
        setHospitals(getList(hospitalsData))
        setDoctors(getList(doctorsData))
      } catch (err) {
        setError(err.message || 'Unable to load medical records.')
      } finally {
        setLoading(false)
      }
    }

    loadMedicalRecords()
  }, [])

  const getDoctorName = (doctorId) => {
    const doctor = doctors.find(
      (item) => item.id === doctorId
    )

    return doctor?.full_name || 'Doctor information unavailable'
  }

  const getHospitalName = (hospitalId) => {
    const hospital = hospitals.find(
      (item) => item.id === hospitalId
    )

    return hospital?.name || 'Hospital information unavailable'
  }

  return (
    <div
      className="min-vh-100 py-4"
      style={{ backgroundColor: '#F7F9FC' }}
    >
      <div className="container">

        <button
          className="btn btn-outline-secondary mb-4"
          onClick={() => navigate('/dashboard')}
        >
          <i className="bi bi-arrow-left me-2"></i>
          Back to Dashboard
        </button>

        <div className="mb-4">
          <h2
            className="fw-bold"
            style={{ color: '#123B5D' }}
          >
            My Medical Records
          </h2>

          <p className="text-muted mb-0">
            View your medical history, diagnoses and treatment details.
          </p>
        </div>

        {loading && (
          <div className="text-center py-5">
            <div
              className="spinner-border"
              style={{ color: '#176B87' }}
            ></div>
            <p className="text-muted mt-3">
              Loading your medical records...
            </p>
          </div>
        )}

        {!loading && error && (
          <div className="alert alert-danger">
            {error}
          </div>
        )}

        {!loading && !error && records.length === 0 && (
          <div className="card border-0 shadow-sm rounded-4">
            <div className="card-body text-center py-5">
              <i
                className="bi bi-file-medical"
                style={{
                  fontSize: '3rem',
                  color: '#40A99A',
                }}
              ></i>

              <h5 className="fw-bold mt-3">
                No Medical Records Found
              </h5>

              <p className="text-muted mb-0">
                Your medical records will appear here after your hospital visits.
              </p>
            </div>
          </div>
        )}

        {!loading && !error && records.length > 0 && (
          <div className="row g-4">
            {records.map((record) => (
              <div className="col-12" key={record.id}>
                <div className="card border-0 shadow-sm rounded-4">
                  <div className="card-body p-4">

                    <div className="d-flex justify-content-between align-items-start flex-wrap gap-2 mb-3">
                      <div>
                        <span
                          className="badge rounded-pill px-3 py-2"
                          style={{
                            backgroundColor: '#EAF5F5',
                            color: '#176B87',
                          }}
                        >
                          Medical Record #{record.id}
                        </span>

                        <h5
                          className="fw-bold mt-3 mb-1"
                          style={{ color: '#123B5D' }}
                        >
                          {record.diagnosis || 'Diagnosis not available'}
                        </h5>
                      </div>

                      <div className="text-muted small">
                        <i className="bi bi-calendar3 me-2"></i>
                        {record.visit_date || 'Date unavailable'}
                      </div>
                    </div>

                    <div className="row g-3">

                      <div className="col-md-6">
                        <div className="p-3 rounded-3 h-100"
                          style={{ backgroundColor: '#F7F9FC' }}
                        >
                          <h6 className="fw-bold"
                            style={{ color: '#176B87' }}
                          >
                            <i className="bi bi-activity me-2"></i>
                            Symptoms
                          </h6>

                          <p className="text-muted mb-0">
                            {record.symptoms || 'No symptoms recorded.'}
                          </p>
                        </div>
                      </div>

                      <div className="col-md-6">
                        <div className="p-3 rounded-3 h-100"
                          style={{ backgroundColor: '#F7F9FC' }}
                        >
                          <h6 className="fw-bold"
                            style={{ color: '#176B87' }}
                          >
                            <i className="bi bi-clipboard2-pulse me-2"></i>
                            Treatment Notes
                          </h6>

                          <p className="text-muted mb-0">
                            {record.treatment_notes || 'No treatment notes available.'}
                          </p>
                        </div>
                      </div>

                      <div className="col-md-6">
                        <p className="mb-1 fw-semibold">
                          <i className="bi bi-person-badge me-2"
                            style={{ color: '#40A99A' }}
                          ></i>
                          Doctor
                        </p>

                        <p className="text-muted">
                          {getDoctorName(record.doctor)}
                        </p>
                      </div>

                      <div className="col-md-6">
                        <p className="mb-1 fw-semibold">
                          <i className="bi bi-hospital me-2"
                            style={{ color: '#40A99A' }}
                          ></i>
                          Hospital
                        </p>

                        <p className="text-muted">
                          {getHospitalName(record.hospital)}
                        </p>
                      </div>

                      <div className="col-12">
                        <div
                          className="rounded-3 p-3"
                          style={{ backgroundColor: '#EAF5F5' }}
                        >
                          <span className="fw-semibold"
                            style={{ color: '#123B5D' }}
                          >
                            <i className="bi bi-calendar-check me-2"></i>
                            Follow-up Date:
                          </span>

                          <span className="ms-2 text-muted">
                            {record.follow_up_date || 'No follow-up scheduled'}
                          </span>
                        </div>
                      </div>

                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

      </div>
    </div>
  )
}

export default MedicalRecords
