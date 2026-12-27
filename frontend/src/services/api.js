import axios from 'axios'

const api = axios.create({
  baseURL: `${import.meta.env.VITE_BACKEND_URL}/api`,
})

api.interceptors.request.use((config) => {
  try {
    const saved = localStorage.getItem('aaharya_auth')
    if (saved) {
      const { token } = JSON.parse(saved)
      if (token) config.headers.Authorization = `Bearer ${token}`
    }
  } catch {
    localStorage.removeItem('aaharya_auth')
  }
  return config
})

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      const url = error.config?.url || ''
      if (!url.includes('/auth/login') && !url.includes('/auth/register')) {
        localStorage.removeItem('aaharya_auth')
        if (window.location.pathname.startsWith('/dashboard')) {
          window.location.href = '/login'
        }
      }
    }
    return Promise.reject(error)
  }
)

export default api
