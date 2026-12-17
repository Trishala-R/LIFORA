import { useCallback, useEffect, useMemo, useState } from 'react'
import { apiRequest } from '../../services/api'
import './BedsAmbulancesManagement.css'

const emptyBed = { bed_number: '', bed_type: 'GENERAL', status: 'AVAILABLE', patient: '' }
const emptyAmbulance = {
  vehicle_number: '', ambulance_type: 'BASIC', driver_name: '', driver_phone: '', status: 'AVAILABLE', assigned_emergency: '',
}

const asList = (data) => Array.isArray(data) ? data : data?.results || []
const labelFor = (value, choices) => choices[value] || value || '—'
const bedTypes = { GENERAL: 'General Ward', PRIVATE: 'Private Room', ICU: 'ICU', EMERGENCY: 'Emergency' }
const bedStatuses = { AVAILABLE: 'Available', OCCUPIED: 'Occupied', MAINTENANCE: 'Under Maintenance' }
const ambulanceTypes = { BASIC: 'Basic Life Support', ADVANCED: 'Advanced Life Support', ICU: 'ICU Ambulance' }
const ambulanceStatuses = { AVAILABLE: 'Available', ON_TRIP: 'On Trip', MAINTENANCE: 'Under Maintenance' }
const requestStatuses = ['PENDING', 'ACCEPTED', 'DISPATCHED', 'COMPLETED', 'CANCELLED']

