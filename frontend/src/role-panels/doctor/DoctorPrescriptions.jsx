
import {useEffect, useMemo, useState } from 'react'
import {
  FileText,
  Plus,
  Search,
  Pill,
  CalendarDays,
  UserRound,
  Eye,
  Trash2,
  X,
} from 'lucide-react'

import {
  createPrescription,
  createPrescriptionMedicine,
  getMedicationCourseReports,
  reviewMedicationCourseReport,
} from '../../services/api'

import './DoctorPrescriptions.css'

const emptyMedicine = () => ({
  medicine_name: '',
  dosage: '',
  frequency: '',
  duration: '',
  instructions: '',
})

const DoctorPrescriptions = ({
  records = [],
  prescriptions = [],
  onRefresh,
}) => {
  const [search, setSearch] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [selectedRecord, setSelectedRecord] = useState('')
  const [expiryDate, setExpiryDate] = useState('')
  const [notes, setNotes] = useState('')
  const [medicines, setMedicines] = useState([emptyMedicine()])
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [selectedPrescription, setSelectedPrescription] = useState(null)
  // Treatment completion reports
const [treatmentReports, setTreatmentReports] = useState([])
const [reportsLoading, setReportsLoading] = useState(false)
const [reportsError, setReportsError] = useState('')
  const [reportsMessage, setReportsMessage] = useState('')
  const [reviewNotes, setReviewNotes] = useState({})
const [reviewingReportId, setReviewingReportId] = useState(null)
  const today = new Date().toLocaleDateString('en-CA')

  // Load treatment completion reports submitted by patients.
  useEffect(() => {
    let isMounted = true

    const loadReports = async () => {
      setReportsLoading(true)
      setReportsError('')

      try {
        const data = await getMedicationCourseReports()
        const reportList = Array.isArray(data)
          ? data
          : Array.isArray(data?.results)
            ? data.results
            : []

        if (isMounted) {
          setTreatmentReports(reportList)
        }
      } catch (err) {
        if (isMounted) {
          setReportsError(
            err.message || 'Unable to load treatment completion reports.'
          )
        }
      } finally {
        if (isMounted) {
          setReportsLoading(false)
        }
      }
    }

    loadReports()

    return () => {
      isMounted = false
    }
  }, [])
  console.table(
  records.map((record) => ({
    record_id: record.id,
    patient_name: record.patient_name,
  }))
)

console.table(
  prescriptions.map((item) => ({
    prescription_id: item.id,
    medical_record: item.medical_record,
  }))
)
  const availableRecords = useMemo(() => {
    const usedRecordIds = prescriptions.map(
      (item) => String(item.medical_record)
    )

    return records.filter(
      (record) => !usedRecordIds.includes(String(record.id))
    )
  }, [records, prescriptions])

  const filteredPrescriptions = useMemo(() => {
    const term = search.toLowerCase().trim()

    return prescriptions.filter((item) => {
      const medicalRecord = records.find(
        (record) =>
          String(record.id) === String(item.medical_record)
      )

      const patientName = (
        medicalRecord?.patient_name || `Patient #${item.patient}`
      ).toLowerCase()

      return (
        patientName.includes(term) ||
        String(item.id).includes(term) ||
        (item.status || '').toLowerCase().includes(term)
      )
    })
  }, [prescriptions, records, search])

  const getPatientName = (prescription) => {
    const record = records.find(
      (item) =>
        String(item.id) === String(prescription.medical_record)
    )

    return record?.patient_name || `Patient #${prescription.patient}`
  }

  const updateMedicine = (index, field, value) => {
    setMedicines((previous) =>
      previous.map((medicine, i) =>
        i === index
          ? { ...medicine, [field]: value }
          : medicine
      )
    )
  }

  const addMedicine = () => {
    setMedicines((previous) => [
      ...previous,
      emptyMedicine(),
    ])
  }

  const removeMedicine = (index) => {
    setMedicines((previous) =>
      previous.filter((_, i) => i !== index)
    )
  }

  const resetForm = () => {
    setSelectedRecord('')
    setExpiryDate('')
    setNotes('')
    setMedicines([emptyMedicine()])
    setShowForm(false)
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    setMessage('')
    setError('')

    if (!selectedRecord) {
      setError('Please select a patient medical record.')
      return
    }

    const invalidMedicine = medicines.some(
      (medicine) =>
        !medicine.medicine_name.trim() ||
        !medicine.dosage.trim() ||
        !medicine.frequency.trim() ||
        !medicine.duration.trim()
    )

    if (invalidMedicine) {
      setError(
        'Please complete medicine name, dosage, frequency and duration for every medicine.'
      )
      return
    }

    setSaving(true)

    try {
      const prescription = await createPrescription({
        medical_record: Number(selectedRecord),
        expiry_date: expiryDate || null,
        notes,
      })

      for (const medicine of medicines) {
        await createPrescriptionMedicine({
          prescription: prescription.id,
          medicine_name: medicine.medicine_name.trim(),
          dosage: medicine.dosage.trim(),
          frequency: medicine.frequency.trim(),
          duration: medicine.duration.trim(),
          instructions: medicine.instructions.trim(),
        })
      }

      setMessage(
        'Prescription and medicines saved successfully.'
      )

      resetForm()

      if (onRefresh) {
        await onRefresh()
      }
    } catch (err) {
      setError(
        err.message ||
          'Unable to save prescription. Please check the details.'
      )
    } finally {
      setSaving(false)
    }
  }

  const formatDate = (value) => {
    if (!value) return '—'

    return new Date(`${value}T00:00:00`).toLocaleDateString(
      'en-IN',
      {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      }
    )
  }

  const formatReportDate = (value) => {
    if (!value) return '—'

    return new Date(value).toLocaleString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    })
  }

  const getReportPrescription = (report) => {
    const medicineId =
      report.prescription_medicine?.id ?? report.prescription_medicine

    return prescriptions.find((prescription) =>
      prescription.medicines?.some(
        (medicine) => String(medicine.id) === String(medicineId)
      )
    )
  }

  const getReportMedicineName = (report) => {
    const medicineId =
      report.prescription_medicine?.id ?? report.prescription_medicine

    const prescription = getReportPrescription(report)
    const medicine = prescription?.medicines?.find(
      (item) => String(item.id) === String(medicineId)
    )

    return medicine?.medicine_name || `Medicine #${medicineId || '—'}`
  }

  const handleReviewReport = async (reportId, status) => {
    setReviewingReportId(reportId)
    setReportsError('')
    setReportsMessage('')

    const doctorNotes = reviewNotes[reportId] || ''

    try {
      const updatedReport = await reviewMedicationCourseReport(reportId, {
        status,
        doctor_notes: doctorNotes,
      })

      setTreatmentReports((previous) =>
        previous.map((report) =>
          String(report.id) === String(reportId)
            ? {
                ...report,
                ...(updatedReport && typeof updatedReport === 'object'
                  ? updatedReport
                  : {}),
                status,
                doctor_notes: doctorNotes,
              }
            : report
        )
      )

      setReportsMessage(
        status === 'CONFIRMED'
          ? 'Treatment completion report confirmed successfully.'
          : 'Treatment completion report rejected.'
      )
    } catch (err) {
      setReportsError(
        err.message || 'Unable to review the treatment completion report.'
      )
    } finally {
      setReviewingReportId(null)
    }
  }

  return (
    <div className="doctor-prescriptions-page">

      {/* HEADER */}
      <div className="prescriptions-heading">
        <div>
          <span className="prescriptions-eyebrow">
            DOCTOR WORKSPACE
          </span>
          <h2>Prescription Management</h2>
          <p>
            Create prescriptions and manage medicines for your patients.
          </p>
        </div>

        <button
          type="button"
          className="prescription-create-btn"
          onClick={() => {
            setShowForm(true)
            setMessage('')
            setError('')
          }}
        >
          <Plus size={18} />
          Create Prescription
        </button>
      </div>

      {/* SUMMARY */}
      <div className="prescription-summary-grid">
        <div className="prescription-summary-card">
          <FileText size={23} />
          <div>
            <span>Total Prescriptions</span>
            <h3>{prescriptions.length}</h3>
          </div>
        </div>

        <div className="prescription-summary-card active">
          <Pill size={23} />
          <div>
            <span>Active</span>
            <h3>
              {prescriptions.filter(
                (item) => item.status === 'ACTIVE'
              ).length}
            </h3>
          </div>
        </div>

        <div className="prescription-summary-card completed">
          <CalendarDays size={23} />
          <div>
            <span>Completed</span>
            <h3>
              {prescriptions.filter(
                (item) => item.status === 'COMPLETED'
              ).length}
            </h3>
          </div>
        </div>
      </div>

      {/* FEEDBACK */}
      {message && (
        <div className="prescription-success">
          {message}
        </div>
      )}

      {error && (
        <div className="prescription-error">
          {error}
        </div>
      )}

      {/* CREATE FORM */}
      {showForm && (
        <div className="prescription-form-card">

          <div className="prescription-form-heading">
            <div>
              <h3>Create New Prescription</h3>
              <p>
                Select a consultation record and add prescribed medicines.
              </p>
            </div>

            <button
              type="button"
              className="prescription-close-btn"
              onClick={resetForm}
              disabled={saving}
            >
              <X size={21} />
            </button>
          </div>

          <form onSubmit={handleSubmit}>

            <div className="prescription-form-grid">

              <div className="prescription-field full">
                <label>Patient Medical Record *</label>

                <select
                  value={selectedRecord}
                  onChange={(event) =>
                    setSelectedRecord(event.target.value)
                  }
                  required
                >
                  <option value="">
                    Select patient consultation
                  </option>

                  {availableRecords.map((record) => (
                    <option
                      key={record.id}
                      value={record.id}
                    >
                      {record.patient_name || `Patient #${record.patient}`}
                      {' — '}
                      {formatDate(record.visit_date)}
                      {' — '}
                      {record.diagnosis}
                    </option>
                  ))}
                </select>

                {availableRecords.length === 0 && (
                  <small>
                    No eligible medical records available. A medical record
                    can have only one prescription.
                  </small>
                )}
              </div>

              <div className="prescription-field">
                <label>Expiry Date</label>
                <input
                  type="date"
                  min={today}
                  value={expiryDate}
                  onChange={(event) =>
                    setExpiryDate(event.target.value)
                  }
                />
              </div>

              <div className="prescription-field">
                <label>Prescription Notes</label>
                <input
                  type="text"
                  placeholder="Additional notes..."
                  value={notes}
                  onChange={(event) =>
                    setNotes(event.target.value)
                  }
                />
              </div>

            </div>

            <div className="prescription-medicines-heading">
              <div>
                <h4>Prescribed Medicines</h4>
                <p>Add one or more medicines.</p>
              </div>

              <button
                type="button"
                className="add-medicine-btn"
                onClick={addMedicine}
              >
                <Plus size={16} />
                Add Medicine
              </button>
            </div>

            {medicines.map((medicine, index) => (
              <div
                className="prescription-medicine-card"
                key={index}
              >

                <div className="medicine-card-heading">
                  <strong>Medicine {index + 1}</strong>

                  {medicines.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeMedicine(index)}
                      className="remove-medicine-btn"
                    >
                      <Trash2 size={16} />
                      Remove
                    </button>
                  )}
                </div>

                <div className="prescription-form-grid">

                  <div className="prescription-field full">
                    <label>Medicine Name *</label>
                    <input
                      type="text"
                      placeholder="Enter medicine name"
                      value={medicine.medicine_name}
                      onChange={(event) =>
                        updateMedicine(
                          index,
                          'medicine_name',
                          event.target.value
                        )
                      }
                      required
                    />
                  </div>

                  <div className="prescription-field">
                    <label>Dosage *</label>
                    <input
                      type="text"
                      placeholder="e.g. 500 mg"
                      value={medicine.dosage}
                      onChange={(event) =>
                        updateMedicine(index, 'dosage', event.target.value)
                      }
                      required
                    />
                  </div>

                  <div className="prescription-field">
                    <label>Frequency *</label>
                    <input
                      type="text"
                      placeholder="e.g. Twice daily"
                      value={medicine.frequency}
                      onChange={(event) =>
                        updateMedicine(index, 'frequency', event.target.value)
                      }
                      required
                    />
                  </div>

                  <div className="prescription-field">
                    <label>Duration *</label>
                    <input
                      type="text"
                      placeholder="e.g. 5 days"
                      value={medicine.duration}
                      onChange={(event) =>
                        updateMedicine(index, 'duration', event.target.value)
                      }
                      required
                    />
                  </div>

                  <div className="prescription-field">
                    <label>Instructions</label>
                    <input
                      type="text"
                      placeholder="e.g. As prescribed"
                      value={medicine.instructions}
                      onChange={(event) =>
                        updateMedicine(
                          index,
                          'instructions',
                          event.target.value
                        )
                      }
                    />
                  </div>

                </div>
              </div>
            ))}

            <div className="prescription-form-actions">

              <button
                type="button"
                className="prescription-cancel-btn"
                onClick={resetForm}
                disabled={saving}
              >
                Cancel
              </button>

              <button
                type="submit"
                className="prescription-save-btn"
                disabled={saving || availableRecords.length === 0}
              >
                {saving ? 'Saving...' : 'Save Prescription'}
              </button>

            </div>

          </form>
        </div>
      )}

      {/* TREATMENT COMPLETION REPORTS */}
      <div className="prescriptions-list-section treatment-reports-section">
        <div className="prescriptions-list-heading">
          <div>
            <h3>Treatment Completion Reports</h3>
            <p>Review completion reports submitted by your patients.</p>
          </div>

          <span>
            {treatmentReports.filter((report) => report.status === 'PENDING').length}
            {' '}Pending
          </span>
        </div>

        {reportsMessage && (
          <div className="prescription-success" role="status">
            {reportsMessage}
          </div>
        )}

        {reportsError && (
          <div className="prescription-error" role="alert">
            {reportsError}
          </div>
        )}

        {reportsLoading ? (
          <div className="prescription-empty">
            <p>Loading treatment completion reports...</p>
          </div>
        ) : treatmentReports.length === 0 ? (
          <div className="prescription-empty">
            <FileText size={36} />
            <h4>No treatment completion reports</h4>
            <p>Patient-submitted completion reports will appear here.</p>
          </div>
        ) : (
          <div className="treatment-report-list">
            {treatmentReports.map((report) => {
              const relatedPrescription = getReportPrescription(report)
              const patientName = relatedPrescription
                ? getPatientName(relatedPrescription)
                : `Patient #${report.patient ?? '—'}`
              const isPending = report.status === 'PENDING'
              const isReviewing =
                String(reviewingReportId) === String(report.id)

              return (
                <div
                  className="prescription-medicine-card treatment-report-card"
                  key={report.id}
                >
                  <div className="medicine-card-heading">
                    <div>
                      <strong>Report #{report.id}</strong>
                      <p>{patientName}</p>
                    </div>

                    <span
                      className={`prescription-status ${(report.status || 'UNKNOWN').toLowerCase()}`}
                    >
                      {report.status || 'UNKNOWN'}
                    </span>
                  </div>

                  <div className="treatment-report-details">
                    <p>
                      <strong>Medicine:</strong> {getReportMedicineName(report)}
                    </p>
                    <p>
                      <strong>Reported on:</strong> {formatReportDate(report.reported_at)}
                    </p>
                    <p>
                      <strong>Patient notes:</strong>{' '}
                      {report.patient_notes || 'No notes provided.'}
                    </p>
                    {report.reviewed_at && (
                      <p>
                        <strong>Reviewed on:</strong> {formatReportDate(report.reviewed_at)}
                      </p>
                    )}
                    {report.doctor_notes && !isPending && (
                      <p>
                        <strong>Doctor notes:</strong> {report.doctor_notes}
                      </p>
                    )}
                  </div>

                  {isPending && (
                    <div className="treatment-report-review">
                      <label htmlFor={`doctor-notes-${report.id}`}>
                        Doctor notes
                      </label>
                      <textarea
                        id={`doctor-notes-${report.id}`}
                        rows={3}
                        placeholder="Add your review notes (optional)..."
                        value={reviewNotes[report.id] ?? report.doctor_notes ?? ''}
                        onChange={(event) =>
                          setReviewNotes((previous) => ({
                            ...previous,
                            [report.id]: event.target.value,
                          }))
                        }
                        disabled={isReviewing}
                      />

                      <div className="treatment-report-actions">
                        <button
                          type="button"
                          className="prescription-save-btn"
                          onClick={() => handleReviewReport(report.id, 'CONFIRMED')}
                          disabled={isReviewing}
                        >
                          {isReviewing ? 'Saving...' : 'Confirm Completion'}
                        </button>

                        <button
                          type="button"
                          className="prescription-cancel-btn"
                          onClick={() => handleReviewReport(report.id, 'REJECTED')}
                          disabled={isReviewing}
                        >
                          Reject Report
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        )}
      </div>

      {/* EXISTING PRESCRIPTIONS */}
      <div className="prescriptions-list-section">

        <div className="prescriptions-list-heading">
          <div>
            <h3>Existing Prescriptions</h3>
            <p>Review prescriptions created under your account.</p>
          </div>

          <span>{filteredPrescriptions.length} Records</span>
        </div>

        <div className="prescription-search">
          <Search size={18} />

          <input
            type="text"
            placeholder="Search patient or prescription..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </div>

        {filteredPrescriptions.length === 0 ? (
          <div className="prescription-empty">
            <FileText size={40} />
            <h4>No prescriptions found</h4>
            <p>Prescriptions you create will appear here.</p>
          </div>
        ) : (
          <div className="prescription-table-wrapper">
            <table className="prescription-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Patient</th>
                  <th>Prescription Date</th>
                  <th>Expiry Date</th>
                  <th>Status</th>
                  <th>Medicines</th>
                  <th>Action</th>
                </tr>
              </thead>

              <tbody>
                {filteredPrescriptions.map((item) => (
                  <tr key={item.id}>
                    <td>#{item.id}</td>

                    <td>
                      <div className="prescription-patient">
                        <UserRound size={17} />
                        {getPatientName(item)}
                      </div>
                    </td>

                    <td>{formatDate(item.prescription_date)}</td>
                    <td>{formatDate(item.expiry_date)}</td>

                    <td>
                      <span
                        className={`prescription-status ${(
                          item.status || 'UNKNOWN'
                        ).toLowerCase()}`}
                      >
                        {item.status || 'UNKNOWN'}
                      </span>
                    </td>

                    <td>{item.medicines?.length || 0}</td>

                    <td>
                      <button
                        type="button"
                        className="view-prescription-btn"
                        onClick={() => setSelectedPrescription(item)}
                      >
                        <Eye size={16} />
                        View
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

      </div>

      {/* PRESCRIPTION DETAILS */}
      {selectedPrescription && (
        <div className="prescription-modal-backdrop">
          <div className="prescription-modal">

            <div className="prescription-modal-heading">
              <div>
                <h3>Prescription #{selectedPrescription.id}</h3>
                <p>{getPatientName(selectedPrescription)}</p>
              </div>

              <button
                type="button"
                onClick={() => setSelectedPrescription(null)}
              >
                <X size={21} />
              </button>
            </div>

            <div className="prescription-modal-body">

              <p>
                <strong>Prescription Date:</strong>{' '}
                {formatDate(selectedPrescription.prescription_date)}
              </p>

              <p>
                <strong>Expiry Date:</strong>{' '}
                {formatDate(selectedPrescription.expiry_date)}
              </p>

              <p>
                <strong>Status:</strong>{' '}
                {selectedPrescription.status}
              </p>

              <p>
                <strong>Notes:</strong>{' '}
                {selectedPrescription.notes || 'No notes available.'}
              </p>

              <h4>Prescribed Medicines</h4>

              {selectedPrescription.medicines?.length ? (
                selectedPrescription.medicines.map((medicine) => (
                  <div
                    className="prescription-detail-medicine"
                    key={medicine.id}
                  >
                    <strong>{medicine.medicine_name}</strong>
                    <p>Dosage: {medicine.dosage}</p>
                    <p>Frequency: {medicine.frequency}</p>
                    <p>Duration: {medicine.duration}</p>
                    <p>
                      Instructions:{' '}
                      {medicine.instructions || 'No instructions'}
                    </p>
                  </div>
                ))
              ) : (
                <p>No medicines available for this prescription.</p>
              )}

            </div>

          </div>
        </div>
      )}

    </div>
  )
}

export default DoctorPrescriptions
