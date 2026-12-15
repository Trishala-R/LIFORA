
const API_BASE_URL = '/api/'

// Get the saved login token
export const getToken = () => {
  return sessionStorage.getItem('lifora_token')
}

// Save login details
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

// Get logged-in user
export const getCurrentUser = () => {
  const user = sessionStorage.getItem('lifora_user')
  return user ? JSON.parse(user) : null
}

// Clear login details
export const logout = () => {
  sessionStorage.removeItem('lifora_token')
  sessionStorage.removeItem('lifora_user')
}

// Common API request function
export const apiRequest = async (endpoint, options = {}) => {
  const token = getToken()

  const headers = {
    ...options.headers,
  }

  if (!(options.body instanceof FormData) && options.body) {
    headers['Content-Type'] = 'application/json'
  }

  if (token) {
    headers['Authorization'] = `Token ${token}`
  }

  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    ...options,
    headers,
  })

  const data = await response.json().catch(() => ({}))

  if (!response.ok) {
    throw new Error(
      data.error ||
      data.detail ||
      data.message ||
      'Something went wrong. Please try again.'
    )
  }

  return data
}

// Login using Django backend
export const loginUser = async (username, password) => {
  const data = await apiRequest('login/', {
    method: 'POST',
    body: JSON.stringify({ username, password }),
  })

  saveAuth(data)
  return data
}
