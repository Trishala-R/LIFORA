
import { useEffect, useState } from 'react'
import { apiRequest } from '../../services/api'
import './BloodDonations.css'

const getList = (data) => {
  if (Array.isArray(data)) return data
  if (Array.isArray(data?.results)) return data.results
  return []
}

const BloodDonations = () => {
  const [donors, setDonors] = useState([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const [form, setForm] = useState({
    donor: '',
    donation_date: new Date().toISOString().slice(0, 10),
    expiry_date: '',
    units_donated: '1',
    notes: '',
  })

  const loadDonors = async () => {
    try {
      setLoading(true)
      setError('')
      const response = await apiRequest('blood/donors/')
      setDonors(getList(response))
    } catch (err) {
      setError(err.message || 'Unable to load donors.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    const timer = setTimeout(() => {
      loadDonors()
    }, 0)

    return () => clearTimeout(timer)
  }, [])

  const handleChange = (event) => {
    const { name, value } = event.target
    setForm((previous) => ({ ...previous, [name]: value }))
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    setError('')
    setSuccess('')

    if (!form.donor) {
      setError('Please select a donor.')
      return
    }

    if (!form.donation_date || !form.expiry_date || Number(form.units_donated) < 1) {
      setError('Enter a valid donation date, expiry date and units.')
      return
    }

    if (form.expiry_date <= form.donation_date) {
      setError('Expiry date must be after the donation date.')
      return
    }

    try {
      setSaving(true)

      await apiRequest('blood/donations/', {
        method: 'POST',
        body: JSON.stringify({
          donor: Number(form.donor),
          donation_date: form.donation_date,
          expiry_date: form.expiry_date,
          units_donated: Number(form.units_donated),
          notes: form.notes,
        }),
      })

      setSuccess('Blood donation recorded and inventory updated successfully.')

      setForm({
        donor: '',
        donation_date: new Date().toISOString().slice(0, 10),
        expiry_date: '',
        units_donated: '1',
        notes: '',
      })
    } catch (err) {
      setError(err.message || 'Unable to record donation.')
    } finally {
      setSaving(false)
    }
  }

  const donorName = (donor) =>
    donor.donor_name ||
    donor.user?.username ||
    donor.user_details?.username ||
    donor.username ||
    `Donor #${donor.id}`

  return (
    <div className="blood-donations-page">
      <div className="blood-donations-heading">
        <div>
          <h2>Record Blood Donation</h2>
          <p>Register a completed blood donation at your hospital.</p>
        </div>

        <button
          type="button"
          className="blood-refresh-btn"
          onClick={loadDonors}
          disabled={loading}
        >
          <i className="bi bi-arrow-clockwise me-2"></i>
          Refresh Donors
        </button>
      </div>

      <div className="blood-donation-card">
        <h5>Donation Details</h5>

        {error && <div className="blood-message blood-error">{error}</div>}
        {success && <div className="blood-message blood-success">{success}</div>}

        {loading ? (
          <p className="blood-loading">Loading donors...</p>
        ) : (
          <form onSubmit={handleSubmit}>
            <div className="blood-form-group">
              <label htmlFor="donor">Select Donor</label>
              <select
                id="donor"
                name="donor"
                value={form.donor}
                onChange={handleChange}
                required
              >
                <option value="">Choose a donor</option>
                {donors.map((donor) => (
                  <option key={donor.id} value={donor.id}>
                    {donorName(donor)} — {donor.blood_group || 'Blood group not listed'}
                  </option>
                ))}
              </select>

              {donors.length === 0 && (
                <small>No donors found. Register a donor first.</small>
              )}
            </div>

            <div className="blood-form-row">
              <div className="blood-form-group">
                <label htmlFor="donation_date">Donation Date</label>
                <input
                  id="donation_date"
                  type="date"
                  name="donation_date"
                  value={form.donation_date}
                  onChange={handleChange}
                  max={new Date().toISOString().slice(0, 10)}
                  required
                />
              </div>

              <div className="blood-form-group">
                <label htmlFor="units_donated">Units Donated</label>
                <input
                  id="units_donated"
                  type="number"
                  name="units_donated"
                  min="1"
                  value={form.units_donated}
                  onChange={handleChange}
                  required
                />
              </div>
            </div>

            <div className="blood-form-group">
              <label htmlFor="expiry_date">Blood Expiry Date</label>
              <input
                id="expiry_date"
                type="date"
                name="expiry_date"
                value={form.expiry_date}
                min={form.donation_date}
                onChange={handleChange}
                required
              />
              <small>Enter the actual expiry date provided by the blood bank.</small>
            </div>

            <div className="blood-form-group">
              <label htmlFor="notes">Notes (Optional)</label>
              <textarea
                id="notes"
                name="notes"
                rows="3"
                value={form.notes}
                onChange={handleChange}
                placeholder="Add any donation-related notes"
              />
            </div>

            <button
              type="submit"
              className="blood-submit-btn"
              disabled={saving || donors.length === 0}
            >
              {saving ? 'Saving...' : 'Record Donation'}
            </button>
          </form>
        )}
      </div>
    </div>
  )
}

export default BloodDonations
