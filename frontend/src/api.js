import axios from 'axios'

const api = axios.create({ baseURL: '/api' })

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token')
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

export const login = (username, password) => {
  const form = new FormData()
  form.append('username', username)
  form.append('password', password)
  return api.post('/auth/token', form)
}

export const getStatus    = () => api.get('/mikrotik/status')
export const getInterfaces = () => api.get('/mikrotik/interfaces')
export const getIpAddresses = () => api.get('/mikrotik/ip/addresses')
export const getResources  = () => api.get('/mikrotik/system/resource')

export default api
