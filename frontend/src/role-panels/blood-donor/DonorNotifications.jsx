
import { useEffect, useState } from 'react'
import { apiRequest } from '../../services/api'
import './DonorNotifications.css'

const DonorNotifications = () => {
  const [notifications, setNotifications] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const loadNotifications = async () => {
    try {
      setLoading(true)
      setError('')

      const data = await apiRequest('notifications/')

      setNotifications(
        Array.isArray(data) ? data : data.results || []
      )
    } catch (err) {
      setError(err.message || 'Unable to load notifications.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    const timer = setTimeout(() => {
      loadNotifications()
    }, 0)

    return () => clearTimeout(timer)
  }, [])

  const formatDate = (date) => {
    if (!date) return 'Date unavailable'

    return new Date(date).toLocaleString('en-IN', {
      dateStyle: 'medium',
      timeStyle: 'short',
    })
  }

  return (
    <div className="donor-notifications-page">

      <div className="donor-notifications-header">
        <div>
          <h2>Notifications</h2>
          <p>Stay updated with your Lifora activities.</p>
        </div>

        <button
          onClick={loadNotifications}
          disabled={loading}
          className="donor-notification-refresh"
        >
          <i className="bi bi-arrow-clockwise me-2"></i>
          Refresh
        </button>
      </div>

      {loading ? (
        <div className="donor-notification-empty">
          <div className="spinner-border text-primary"></div>
          <p>Loading notifications...</p>
        </div>
      ) : error ? (
        <div className="donor-notification-empty">
          <i className="bi bi-exclamation-circle"></i>
          <h5>Unable to load notifications</h5>
          <p>{error}</p>
          <button onClick={loadNotifications}>Try Again</button>
        </div>
      ) : notifications.length === 0 ? (
        <div className="donor-notification-empty">
          <i className="bi bi-bell"></i>
          <h5>No notifications yet</h5>
          <p>Your important updates will appear here.</p>
        </div>
      ) : (
        <div className="donor-notification-list">
          {notifications.map((notification) => (
            <div
              className={`donor-notification-card ${
                notification.is_read ? 'read' : 'unread'
              }`}
              key={notification.id}
            >
              <div className="donor-notification-icon">
                <i className="bi bi-bell-fill"></i>
              </div>

              <div className="donor-notification-content">
                <div className="donor-notification-title-row">
                  <h5>{notification.title}</h5>

                  {!notification.is_read && (
                    <span className="donor-unread-label">New</span>
                  )}
                </div>

                <p>{notification.message}</p>

                <small>
                  <i className="bi bi-clock me-1"></i>
                  {formatDate(notification.created_at)}
                </small>
              </div>
            </div>
          ))}
        </div>
      )}

    </div>
  )
}

export default DonorNotifications
