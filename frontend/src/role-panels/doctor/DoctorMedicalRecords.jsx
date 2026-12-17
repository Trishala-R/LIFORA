
import { useMemo, useState } from 'react'
import {
  ClipboardList,
  Search,
  CalendarDays,
  UserRound,
  Activity,
  CalendarCheck,
  FileText,
  Stethoscope,
  Clock3,
  ChevronRight,
} from 'lucide-react'

import './DoctorMedicalRecords.css'

const DoctorMedicalRecords = ({ records = [] }) => {
  const [searchTerm, setSearchTerm] = useState('')

  const today = new Date()
  const todayString = [
    today.getFullYear(),
    String(today.getMonth() + 1).padStart(2, '0'),
    String(today.getDate()).padStart(2, '0'),
  ].join('-')

  const upcomingFollowUps = records.filter(
    (record) =>
      record.follow_up_date &&
      record.follow_up_date >= todayString
  )

  const latestVisit = records.reduce((latest, record) => {
    if (!latest || record.visit_date > latest.visit_date) {
      return record
    }
    return latest
  }, null)

  const filteredRecords = useMemo(() => {
    const search = searchTerm.toLowerCase().trim()

    return records.filter((record) => {
      const patientName = (
        record.patient_name ||
        record.patient_details?.name ||
        record.patient?.name ||
        'Patient'
      ).toLowerCase()

      const diagnosis = (record.diagnosis || '').toLowerCase()
      const symptoms = (record.symptoms || '').toLowerCase()

      return (
        patientName.includes(search) ||
        diagnosis.includes(search) ||
        symptoms.includes(search)
      )
    })
  }, [records, searchTerm])

  const formatDate = (date) => {
    if (!date) return 'Not scheduled'

    return new Date(`${date}T00:00:00`).toLocaleDateString(
      'en-IN',
      {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      }
    )
  }

  return (
    <div className="doctor-records-page">

      {/* PAGE HEADING */}
      <div className="records-page-heading">
        <div>
          <span className="records-eyebrow">
            DOCTOR WORKSPACE
          </span>
          <h2>Medical Records</h2>
          <p>
            Manage and review your patient consultation records.
          </p>
        </div>

        <div className="records-heading-icon">
          <ClipboardList size={30} />
        </div>
      </div>

      {/* SUMMARY CARDS */}
      <div className="records-summary-grid">

        <div className="records-summary-card">
          <div className="records-summary-icon blue">
            <FileText size={22} />
          </div>
          <div>
            <span>Total Records</span>
            <h3>{records.length}</h3>
            <small>Medical records created</small>
          </div>
        </div>

        <div className="records-summary-card">
          <div className="records-summary-icon teal">
            <CalendarCheck size={22} />
          </div>
          <div>
            <span>Upcoming Follow-ups</span>
            <h3>{upcomingFollowUps.length}</h3>
            <small>Scheduled patient visits</small>
          </div>
        </div>

        <div className="records-summary-card">
          <div className="records-summary-icon purple">
            <Activity size={22} />
          </div>
          <div>
            <span>Latest Visit</span>
            <h3 className="latest-visit-value">
              {latestVisit ? formatDate(latestVisit.visit_date) : '—'}
            </h3>
            <small>Most recent consultation</small>
          </div>
        </div>

      </div>

      {/* RECORDS CONTENT */}
      <div className="records-content-section">

        <div className="records-content-heading">
          <div>
            <h3>Patient Records</h3>
            <p>All medical records assigned to you.</p>
          </div>

          <span className="records-count">
            {filteredRecords.length} Records
          </span>
        </div>

        {/* SEARCH */}
        <div className="records-search-wrapper">
          <Search size={19} />
          <input
            type="text"
            placeholder="Search patient, diagnosis or symptoms..."
            value={searchTerm}
            onChange={(event) => setSearchTerm(event.target.value)}
          />
        </div>

        {/* EMPTY STATE */}
        {filteredRecords.length === 0 ? (
          <div className="records-empty-state">
            <ClipboardList size={42} />
            <h4>No medical records found</h4>
            <p>
              Try another search or check back when records are available.
            </p>
          </div>
        ) : (

          /* MEDICAL RECORD CARDS */
          <div className="records-list">

            {filteredRecords.map((record) => {
              const patientName =
                record.patient_name ||
                record.patient_details?.name ||
                record.patient?.name ||
                'Patient'

              const hasFollowUp =
                record.follow_up_date &&
                record.follow_up_date >= todayString

              return (
                <article
                  className="medical-record-card"
                  key={record.id}
                >

                  <div className="medical-record-top">

                    <div className="record-number">
                      <div className="record-file-icon">
                        <ClipboardList size={20} />
                      </div>

                      <div>
                        <span>MEDICAL RECORD</span>
                        <strong>#{record.id}</strong>
                      </div>
                    </div>

                    <span
                      className={`record-status ${
                        hasFollowUp ? 'scheduled' : 'completed'
                      }`}
                    >
                      {hasFollowUp
                        ? 'Follow-up scheduled'
                        : 'Consultation recorded'}
                    </span>

                  </div>

                  <div className="record-main-info">
                    <h3>
                      {record.diagnosis || 'Diagnosis not available'}
                    </h3>

                    <div className="record-meta">
                      <span>
                        <UserRound size={16} />
                        {patientName}
                      </span>

                      <span>
                        <CalendarDays size={16} />
                        {formatDate(record.visit_date)}
                      </span>
                    </div>
                  </div>

                  <div className="record-details-grid">

                    <div className="record-detail-item">
                      <div className="record-detail-title">
                        <Activity size={17} />
                        <strong>Symptoms</strong>
                      </div>

                      <p>
                        {record.symptoms || 'No symptoms recorded.'}
                      </p>
                    </div>

                    <div className="record-detail-item">
                      <div className="record-detail-title">
                        <Stethoscope size={17} />
                        <strong>Treatment Notes</strong>
                      </div>

                      <p>
                        {record.treatment_notes ||
                          'No treatment notes available.'}
                      </p>
                    </div>

                  </div>

                  {record.follow_up_date && (
                    <div className="record-followup">

                      <div className="followup-icon">
                        <Clock3 size={18} />
                      </div>

                      <div>
                        <span>FOLLOW-UP DATE</span>
                        <strong>
                          {formatDate(record.follow_up_date)}
                        </strong>
                      </div>

                      <ChevronRight
                        size={19}
                        className="followup-arrow"
                      />

                    </div>
                  )}

                </article>
              )
            })}

          </div>
        )}

      </div>
    </div>
  )
}

export default DoctorMedicalRecords
