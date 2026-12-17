
import { useCallback, useEffect, useMemo, useState } from 'react'
import { apiRequest } from '../../services/api'
import './HospitalReports.css'

const asList = (data) => {
  if (Array.isArray(data)) return data
  return Array.isArray(data?.results) ? data.results : []
}

const todayISO = () => {
  const today = new Date()
  const year = today.getFullYear()
  const month = String(today.getMonth() + 1).padStart(2, '0')
  const day = String(today.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

const startOfMonthISO = () => {
  const today = new Date()
  return `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-01`
}

const dateInRange = (value, from, to) => {
  if (!value) return false
  const date = String(value).slice(0, 10)
  if (from && date < from) return false
  if (to && date > to) return false
  return true
}

const formatDate = (value) => {
  if (!value) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return String(value)
  return date.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })
}

const percent = (value, total) =>
  total ? Math.round((value / total) * 100) : 0

const StatCard = ({ label, value, note, icon, tone }) => (
  <article className="hospital-report-stat">
    <div className={`hospital-report-stat-icon ${tone}`}>
      <i className={`bi ${icon}`} />
    </div>
    <div className="hospital-report-stat-copy">
      <span>{label}</span>
      <strong>{value}</strong>
      <small>{note}</small>
    </div>
  </article>
)

const MetricBar = ({ label, value, total, tone = 'blue' }) => (
  <div className="hospital-report-metric">
    <div className="hospital-report-metric-heading">
      <span>{label}</span>
      <strong>
        {value} <small>({percent(value, total)}%)</small>
      </strong>
    </div>
    <div className="hospital-report-progress">
      <span
        className={tone}
        style={{ width: `${percent(value, total)}%` }}
      />
    </div>
  </div>
)

