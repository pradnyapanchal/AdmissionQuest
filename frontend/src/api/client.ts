import axios from 'axios';

const API_BASE_URL = typeof window !== 'undefined'
  ? (process.env.NEXT_PUBLIC_API_URL || '/api')
  : (process.env.INTERNAL_API_URL || 'http://127.0.0.1:8000/api');

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor to attach JWT token
apiClient.interceptors.request.use(
  (config) => {
    if (typeof window !== 'undefined') {
      const token = localStorage.getItem('aq_access_token');
      if (token) {
        config.headers['Authorization'] = `Bearer ${token}`;
      }
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor for token refresh / 401 handling
apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;
    if (typeof window !== 'undefined' && error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true;
      const refreshToken = localStorage.getItem('aq_refresh_token');
      if (refreshToken) {
        try {
          const res = await axios.post(`${API_BASE_URL}/auth/refresh/`, {
            refresh: refreshToken,
          });
          const newAccessToken = res.data.access;
          localStorage.setItem('aq_access_token', newAccessToken);
          originalRequest.headers['Authorization'] = `Bearer ${newAccessToken}`;
          return apiClient(originalRequest);
        } catch (refreshErr) {
          localStorage.removeItem('aq_access_token');
          localStorage.removeItem('aq_refresh_token');
          localStorage.removeItem('aq_user');
          if (window.location.pathname.startsWith('/admin') && window.location.pathname !== '/admin/login') {
            window.location.href = '/admin/login';
          }
        }
      }
    }
    return Promise.reject(error);
  }
);

// Public API endpoints
export const fetchHomepageSections = async (stream?: string) => {
  const params = stream ? { stream } : {};
  const res = await apiClient.get('/sections/homepage/', { params });
  return res.data;
};

export const fetchColleges = async (params: Record<string, any>) => {
  const res = await apiClient.get('/colleges/', { params });
  return res.data;
};

export const fetchCollegeFilterOptions = async () => {
  const res = await apiClient.get('/colleges/filter_options/');
  return res.data;
};

export const fetchCollegeDetail = async (slug: string) => {
  const res = await apiClient.get(`/colleges/${slug}/`);
  return res.data;
};

export const submitCounsellingLead = async (data: Record<string, any>) => {
  const res = await apiClient.post('/leads/', data);
  return res.data;
};

// Admin Auth API endpoints
export const loginSuperAdmin = async (credentials: { username: string; password: string }) => {
  const res = await apiClient.post('/auth/login/', credentials);
  return res.data;
};

export const fetchCurrentUser = async () => {
  const res = await apiClient.get('/auth/me/');
  return res.data;
};

export const fetchDashboardStats = async () => {
  const res = await apiClient.get('/auth/dashboard-stats/');
  return res.data;
};

export const bulkImportColleges = async (fileOrData: File | string) => {
  if (typeof window !== 'undefined' && fileOrData instanceof File) {
    const formData = new FormData();
    formData.append('file', fileOrData);
    const res = await apiClient.post('/auth/bulk-import/', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return res.data;
  } else {
    const res = await apiClient.post('/auth/bulk-import/', { data: fileOrData });
    return res.data;
  }
};
