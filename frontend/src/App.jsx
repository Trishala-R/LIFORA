
import { Routes, Route, Link } from 'react-router-dom'
import { useAuth } from './context/useAuth'
import Login from './pages/Login'
import Dashboard from './pages/Dashboard'

function Home() {
  const { user, isAuthenticated, logout } = useAuth()

  return (
    <div className="container py-5">
      <h1 className="fw-bold text-primary">LIFORA</h1>
      <p>Integrated Healthcare Support Platform</p>

      <hr />

      {isAuthenticated ? (
        <>
          <h4>Welcome, {user.username}!</h4>
          <p>Your role: {user.role}</p>

          <Link to="/dashboard" className="btn btn-primary me-2">
            Open Dashboard
          </Link>

          <button className="btn btn-danger" onClick={logout}>
            Logout
          </button>
        </>
      ) : (
        <>
          <p>Welcome to your connected healthcare platform.</p>
          <Link to="/login" className="btn btn-primary">
            Login
          </Link>
        </>
      )}
    </div>
  )
}

function NotFound() {
  return (
    <div className="container py-5">
      <h2>404 - Page not found</h2>
      <Link to="/">Go Home</Link>
    </div>
  )
}

function App() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/login" element={<Login />} />
      <Route path="/dashboard" element={<Dashboard />} />
      <Route path="*" element={<NotFound />} />
    </Routes>
  )
}

export default App
