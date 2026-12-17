
import { useEffect, useState } from 'react'
import { apiRequest } from '../../services/api'
import './DonationHistory.css'

const DonationHistory = () => {
  const [donations, setDonations] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const loadDonations = async () => {
    try {
      setLoading(true)
      setError('')

      const data = await apiRequest('blood/donations/')

      setDonations(
        Array.isArray(data) ? data : data.results || []
      )
    } catch (err) {
      setError(err.message || 'Unable to load donation history.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
  const timer = setTimeout(() => {
    loadDonations()
  }, 0)

  return () => clearTimeout(timer)
}, [])

  const formatDate = (date) => {
    if (!date) return 'Date unavailable'

    return new Date(`${date}T00:00:00`).toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    })
  }

  const getHospitalLocation = (donation) => {
    return [
      donation.hospital_address,
      donation.hospital_city,
      donation.hospital_state,
      donation.hospital_pincode,
    ]
      .filter(Boolean)
      .join(', ')
  }

  return (
    <div className="donation-history-page">

      <div className="donation-history-header">
        <div>
          <h2>My Donation History</h2>
          <p>View your hospital-recorded blood donations.</p>
        </div>

        <button
          className="donation-refresh-btn"
          onClick={loadDonations}
          disabled={loading}
        >
          <i className="bi bi-arrow-clockwise me-2"></i>
          Refresh
        </button>
      </div>

      {loading ? (
        <div className="donation-history-empty">
          <div className="spinner-border text-primary"></div>
          <p>Loading donation history...</p>
        </div>
      ) : error ? (
        <div className="donation-history-empty">
          <i className="bi bi-exclamation-circle"></i>
          <h5>Unable to load history</h5>
          <p>{error}</p>
          <button onClick={loadDonations}>Try Again</button>
        </div>
      ) : donations.length === 0 ? (
        <div className="donation-history-empty">
          <i className="bi bi-heart-pulse"></i>
          <h5>No donation history yet</h5>
          <p>
            Your completed donations will appear here after
            they are recorded by hospital staff.
          </p>
        </div>
      ) : (
        <>
          <div className="donation-history-count">
            Total Recorded Donations: <strong>{donations.length}</strong>
          </div>

          <div className="donation-history-list">
            {donations.map((donation) => (
              <div className="donation-history-card" key={donation.id}>

                <div className="donation-history-icon">
                  <i className="bi bi-droplet-fill"></i>
                </div>

                <div className="donation-history-details">
                  <h5>Donation #{donation.id}</h5>

                  <p>
                    <i className="bi bi-hospital me-2"></i>
                    <strong>
                      {donation.hospital_name ||
                        `Hospital ID: ${donation.hospital}`}
                    </strong>
                  </p>

                  {getHospitalLocation(donation) && (
                    <p>
                      <i className="bi bi-geo-alt me-2"></i>
                      {getHospitalLocation(donation)}
                    </p>
                  )}

                  <p>
                    <i className="bi bi-calendar3 me-2"></i>
                    Donation Date: {formatDate(donation.donation_date)}
                  </p>

                  <p>
                    <i className="bi bi-droplet me-2"></i>
                    Units Donated: {donation.units_donated}
                  </p>

                  {donation.recorded_by_name && (
                    <p>
                      <i className="bi bi-person-check me-2"></i>
                      Recorded by: {donation.recorded_by_name}
                    </p>
                  )}

                  {donation.notes && (
                    <div className="donation-history-notes">
                      <strong>Notes:</strong> {donation.notes}
                    </div>
                  )}
                </div>

                <span className="donation-verified-badge">
                  <i className="bi bi-check-circle-fill me-1"></i>
                  Recorded
                </span>

              </div>
            ))}
          </div>
        </>
      )}

    </div>
  )
}

export default DonationHistory
