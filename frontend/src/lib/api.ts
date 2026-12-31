import axios from 'axios';

const resolvedBaseUrl =
  typeof window !== 'undefined'
    ? '/api'
    : process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:8002/api';

export const api = axios.create({
  baseURL: resolvedBaseUrl,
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

function getPortalKeys(roleOverride?: string) {
  const path = typeof window !== 'undefined' ? window.location.pathname : '';
  const r = (roleOverride || '').toLowerCase();
  if (r === 'admin' || (!r && path.startsWith('/super-admin'))) {
    return { access: 'aq_admin_access_token', refresh: 'aq_admin_refresh_token', user: 'aq_admin_user', sessionKey: 'aq_admin_session_key', roleGroup: 'admin' as const };
  }
  if (r === 'owner' || r === 'institution_owner' || (!r && path.startsWith('/owner'))) {
    return { access: 'aq_owner_access_token', refresh: 'aq_owner_refresh_token', user: 'aq_owner_user', sessionKey: 'aq_owner_session_key', roleGroup: 'owner' as const };
  }
  return { access: 'aq_access_token', refresh: 'aq_refresh_token', user: 'aq_user', sessionKey: 'aq_session_key', roleGroup: 'student' as const };
}

export function getAccessToken(): string | null {
  if (typeof window === 'undefined') return null;
  consumeImpersonationHandoff();
  const path = window.location.pathname;
  if (path.startsWith('/owner')) {
    const imp = sessionStorage.getItem(IMP_ACCESS_KEY);
    if (imp) return imp;
  }
  const keys = getPortalKeys();
  const scoped = localStorage.getItem(keys.access);
  if (scoped) return scoped;
  // Backwards-compatible fallback only if the legacy aq_user role matches this portal
  try {
    const legacyUser = localStorage.getItem('aq_user');
    const parsed = legacyUser ? (JSON.parse(legacyUser) as PortalUser) : null;
    if (keys.roleGroup === 'admin' && parsed?.role === 'admin') return localStorage.getItem('aq_access_token');
    if (keys.roleGroup === 'owner' && parsed?.role === 'owner') {
      return localStorage.getItem('aq_access_token');
    }
  } catch {}
  return null;
}

export function getAnyAccessToken(): string | null {
  if (typeof window === 'undefined') return null;
  const scoped = getAccessToken();
  if (scoped) return scoped;
  return (
    localStorage.getItem('aq_access_token') ||
    localStorage.getItem('aq_owner_access_token') ||
    localStorage.getItem('aq_admin_access_token') ||
    sessionStorage.getItem(IMP_ACCESS_KEY) ||
    null
  );
}

export function getAnyActiveUser(): PortalUser | null {
  if (typeof window === 'undefined') return null;
  const scoped = getStoredUser();
  if (scoped) return scoped;
  for (const key of ['aq_user', 'aq_owner_user', 'aq_admin_user']) {
    try {
      const raw = localStorage.getItem(key);
      if (raw) return JSON.parse(raw) as PortalUser;
    } catch {}
  }
  return null;
}

api.interceptors.request.use((config) => {
  const url = config.url || '';
  if (typeof window !== 'undefined') {
    const isReviewCall = url.startsWith('/reviews');
    const token = getAccessToken() || (isReviewCall ? getAnyAccessToken() : null);
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
      const isPublicAuth = /\/auth\/(captcha|portal-login|login|register|send-otp|verify-otp|forgot-password)\//.test(url);
      if (!isPublicAuth) {
        const sk = localStorage.getItem(getPortalKeys().sessionKey);
        if (sk) {
          config.headers['X-Session-Key'] = sk;
        }
      }
    }
  }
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
      const inImp = window.location.pathname.startsWith('/owner') && Boolean(sessionStorage.getItem(IMP_ACCESS_KEY));
      const keys = getPortalKeys();
      const refresh = inImp ? sessionStorage.getItem(IMP_REFRESH_KEY) : localStorage.getItem(keys.refresh);
      const isAuthEndpoint = /\/auth\/(portal-login|login|register|refresh)\//.test(original.url || '');
      if (refresh && !isAuthEndpoint) {
        try {
          const r = await axios.post(`${api.defaults.baseURL}/auth/refresh/`, { refresh });
          if (inImp) {
            sessionStorage.setItem(IMP_ACCESS_KEY, r.data.access);
            if (r.data.refresh) sessionStorage.setItem(IMP_REFRESH_KEY, r.data.refresh);
          } else {
            localStorage.setItem(keys.access, r.data.access);
            if (r.data.refresh) localStorage.setItem(keys.refresh, r.data.refresh);
          }
          original.headers.Authorization = `Bearer ${r.data.access}`;
          return api(original);
        } catch {
          if (inImp) {
            exitImpersonation();
          } else {
            localStorage.removeItem(keys.access);
            localStorage.removeItem(keys.refresh);
            localStorage.removeItem(keys.user);
          }
        }
      } else if (!isAuthEndpoint) {
        if (inImp) {
          exitImpersonation();
        } else {
          localStorage.removeItem(keys.access);
          localStorage.removeItem(keys.refresh);
          localStorage.removeItem(keys.user);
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
  student_profile?: any;
  owner_status?: string;
}

export function getStoredUser(): PortalUser | null {
  if (typeof window === 'undefined') return null;
  try {
    consumeImpersonationHandoff();
    if (window.location.pathname.startsWith('/owner')) {
      const impRaw = sessionStorage.getItem(IMP_USER_KEY);
      if (impRaw) return JSON.parse(impRaw) as PortalUser;
    }
    const keys = getPortalKeys();
    const scopedRaw = localStorage.getItem(keys.user);
    if (scopedRaw) return JSON.parse(scopedRaw) as PortalUser;
    const legacyRaw = localStorage.getItem('aq_user');
    if (!legacyRaw) return null;
    const parsed = JSON.parse(legacyRaw) as PortalUser;
    if (keys.roleGroup === 'admin' && parsed?.role !== 'admin') return null;
    if (keys.roleGroup === 'owner' && parsed?.role !== 'owner') return null;
    return parsed;
  } catch {
    return null;
  }
}

export function setAuthSession(payload: { access: string; refresh?: string; user?: PortalUser; session_key?: string }) {
  if (typeof window === 'undefined') return;
  if (window.location.pathname.startsWith('/owner') && sessionStorage.getItem(IMP_ACCESS_KEY)) {
    sessionStorage.setItem(IMP_ACCESS_KEY, payload.access);
    if (payload.refresh) sessionStorage.setItem(IMP_REFRESH_KEY, payload.refresh);
    if (payload.user) sessionStorage.setItem(IMP_USER_KEY, JSON.stringify(payload.user));
    return;
  }
  const keys = getPortalKeys(payload.user?.role);
  localStorage.setItem(keys.access, payload.access);
  if (payload.refresh) localStorage.setItem(keys.refresh, payload.refresh);
  if (payload.user) localStorage.setItem(keys.user, JSON.stringify(payload.user));
  if (payload.session_key) localStorage.setItem(keys.sessionKey, payload.session_key);
  window.dispatchEvent(new CustomEvent('aq:auth-changed'));
}

export function clearAuthSession() {
  if (typeof window === 'undefined') return;
  if (window.location.pathname.startsWith('/owner') && sessionStorage.getItem(IMP_ACCESS_KEY)) {
    exitImpersonation();
    return;
  }
  const keys = getPortalKeys();
  localStorage.removeItem(keys.access);
  localStorage.removeItem(keys.refresh);
  localStorage.removeItem(keys.user);
  localStorage.removeItem(keys.sessionKey);
  // Also clear legacy keys if their role matches this portal
  try {
    const legacyRaw = localStorage.getItem('aq_user');
    const parsed = legacyRaw ? (JSON.parse(legacyRaw) as PortalUser) : null;
    if (
      (keys.roleGroup === 'admin' && parsed?.role === 'admin') ||
      (keys.roleGroup === 'owner' && parsed?.role === 'owner')
    ) {
      localStorage.removeItem('aq_access_token');
      localStorage.removeItem('aq_refresh_token');
      localStorage.removeItem('aq_user');
    }
  } catch {}
  window.dispatchEvent(new CustomEvent('aq:auth-changed'));
}

export async function resolveRedirectPath(path: string): Promise<{ found: boolean; new_path?: string; status_code?: number }> {
  try {
    const res = await api.get('/sections/resolve-redirect/', { params: { path } });
    return res.data;
  } catch {
    return { found: false };
  }
}

/**
 * Normalizes media URLs so local backend assets proxy via same-origin /media/... (avoiding HTTPS mixed content
 * on www.admissionquest.com or unreachable localhost:8000) and drops dead Cloudinary zvyadfox URLs (401).
 */
export function normalizeMediaUrl(u?: string | null): string {
  if (!u || typeof u !== 'string') return '';
  const s = u.trim();
  if (!s || /res\.cloudinary\.com\/zvyadfox\//i.test(s)) return '';
  if (/images\.unsplash\.com\/photo-1523050854058/i.test(s)) return '/images/eng-panel.jpg';
  const m = s.match(
    /^https?:\/\/(?:www\.)?(?:admissionquest\.com|191\.215\.52\.117(?::\d+)?|127\.0\.0\.1(?::\d+)?|localhost(?::\d+)?)(\/(?:media|api\/media)\/.+)$/i
  );
  return m ? m[1] : s;
}
