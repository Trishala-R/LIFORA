
import { Link } from 'react-router-dom'
import Navbar from '../components/Navbar'

function Home() {
  return (
    <>
      <Navbar />

      <main>
        <section className="lifora-first-hero">
          <div className="container">
            <div className="row lifora-hero-row">

              {/* LEFT SIDE - CONTENT */}
              <div className="lifora-hero-content">
                <span className="lifora-first-label">
                  CONNECTED HEALTHCARE NETWORK
                </span>

                <h1 className="lifora-first-heading">
                  One Platform.
                  <br />
                  Multiple Hospitals.
                  <br />
                  <span>Connected Healthcare.</span>
                </h1>

                <p className="lifora-first-description">
                  Access hospitals, doctors, appointments and emergency
                  healthcare services through one connected platform.
                  Your healthcare journey, made simpler with LIFORA.
                </p>

                <div className="mt-4">
                  <Link to="/login" className="lifora-first-button">
                    Get Started
                    <i className="bi bi-arrow-right ms-2"></i>
                  </Link>
                </div>

                <p className="lifora-first-trust">
                  <i className="bi bi-shield-check me-2"></i>
                  Connected care. Simplified access. Better coordination.
                </p>
              </div>

              {/* RIGHT SIDE - IMAGE */}
              <div className="lifora-hero-visual">
                <div className="lifora-first-image-wrapper">
                  <img
                    src="https://doctorsns.com/sites/default/files/2026-04/basic_pages/DNS%20Landing%20page%20banner%20image.png"
                    alt="Healthcare professionals providing patient care"
                    className="lifora-first-image"
                  />
                </div>
              </div>

            </div>
          </div>
        </section>
      </main>
    </>
  )
}

export default Home
