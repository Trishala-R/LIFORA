
const API_BASE_URL = 'https://lifora-production.up.railway.app/api/'

// =====================================
// AUTHENTICATION
// =====================================

export const getToken = () => sessionStorage.getItem('lifora_token')

export const saveAuth = (data) => {
  sessionStorage.setItem('lifora_token', data.token)

  sessionStorage.setItem(
    'lifora_user',
    JSON.stringify({
      username: data.username,
      role: data.role,
    })
  )
}

export const getCurrentUser = () => {
  const user = sessionStorage.getItem('lifora_user')
  return user ? JSON.parse(user) : null
}

export const logout = () => {
  sessionStorage.removeItem('lifora_token')
  sessionStorage.removeItem('lifora_user')
}

// =====================================
// API ERROR FORMATTER
// =====================================

const formatApiError = (data) => {
  if (typeof data === 'string') return data

  if (data?.detail) return data.detail
  if (data?.error) return data.error
  if (data?.message) return data.message

  if (data && typeof data === 'object') {
    return Object.entries(data)
      .map(([field, messages]) => {
        const message = Array.isArray(messages)
          ? messages.join(', ')
          : typeof messages === 'object'
            ? JSON.stringify(messages)
            : messages

        return `${field}: ${message}`
      })
      .join('\n')
  }

  return 'Something went wrong. Please try again.'
}

// =====================================
// COMMON API REQUEST
// =====================================

export const apiRequest = async (endpoint, options = {}) => {
  const token = getToken()
  const headers = { ...options.headers }

  if (token) {
    headers.Authorization = `Token ${token}`
  }

  const isFormData =
    typeof FormData !== 'undefined' && options.body instanceof FormData

  if (options.body && !isFormData) {
    headers['Content-Type'] = 'application/json'
  }

  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    ...options,
    headers,
  })

  const data = await response.json().catch(() => ({}))

  if (!response.ok) {
  console.error('API ERROR:', {
    endpoint,
    status: response.status,
    response: data,
  })

  throw new Error(formatApiError(data))
}

  return data
}

// =====================================
// LOGIN
// =====================================

export const loginUser = async (username, password) => {
  const data = await apiRequest('login/', {
    method: 'POST',
    body: JSON.stringify({ username, password }),
  })

  saveAuth(data)
  return data
}

// =====================================
// APPOINTMENTS
// =====================================

export const getAppointments = () => apiRequest('appointments/')

export const createAppointment = (appointmentData) =>
  apiRequest('appointments/', {
    method: 'POST',
    body: JSON.stringify(appointmentData),
  })

export const updateAppointment = (id, appointmentData) =>
  apiRequest(`appointments/${id}/`, {
    method: 'PATCH',
    body: JSON.stringify(appointmentData),
  })

// =====================================
// HOSPITALS
// =====================================

export const getHospitals = () => apiRequest('hospitals/')

export const getHospitalDetails = (id) =>
  apiRequest(`hospitals/${id}/`)

// =====================================
// DOCTORS
// =====================================

export const getDoctors = () => apiRequest('doctors/')

// =====================================
// DEPARTMENTS
// =====================================

export const getDepartments = () => apiRequest('departments/')
// =====================================
// PATIENTS
// =====================================

export const getPatients = () => apiRequest('patients/')
// =====================================
// MEDICAL RECORDS
// =====================================

export const getMedicalRecords = () =>
  apiRequest('medical-records/')

export const createMedicalRecord = (recordData) =>
  apiRequest('medical-records/', {
    method: 'POST',
    body: JSON.stringify(recordData),
  })

export const updateMedicalRecord = (id, recordData) =>
  apiRequest(`medical-records/${id}/`, {
    method: 'PATCH',
    body: JSON.stringify(recordData),
  })

export const getPatientMedicalHistory = (patientId) =>
  apiRequest(`medical-records/patient/${patientId}/`)

export const getMedicalRecordFollowUps = () =>
  apiRequest('medical-records/follow-ups/')

// =====================================
// PRESCRIPTIONS
// =====================================

export const getPrescriptions = () =>
  apiRequest('prescriptions/')

export const getPrescriptionDetails = (id) =>
  apiRequest(`prescriptions/${id}/`)

export const createPrescription = (prescriptionData) =>
  apiRequest('prescriptions/', {
    method: 'POST',
    body: JSON.stringify(prescriptionData),
  })

