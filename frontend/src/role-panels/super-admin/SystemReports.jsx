
import { useEffect, useState, useCallback } from 'react'
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer
} from 'recharts'
import { apiRequest } from '../../services/api'
import * as XLSX from 'xlsx'
import jsPDF from 'jspdf'
import autoTable from 'jspdf-autotable'

const SystemReports = () => {
  const [report, setReport] = useState(null)
  const [hospitals, setHospitals] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const [filters, setFilters] = useState({
    hospital_id: '',
    city: '',
    state: '',
    start_date: '',
    end_date: ''
  })

  const loadHospitals = useCallback(async () => {
    try {
      const data = await apiRequest('hospitals/')
      setHospitals(Array.isArray(data) ? data : data.results || [])
    } catch (err) {
      console.error('Hospital loading failed:', err)
    }
  }, [])

  const loadReports = useCallback(async (selectedFilters) => {
    setLoading(true)
    setError('')

    try {
      const params = new URLSearchParams()

      Object.entries(selectedFilters).forEach(([key, value]) => {
        if (value) params.append(key, value)
      })

      const query = params.toString()
      const data = await apiRequest(
        `reports/system-reports/${query ? `?${query}` : ''}`
      )

      setReport(data)
    } catch (err) {
      setError(err.message || 'Unable to load system reports.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
  const timer = setTimeout(() => {
    loadHospitals()
  }, 0)

  return () => clearTimeout(timer)
}, [loadHospitals])

useEffect(() => {
  const timer = setTimeout(() => {
    loadReports({
      hospital_id: '',
      city: '',
      state: '',
      start_date: '',
      end_date: ''
    })
  }, 0)

  return () => clearTimeout(timer)
}, [loadReports])

  const handleFilterChange = (event) => {
    const { name, value } = event.target
    setFilters((previous) => ({
      ...previous,
      [name]: value
    }))
  }

  const handleApplyFilters = (event) => {
    event.preventDefault()
    loadReports(filters)
  }

  const summary = report?.summary || {}

const exportToPDF = () => {
  if (!report) return

  const doc = new jsPDF()

  doc.setFontSize(18)
  doc.text('LIFORA - System Report', 14, 20)

  doc.setFontSize(10)
  doc.text(`Generated: ${new Date().toLocaleDateString()}`, 14, 28)

  // Summary section
  const summaryRows = Object.entries(report.summary || {}).map(
    ([metric, value]) => [
      metric.replaceAll('_', ' ').toUpperCase(),
      typeof value === 'object' ? JSON.stringify(value) : String(value)
    ]
  )

  doc.setFontSize(13)
  doc.text('Network Overview', 14, 40)

  autoTable(doc, {
    startY: 45,
    head: [['Metric', 'Value']],
    body: summaryRows
  })

  // Hospital comparison section
  const hospitalRows = (report.hospital_comparison || []).map(
    (hospital) => [
      hospital.hospital_name,
      hospital.city,
      hospital.total_doctors,
      hospital.total_appointments,
      hospital.completed_appointments,
      hospital.emergency_cases,
      hospital.blood_donations,
      hospital.donated_units
    ]
  )

  doc.addPage()
  doc.setFontSize(13)
  doc.text('Hospital Performance', 14, 20)

  autoTable(doc, {
    startY: 25,
    head: [[
      'Hospital',
      'City',
      'Doctors',
      'Appointments',
      'Completed',
      'Emergencies',
      'Donations',
      'Units'
    ]],
    body: hospitalRows,
    styles: { fontSize: 7 }
  })

  // Monthly appointments section
  const monthlyRows = (report.monthly_appointments || []).map(
    (item) => [item.month, item.total]
  )

  doc.addPage()
  doc.setFontSize(13)
  doc.text('Monthly Appointments', 14, 20)

  autoTable(doc, {
    startY: 25,
    head: [['Month', 'Appointments']],
    body: monthlyRows
  })

  doc.save('LIFORA_System_Report.pdf')
}


const exportToExcel = () => {
  if (!report) return

  const summaryData = Object.entries(report.summary || {}).map(
    ([metric, value]) => ({
      Metric: metric.replaceAll('_', ' ').toUpperCase(),
      Value: typeof value === 'object' ? JSON.stringify(value) : value
    })
  )

  const hospitalData = (report.hospital_comparison || []).map(
    (hospital) => ({
      Hospital: hospital.hospital_name,
      City: hospital.city,
      State: hospital.state,
      Doctors: hospital.total_doctors,
      Appointments: hospital.total_appointments,
      Completed: hospital.completed_appointments,
      Emergencies: hospital.emergency_cases,
      Donations: hospital.blood_donations,
      UnitsDonated: hospital.donated_units
    })
  )

  const appointmentData = (report.monthly_appointments || []).map(
    (item) => ({
      Month: item.month,
      Appointments: item.total
    })
  )

  const workbook = XLSX.utils.book_new()

  const summarySheet = XLSX.utils.json_to_sheet(summaryData)
  const hospitalSheet = XLSX.utils.json_to_sheet(hospitalData)
  const appointmentSheet = XLSX.utils.json_to_sheet(appointmentData)

  XLSX.utils.book_append_sheet(workbook, summarySheet, 'Summary')
  XLSX.utils.book_append_sheet(workbook, hospitalSheet, 'Hospitals')
  XLSX.utils.book_append_sheet(workbook, appointmentSheet, 'Appointments')

  XLSX.writeFile(workbook, 'LIFORA_System_Report.xlsx')
}


  const cards = [
    ['Hospitals', summary.total_hospitals],
    ['Doctors', summary.total_doctors],
    ['Patients', summary.total_patients],
    ['Appointments', summary.total_appointments],
    ['Emergency Cases', summary.total_emergency_cases],
    ['Blood Donations', summary.total_blood_donations],
    ['Blood Requests', summary.total_blood_requests],
    ['Blood Donors', summary.total_blood_donors]
  ]

  if (loading) {
    return <div className="container-fluid p-4">Loading system reports...</div>
  }

  return (
    <div className="container-fluid p-4">
      <div className="mb-4">
        <h2 className="fw-bold">System Reports</h2>
        <p className="text-muted">
          Monitor performance across the entire LIFORA hospital network.
        </p>
      </div>

      {error && <div className="alert alert-danger">{error}</div>}

      <form onSubmit={handleApplyFilters} className="card border-0 shadow-sm p-3 mb-4">
        <h5 className="mb-3">Report Filters</h5>

        <div className="row g-3">
          <div className="col-md-4">
            <label className="form-label">Hospital</label>
            <select
              className="form-select"
              name="hospital_id"
              value={filters.hospital_id}
              onChange={handleFilterChange}
            >
              <option value="">All Hospitals</option>
              {hospitals.map((hospital) => (
                <option key={hospital.id} value={hospital.id}>
                  {hospital.name}
                </option>
              ))}
            </select>
          </div>

          <div className="col-md-4">
            <label className="form-label">City</label>
            <input
              className="form-control"
              name="city"
              value={filters.city}
              onChange={handleFilterChange}
              placeholder="Enter city"
            />
          </div>

          <div className="col-md-4">
            <label className="form-label">State</label>
            <input
              className="form-control"
              name="state"
              value={filters.state}
              onChange={handleFilterChange}
              placeholder="Enter state"
            />
          </div>

          <div className="col-md-4">
            <label className="form-label">Start Date</label>
            <input
              type="date"
              className="form-control"
              name="start_date"
              value={filters.start_date}
              onChange={handleFilterChange}
            />
          </div>

          <div className="col-md-4">
            <label className="form-label">End Date</label>
            <input
              type="date"
              className="form-control"
              name="end_date"
              value={filters.end_date}
              onChange={handleFilterChange}
            />
          </div>

          <div className="col-md-4 d-flex align-items-end">
            <button className="btn btn-primary w-100" type="submit">
              Apply Filters
            </button>
          </div>
        </div>
      </form>

      <div className="d-flex justify-content-between align-items-center mb-3 flex-wrap gap-2">
  <h5 className="fw-bold mb-0">Network Overview</h5>

  <div className="d-flex gap-2 flex-wrap">

  <button
    type="button"
    className="btn btn-success"
    onClick={exportToExcel}
    disabled={!report}
  >
    <i className="bi bi-file-earmark-excel me-2"></i>
    Download Excel
  </button>

  <button
    type="button"
    className="btn btn-danger"
    onClick={exportToPDF}
    disabled={!report}
  >
    <i className="bi bi-file-earmark-pdf me-2"></i>
    Download PDF
  </button>

</div>
</div>

      <div className="row g-3 mb-4">
        {cards.map(([label, value]) => (
          <div className="col-sm-6 col-xl-3" key={label}>
            <div className="card border-0 shadow-sm h-100 p-3">
              <div className="text-muted small">{label}</div>
              <h3 className="fw-bold mb-0">{value ?? 0}</h3>
            </div>
          </div>
        ))}
      </div>

      <div className="row g-3 mb-4">
        <div className="col-lg-6">
          <div className="card border-0 shadow-sm p-3 h-100">
            <h5 className="fw-bold mb-3">Monthly Appointments</h5>
            <div style={{ width: '100%', height: 300 }}>
              <ResponsiveContainer>
                <BarChart data={report?.monthly_appointments || []}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="month" />
                  <YAxis allowDecimals={false} />
                  <Tooltip />
                  <Bar dataKey="total" fill="#176B87" radius={[5, 5, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        <div className="col-lg-6">
          <div className="card border-0 shadow-sm p-3 h-100">
            <h5 className="fw-bold mb-3">Hospital Comparison</h5>
            <div style={{ width: '100%', height: 300 }}>
              <ResponsiveContainer>
                <BarChart data={report?.hospital_comparison || []}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="hospital_name" />
                  <YAxis allowDecimals={false} />
                  <Tooltip />
                  <Bar dataKey="total_appointments" fill="#40A99A" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      </div>

      <div className="card border-0 shadow-sm p-3 mb-4">
        <h5 className="fw-bold mb-3">Hospital Performance Details</h5>
        <div className="table-responsive">
          <table className="table table-hover align-middle">
            <thead>
              <tr>
                <th>Hospital</th>
                <th>City</th>
                <th>Doctors</th>
                <th>Appointments</th>
                <th>Completed</th>
                <th>Emergencies</th>
                <th>Donations</th>
                <th>Units Donated</th>
              </tr>
            </thead>
            <tbody>
              {(report?.hospital_comparison || []).map((hospital) => (
                <tr key={hospital.hospital_id}>
                  <td className="fw-semibold">{hospital.hospital_name}</td>
                  <td>{hospital.city}</td>
                  <td>{hospital.total_doctors}</td>
                  <td>{hospital.total_appointments}</td>
                  <td>{hospital.completed_appointments}</td>
                  <td>{hospital.emergency_cases}</td>
                  <td>{hospital.blood_donations}</td>
                  <td>{hospital.donated_units}</td>
                </tr>
              ))}
              {!report?.hospital_comparison?.length && (
                <tr>
                  <td colSpan="8" className="text-center text-muted">
                    No hospital data available.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}

export default SystemReports