const HospitalReports = () => {
  const [data, setData] = useState({
    appointments: [],
    patients: [],
    doctors: [],
    departments: [],
    beds: [],
    ambulances: [],
    requests: [],
    incidents: [],
    reportLogs: [],
  })

  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [errors, setErrors] = useState([])

  const [fromDate, setFromDate] = useState(startOfMonthISO)
  const [toDate, setToDate] = useState(todayISO)

  const loadReports = useCallback(async (isRefresh = false) => {
    if (isRefresh) {
      setRefreshing(true)
    } else {
      setLoading(true)
    }

    const endpoints = [
      ['appointments', 'appointments/'],
      ['patients', 'patients/'],
      ['doctors', 'doctors/'],
      ['departments', 'departments/'],
      ['beds', 'beds/'],
      ['ambulances', 'ambulances/'],
      ['requests', 'ambulances/requests/manage/'],
      ['incidents', 'ambulances/incidents/'],
      ['reportLogs', 'reports/'],
    ]

    const results = await Promise.allSettled(
      endpoints.map(([, endpoint]) => apiRequest(endpoint))
    )

    const nextData = {}
    const nextErrors = []

    results.forEach((result, index) => {
      const [key, endpoint] = endpoints[index]

      if (result.status === 'fulfilled') {
        nextData[key] = asList(result.value)
      } else {
        nextData[key] = []
        nextErrors.push(
          `${endpoint}: ${result.reason?.message || 'Unable to load data'}`
        )
      }
    })

    setData(nextData)
    setErrors(nextErrors)
    setLoading(false)
    setRefreshing(false)
  }, [])

 useEffect(() => {
  const timer = setTimeout(() => {
    loadReports()
  }, 0)

  return () => clearTimeout(timer)
}, [loadReports])
  const filteredAppointments = useMemo(
    () =>
      data.appointments.filter((item) =>
        dateInRange(item.appointment_date, fromDate, toDate)
      ),
    [data.appointments, fromDate, toDate]
  )

  const filteredRequests = useMemo(
    () =>
      data.requests.filter((item) =>
        dateInRange(item.created_at, fromDate, toDate)
      ),
    [data.requests, fromDate, toDate]
  )

  const filteredIncidents = useMemo(
    () =>
      data.incidents.filter((item) =>
        dateInRange(item.created_at, fromDate, toDate)
      ),
    [data.incidents, fromDate, toDate]
  )

  const appointmentCounts = {
    pending: filteredAppointments.filter(
      (item) => item.status === 'PENDING'
    ).length,

    confirmed: filteredAppointments.filter(
      (item) => item.status === 'CONFIRMED'
    ).length,

    completed: filteredAppointments.filter(
      (item) => item.status === 'COMPLETED'
    ).length,

    cancelled: filteredAppointments.filter(
      (item) => item.status === 'CANCELLED'
    ).length,
  }

  const bedCounts = {
    available: data.beds.filter(
      (item) => item.status === 'AVAILABLE'
    ).length,

    occupied: data.beds.filter(
      (item) => item.status === 'OCCUPIED'
    ).length,

    maintenance: data.beds.filter(
      (item) => item.status === 'MAINTENANCE'
    ).length,
  }

  const ambulanceCounts = {
    available: data.ambulances.filter(
      (item) => item.status === 'AVAILABLE'
    ).length,

    onTrip: data.ambulances.filter(
      (item) => item.status === 'ON_TRIP'
    ).length,

    maintenance: data.ambulances.filter(
      (item) => item.status === 'MAINTENANCE'
    ).length,
  }

  const exportCSV = () => {
    const rows = [
      ['LIFORA Hospital Report', 'Value'],
      ['Report period', `${fromDate || 'All dates'} to ${toDate || 'All dates'}`],
      ['Total doctors', data.doctors.length],
      ['Total patients', data.patients.length],
      ['Total departments', data.departments.length],
      ['Total beds', data.beds.length],
      ['Available beds', bedCounts.available],
      ['Occupied beds', bedCounts.occupied],
      ['Beds under maintenance', bedCounts.maintenance],
      ['Total ambulances', data.ambulances.length],
      ['Available ambulances', ambulanceCounts.available],
      ['Ambulances on trip', ambulanceCounts.onTrip],
      ['Ambulances under maintenance', ambulanceCounts.maintenance],
      ['Appointments in selected period', filteredAppointments.length],
      ['Pending appointments', appointmentCounts.pending],
      ['Confirmed appointments', appointmentCounts.confirmed],
      ['Completed appointments', appointmentCounts.completed],
      ['Cancelled appointments', appointmentCounts.cancelled],
      ['Ambulance requests in selected period', filteredRequests.length],
      ['Emergency incidents in selected period', filteredIncidents.length],
    ]

    const csv = rows
      .map((row) =>
        row
          .map((cell) => `"${String(cell ?? '').replace(/"/g, '""')}"`)
          .join(',')
      )
      .join('\n')

    const blob = new Blob([csv], {
      type: 'text/csv;charset=utf-8;',
    })

    const url = URL.createObjectURL(blob)
    const anchor = document.createElement('a')

    anchor.href = url
    anchor.download = `lifora-hospital-report-${todayISO()}.csv`

    document.body.appendChild(anchor)
    anchor.click()
    anchor.remove()

    URL.revokeObjectURL(url)
  }

  const totalBeds = data.beds.length
  const totalAmbulances = data.ambulances.length

  const reportHistory = [...data.reportLogs].sort(
    (a, b) =>
      new Date(b.generated_at || 0) -
      new Date(a.generated_at || 0)
  )

  if (loading) {
    return (
      <div className="hospital-reports">
        <div className="hospital-reports-loading">
          <span
            className="spinner-border text-primary"
            role="status"
          />
          <p>Loading hospital reports from your database...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="hospital-reports">

      {/* HEADER */}
      <div className="hospital-reports-header">
        <div>
          <span className="hospital-reports-eyebrow">
            HOSPITAL ANALYTICS
          </span>

          <h2>Hospital Reports</h2>

          <p>
            Monitor hospital activity and resource usage using live LIFORA records.
          </p>
        </div>

        <div className="hospital-reports-actions">
          <button
            type="button"
            className="btn btn-outline-primary"
            onClick={() => loadReports(true)}
            disabled={refreshing}
          >
            <i className={`bi bi-arrow-clockwise me-2 ${refreshing ? 'hospital-reports-spin' : ''}`} />
            {refreshing ? 'Refreshing...' : 'Refresh'}
          </button>

          <button
            type="button"
            className="btn btn-primary"
            onClick={exportCSV}
          >
            <i className="bi bi-download me-2" />
            Export CSV
          </button>
        </div>
      </div>

      {/* API ERRORS */}
      {errors.length > 0 && (
        <div className="alert alert-warning hospital-reports-alert">
          <strong>Some report data could not be loaded.</strong>

          <ul className="mb-0 mt-2">
            {errors.map((message) => (
              <li key={message}>{message}</li>
            ))}
          </ul>

          <small>
            Cards for unavailable endpoints may show zero. Check the API permissions and server response.
          </small>
        </div>
      )}

      {/* DATE FILTER */}
      <section className="hospital-reports-filter">
        <div>
          <label htmlFor="hospital-report-from">From date</label>

          <input
            id="hospital-report-from"
            type="date"
            value={fromDate}
            max={toDate || undefined}
            onChange={(event) => setFromDate(event.target.value)}
          />
        </div>

        <div>
          <label htmlFor="hospital-report-to">To date</label>

          <input
            id="hospital-report-to"
            type="date"
            value={toDate}
            min={fromDate || undefined}
            max={todayISO()}
            onChange={(event) => setToDate(event.target.value)}
          />
        </div>

        <button
          type="button"
          className="btn btn-light"
          onClick={() => {
            setFromDate('')
            setToDate('')
          }}
        >
          Clear date filter
        </button>

        <span className="hospital-reports-period">
          Date filter applies to appointments, ambulance requests and incidents.
        </span>
      </section>

      {/* SUMMARY CARDS */}
      <section className="hospital-report-stat-grid">
        <StatCard
          label="Total Patients"
          value={data.patients.length}
          note="Patient records"
          icon="bi-people"
          tone="blue"
        />

        <StatCard
          label="Total Doctors"
          value={data.doctors.length}
          note="Doctor records"
          icon="bi-person-badge"
          tone="teal"
        />

        <StatCard
          label="Departments"
          value={data.departments.length}
          note="Hospital departments"
          icon="bi-diagram-3"
          tone="purple"
        />

        <StatCard
          label="Appointments"
          value={filteredAppointments.length}
          note="Within selected period"
          icon="bi-calendar2-check"
          tone="orange"
        />
      </section>

      <div className="hospital-reports-grid">

        {/* APPOINTMENT ANALYTICS */}
        <section className="hospital-report-panel">
          <div className="hospital-report-panel-heading">
            <div>
              <h3>Appointment Analytics</h3>
              <p>Appointment status breakdown for the selected period.</p>
            </div>

            <span className="hospital-report-total">
              {filteredAppointments.length} total
            </span>
          </div>

          <MetricBar
            label="Pending"
            value={appointmentCounts.pending}
            total={filteredAppointments.length}
            tone="orange"
          />

          <MetricBar
            label="Confirmed"
            value={appointmentCounts.confirmed}
            total={filteredAppointments.length}
            tone="blue"
          />

          <MetricBar
            label="Completed"
            value={appointmentCounts.completed}
            total={filteredAppointments.length}
            tone="green"
          />

          <MetricBar
            label="Cancelled"
            value={appointmentCounts.cancelled}
            total={filteredAppointments.length}
            tone="red"
          />
        </section>

        {/* BED OCCUPANCY */}
        <section className="hospital-report-panel">
          <div className="hospital-report-panel-heading">
            <div>
              <h3>Bed Occupancy</h3>
              <p>Current bed availability and utilization.</p>
            </div>

            <span className="hospital-report-total">
              {totalBeds} total
            </span>
          </div>

          <MetricBar
            label="Available"
            value={bedCounts.available}
            total={totalBeds}
            tone="green"
          />

          <MetricBar
            label="Occupied"
            value={bedCounts.occupied}
            total={totalBeds}
            tone="blue"
          />

          <MetricBar
            label="Maintenance"
            value={bedCounts.maintenance}
            total={totalBeds}
            tone="orange"
          />

          <div className="hospital-report-footnote">
            Occupancy rate:{' '}
            <strong>{percent(bedCounts.occupied, totalBeds)}%</strong>
          </div>
        </section>

        {/* AMBULANCE FLEET */}
        <section className="hospital-report-panel">
          <div className="hospital-report-panel-heading">
            <div>
              <h3>Ambulance Fleet</h3>
              <p>Current ambulance fleet status.</p>
            </div>

            <span className="hospital-report-total">
              {totalAmbulances} total
            </span>
          </div>

          <MetricBar
            label="Available"
            value={ambulanceCounts.available}
            total={totalAmbulances}
            tone="green"
          />

          <MetricBar
            label="On trip"
            value={ambulanceCounts.onTrip}
            total={totalAmbulances}
            tone="blue"
          />

          <MetricBar
            label="Maintenance"
            value={ambulanceCounts.maintenance}
            total={totalAmbulances}
            tone="orange"
          />
        </section>

        {/* EMERGENCY ACTIVITY */}
        <section className="hospital-report-panel hospital-report-activity">
          <div className="hospital-report-panel-heading">
            <div>
              <h3>Emergency Activity</h3>
              <p>Requests and incidents created during the selected period.</p>
            </div>
          </div>

          <div className="hospital-report-activity-stats">
            <div>
              <span>Ambulance Requests</span>
              <strong>{filteredRequests.length}</strong>
            </div>

            <div>
              <span>Emergency Incidents</span>
              <strong>{filteredIncidents.length}</strong>
            </div>

            <div>
              <span>Active Incidents</span>
              <strong>
                {
                  filteredIncidents.filter(
                    (item) =>
                      !['RESOLVED', 'CANCELLED'].includes(item.status)
                  ).length
                }
              </strong>
            </div>
          </div>
        </section>
      </div>

      {/* REPORT HISTORY */}
      <section className="hospital-report-panel hospital-report-history">
        <div className="hospital-report-panel-heading">
          <div>
            <h3>Report History</h3>
            <p>Report log records available to your hospital account.</p>
          </div>

          <span className="hospital-report-total">
            {reportHistory.length} logs
          </span>
        </div>

        {reportHistory.length === 0 ? (
          <div className="hospital-report-empty">
            <i className="bi bi-file-earmark-bar-graph" />

            <strong>No report logs available</strong>

            <span>
              Generated report history will appear here when records exist.
            </span>
          </div>
        ) : (
          <div className="table-responsive">
            <table className="table align-middle hospital-report-table">
              <thead>
                <tr>
                  <th>Report ID</th>
                  <th>Report Type</th>
                  <th>Generated By</th>
                  <th>Generated At</th>
                  <th>Description</th>
                </tr>
              </thead>

              <tbody>
                {reportHistory.map((report) => (
                  <tr key={report.id}>
                    <td>#{report.id}</td>

                    <td>
                      <span className="hospital-report-type">
                        {String(report.report_type || '—').replaceAll('_', ' ')}
                      </span>
                    </td>

                    <td>{report.generated_by || '—'}</td>

                    <td>{formatDate(report.generated_at)}</td>

                    <td>{report.description || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <p className="hospital-report-disclaimer">
        <i className="bi bi-info-circle me-2" />
        Statistics are calculated from the records returned by your connected LIFORA APIs. Report history displays backend ReportLog entries; CSV export is generated in the browser.
      </p>
    </div>
  )
}

export default HospitalReports