export const updatePrescription = (id, prescriptionData) =>
  apiRequest(`prescriptions/${id}/`, {
    method: 'PATCH',
    body: JSON.stringify(prescriptionData),
  })

// =====================================
// PRESCRIPTION MEDICINES
// =====================================

export const getPrescriptionMedicines = () =>
  apiRequest('prescriptions/medicines/')

export const createPrescriptionMedicine = (medicineData) =>
  apiRequest('prescriptions/medicines/', {
    method: 'POST',
    body: JSON.stringify(medicineData),
  })

export const updatePrescriptionMedicine = (id, medicineData) =>
  apiRequest(`prescriptions/medicines/${id}/`, {
    method: 'PATCH',
    body: JSON.stringify(medicineData),
  })

// =====================================
// MEDICATION INTAKES
// =====================================

export const getMedicationIntakes = () =>
  apiRequest('prescriptions/medication-intakes/')

export const createMedicationIntake = (intakeData) =>
  apiRequest('prescriptions/medication-intakes/', {
    method: 'POST',
    body: JSON.stringify(intakeData),
  })

export const updateMedicationIntake = (id, intakeData) =>
  apiRequest(`prescriptions/medication-intakes/${id}/`, {
    method: 'PATCH',
    body: JSON.stringify(intakeData),
  })

// =====================================
// MEDICATION COURSE REPORTS
// =====================================

export const getMedicationCourseReports = () =>
  apiRequest('prescriptions/medication-course-reports/')

export const createMedicationCourseReport = (reportData) =>
  apiRequest('prescriptions/medication-course-reports/', {
    method: 'POST',
    body: JSON.stringify(reportData),
  })

export const getMedicationCourseReportDetails = (id) =>
  apiRequest(`prescriptions/medication-course-reports/${id}/`)

export const reviewMedicationCourseReport = (id, reviewData) =>
  apiRequest(`prescriptions/medication-course-reports/${id}/`, {
    method: 'PATCH',
    body: JSON.stringify(reviewData),
  })

// =====================================
// DOCTOR AVAILABILITY
// =====================================

// =====================================
// DOCTOR AVAILABILITY
// =====================================

export const getDoctorAvailability = () =>
  apiRequest('availability/')

export const createDoctorAvailability = (availabilityData) =>
  apiRequest('availability/', {
    method: 'POST',
    body: JSON.stringify(availabilityData),
  })

export const updateDoctorAvailability = (id, availabilityData) =>
  apiRequest(`availability/${id}/`, {
    method: 'PATCH',
    body: JSON.stringify(availabilityData),
  })

export const deleteDoctorAvailability = (id) =>
  apiRequest(`availability/${id}/`, {
    method: 'DELETE',
  })

// =====================================
// EMERGENCY CASES
// =====================================

export const getEmergencyCases = () =>
  apiRequest('emergency/')

export const getEmergencyCaseDetails = (id) =>
  apiRequest(`emergency/${id}/`)

export const createEmergencyCase = (emergencyData) =>
  apiRequest('emergency/', {
    method: 'POST',
    body: JSON.stringify(emergencyData),
  })

// Emergency updates will be connected after backend
// status-transition and doctor-assignment permissions are secured.

// =====================================
// NOTIFICATIONS
// =====================================


// =====================================
// NOTIFICATIONS
// =====================================

export const getNotifications = () =>
  apiRequest('notifications/')

export const updateNotificationRead = (id, is_read) =>
  apiRequest(`notifications/${id}/read/`, {
    method: 'PATCH',
    body: JSON.stringify({ is_read }),
  })

export const getNotificationDetails = (id) =>
  apiRequest(`notifications/${id}/`)

export const sendAnnouncement = (announcementData) =>
  apiRequest('notifications/announcements/', {
    method: 'POST',
    body: JSON.stringify(announcementData),
  })


// Notification updates are not enabled because the current
// backend allows only Super Admin to update notifications.

// =====================================
// AMBULANCE REQUESTS
// =====================================

export const getAmbulanceRequests = () =>
  apiRequest('ambulances/requests/')

export const createAmbulanceRequest = (requestData) =>
  apiRequest('ambulances/requests/', {
    method: 'POST',
    body: JSON.stringify(requestData),
  })

  // =====================================
// SUPER ADMIN DASHBOARD
// =====================================

export const getSuperAdminDashboard = () =>
  apiRequest('reports/super-admin-dashboard/')

// =====================================
// USER MANAGEMENT
// =====================================

export const getUsers = () =>
  apiRequest('users/')
