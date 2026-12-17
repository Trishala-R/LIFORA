
import { useEffect, useMemo, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'

import {
  getDoctors,
  getHospitalDetails,
  getDepartments,
  getDoctorAvailability,
  getAppointments,
  createAppointment
} from '../services/api'

const WEEKDAYS = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT']

function getLocalDateString(date) {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')

  return `${year}-${month}-${day}`
}

function getTimeLabel(time) {
  const [hours, minutes] = time.split(':')
  const date = new Date()
  date.setHours(Number(hours), Number(minutes), 0, 0)

  return date.toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit'
  })
}

function getList(data) {
  return Array.isArray(data) ? data : data.results || []
}

function DoctorsList() {
  const { hospitalId, departmentId } = useParams()
  const navigate = useNavigate()

  const [hospital, setHospital] = useState(null)
  const [department, setDepartment] = useState(null)
  const [doctors, setDoctors] = useState([])
  const [availability, setAvailability] = useState([])
  const [appointments, setAppointments] = useState([])

  const [selectedDoctor, setSelectedDoctor] = useState(null)
  const [selectedDate, setSelectedDate] = useState('')
  const [selectedTime, setSelectedTime] = useState('')
  const [reason, setReason] = useState('')

  const [loading, setLoading] = useState(true)
  const [booking, setBooking] = useState(false)
  const [error, setError] = useState('')
  const [bookingError, setBookingError] = useState('')
  const [bookingSuccess, setBookingSuccess] = useState('')

  // Load hospital, department, doctors and booking information
  useEffect(() => {
    let isMounted = true

    const fetchDoctors = async () => {
      try {
        setLoading(true)
        setError('')

        const [
          hospitalData,
          departmentData,
          doctorData,
          availabilityData,
          appointmentData
        ] = await Promise.all([
          getHospitalDetails(hospitalId),
          getDepartments(),
          getDoctors(),
          getDoctorAvailability(),
          getAppointments()
        ])

        const departmentList = getList(departmentData)
        const doctorList = getList(doctorData)
        const availabilityList = getList(availabilityData)
        const appointmentList = getList(appointmentData)

        const selectedDepartment = departmentList.find(
          (item) =>
            Number(item.id) === Number(departmentId) &&
            Number(item.hospital) === Number(hospitalId) &&
            item.is_active
        )

        if (!selectedDepartment) {
          throw new Error(
            'The selected department was not found in this hospital.'
          )
        }

        const filteredDoctors = doctorList.filter(
          (doctor) =>
            Number(doctor.hospital) === Number(hospitalId) &&
            Number(doctor.department) === Number(departmentId) &&
            doctor.is_active &&
            doctor.is_available
        )

        if (isMounted) {
          setHospital(hospitalData)
          setDepartment(selectedDepartment)
          setDoctors(filteredDoctors)
          setAvailability(availabilityList)
          setAppointments(appointmentList)
        }

      } catch (err) {
        if (isMounted) {
          setError(err.message)
        }
      } finally {
        if (isMounted) {
          setLoading(false)
        }
      }
    }

    fetchDoctors()

    return () => {
      isMounted = false
    }
  }, [hospitalId, departmentId])

  // Get the selected doctor's active availability schedules
  const doctorSchedules = useMemo(() => {
    if (!selectedDoctor) return []

    return availability.filter(
      (schedule) =>
        Number(schedule.doctor) === Number(selectedDoctor.id) &&
        schedule.is_available
    )
  }, [availability, selectedDoctor])

  // Generate dates for the next 30 days based on doctor schedules
  const availableDates = useMemo(() => {
    if (!selectedDoctor) return []

    const dates = []
    const today = new Date()

    for (let i = 0; i < 30; i++) {
      const date = new Date(
        today.getFullYear(),
        today.getMonth(),
        today.getDate() + i
      )

      const weekday = WEEKDAYS[date.getDay()]

      const hasSchedule = doctorSchedules.some(
        (schedule) => schedule.weekday === weekday
      )

      if (hasSchedule) {
        dates.push({
          value: getLocalDateString(date),
          label: date.toLocaleDateString('en-IN', {
            weekday: 'long',
            day: 'numeric',
            month: 'long',
            year: 'numeric'
          })
        })
      }
    }

    return dates
  }, [selectedDoctor, doctorSchedules])

  // Generate time slots for the selected date
  const availableSlots = useMemo(() => {
    if (!selectedDoctor || !selectedDate) return []

    const dateObject = new Date(`${selectedDate}T00:00:00`)
    const weekday = WEEKDAYS[dateObject.getDay()]

    const schedules = doctorSchedules.filter(
      (schedule) => schedule.weekday === weekday
    )

    const slots = []
    const now = new Date()

    schedules.forEach((schedule) => {
      const [startHour, startMinute] = schedule.start_time.split(':').map(Number)
      const [endHour, endMinute] = schedule.end_time.split(':').map(Number)

      const startMinutes = startHour * 60 + startMinute
      const endMinutes = endHour * 60 + endMinute
      const duration = Number(schedule.slot_duration)

      for (
        let minutes = startMinutes;
        minutes + duration <= endMinutes;
        minutes += duration
      ) {
        const hours = Math.floor(minutes / 60)
        const mins = minutes % 60

        const timeValue =
          `${String(hours).padStart(2, '0')}:` +
          `${String(mins).padStart(2, '0')}`

        const slotDateTime = new Date(
          `${selectedDate}T${timeValue}:00`
        )

        if (slotDateTime <= now) continue

        // Hide slots already booked by this patient
        const alreadyBooked = appointments.some(
          (appointment) =>
            appointment.appointment_date === selectedDate &&
            String(appointment.appointment_time).slice(0, 5) === timeValue &&
            Number(appointment.doctor) === Number(selectedDoctor.id) &&
            ['PENDING', 'CONFIRMED'].includes(appointment.status)
        )

        if (!alreadyBooked && !slots.some((slot) => slot.value === timeValue)) {
          slots.push({
            value: timeValue,
            label: getTimeLabel(timeValue)
          })
        }
      }
    })

    return slots.sort((a, b) => a.value.localeCompare(b.value))
  }, [selectedDoctor, selectedDate, doctorSchedules, appointments])

  // Select a doctor
  const handleSelectDoctor = (doctor) => {
    setSelectedDoctor(doctor)
    setSelectedDate('')
    setSelectedTime('')
    setReason('')
    setBookingError('')
    setBookingSuccess('')
  }

  // Book appointment
  const handleBookAppointment = async () => {
    if (!selectedDoctor || !selectedDate || !selectedTime) {
      setBookingError('Please select a doctor, date and time slot.')
      return
    }

    try {
      setBooking(true)
      setBookingError('')
      setBookingSuccess('')

      await createAppointment({
        hospital: Number(hospitalId),
        doctor: selectedDoctor.id,
        appointment_date: selectedDate,
        appointment_time: `${selectedTime}:00`,
        reason: reason.trim()
      })

      setBookingSuccess(
        `Your appointment with Dr. ${selectedDoctor.full_name} has been booked successfully.`
      )

      setSelectedTime('')
      setReason('')

      // Refresh the patient's appointments
      try {
        const updatedAppointments = await getAppointments()
        setAppointments(getList(updatedAppointments))
      } catch {
        // Booking has already succeeded; keep the success message.
      }

    } catch (err) {
      setBookingError(err.message)
    } finally {
      setBooking(false)
    }
  }

  // Loading screen
  if (loading) {
    return (
      <div className="container text-center py-5">
        <div className="spinner-border text-primary"></div>
        <p className="text-muted mt-3">
          Loading available doctors...
        </p>
      </div>
    )
  }

  return (
    <div className="container py-4">

      {/* BACK BUTTON */}
      <button
        className="btn btn-outline-primary mb-4"
        onClick={() =>
          navigate(`/hospital/${hospitalId}/departments`)
        }
      >
        <i className="bi bi-arrow-left me-2"></i>
        Back to Departments
      </button>

      {/* PAGE HEADER */}
      <div className="mb-4">
        <span className="text-primary small fw-semibold">
          LIFORA HEALTHCARE NETWORK
        </span>

        <h2 className="fw-bold mt-2">
          Available Doctors
        </h2>

        <p className="text-muted mb-1">
          Select a doctor and book your appointment.
        </p>

        {hospital && (
          <p className="text-muted mb-1">
            <i className="bi bi-hospital me-2"></i>
            {hospital.name}
          </p>
        )}

        {department && (
          <p className="text-primary fw-semibold">
            <i className="bi bi-heart-pulse me-2"></i>
            {department.name}
          </p>
        )}
      </div>

      {/* ERROR */}
      {error && (
        <div className="alert alert-danger">
          Unable to load doctors: {error}
        </div>
      )}

      {/* NO DOCTORS */}
      {!error && doctors.length === 0 && (
        <div className="text-center py-5">
          <i className="bi bi-person-x display-4 text-secondary"></i>

          <h5 className="mt-3">
            No Doctors Available
          </h5>

          <p className="text-muted">
            There are currently no active and available doctors
            in this department.
          </p>

          <button
            className="btn btn-outline-primary"
            onClick={() =>
              navigate(`/hospital/${hospitalId}/departments`)
            }
          >
            Choose Another Department
          </button>
        </div>
      )}

      {/* DOCTOR LIST */}
      {!error && doctors.length > 0 && (
        <>
          <div className="d-flex justify-content-between align-items-center mb-3">
            <h5 className="fw-bold mb-0">
              Our Doctors
            </h5>

            <span className="badge bg-light text-primary">
              {doctors.length} Available
            </span>
          </div>

          <div className="row g-4">
            {doctors.map((doctor) => (
              <div
                className="col-12 col-md-6 col-lg-4"
                key={doctor.id}
              >
                <div
                  className={`card border-0 shadow-sm rounded-4 h-100 ${
                    selectedDoctor?.id === doctor.id
                      ? 'border border-primary border-2'
                      : ''
                  }`}
                >
                  <div className="card-body p-4">

                    <div
                      className="rounded-circle d-flex align-items-center justify-content-center mb-3"
                      style={{
                        width: '65px',
                        height: '65px',
                        backgroundColor: '#EAF5F5',
                        color: '#176B87',
                        fontSize: '30px'
                      }}
                    >
                      <i className="bi bi-person-badge"></i>
                    </div>

                    <h5 className="fw-bold mb-1">
                      Dr. {doctor.full_name}
                    </h5>

                    <p className="text-primary fw-semibold mb-2">
                      {doctor.specialization}
                    </p>

                    <p className="text-muted small mb-2">
                      <i className="bi bi-mortarboard me-2"></i>
                      {doctor.qualification}
                    </p>

                    <p className="text-muted small mb-2">
                      <i className="bi bi-briefcase me-2"></i>
                      {doctor.experience_years} years experience
                    </p>

                    <p className="text-muted small mb-3">
                      <i className="bi bi-currency-rupee me-2"></i>
                      Consultation Fee: ₹
                      {Number(doctor.consultation_fee).toFixed(2)}
                    </p>

                    <span className="badge bg-success-subtle text-success mb-3">
                      <i className="bi bi-check-circle me-1"></i>
                      Available
                    </span>

                    <button
                      className={`btn w-100 ${
                        selectedDoctor?.id === doctor.id
                          ? 'btn-primary'
                          : 'btn-outline-primary'
                      }`}
                      onClick={() => handleSelectDoctor(doctor)}
                    >
                      {selectedDoctor?.id === doctor.id
                        ? 'Doctor Selected'
                        : 'Select Doctor'}
                    </button>

                  </div>
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      {/* APPOINTMENT BOOKING SECTION */}
      {selectedDoctor && (
        <div className="card border-0 shadow-sm rounded-4 mt-5">
          <div className="card-body p-4">

            <span className="text-primary small fw-semibold">
              APPOINTMENT BOOKING
            </span>

            <h4 className="fw-bold mt-2">
              Book Your Appointment
            </h4>

            <p className="text-muted">
              Selected Doctor: Dr. {selectedDoctor.full_name}
            </p>

            <hr />

            {/* SUCCESS MESSAGE */}
            {bookingSuccess && (
              <div className="alert alert-success">
                <i className="bi bi-check-circle-fill me-2"></i>
                {bookingSuccess}
                <p className="mb-0 mt-2 small">
                  You can view your appointment in your Patient Dashboard.
                </p>
              </div>
            )}

            {/* BOOKING ERROR */}
            {bookingError && (
              <div className="alert alert-danger">
                {bookingError}
              </div>
            )}

            {/* DATE SELECTION */}
            <div className="mb-4">
              <label className="form-label fw-semibold">
                Select Appointment Date
              </label>

              <select
                className="form-select"
                value={selectedDate}
                onChange={(e) => {
                  setSelectedDate(e.target.value)
                  setSelectedTime('')
                  setBookingError('')
                  setBookingSuccess('')
                }}
              >
                <option value="">
                  Choose an available date
                </option>

                {availableDates.map((date) => (
                  <option key={date.value} value={date.value}>
                    {date.label}
                  </option>
                ))}
              </select>

              {availableDates.length === 0 && (
                <small className="text-danger">
                  No available dates found in the next 30 days.
                </small>
              )}
            </div>

            {/* TIME SLOT SELECTION */}
            {selectedDate && (
              <div className="mb-4">
                <label className="form-label fw-semibold">
                  Select Available Time Slot
                </label>

                {availableSlots.length > 0 ? (
                  <div className="d-flex flex-wrap gap-2">
                    {availableSlots.map((slot) => (
                      <button
                        type="button"
                        key={slot.value}
                        className={`btn ${
                          selectedTime === slot.value
                            ? 'btn-primary'
                            : 'btn-outline-primary'
                        }`}
                        onClick={() => {
                          setSelectedTime(slot.value)
                          setBookingError('')
                          setBookingSuccess('')
                        }}
                      >
                        {slot.label}
                      </button>
                    ))}
                  </div>
                ) : (
                  <div className="alert alert-warning">
                    No available time slots for this date.
                    Please choose another date.
                  </div>
                )}
              </div>
            )}

            {/* APPOINTMENT REASON */}
            <div className="mb-4">
              <label className="form-label fw-semibold">
                Reason for Appointment
                <span className="text-muted fw-normal"> (Optional)</span>
              </label>

              <textarea
                className="form-control"
                rows="3"
                placeholder="Briefly describe your reason for visiting..."
                value={reason}
                onChange={(e) => setReason(e.target.value)}
              ></textarea>
            </div>

            {/* BOOK BUTTON */}
            <button
              className="btn btn-primary w-100 py-2"
              disabled={!selectedDate || !selectedTime || booking}
              onClick={handleBookAppointment}
            >
              {booking ? (
                <>
                  <span className="spinner-border spinner-border-sm me-2"></span>
                  Booking Appointment...
                </>
              ) : (
                <>
                  <i className="bi bi-calendar-check me-2"></i>
                  Confirm Appointment
                </>
              )}
            </button>

            <p className="text-muted small mt-3 mb-0">
              Your appointment will be created with Pending status.
              The hospital can confirm it.
            </p>

          </div>
        </div>
      )}

    </div>
  )
}

export default DoctorsList
