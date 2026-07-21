import axios from 'axios';

const api = axios.create({
  baseURL: '/api',
  headers: { 'Content-Type': 'application/json' },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('safesphere_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('safesphere_token');
      localStorage.removeItem('safesphere_user');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

export const authAPI = {
  login: (email, password) => api.post('/auth/login', { email, password }),
  demoLogin: (role) => api.post('/auth/demo-login', { role }),
  register: (name, email, password, role) => api.post('/auth/register', { name, email, password, role }),
  getProfile: () => api.get('/auth/profile'),
};

export const dataAPI = {
  getDashboard: () => api.get('/data/dashboard'),
  getZones: () => api.get('/data/zones'),
  getZoneDetail: (id) => api.get(`/data/zones/${id}`),
  getSensors: () => api.get('/data/sensors'),
  getWorkers: () => api.get('/data/workers'),
  getPermits: () => api.get('/data/permits'),
  createPermit: (data) => api.post('/data/permits', data),
  evaluatePermit: (id) => api.post(`/data/permits/${id}/evaluate`),
  approvePermit: (id) => api.post(`/data/permits/${id}/approve`),
  suspendPermit: (id, reason) => api.post(`/data/permits/${id}/suspend`, { reason }),
  getMaintenance: () => api.get('/data/maintenance'),
  getEquipment: () => api.get('/data/equipment'),
  getPredictions: () => api.get('/data/predictions'),
  getIncidents: () => api.get('/data/incidents'),
  getAlerts: () => api.get('/data/alerts'),
  getMetrics: () => api.get('/data/metrics'),
  simulateWhatIf: (data) => api.post('/data/what-if', data),
};

export const documentAPI = {
  getDocuments: () => api.get('/documents'),
  uploadDocument: (formData) => api.post('/documents/upload', formData, { headers: { 'Content-Type': 'multipart/form-data' } }),
  deleteDocument: (id) => api.delete(`/documents/${id}`),
};

export default api;
