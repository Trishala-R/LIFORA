
import { useEffect, useState } from 'react'
import { apiRequest, getCurrentUser } from '../../services/api'
import './DonorProfile.css'

const DonorProfile = () => {
  const user = getCurrentUser()

  const [profile, setProfile] = useState(null)
  const [formData, setFormData] = useState({
    city: '',
    state: '',
    is_available: true,
  })

  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  useEffect(() => {
    let isMounted = true

    const timer = setTimeout(async () => {
      try {
        const data = await apiRequest('blood/donors/me/')

        if (isMounted) {
          setProfile(data)
          setFormData({
            city: data.city || '',
            state: data.state || '',
            is_available: data.is_available,
          })
        }
      } catch (err) {
        if (isMounted) {
          setError(err.message || 'Unable to load donor profile.')
        }
      } finally {
        if (isMounted) {
          setLoading(false)
        }
      }
    }, 0)

    return () => {
      isMounted = false
      clearTimeout(timer)
    }
  }, [])

  const handleChange = (event) => {
    const { name, value, type, checked } = event.target

    setFormData((previous) => ({
      ...previous,
      [name]: type === 'checkbox' ? checked : value,
    }))
  }

  const handleSave = async (event) => {
    event.preventDefault()

    setSaving(true)
    setError('')
    setSuccess('')

    try {
      const updatedProfile = await apiRequest('blood/donors/me/', {
        method: 'PATCH',
        body: JSON.stringify({
          city: formData.city.trim(),
          state: formData.state.trim(),
          is_available: formData.is_available,
        }),
      })

      setProfile(updatedProfile)

      setFormData({
        city: updatedProfile.city || '',
        state: updatedProfile.state || '',
        is_available: updatedProfile.is_available,
      })

      setSuccess('Your donor profile has been updated successfully.')
    } catch (err) {
      setError(err.message || 'Unable to update donor profile.')
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <div className="donor-profile-loading">
        <div className="spinner-border text-primary" role="status" />
        <p>Loading your donor profile...</p>
      </div>
    )
  }

  if (!profile) {
    return (
      <div className="alert alert-danger">
        {error || 'Donor profile could not be loaded.'}
      </div>
    )
  }

  return (
    <div className="donor-profile-page">

      {/* PROFILE HEADER */}
      <div className="donor-profile-header">
        <div>
          <span className="donor-profile-eyebrow">
            BLOOD DONOR ACCOUNT
          </span>
          <h2>My Donor Profile</h2>
          <p>Manage your personal details and donor availability.</p>
        </div>

        <div className="donor-profile-blood-group">
          <span>YOUR BLOOD GROUP</span>
          <strong>{profile.blood_group}</strong>
        </div>
      </div>

      {/* DONOR IDENTITY CARD */}
      <section className="donor-profile-card donor-profile-identity">
        <div className="donor-profile-avatar">
          <i className="bi bi-person-fill" />
        </div>

        <div className="donor-profile-identity-info">
          <h3>{user?.username || 'Blood Donor'}</h3>
          <p>
            <i className="bi bi-geo-alt me-2" />
            {profile.city}, {profile.state}
          </p>
          <span className="donor-profile-member">
            <i className="bi bi-heart-pulse-fill me-2" />
            Registered LIFORA Blood Donor
          </span>
        </div>

        <span
          className={`donor-profile-status ${
            profile.is_available ? 'available' : 'unavailable'
          }`}
        >
          {profile.is_available ? 'Available' : 'Unavailable'}
        </span>
      </section>

      {/* DONATION INFORMATION */}
      <section className="donor-profile-info-grid">

        <div className="donor-profile-card donor-profile-info-card">
          <span>Blood Group</span>
          <strong>{profile.blood_group}</strong>
          <small>Registered blood group</small>
        </div>

        <div className="donor-profile-card donor-profile-info-card">
          <span>Last Donation</span>
          <strong>{profile.last_donation_date || 'Not recorded'}</strong>
          <small>Based on your saved donor record</small>
        </div>

        <div className="donor-profile-card donor-profile-info-card">
          <span>Donor Since</span>
          <strong>
            {profile.created_at
              ? new Date(profile.created_at).toLocaleDateString('en-IN', {
                  month: 'short',
                  year: 'numeric',
                })
              : 'Not available'}
          </strong>
          <small>LIFORA registration date</small>
        </div>

      </section>

      {/* EDIT PROFILE FORM */}
      <section className="donor-profile-card donor-profile-form-card">

        <div className="donor-profile-section-heading">
          <div>
            <h3>Personal Information</h3>
            <p>Update your contact location and availability.</p>
          </div>
          <i className="bi bi-person-lines-fill" />
        </div>

        {error && (
          <div className="alert alert-danger">
            {error}
          </div>
        )}

        {success && (
          <div className="alert alert-success">
            <i className="bi bi-check-circle me-2" />
            {success}
          </div>
        )}

        <form onSubmit={handleSave}>

          <div className="row g-3">

            <div className="col-md-6">
              <label className="form-label">Username</label>
              <input
                type="text"
                className="form-control"
                value={user?.username || ''}
                disabled
              />
            </div>

            <div className="col-md-6">
              <label className="form-label">Blood Group</label>
              <input
                type="text"
                className="form-control"
                value={profile.blood_group}
                disabled
              />
              <small className="text-muted">
                Contact the hospital for blood group corrections.
              </small>
            </div>

            <div className="col-md-6">
              <label className="form-label">City</label>
              <input
                type="text"
                name="city"
                className="form-control"
                value={formData.city}
                onChange={handleChange}
                required
                maxLength={100}
              />
            </div>

            <div className="col-md-6">
              <label className="form-label">State</label>
              <input
                type="text"
                name="state"
                className="form-control"
                value={formData.state}
                onChange={handleChange}
                required
                maxLength={100}
              />
            </div>

            <div className="col-12">
              <div className="donor-profile-availability">
                <div>
                  <strong>Donor Availability</strong>
                  <p>
                    Allow hospitals to consider you for blood donation requests.
                  </p>
                </div>

                <label className="donor-profile-switch">
                  <input
                    type="checkbox"
                    name="is_available"
                    checked={formData.is_available}
                    onChange={handleChange}
                  />
                  <span className="donor-profile-slider" />
                </label>
              </div>
            </div>

          </div>

          <div className="donor-profile-form-actions">
            <button
              type="submit"
              className="btn btn-primary"
              disabled={saving}
            >
              {saving ? (
                <>
                  <span className="spinner-border spinner-border-sm me-2" />
                  Saving...
                </>
              ) : (
                <>
                  <i className="bi bi-check-circle me-2" />
                  Save Changes
                </>
              )}
            </button>
          </div>

        </form>
      </section>

      <div className="donor-profile-note">
        <i className="bi bi-shield-check me-2" />
        Your donor information is linked to your authenticated LIFORA account.
      </div>

    </div>
  )
}

export default DonorProfile
