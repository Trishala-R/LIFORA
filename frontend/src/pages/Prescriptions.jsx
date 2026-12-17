
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'

import {
  getPrescriptions,
  getPrescriptionMedicines,
  getMedicationIntakes,
  createMedicationIntake,
  updateMedicationIntake,
  getMedicationCourseReports,
  createMedicationCourseReport,
  getDoctors,
} from '../services/api'

function getList(data) {
  if (Array.isArray(data)) return data
  if (Array.isArray(data?.results)) return data.results
  return []
}

function Prescriptions() {
  console.log('Prescriptions component rendered')
  const navigate = useNavigate()

  const [prescriptions, setPrescriptions] = useState([])
  const [intakes, setIntakes] = useState([])
  const [reports, setReports] = useState([])
  const [doctors, setDoctors] = useState([])

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [actionLoading, setActionLoading] = useState('')
  const [success, setSuccess] = useState('')

  const [reportMedicine, setReportMedicine] = useState('')
  const [reportNotes, setReportNotes] = useState('')

  // Load all prescription-related data
  const loadData = async () => {
  try {
    setError('')

    const [
      prescriptionsData,
      medicinesData,
      intakesData,
      reportsData,
      doctorsData,
    ] = await Promise.all([
      getPrescriptions(),
      getPrescriptionMedicines(),
      getMedicationIntakes(),
      getMedicationCourseReports(),
      getDoctors(),
    ])

    const prescriptionList = getList(prescriptionsData)
    const medicineList = getList(medicinesData)

    const updatedPrescriptions = prescriptionList.map((prescription) => ({
      ...prescription,
      medicines: medicineList.filter(
        (medicine) =>
          Number(medicine.prescription) === Number(prescription.id)
      ),
    }))

    setPrescriptions(updatedPrescriptions)
    setIntakes(getList(intakesData))
    setReports(getList(reportsData))
    setDoctors(getList(doctorsData))

  } catch (err) {
    setError(err.message || 'Unable to load prescriptions.')
  } finally {
    setLoading(false)
  }
}

useEffect(() => {
  const timer = setTimeout(() => {
    loadData()
  }, 0)

  return () => clearTimeout(timer)
}, [])

  // Get doctor name
  const getDoctorName = (doctorId) => {
    const doctor = doctors.find(
      (item) => Number(item.id) === Number(doctorId)
    )

    return doctor?.full_name || 'Doctor information unavailable'
  }

  // Get medication intake history
  const getMedicineIntakes = (medicineId) => {
    return intakes.filter(
      (item) => Number(item.prescription_medicine) === Number(medicineId)
    )
  }

  // Get medication reports
  const getMedicineReports = (medicineId) => {
    return reports.filter(
      (item) => Number(item.prescription_medicine) === Number(medicineId)
    )
  }

  // Record a new medication intake
  const recordIntake = async (medicineId, status) => {
    try {
      setActionLoading(`${medicineId}-${status}`)
      setError('')
      setSuccess('')

      const now = new Date().toISOString()

      await createMedicationIntake({
        prescription_medicine: medicineId,
        scheduled_at: now,
        status,
        taken_at: status === 'TAKEN' ? now : null,
      })

      await loadData()
      setSuccess(`Medication intake recorded as ${status}.`)
    } catch (err) {
      setError(err.message || 'Unable to record medication intake.')
    } finally {
      setActionLoading('')
    }
  }

  // Update an existing medication intake
  const changeIntakeStatus = async (intakeId, status) => {
    try {
      setActionLoading(`intake-${intakeId}`)
      setError('')
      setSuccess('')

      await updateMedicationIntake(intakeId, {
        status,
        taken_at: status === 'TAKEN'
          ? new Date().toISOString()
          : null,
      })

      await loadData()
      setSuccess('Medication intake updated successfully.')
    } catch (err) {
      setError(err.message || 'Unable to update medication intake.')
    } finally {
      setActionLoading('')
    }
  }

  // Submit treatment completion report
  const submitCourseReport = async (event) => {
    event.preventDefault()

    if (!reportMedicine || !reportNotes.trim()) {
      setError('Select a medicine and enter your treatment update.')
      return
    }

    try {
      setActionLoading('report')
      setError('')
      setSuccess('')

      await createMedicationCourseReport({
        prescription_medicine: Number(reportMedicine),
        patient_notes: reportNotes.trim(),
      })

      setReportMedicine('')
      setReportNotes('')

      await loadData()
      setSuccess('Your treatment completion report was submitted.')
    } catch (err) {
      setError(err.message || 'Unable to submit your report.')
    } finally {
      setActionLoading('')
    }
  }

  // Status badge styles
  const getStatusClass = (status) => {
    const classes = {
      ACTIVE: 'bg-success',
      COMPLETED: 'bg-primary',
      CANCELLED: 'bg-secondary',
      TAKEN: 'bg-success',
      MISSED: 'bg-danger',
      SKIPPED: 'bg-warning text-dark',
      PENDING: 'bg-warning text-dark',
      CONFIRMED: 'bg-success',
      REJECTED: 'bg-danger',
    }

    return classes[status] || 'bg-secondary'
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
          <h2 className="fw-bold" style={{ color: '#123B5D' }}>
            My Prescriptions
          </h2>

          <p className="text-muted">
            View prescribed medicines and track your medication progress.
          </p>
        </div>

        {error && (
          <div className="alert alert-danger">
            {error}
          </div>
        )}

        {success && (
          <div className="alert alert-success">
            {success}
          </div>
        )}

        {loading ? (
          <div className="text-center py-5">
            <div
              className="spinner-border"
              style={{ color: '#176B87' }}
            ></div>

            <p className="text-muted mt-3">
              Loading your prescriptions...
            </p>
          </div>
        ) : (
          <>
            {prescriptions.length === 0 ? (
              <div className="card border-0 shadow-sm rounded-4">
                <div className="card-body text-center py-5">
                  <i
                    className="bi bi-capsule"
                    style={{ fontSize: '3rem', color: '#40A99A' }}
                  ></i>

                  <h5 className="fw-bold mt-3">
                    No Prescriptions Found
                  </h5>

                  <p className="text-muted mb-0">
                    Your prescribed medicines will appear here.
                  </p>
                </div>
              </div>
            ) : (
              prescriptions.map((prescription) => (
                <div
                  className="card border-0 shadow-sm rounded-4 mb-4"
                  key={prescription.id}
                >
                  <div className="card-body p-4">

                    <div className="d-flex justify-content-between flex-wrap gap-2 mb-3">
                      <div>
                        <h5
                          className="fw-bold mb-1"
                          style={{ color: '#123B5D' }}
                        >
                          Prescription #{prescription.id}
                        </h5>

                        <p className="text-muted small mb-0">
                          <i className="bi bi-calendar3 me-2"></i>
                          Prescribed on: {prescription.prescription_date}
                        </p>
                      </div>

                      <span className={`badge ${getStatusClass(prescription.status)} align-self-start`}>
                        {prescription.status}
                      </span>
                    </div>

                    <div className="row g-3 mb-4">
                      <div className="col-md-6">
                        <div
                          className="p-3 rounded-3"
                          style={{ backgroundColor: '#F7F9FC' }}
                        >
                          <small className="text-muted">Doctor</small>
                          <p className="fw-semibold mb-0">
                            {getDoctorName(prescription.doctor)}
                          </p>
                        </div>
                      </div>

                      <div className="col-md-6">
                        <div
                          className="p-3 rounded-3"
                          style={{ backgroundColor: '#F7F9FC' }}
                        >
                          <small className="text-muted">Medical Record</small>
                          <p className="fw-semibold mb-0">
                            #{prescription.medical_record}
                          </p>
                        </div>
                      </div>
                    </div>

                    {prescription.notes && (
                      <p className="text-muted">
                        <strong>Doctor's Notes:</strong> {prescription.notes}
                      </p>
                    )}

                    <h6 className="fw-bold mb-3" style={{ color: '#176B87' }}>
                      <i className="bi bi-capsule me-2"></i>
                      Prescribed Medicines
                    </h6>

                    {(!prescription.medicines || prescription.medicines.length === 0) ? (
                      <p className="text-muted">
                        No medicine details available.
                      </p>
                    ) : (
                      prescription.medicines.map((medicine) => {
                        const medicineIntakes = getMedicineIntakes(medicine.id)
                        const medicineReports = getMedicineReports(medicine.id)

                        return (
                          <div
                            className="border rounded-4 p-3 mb-3"
                            key={medicine.id}
                          >
                            <div className="d-flex justify-content-between flex-wrap gap-2">
                              <h6
                                className="fw-bold mb-2"
                                style={{ color: '#123B5D' }}
                              >
                                {medicine.medicine_name}
                              </h6>

                              <span className="badge bg-light text-dark">
                                {medicine.dosage}
                              </span>
                            </div>

                            <div className="row g-2 small text-muted mb-3">
                              <div className="col-md-4">
                                <i className="bi bi-clock me-2"></i>
                                {medicine.frequency}
                              </div>

                              <div className="col-md-4">
                                <i className="bi bi-calendar-range me-2"></i>
                                {medicine.duration}
                              </div>

                              <div className="col-md-12">
                                <i className="bi bi-info-circle me-2"></i>
                                {medicine.instructions || 'No additional instructions'}
                              </div>
                            </div>

                            <div
                              className="rounded-3 p-3 mb-3"
                              style={{ backgroundColor: '#EAF5F5' }}
                            >
                              <div className="d-flex justify-content-between flex-wrap gap-2 mb-2">
                                <strong style={{ color: '#123B5D' }}>
                                  Medication Intake History
                                </strong>

                                <span className="small text-muted">
                                  {medicineIntakes.length} record(s)
                                </span>
                              </div>

                              {medicineIntakes.length === 0 ? (
                                <p className="small text-muted mb-0">
                                  No medication intake recorded yet.
                                </p>
                              ) : (
                                medicineIntakes.map((intake) => (
                                  <div
                                    className="bg-white rounded-3 p-2 mb-2"
                                    key={intake.id}
                                  >
                                    <div className="d-flex justify-content-between flex-wrap gap-2">
                                      <span className="small">
                                        {intake.scheduled_at
                                          ? new Date(intake.scheduled_at).toLocaleString()
                                          : 'Schedule unavailable'}
                                      </span>

                                      <span className={`badge ${getStatusClass(intake.status)}`}>
                                        {intake.status}
                                      </span>
                                    </div>

                                    <div className="mt-2 d-flex gap-2 flex-wrap">
                                      {['TAKEN', 'MISSED', 'SKIPPED'].map((status) => (
                                        <button
                                          key={status}
                                          className="btn btn-sm btn-outline-secondary"
                                          disabled={Boolean(actionLoading)}
                                          onClick={() => changeIntakeStatus(intake.id, status)}
                                        >
                                          Mark {status.toLowerCase()}
                                        </button>
                                      ))}
                                    </div>
                                  </div>
                                ))
                              )}

                              {prescription.status === 'ACTIVE' && (
                                <div className="d-flex gap-2 flex-wrap mt-3">
                                  {['TAKEN', 'MISSED', 'SKIPPED'].map((status) => (
                                    <button
                                      key={status}
                                      className="btn btn-sm"
                                      style={{
                                        backgroundColor: status === 'TAKEN' ? '#40A99A' : '#176B87',
                                        color: 'white',
                                      }}
                                      disabled={Boolean(actionLoading)}
                                      onClick={() => recordIntake(medicine.id, status)}
                                    >
                                      {actionLoading === `${medicine.id}-${status}`
                                        ? 'Saving...'
                                        : `Record ${status.toLowerCase()}`}
                                    </button>
                                  ))}
                                </div>
                              )}
                            </div>

                            <div>
                              <strong className="small" style={{ color: '#123B5D' }}>
                                Treatment Completion Reports
                              </strong>

                              {medicineReports.length === 0 ? (
                                <p className="small text-muted mt-2 mb-0">
                                  No completion report submitted.
                                </p>
                              ) : (
                                medicineReports.map((report) => (
                                  <div
                                    className="border rounded-3 p-2 mt-2"
                                    key={report.id}
                                  >
                                    <div className="d-flex justify-content-between gap-2">
                                      <span className="small">
                                        {report.patient_notes}
                                      </span>

                                      <span className={`badge ${getStatusClass(report.status)}`}>
                                        {report.status}
                                      </span>
                                    </div>

                                    {report.doctor_notes && (
                                      <p className="small text-muted mt-2 mb-0">
                                        Doctor response: {report.doctor_notes}
                                      </p>
                                    )}
                                  </div>
                                ))
                              )}
                            </div>
                          </div>
                        )
                      })
                    )}

                  </div>
                </div>
              ))
            )}

            {prescriptions.some(
              (prescription) =>
                prescription.status === 'ACTIVE' &&
                prescription.medicines?.length > 0
            ) && (
              <div className="card border-0 shadow-sm rounded-4 mt-4">
                <div className="card-body p-4">
                  <h5 className="fw-bold mb-3" style={{ color: '#123B5D' }}>
                    Submit Treatment Completion Report
                  </h5>

                  <p className="text-muted small">
                    Tell your doctor about your medication progress. Your report will be sent for review.
                  </p>

                  <form onSubmit={submitCourseReport}>
                    <div className="mb-3">
                      <label className="form-label fw-semibold">
                        Select Medicine
                      </label>

                      <select
                        className="form-select"
                        value={reportMedicine}
                        onChange={(event) => setReportMedicine(event.target.value)}
                        required
                      >
                        <option value="">Choose a medicine</option>

                        {prescriptions
                          .filter((item) => item.status === 'ACTIVE')
                          .flatMap((item) => item.medicines || [])
                          .map((medicine) => (
                            <option key={medicine.id} value={medicine.id}>
                              {medicine.medicine_name} - {medicine.dosage}
                            </option>
                          ))}
                      </select>
                    </div>

                    <div className="mb-3">
                      <label className="form-label fw-semibold">
                        Treatment Update
                      </label>

                      <textarea
                        className="form-control"
                        rows="3"
                        placeholder="Describe your medication progress or completion..."
                        value={reportNotes}
                        onChange={(event) => setReportNotes(event.target.value)}
                        required
                      ></textarea>
                    </div>

                    <button
                      type="submit"
                      className="btn"
                      style={{ backgroundColor: '#176B87', color: 'white' }}
                      disabled={Boolean(actionLoading)}
                    >
                      {actionLoading === 'report'
                        ? 'Submitting...'
                        : 'Submit Report'}
                    </button>
                  </form>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  )
}

export default Prescriptions