const BedsAmbulancesManagement = () => {
  const [section, setSection] = useState('beds')
  const [beds, setBeds] = useState([])
  const [ambulances, setAmbulances] = useState([])
  const [requests, setRequests] = useState([])
  const [incidents, setIncidents] = useState([])
  const [patients, setPatients] = useState([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('ALL')
  const [modal, setModal] = useState('')
  const [editingId, setEditingId] = useState(null)
  const [bedForm, setBedForm] = useState(emptyBed)
  const [ambulanceForm, setAmbulanceForm] = useState(emptyAmbulance)
  const [requestEdits, setRequestEdits] = useState({})

  const loadData = useCallback(async () => {
    setError('')
    try {
      const results = await Promise.allSettled([
        apiRequest('beds/'),
        apiRequest('ambulances/'),
        apiRequest('ambulances/requests/manage/'),
        apiRequest('ambulances/incidents/'),
        apiRequest('patients/'),
      ])
      const [bedResult, ambulanceResult, requestResult, incidentResult, patientResult] = results
      const failures = []
      const read = (result, name) => {
        if (result.status === 'fulfilled') return asList(result.value)
        failures.push(`${name}: ${result.reason?.message || 'Unable to load'}`)
        return []
      }
      setBeds(read(bedResult, 'Beds'))
      setAmbulances(read(ambulanceResult, 'Ambulances'))
      setRequests(read(requestResult, 'Ambulance requests'))
      setIncidents(read(incidentResult, 'Emergency incidents'))
      setPatients(read(patientResult, 'Patients'))
      if (failures.length) setError(failures.join(' | '))
    } catch (err) {
      setError(err.message || 'Unable to load bed and ambulance data.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    const timer = setTimeout(() => loadData(), 0)
    return () => clearTimeout(timer)
  }, [loadData])

  const stats = useMemo(() => ({
    totalBeds: beds.length,
    availableBeds: beds.filter((item) => item.status === 'AVAILABLE').length,
    occupiedBeds: beds.filter((item) => item.status === 'OCCUPIED').length,
    totalAmbulances: ambulances.length,
    availableAmbulances: ambulances.filter((item) => item.status === 'AVAILABLE').length,
    activeRequests: requests.filter((item) => ['PENDING', 'ACCEPTED', 'DISPATCHED'].includes(item.status)).length,
  }), [beds, ambulances, requests])

  const filteredBeds = useMemo(() => beds.filter((item) => {
    const term = search.toLowerCase()
    const matchesSearch = `${item.bed_number || ''} ${item.patient || ''} ${item.id || ''}`.toLowerCase().includes(term)
    return matchesSearch && (statusFilter === 'ALL' || item.status === statusFilter)
  }), [beds, search, statusFilter])

  const filteredAmbulances = useMemo(() => ambulances.filter((item) => {
    const term = search.toLowerCase()
    const matchesSearch = `${item.vehicle_number || ''} ${item.driver_name || ''} ${item.driver_phone || ''}`.toLowerCase().includes(term)
    return matchesSearch && (statusFilter === 'ALL' || item.status === statusFilter)
  }), [ambulances, search, statusFilter])

  const closeModal = () => {
    setModal('')
    setEditingId(null)
    setBedForm(emptyBed)
    setAmbulanceForm(emptyAmbulance)
  }

  const openBedForm = (bed = null) => {
    setEditingId(bed?.id ?? null)
    setBedForm(bed ? {
      bed_number: bed.bed_number || '',
      bed_type: bed.bed_type || 'GENERAL',
      status: bed.status || 'AVAILABLE',
      patient: bed.patient ? String(bed.patient) : '',
    } : emptyBed)
    setModal('bed')
  }

  const openAmbulanceForm = (ambulance = null) => {
    setEditingId(ambulance?.id ?? null)
    setAmbulanceForm(ambulance ? {
      vehicle_number: ambulance.vehicle_number || '',
      ambulance_type: ambulance.ambulance_type || 'BASIC',
      driver_name: ambulance.driver_name || '',
      driver_phone: ambulance.driver_phone || '',
      status: ambulance.status || 'AVAILABLE',
    } : emptyAmbulance)
    setModal('ambulance')
  }

  const saveBed = async (event) => {
    event.preventDefault()
    setSaving(true)
    setError('')
    setSuccess('')
    const payload = {
      bed_number: bedForm.bed_number.trim(),
      bed_type: bedForm.bed_type,
      status: bedForm.status,
      patient: bedForm.patient ? Number(bedForm.patient) : null,
    }
    try {
      await apiRequest(editingId ? `beds/${editingId}/` : 'beds/', {
        method: editingId ? 'PATCH' : 'POST', body: JSON.stringify(payload),
      })
      closeModal()
      setSuccess(editingId ? 'Bed details updated.' : 'Bed added successfully.')
      await loadData()
    } catch (err) {
      setError(err.message || 'Unable to save bed.')
    } finally {
      setSaving(false)
    }
  }

  const saveAmbulance = async (event) => {
    event.preventDefault()
    setSaving(true)
    setError('')
    setSuccess('')
    const payload = {
      vehicle_number: ambulanceForm.vehicle_number.trim(),
      ambulance_type: ambulanceForm.ambulance_type,
      driver_name: ambulanceForm.driver_name.trim(),
      driver_phone: ambulanceForm.driver_phone.trim(),
      status: ambulanceForm.status,
    }
    try {
      await apiRequest(editingId ? `ambulances/${editingId}/` : 'ambulances/', {
        method: editingId ? 'PATCH' : 'POST', body: JSON.stringify(payload),
      })
      closeModal()
      setSuccess(editingId ? 'Ambulance details updated.' : 'Ambulance added successfully.')
      await loadData()
    } catch (err) {
      setError(err.message || 'Unable to save ambulance.')
    } finally {
      setSaving(false)
    }
  }

  const deleteItem = async (kind, item) => {
    const noun = kind === 'bed' ? 'bed' : 'ambulance'
    if (!window.confirm(`Delete ${noun} ${kind === 'bed' ? item.bed_number : item.vehicle_number}?`)) return
    setError('')
    setSuccess('')
    try {
      await apiRequest(`${kind === 'bed' ? 'beds' : 'ambulances'}/${item.id}/`, { method: 'DELETE' })
      setSuccess(`${noun[0].toUpperCase()}${noun.slice(1)} deleted.`)
      await loadData()
    } catch (err) {
      setError(err.message || `Unable to delete ${noun}.`)
    }
  }

  const updateRequest = async (request) => {
    const edit = requestEdits[request.id] || {}
    const payload = {
      status: edit.status || request.status,
      ambulance: edit.ambulance !== undefined ? (edit.ambulance ? Number(edit.ambulance) : null) : request.ambulance,
    }
    setError('')
    setSuccess('')
    try {
      await apiRequest(`ambulances/requests/manage/${request.id}/`, {
        method: 'PATCH', body: JSON.stringify(payload),
      })
      setSuccess(`Request #${request.id} updated.`)
      await loadData()
    } catch (err) {
      setError(err.message || 'Unable to update ambulance request.')
    }
  }

  const statusBadge = (status) => <span className={`lifora-resource-status status-${String(status || '').toLowerCase()}`}>{String(status || '—').replaceAll('_', ' ')}</span>

  return (
    <div className="lifora-resource-page">
      <div className="lifora-resource-heading">
        <div>
          <h2>Beds and Ambulances</h2>
          <p>Manage hospital beds, ambulance fleet, emergency requests and incidents.</p>
        </div>
        <button className="btn btn-outline-primary" type="button" onClick={loadData}>
          <i className="bi bi-arrow-clockwise me-2" />Refresh
        </button>
      </div>

      {error && <div className="alert alert-danger" role="alert">{error}</div>}
      {success && <div className="alert alert-success" role="status">{success}</div>}

      <div className="lifora-resource-stats">
        <div className="lifora-resource-stat"><span>Total Beds</span><strong>{stats.totalBeds}</strong><small>{stats.availableBeds} available</small></div>
        <div className="lifora-resource-stat"><span>Occupied Beds</span><strong>{stats.occupiedBeds}</strong><small>Current occupancy</small></div>
        <div className="lifora-resource-stat"><span>Ambulances</span><strong>{stats.totalAmbulances}</strong><small>{stats.availableAmbulances} available</small></div>
        <div className="lifora-resource-stat"><span>Active Requests</span><strong>{stats.activeRequests}</strong><small>Pending, accepted or dispatched</small></div>
      </div>

      <div className="lifora-resource-tabs" role="tablist" aria-label="Resource management sections">
        <button type="button" className={section === 'beds' ? 'active' : ''} onClick={() => { setSection('beds'); setSearch(''); setStatusFilter('ALL') }}><i className="bi bi-hospital me-2" />Bed Management</button>
        <button type="button" className={section === 'ambulances' ? 'active' : ''} onClick={() => { setSection('ambulances'); setSearch(''); setStatusFilter('ALL') }}><i className="bi bi-truck-front me-2" />Ambulance Fleet</button>
        <button type="button" className={section === 'requests' ? 'active' : ''} onClick={() => setSection('requests')}><i className="bi bi-clipboard2-pulse me-2" />Requests ({requests.length})</button>
        <button type="button" className={section === 'incidents' ? 'active' : ''} onClick={() => setSection('incidents')}><i className="bi bi-exclamation-triangle me-2" />Incidents ({incidents.length})</button>
      </div>

      {(section === 'beds' || section === 'ambulances') && (
        <div className="lifora-resource-toolbar">
          <div className="input-group lifora-resource-search">
            <span className="input-group-text"><i className="bi bi-search" /></span>
            <input className="form-control" value={search} onChange={(e) => setSearch(e.target.value)} placeholder={section === 'beds' ? 'Search bed number or patient ID...' : 'Search vehicle or driver...'} />
          </div>
          <select className="form-select lifora-resource-filter" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="ALL">All statuses</option>
            {(section === 'beds' ? Object.keys(bedStatuses) : Object.keys(ambulanceStatuses)).map((status) => <option key={status} value={status}>{labelFor(status, section === 'beds' ? bedStatuses : ambulanceStatuses)}</option>)}
          </select>
          <button className="btn btn-primary" type="button" onClick={() => section === 'beds' ? openBedForm() : openAmbulanceForm()}>
            <i className="bi bi-plus-lg me-2" />Add {section === 'beds' ? 'Bed' : 'Ambulance'}
          </button>
        </div>
      )}

      {loading ? <div className="lifora-resource-loading"><span className="spinner-border spinner-border-sm me-2" />Loading resource data...</div> : (
        <>
          {section === 'beds' && (
            <div className="lifora-resource-table-card">
              <div className="lifora-resource-table-title"><h5>Bed Records</h5><span>{filteredBeds.length} records</span></div>
              <div className="table-responsive">
                <table className="table table-hover align-middle mb-0">
                  <thead><tr><th>Bed Number</th><th>Bed Type</th><th>Patient ID</th><th>Status</th><th className="text-end">Actions</th></tr></thead>
                  <tbody>
                    {filteredBeds.length ? filteredBeds.map((bed) => (
                      <tr key={bed.id}><td className="fw-semibold">{bed.bed_number}</td><td>{labelFor(bed.bed_type, bedTypes)}</td><td>{bed.patient || '—'}</td><td>{statusBadge(bed.status)}</td><td className="text-end"><button className="btn btn-sm btn-outline-primary me-2" type="button" onClick={() => openBedForm(bed)} title="Edit"><i className="bi bi-pencil" /></button><button className="btn btn-sm btn-outline-danger" type="button" onClick={() => deleteItem('bed', bed)} title="Delete" disabled={bed.status === 'OCCUPIED' || Boolean(bed.patient)}><i className="bi bi-trash" /></button></td></tr>
                    )) : <tr><td colSpan="5" className="text-center text-muted py-4">No bed records found.</td></tr>}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {section === 'ambulances' && (
            <div className="lifora-resource-table-card">
              <div className="lifora-resource-table-title"><h5>Ambulance Fleet</h5><span>{filteredAmbulances.length} vehicles</span></div>
              <div className="table-responsive">
                <table className="table table-hover align-middle mb-0">
                  <thead><tr><th>Vehicle Number</th><th>Ambulance Type</th><th>Driver</th><th>Contact</th><th>Status</th><th className="text-end">Actions</th></tr></thead>
                  <tbody>
                    {filteredAmbulances.length ? filteredAmbulances.map((ambulance) => (
                      <tr key={ambulance.id}><td className="fw-semibold">{ambulance.vehicle_number}</td><td>{labelFor(ambulance.ambulance_type, ambulanceTypes)}</td><td>{ambulance.driver_name}</td><td>{ambulance.driver_phone}</td><td>{statusBadge(ambulance.status)}</td><td className="text-end"><button className="btn btn-sm btn-outline-primary me-2" type="button" onClick={() => openAmbulanceForm(ambulance)} title="Edit"><i className="bi bi-pencil" /></button><button className="btn btn-sm btn-outline-danger" type="button" onClick={() => deleteItem('ambulance', ambulance)} title="Delete" disabled={ambulance.status === 'ON_TRIP' || Boolean(ambulance.assigned_emergency)}><i className="bi bi-trash" /></button></td></tr>
                    )) : <tr><td colSpan="6" className="text-center text-muted py-4">No ambulance records found.</td></tr>}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {section === 'requests' && (
            <div className="lifora-resource-table-card">
              <div className="lifora-resource-table-title"><h5>Ambulance Requests</h5><span>{requests.length} requests</span></div>
              <div className="table-responsive">
                <table className="table table-hover align-middle mb-0">
                  <thead><tr><th>Request</th><th>Requester</th><th>Emergency</th><th>Location</th><th>Status</th><th>Assign Ambulance</th><th>Action</th></tr></thead>
                  <tbody>
                    {requests.length ? requests.map((request) => {
                      const edit = requestEdits[request.id] || {}
                      return <tr key={request.id}>
                        <td className="fw-semibold">#{request.id}<small className="d-block text-muted">{request.created_at ? new Date(request.created_at).toLocaleString() : ''}</small></td>
                        <td>{request.requester_name}<small className="d-block text-muted">{request.requester_phone}</small></td>
                        <td>{labelFor(request.emergency_type, { ACCIDENT: 'Road Accident', CARDIAC: 'Cardiac', BREATHING: 'Breathing', INJURY: 'Injury', OTHER: 'Other' })}</td>
                        <td className="lifora-resource-location">{request.location}</td>
                        <td><select className="form-select form-select-sm" value={edit.status || request.status} onChange={(e) => setRequestEdits((old) => ({ ...old, [request.id]: { ...old[request.id], status: e.target.value } }))} disabled={['COMPLETED', 'CANCELLED'].includes(request.status)}>{requestStatuses.map((status) => <option key={status} value={status}>{status.replaceAll('_', ' ')}</option>)}</select></td>
                        <td><select className="form-select form-select-sm" value={edit.ambulance !== undefined ? edit.ambulance : (request.ambulance || '')} onChange={(e) => setRequestEdits((old) => ({ ...old, [request.id]: { ...old[request.id], ambulance: e.target.value } }))} disabled={request.status === 'DISPATCHED'}><option value="">Select vehicle</option>{ambulances.map((ambulance) => <option key={ambulance.id} value={ambulance.id}>{ambulance.vehicle_number} ({ambulance.status})</option>)}</select></td>
                        <td><button type="button" className="btn btn-sm btn-primary" onClick={() => updateRequest(request)} disabled={['COMPLETED', 'CANCELLED'].includes(request.status)}>Save</button></td>
                      </tr>
                    }) : <tr><td colSpan="7" className="text-center text-muted py-4">No ambulance requests found.</td></tr>}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {section === 'incidents' && (
            <div className="lifora-resource-table-card">
              <div className="lifora-resource-table-title"><h5>Emergency Incidents</h5><span>{incidents.length} incidents</span></div>
              <div className="table-responsive">
                <table className="table table-hover align-middle mb-0">
                  <thead><tr><th>Incident</th><th>Emergency Type</th><th>Location</th><th>Injured</th><th>Ambulances</th><th>Status</th><th>Reported</th></tr></thead>
                  <tbody>{incidents.length ? incidents.map((incident) => <tr key={incident.id}><td className="fw-semibold">#{incident.id}</td><td>{labelFor(incident.emergency_type, { ACCIDENT: 'Road Accident', CARDIAC: 'Cardiac', BREATHING: 'Breathing', INJURY: 'Injury', OTHER: 'Other' })}</td><td className="lifora-resource-location">{incident.location}</td><td>{incident.estimated_injured}</td><td>{incident.ambulances_dispatched || 0} / {incident.ambulances_required}</td><td>{statusBadge(incident.status)}</td><td>{incident.created_at ? new Date(incident.created_at).toLocaleString() : '—'}</td></tr>) : <tr><td colSpan="7" className="text-center text-muted py-4">No emergency incidents found.</td></tr>}</tbody>
                </table>
              </div>
            </div>
          )}
        </>
      )}

      {modal && (
        <div className="lifora-resource-modal-backdrop" role="presentation" onMouseDown={(e) => { if (e.target === e.currentTarget) closeModal() }}>
          <div className="lifora-resource-modal" role="dialog" aria-modal="true" aria-labelledby="resource-modal-title">
            <div className="lifora-resource-modal-heading"><div><h4 id="resource-modal-title">{editingId ? 'Edit' : 'Add'} {modal === 'bed' ? 'Bed' : 'Ambulance'}</h4><p>Enter the details below.</p></div><button type="button" className="btn-close" onClick={closeModal} aria-label="Close" /></div>
            {modal === 'bed' ? (
              <form onSubmit={saveBed}>
                <div className="mb-3"><label className="form-label">Bed Number</label><input className="form-control" name="bed_number" value={bedForm.bed_number} onChange={(e) => setBedForm({ ...bedForm, bed_number: e.target.value })} required maxLength="20" /></div>
                <div className="mb-3"><label className="form-label">Bed Type</label><select className="form-select" value={bedForm.bed_type} onChange={(e) => setBedForm({ ...bedForm, bed_type: e.target.value })}>{Object.entries(bedTypes).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></div>
                <div className="mb-3"><label className="form-label">Status</label><select className="form-select" value={bedForm.status} onChange={(e) => setBedForm({ ...bedForm, status: e.target.value, patient: e.target.value === 'AVAILABLE' || e.target.value === 'MAINTENANCE' ? '' : bedForm.patient })}>{Object.entries(bedStatuses).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></div>
                {bedForm.status === 'OCCUPIED' && <div className="mb-3"><label className="form-label">Assign Patient</label><select className="form-select" value={bedForm.patient} onChange={(e) => setBedForm({ ...bedForm, patient: e.target.value })} required><option value="">Select patient</option>{patients.map((patient) => <option key={patient.id} value={patient.id}>{patient.name || patient.patient_name || patient.username || `Patient #${patient.id}`}</option>)}</select></div>}
                <div className="d-flex justify-content-end gap-2 mt-4"><button type="button" className="btn btn-light" onClick={closeModal}>Cancel</button><button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Saving...' : 'Save Bed'}</button></div>
              </form>
            ) : (
              <form onSubmit={saveAmbulance}>
                <div className="mb-3"><label className="form-label">Vehicle Number</label><input className="form-control" value={ambulanceForm.vehicle_number} onChange={(e) => setAmbulanceForm({ ...ambulanceForm, vehicle_number: e.target.value })} required maxLength="20" /></div>
                <div className="mb-3"><label className="form-label">Ambulance Type</label><select className="form-select" value={ambulanceForm.ambulance_type} onChange={(e) => setAmbulanceForm({ ...ambulanceForm, ambulance_type: e.target.value })}>{Object.entries(ambulanceTypes).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></div>
                <div className="row"><div className="col-md-6 mb-3"><label className="form-label">Driver Name</label><input className="form-control" value={ambulanceForm.driver_name} onChange={(e) => setAmbulanceForm({ ...ambulanceForm, driver_name: e.target.value })} required maxLength="150" /></div><div className="col-md-6 mb-3"><label className="form-label">Driver Phone</label><input className="form-control" value={ambulanceForm.driver_phone} onChange={(e) => setAmbulanceForm({ ...ambulanceForm, driver_phone: e.target.value })} required maxLength="15" /></div></div>
                <div className="mb-3"><label className="form-label">Status</label><select className="form-select" value={ambulanceForm.status} onChange={(e) => setAmbulanceForm({ ...ambulanceForm, status: e.target.value })}>{Object.entries(ambulanceStatuses).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></div>
                <div className="d-flex justify-content-end gap-2 mt-4"><button type="button" className="btn btn-light" onClick={closeModal}>Cancel</button><button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Saving...' : 'Save Ambulance'}</button></div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  )
}

export default BedsAmbulancesManagement
