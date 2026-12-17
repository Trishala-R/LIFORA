
import { useCallback, useEffect, useMemo, useState } from 'react'
import { apiRequest } from '../../services/api'
import './BloodInventory.css'


const asList = (data) =>
  Array.isArray(data) ? data : data?.results || []

const formatDate = (date) => {
  if (!date) return 'Not specified'

  return new Date(`${date}T00:00:00`).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}

const BloodInventory = () => {
  const [inventory, setInventory] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [search, setSearch] = useState('')

  const loadInventory = useCallback(async () => {
    try {
      setLoading(true)
      setError('')

      const data = await apiRequest('blood/inventory/')
      setInventory(asList(data))
    } catch (err) {
      setError(err.message || 'Unable to load blood inventory.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    const timer = setTimeout(() => loadInventory(), 0)
    return () => clearTimeout(timer)
  }, [loadInventory])

  const totalUnits = useMemo(
    () => inventory.reduce((sum, item) => sum + Number(item.units_available || 0), 0),
    [inventory]
  )

  const totalReserved = useMemo(
    () => inventory.reduce((sum, item) => sum + Number(item.units_reserved || 0), 0),
    [inventory]
  )

  const filteredInventory = inventory.filter((item) => {
    const term = search.toLowerCase()

    return (
      String(item.blood_group || '').toLowerCase().includes(term) ||
      String(item.id || '').includes(term)
    )
  })

  const getStockStatus = (item) => {
    if (item.expiry_date && item.expiry_date < new Date().toISOString().slice(0, 10)) {
      return 'Expired'
    }

    const usable = Number(item.units_available || 0) - Number(item.units_reserved || 0)

    if (usable <= 0) return 'Unavailable'
    if (usable <= 2) return 'Low Stock'
    return 'Available'
  }

  return (
    <div className="blood-inventory-page">
      <div className="blood-inventory-heading">
        <div>
          <h2>Blood Inventory</h2>
          <p>Monitor your hospital's available blood stock and expiry dates.</p>
        </div>

        <button
          type="button"
          className="btn btn-outline-primary"
          onClick={loadInventory}
          disabled={loading}
        >
          <i className="bi bi-arrow-clockwise me-2"></i>
          Refresh
        </button>
      </div>

      {error && <div className="alert alert-danger">{error}</div>}

      <div className="blood-inventory-stats">
        <div className="blood-inventory-stat">
          <span>Total Inventory Batches</span>
          <strong>{inventory.length}</strong>
        </div>

        <div className="blood-inventory-stat">
          <span>Available Units</span>
          <strong>{totalUnits}</strong>
        </div>

        <div className="blood-inventory-stat">
          <span>Reserved Units</span>
          <strong>{totalReserved}</strong>
        </div>
      </div>

      <div className="blood-inventory-card">
        <div className="blood-inventory-card-heading">
          <h5>Blood Stock Details</h5>
          <span>{filteredInventory.length} batches</span>
        </div>

        <div className="blood-inventory-filter">
          <i className="bi bi-search"></i>
          <input
            type="text"
            placeholder="Search blood group..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </div>

        {loading ? (
          <div className="blood-inventory-empty">
            <div className="spinner-border text-primary"></div>
            <p>Loading blood inventory...</p>
          </div>
        ) : filteredInventory.length === 0 ? (
          <div className="blood-inventory-empty">
            <i className="bi bi-droplet"></i>
            <h5>No blood inventory found</h5>
            <p>
              Blood stock will appear here when hospital staff
              record donations.
            </p>
          </div>
        ) : (
          <div className="table-responsive">
            <table className="table table-hover align-middle mb-0">
              <thead>
                <tr>
                  <th>Blood Group</th>
                  <th>Available Units</th>
                  <th>Reserved Units</th>
                  <th>Expiry Date</th>
                  <th>Stock Status</th>
                </tr>
              </thead>

              <tbody>
                {filteredInventory.map((item) => (
                  <tr key={item.id}>
                    <td>
                      <strong className="blood-group-label">
                        {item.blood_group}
                      </strong>
                    </td>
                    <td>{item.units_available}</td>
                    <td>{item.units_reserved}</td>
                    <td>{formatDate(item.expiry_date)}</td>
                    <td>
                      <span className={`blood-stock-status status-${getStockStatus(item).toLowerCase().replace(' ', '-')}`}>
                        {getStockStatus(item)}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}

export default BloodInventory
