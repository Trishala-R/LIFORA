
import { Link } from 'react-router-dom'
import { useAuth } from '../context/useAuth'

function Navbar() {
  const { user, isAuthenticated, logout } = useAuth()

  return (
    <nav className="navbar navbar-expand-lg navbar-dark lifora-navbar">
      <div className="container py-2">

        <Link className="navbar-brand d-flex align-items-center gap-2" to="/">
          <span className="lifora-logo-icon">
            <i className="bi bi-heart-pulse-fill"></i>
          </span>
          <span className="fw-bold fs-3">LIFORA</span>
        </Link>

        <button
          className="navbar-toggler"
          type="button"
          data-bs-toggle="collapse"
          data-bs-target="#liforaNavbar"
          aria-controls="liforaNavbar"
          aria-expanded="false"
          aria-label="Toggle navigation"
        >
          <span className="navbar-toggler-icon"></span>
        </button>

        <div className="collapse navbar-collapse" id="liforaNavbar">
          <ul className="navbar-nav ms-auto align-items-lg-center gap-lg-3">

            <li className="nav-item">
              <Link className="nav-link" to="/">Home</Link>
            </li>

            <li className="nav-item">
              <a className="nav-link" href="/#services">Services</a>
            </li>

            <li className="nav-item">
              <a className="nav-link" href="/#about">About Us</a>
            </li>

            <li className="nav-item">
              <a className="nav-link" href="/#contact">Contact</a>
            </li>

            {isAuthenticated ? (
              <>
                <li className="nav-item">
                  <span className="nav-link">
                    Hello, {user.username}
                  </span>
                </li>

                <li className="nav-item">
                  <Link to="/dashboard" className="btn lifora-outline-btn">
                    Dashboard
                  </Link>
                </li>

                <li className="nav-item">
                  <button
                    className="btn lifora-primary-btn"
                    onClick={logout}
                  >
                    Logout
                  </button>
                </li>
              </>
            ) : (
              <li className="nav-item">
                <Link to="/login" className="btn lifora-primary-btn px-4">
                  Login
                  <i className="bi bi-arrow-right ms-2"></i>
                </Link>
              </li>
            )}

          </ul>
        </div>
      </div>
    </nav>
  )
}

export default Navbar
