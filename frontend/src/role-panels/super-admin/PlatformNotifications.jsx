
import { useEffect, useState } from 'react'
import {
  Bell,
  AlertTriangle,
  CheckCircle,
  Search,
  RefreshCw,
  Clock,
} from 'lucide-react'

import {
  getNotifications,
  updateNotificationRead,
  getHospitals,
  sendAnnouncement
} from '../../services/api'

import './PlatformNotifications.css'

const PlatformNotifications = () => {
  const [notifications, setNotifications] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('ALL')
  const [priority, setPriority] = useState('ALL')
  const [selected, setSelected] = useState(null)
  const [error, setError] = useState('')
  const [hospitals, setHospitals] = useState([])
const [announcementTitle, setAnnouncementTitle] = useState('')
const [announcementMessage, setAnnouncementMessage] = useState('')
const [announcementPriority, setAnnouncementPriority] = useState('NORMAL')
const [announcementTarget, setAnnouncementTarget] = useState('ALL')
const [selectedHospitals, setSelectedHospitals] = useState([])
const [sending, setSending] = useState(false)
const [announcementMessageStatus, setAnnouncementMessageStatus] = useState('')

  const loadNotifications = async () => {
    try {
      setLoading(true)
      setError('')
      const data = await getNotifications()
      setNotifications(Array.isArray(data) ? data : data.results || [])
    } catch (err) {
      setError(err.message || 'Unable to load notifications.')
    } finally {
      setLoading(false)
    }
  }
  const loadHospitals = async () => {
  try {
    const data = await getHospitals()

    console.log('HOSPITALS API RESPONSE:', data)

    const hospitalList = Array.isArray(data)
      ? data
      : data.results || []

    console.log('HOSPITAL LIST:', hospitalList)

    setHospitals(hospitalList)
  } catch (err) {
    console.error('Unable to load hospitals:', err)
  }
}

  useEffect(() => {
  let cancelled = false

  const load = async () => {
    if (cancelled) return

    await Promise.all([
      loadNotifications(),
      loadHospitals()
    ])
  }

  const timer = setTimeout(load, 0)

  return () => {
    cancelled = true
    clearTimeout(timer)
  }
}, [])

const handleSendAnnouncement = async (e) => {
  e.preventDefault()
  setAnnouncementMessageStatus('')

  if (
    announcementTarget === 'SELECTED' &&
    selectedHospitals.length === 0
  ) {
    setAnnouncementMessageStatus('Please select at least one hospital.')
    return
  }

  try {
    setSending(true)

    const response = await sendAnnouncement({
      title: announcementTitle,
      message: announcementMessage,
      priority: announcementPriority,
      target: announcementTarget,
      hospital_ids: selectedHospitals.map(Number)
    })

    setAnnouncementMessageStatus(
      `${response.message} Recipients: ${response.recipients}`
    )

    setAnnouncementTitle('')
    setAnnouncementMessage('')
    setAnnouncementPriority('NORMAL')
    setAnnouncementTarget('ALL')
    setSelectedHospitals([])

    await loadNotifications()

  } catch (err) {
    setAnnouncementMessageStatus(
      err.message || 'Unable to send announcement.'
    )
  } finally {
    setSending(false)
  }
}

  const handleReadToggle = async (notification) => {
    try {
      await updateNotificationRead(
        notification.id,
        !notification.is_read
      )

      setNotifications(previous =>
        previous.map(item =>
          item.id === notification.id
            ? { ...item, is_read: !item.is_read }
            : item
        )
      )

      if (selected?.id === notification.id) {
        setSelected(previous => ({
          ...previous,
          is_read: !previous.is_read
        }))
      }
    } catch (err) {
      alert(err.message || 'Unable to update notification.')
    }
  }

  const filteredNotifications = notifications.filter(item => {
    const matchesSearch =
      `${item.title} ${item.message}`.toLowerCase()
        .includes(search.toLowerCase())

    const matchesCategory =
      category === 'ALL' || item.notification_type === category

    const matchesPriority =
      priority === 'ALL' || item.priority === priority

    return matchesSearch && matchesCategory && matchesPriority
  })

  const unreadCount = notifications.filter(
    item => !item.is_read
  ).length

  const criticalCount = notifications.filter(
    item => item.priority === 'CRITICAL'
  ).length

  return (
    <div className="platform-notifications">

      <div className="pn-header">
        <div>
          <h2>Platform Notifications</h2>
          <p>Manage important updates and alerts across LIFORA.</p>
        </div>

        <button className="pn-refresh" onClick={loadNotifications}>
          <RefreshCw size={16} />
          Refresh
        </button>
      </div>

<div className="pn-announcement">
  <h3>Send Platform Announcement</h3>
  <p>Share important updates with hospital administrators.</p>

  <form onSubmit={handleSendAnnouncement}>
    <div className="pn-form-group">
      <label>Announcement Title</label>
      <input
        type="text"
        value={announcementTitle}
        onChange={e => setAnnouncementTitle(e.target.value)}
        placeholder="Enter announcement title"
        maxLength={200}
        required
      />
    </div>

    <div className="pn-form-group">
      <label>Message</label>
      <textarea
        value={announcementMessage}
        onChange={e => setAnnouncementMessage(e.target.value)}
        placeholder="Write your announcement..."
        rows="4"
        required
      />
    </div>

    <div className="pn-form-row">
      <div className="pn-form-group">
        <label>Priority</label>
        <select
          value={announcementPriority}
          onChange={e => setAnnouncementPriority(e.target.value)}
        >
          <option value="NORMAL">Normal</option>
          <option value="HIGH">High</option>
          <option value="CRITICAL">Critical</option>
        </select>
      </div>

      <div className="pn-form-group">
        <label>Send To</label>
        <select
          value={announcementTarget}
          onChange={e => {
            setAnnouncementTarget(e.target.value)
            setSelectedHospitals([])
          }}
        >
          <option value="ALL">All Active Hospitals</option>
          <option value="SELECTED">Selected Hospitals</option>
        </select>
      </div>
    </div>

    {announcementTarget === 'SELECTED' && (
      <div className="pn-form-group">
        <label>Select Hospitals</label>
        <select
          multiple
          value={selectedHospitals}
          onChange={e =>
            setSelectedHospitals(
              Array.from(e.target.selectedOptions, option => option.value)
            )
          }
        >
          {hospitals
  .filter(hospital => hospital.is_active)
  .map(hospital => (
    <option key={hospital.id} value={String(hospital.id)}>
      {hospital.name}
    </option>
  ))}
        </select>
        <small>Hold Ctrl to select multiple hospitals.</small>
      </div>
    )}

    <button type="submit" disabled={sending}>
      {sending ? 'Sending...' : 'Send Announcement'}
    </button>

    {announcementMessageStatus && (
      <p className="pn-announcement-status">
        {announcementMessageStatus}
      </p>
    )}
  </form>
</div>


      <div className="pn-stats">
        <div className="pn-stat-card">
          <Bell />
          <div>
            <h3>{notifications.length}</h3>
            <span>Total Notifications</span>
          </div>
        </div>

        <div className="pn-stat-card">
          <Clock />
          <div>
            <h3>{unreadCount}</h3>
            <span>Unread Notifications</span>
          </div>
        </div>

        <div className="pn-stat-card critical">
          <AlertTriangle />
          <div>
            <h3>{criticalCount}</h3>
            <span>Critical Alerts</span>
          </div>
        </div>
      </div>

      <div className="pn-toolbar">
        <div className="pn-search">
          <Search size={17} />
          <input
            type="text"
            placeholder="Search notifications..."
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </div>

        <select
          value={category}
          onChange={e => setCategory(e.target.value)}
        >
          <option value="ALL">All Categories</option>
          {[
            'HOSPITAL_REGISTRATION',
            'APPROVAL_REQUEST',
            'HOSPITAL_APPROVED',
            'HOSPITAL_REJECTED',
            'ADMIN_ASSIGNED',
            'HOSPITAL_ACTIVATED',
            'HOSPITAL_DEACTIVATED',
            'CRITICAL_BLOOD_STOCK',
            'EMERGENCY',
            'PLATFORM_UPDATE',
            'SYSTEM_ALERT'
          ].map(type => (
            <option key={type} value={type}>
              {type.replaceAll('_', ' ')}
            </option>
          ))}
        </select>

        <select
          value={priority}
          onChange={e => setPriority(e.target.value)}
        >
          <option value="ALL">All Priorities</option>
          <option value="NORMAL">Normal</option>
          <option value="HIGH">High</option>
          <option value="CRITICAL">Critical</option>
        </select>
      </div>

      {error && <div className="pn-error">{error}</div>}

      <div className="pn-content">

        <div className="pn-list">
          {loading ? (
            <p className="pn-empty">Loading notifications...</p>
          ) : filteredNotifications.length === 0 ? (
            <p className="pn-empty">No notifications found.</p>
          ) : (
            filteredNotifications.map(item => (
              <div
                key={item.id}
                className={`pn-item ${item.priority?.toLowerCase()} ${!item.is_read ? 'unread' : ''}`}
                onClick={() => setSelected(item)}
              >
                <div className="pn-item-icon">
                  {item.priority === 'CRITICAL'
                    ? <AlertTriangle />
                    : <Bell />}
                </div>

                <div className="pn-item-body">
                  <div className="pn-item-heading">
                    <h4>{item.title}</h4>
                    <span className={`pn-priority ${item.priority?.toLowerCase()}`}>
                      {item.priority || 'NORMAL'}
                    </span>
                  </div>

                  <p>{item.message}</p>

                  <div className="pn-meta">
                    <span>{item.notification_type?.replaceAll('_', ' ')}</span>
                    <span>
                      {item.created_at
                        ? new Date(item.created_at).toLocaleString()
                        : ''}
                    </span>
                  </div>
                </div>

                <button
                  className="pn-read-button"
                  onClick={e => {
                    e.stopPropagation()
                    handleReadToggle(item)
                  }}
                >
                  {item.is_read ? 'Mark unread' : 'Mark read'}
                </button>
              </div>
            ))
          )}
        </div>

        <div className="pn-detail">
          {selected ? (
            <>
              <h3>Notification Details</h3>
              <h4>{selected.title}</h4>
              <p>{selected.message}</p>

              <div className="pn-detail-info">
                <p><strong>Category:</strong> {selected.notification_type}</p>
                <p><strong>Priority:</strong> {selected.priority}</p>
                <p><strong>Status:</strong> {selected.is_read ? 'Read' : 'Unread'}</p>
                <p><strong>Date:</strong> {new Date(selected.created_at).toLocaleString()}</p>
                {selected.hospital_name && (
                  <p><strong>Hospital:</strong> {selected.hospital_name}</p>
                )}
              </div>

              <button
                className="pn-action-button"
                onClick={() => handleReadToggle(selected)}
              >
                <CheckCircle size={16} />
                Mark as {selected.is_read ? 'Unread' : 'Read'}
              </button>
            </>
          ) : (
            <div className="pn-empty-detail">
              <Bell size={35} />
              <p>Select a notification to view its details.</p>
            </div>
          )}
        </div>

      </div>
    </div>
  )
}

export default PlatformNotifications
