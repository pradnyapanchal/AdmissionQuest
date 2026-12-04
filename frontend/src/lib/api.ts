import axios from 'axios';

export const api = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:8000/api',
  timeout: 15000,
  headers: { 'Content-Type': 'application/json' },
});

api.interceptors.request.use((config) => {
  if (typeof window !== 'undefined') {
    const token = localStorage.getItem('aq_access_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
  }
  const url = config.url || '';
  if (
    url.includes('universal-import') ||
    url.includes('import-sql') ||
    url.includes('export-sql') ||
    url.includes('broken-links')
  ) {
    config.timeout = 120000;
  }
  return config;
});

api.interceptors.response.use(
  (res) => res,
  async (err) => {
    const original = err.config;
    if (typeof window !== 'undefined' && err.response?.status === 401 && original && !original._retry) {
      original._retry = true;
      const refresh = localStorage.getItem('aq_refresh_token');
      if (refresh) {
        try {
          const r = await axios.post(`${api.defaults.baseURL}/auth/refresh/`, { refresh });
          localStorage.setItem('aq_access_token', r.data.access);
          original.headers.Authorization = `Bearer ${r.data.access}`;
          return api(original);
        } catch {
          localStorage.removeItem('aq_access_token');
          localStorage.removeItem('aq_refresh_token');
          localStorage.removeItem('aq_user');
        }
      }
    }
    return Promise.reject(err);
  }
);

export interface CollegeItem {
  id: number;
  canonical_key: string;
  name: string;
  popular_name?: string;
  slug: string;
  country: string;
  state: string;
  city: string;
  locality?: string;
  sections: string[];
  streams?: string[];
  institution_type?: string;
  ownership?: string;
  established_year?: number;
  affiliation?: string;
  accreditation?: string[];
  logo?: string;
  logo_url?: string;
  cover_image?: string;
  cover_image_url?: string;
  highest_package_lpa?: string;
  average_package_lpa?: string;
  median_package_lpa?: string;
  placement_percent?: string;
  rating: number;
  top_courses?: string[];
  best_rank?: { agency: string; year?: number; rank: number; category?: string } | null;
  min_fee_inr?: number | null;
}

export interface BoardingSchoolItem {
  id: number;
  canonical_key: string;
  name: string;
  popular_name?: string;
  slug: string;
  section: string;
  country: string;
  state: string;
  city: string;
  locality?: string;
  boards: string[];
  boarding_type?: string;
  gender_type?: string;
  grades_offered?: string;
  ownership?: string;
  established_year?: number;
  annual_fee_min_inr?: number;
  annual_fee_max_inr?: number;
  logo?: string;
  logo_url?: string;
  cover_image?: string;
  cover_image_url?: string;
  rating: number;
}

export interface PortalUser {
  id: number;
  username: string;
  email: string;
  name: string;
  first_name?: string;
  last_name?: string;
  role: 'student' | 'owner' | 'admin';
  phone?: string;
  city?: string;
  state?: string;
  target_category?: 'engineering' | 'management' | 'boarding_school';
  owner_id?: number | null;
  organization_name?: string;
  owner_status?: string;
}

export function getStoredUser(): PortalUser | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem('aq_user');
    return raw ? (JSON.parse(raw) as PortalUser) : null;
  } catch {
    return null;
  }
}

export function setAuthSession(payload: { access: string; refresh?: string; user?: PortalUser }) {
  if (typeof window === 'undefined') return;
  localStorage.setItem('aq_access_token', payload.access);
  if (payload.refresh) localStorage.setItem('aq_refresh_token', payload.refresh);
  if (payload.user) localStorage.setItem('aq_user', JSON.stringify(payload.user));
}

export function clearAuthSession() {
  if (typeof window === 'undefined') return;
  localStorage.removeItem('aq_access_token');
  localStorage.removeItem('aq_refresh_token');
  localStorage.removeItem('aq_user');
}

export async function resolveRedirectPath(path: string): Promise<{ found: boolean; new_path?: string; status_code?: number }> {
  try {
    const res = await api.get('/sections/resolve-redirect/', { params: { path } });
    return res.data;
  } catch {
    return { found: false };
  }
}
