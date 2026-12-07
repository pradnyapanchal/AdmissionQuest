import axios from 'axios';

export const api = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:8000/api',
  timeout: 15000,
  headers: { 'Content-Type': 'application/json' },
});

const IMP_ACCESS_KEY = 'aq_imp_access_token';
const IMP_REFRESH_KEY = 'aq_imp_refresh_token';
const IMP_USER_KEY = 'aq_imp_user';
const IMP_HANDOFF_KEY = 'aq_impersonate_handoff';

function consumeImpersonationHandoff() {
  if (typeof window === 'undefined') return;
  try {
    const params = new URLSearchParams(window.location.search);
    if (params.get('impersonate') === '1') {
      const raw = localStorage.getItem(IMP_HANDOFF_KEY);
      if (raw) {
        const data = JSON.parse(raw);
        if (data?.access) sessionStorage.setItem(IMP_ACCESS_KEY, data.access);
        if (data?.refresh) sessionStorage.setItem(IMP_REFRESH_KEY, data.refresh);
        if (data?.user) sessionStorage.setItem(IMP_USER_KEY, JSON.stringify(data.user));
        localStorage.removeItem(IMP_HANDOFF_KEY);
      }
    }
  } catch {}
}

export function isImpersonating(): boolean {
  if (typeof window === 'undefined') return false;
  consumeImpersonationHandoff();
  return Boolean(sessionStorage.getItem(IMP_ACCESS_KEY));
}

export function startImpersonationHandoff(payload: { access: string; refresh?: string; user?: PortalUser }) {
  if (typeof window === 'undefined') return;
  localStorage.setItem(IMP_HANDOFF_KEY, JSON.stringify(payload));
}

export function exitImpersonation() {
  if (typeof window === 'undefined') return;
  sessionStorage.removeItem(IMP_ACCESS_KEY);
  sessionStorage.removeItem(IMP_REFRESH_KEY);
  sessionStorage.removeItem(IMP_USER_KEY);
}

api.interceptors.request.use((config) => {
  if (typeof window !== 'undefined') {
    consumeImpersonationHandoff();
    const token = sessionStorage.getItem(IMP_ACCESS_KEY) || localStorage.getItem('aq_access_token');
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
      const inImp = Boolean(sessionStorage.getItem(IMP_ACCESS_KEY));
      const refresh = inImp ? sessionStorage.getItem(IMP_REFRESH_KEY) : localStorage.getItem('aq_refresh_token');
      const isAuthEndpoint = /\/auth\/(portal-login|login|register|refresh)\//.test(original.url || '');
      if (refresh && !isAuthEndpoint) {
        try {
          const r = await axios.post(`${api.defaults.baseURL}/auth/refresh/`, { refresh });
          if (inImp) {
            sessionStorage.setItem(IMP_ACCESS_KEY, r.data.access);
            if (r.data.refresh) sessionStorage.setItem(IMP_REFRESH_KEY, r.data.refresh);
          } else {
            localStorage.setItem('aq_access_token', r.data.access);
            if (r.data.refresh) localStorage.setItem('aq_refresh_token', r.data.refresh);
          }
          original.headers.Authorization = `Bearer ${r.data.access}`;
          return api(original);
        } catch {
          if (inImp) {
            exitImpersonation();
          } else {
            localStorage.removeItem('aq_access_token');
            localStorage.removeItem('aq_refresh_token');
            localStorage.removeItem('aq_user');
          }
        }
      } else if (!isAuthEndpoint) {
        if (inImp) {
          exitImpersonation();
        } else {
          localStorage.removeItem('aq_access_token');
          localStorage.removeItem('aq_refresh_token');
          localStorage.removeItem('aq_user');
        }
      }
      if (!isAuthEndpoint && window.location.pathname.startsWith('/owner') && !window.location.pathname.startsWith('/owner/login')) {
        window.location.href = '/owner/login?expired=1';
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
  is_superuser?: boolean;
  is_staff?: boolean;
  allowed_sections?: string[];
  staff_type?: string;
  staff_role_name?: string;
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
    consumeImpersonationHandoff();
    const raw = sessionStorage.getItem(IMP_USER_KEY) || localStorage.getItem('aq_user');
    return raw ? (JSON.parse(raw) as PortalUser) : null;
  } catch {
    return null;
  }
}

export function setAuthSession(payload: { access: string; refresh?: string; user?: PortalUser }) {
  if (typeof window === 'undefined') return;
  if (sessionStorage.getItem(IMP_ACCESS_KEY)) {
    sessionStorage.setItem(IMP_ACCESS_KEY, payload.access);
    if (payload.refresh) sessionStorage.setItem(IMP_REFRESH_KEY, payload.refresh);
    if (payload.user) sessionStorage.setItem(IMP_USER_KEY, JSON.stringify(payload.user));
    return;
  }
  localStorage.setItem('aq_access_token', payload.access);
  if (payload.refresh) localStorage.setItem('aq_refresh_token', payload.refresh);
  if (payload.user) localStorage.setItem('aq_user', JSON.stringify(payload.user));
}

export function clearAuthSession() {
  if (typeof window === 'undefined') return;
  if (sessionStorage.getItem(IMP_ACCESS_KEY)) {
    exitImpersonation();
    return;
  }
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
