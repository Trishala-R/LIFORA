
import { useCallback, useEffect, useState } from 'react'
import { apiRequest } from '../../services/api'
import './BloodRequests.css'

const BloodRequests = () => {
  const [requests, setRequests] = useState([])
  const [responses, setResponses] = useState([])
  const [donorProfile, setDonorProfile] = useState(null)
  const [loading, setLoading] = useState(true)
  const [processingId, setProcessingId] = useState(null)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const loadRequests = useCallback(async () => {
    try {
      setError('')

      const [requestData, responseData, profileData] = await Promise.all([
  apiRequest('blood/requests/'),
  apiRequest('blood/responses/'),
  apiRequest('blood/donors/me/'),
])
      setDonorProfile(profileData)
      setRequests(Array.isArray(requestData) ? requestData : requestData.results || [])
      setResponses(Array.isArray(responseData) ? responseData : responseData.results || [])
      
    } catch (err) {
      setError(err.message || 'Unable to load blood requests.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    const timer = setTimeout(() => {
      loadRequests()
    }, 0)

    return () => clearTimeout(timer)
  }, [loadRequests])

  const getExistingResponse = (requestId) => {
    return responses.find(
      (item) => Number(item.blood_request) === Number(requestId)
    )
  }

  const handleResponse = async (requestId, responseType) => {
    try {
      setProcessingId(requestId)
      setError('')
      setSuccess('')

      const existingResponse = getExistingResponse(requestId)

      if (existingResponse) {
        if (existingResponse.response !== 'PENDING') {
          setError('You have already submitted your response.')
          return
        }

        await apiRequest(`blood/responses/${existingResponse.id}/`, {
          method: 'PATCH',
          body: JSON.stringify({ response: responseType }),
        })
      } else {
        await apiRequest('blood/responses/', {
          method: 'POST',
          body: JSON.stringify({
            blood_request: requestId,
            response: responseType,
          }),
        })
      }

      setSuccess(
        responseType === 'ACCEPTED'
          ? 'You accepted the blood donation request.'
          : 'You declined the blood donation request.'
      )

      await loadRequests()
    } catch (err) {
      setError(err.message || 'Unable to submit your response.')
    } finally {
      setProcessingId(null)
    }
  }

  if (loading) {
    return (
      <div className="blood-requests-loading">
        <div className="spinner-border text-primary" role="status"></div>
        <p>Loading blood requests...</p>
      </div>
    )
  }

  return (
    <div className="blood-requests-page">
      <div className="blood-requests-header">
        <div>
          <h2>Blood Donation Requests</h2>
          <p>View hospital blood requirements and respond to requests.</p>
        </div>

        <button
          type="button"
          className="btn btn-outline-primary"
          onClick={loadRequests}
        >
          <i className="bi bi-arrow-clockwise me-2"></i>
          Refresh
        </button>
      </div>

      {error && (
        <div className="alert alert-danger" role="alert">
          {error}
        </div>
      )}

      {success && (
        <div className="alert alert-success" role="alert">
          {success}
        </div>
      )}

      <div className="blood-requests-summary">
  <div className="blood-request-summary-card">
    <span>Pending Requests</span>
    <h3>
      {requests.filter(
        (item) =>
          item.status === 'PENDING' &&
          !getExistingResponse(item.id)
      ).length}
    </h3>
  </div>

  <div className="blood-request-summary-card">
    <span>Accepted Requests</span>
    <h3>
      {responses.filter(
        (item) => item.response === 'ACCEPTED'
      ).length}
    </h3>
  </div>

  <div className="blood-request-summary-card">
    <span>Declined Requests</span>
    <h3>
      {responses.filter(
        (item) => item.response === 'DECLINED'
      ).length}
    </h3>
  </div>

  <div className="blood-request-summary-card">
    <span>Matching Blood Group</span>
    <h3>
      {requests.filter(
        (item) =>
          item.status === 'PENDING' &&
          item.blood_group === donorProfile?.blood_group
      ).length}
    </h3>
  </div>
</div>

      {requests.length === 0 ? (
        <div className="blood-requests-empty">
          <i className="bi bi-droplet"></i>
          <h4>No Blood Requests Available</h4>
          <p>There are currently no pending hospital requests.</p>
        </div>
      ) : (
        <div className="blood-requests-list">
          {requests.map((request) => {
            const existingResponse = getExistingResponse(request.id)
            const isProcessing = processingId === request.id

            return (
              <div className="blood-request-card" key={request.id}>
                <div className="blood-request-card-top">
                  <div>
                    <span className="blood-request-label">Blood Group</span>
                    <h3>{request.blood_group}</h3>
                  </div>

                  <span
                    className={`blood-priority priority-${(
                      request.priority || 'NORMAL'
                    ).toLowerCase()}`}
                  >
                    {request.priority || 'NORMAL'}
                  </span>
                </div>

                <div className="blood-request-details">
                  <div>
                    <span>Hospital ID</span>
                    <strong>{request.hospital}</strong>
                  </div>

                  <div>
                    <span>Units Required</span>
                    <strong>{request.units_required}</strong>
                  </div>

                  <div>
                    <span>Request Status</span>
                    <strong>{request.status}</strong>
                  </div>

                  <div>
                    <span>Requested On</span>
                    <strong>
                      {request.requested_at
                        ? new Date(request.requested_at).toLocaleDateString()
                        : 'Not available'}
                    </strong>
                  </div>
                </div>

                {request.notes && (
                  <div className="blood-request-notes">
                    <strong>Additional Information</strong>
                    <p>{request.notes}</p>
                  </div>
                )}

                {existingResponse ? (
                  <div className="blood-response-status">
                    Your Response: <strong>{existingResponse.response}</strong>
                  </div>
                ) : (
                  <div className="blood-request-actions">
                    <button
                      type="button"
                      className="btn btn-success"
                      disabled={isProcessing || request.status !== 'PENDING'}
                      onClick={() => handleResponse(request.id, 'ACCEPTED')}
                    >
                      {isProcessing ? 'Submitting...' : 'Accept Request'}
                    </button>

                    <button
                      type="button"
                      className="btn btn-outline-danger"
                      disabled={isProcessing || request.status !== 'PENDING'}
                      onClick={() => handleResponse(request.id, 'DECLINED')}
                    >
                      Decline
                    </button>
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}

      <div className="blood-request-disclaimer">
        <i className="bi bi-info-circle me-2"></i>
        Accepting a request indicates your willingness to donate. It does not
        confirm that a donation has been completed.
      </div>
    </div>
  )
}

export default BloodRequests
