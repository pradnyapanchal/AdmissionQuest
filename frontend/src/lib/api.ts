import axios from 'axios';

export const api = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:8000/api',
  timeout: 15000,
  headers: { 'Content-Type': 'application/json' },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('aq_access_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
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
    if (err.response?.status === 401 && !original._retry) {
      original._retry = true;
      const refresh = localStorage.getItem('aq_refresh_token');
      if (refresh) {
        try {
          const r = await axios.post('/api/auth/refresh/', { refresh });
          localStorage.setItem('aq_access_token', r.data.access);
          original.headers.Authorization = `Bearer ${r.data.access}`;
          return api(original);
        } catch {
          localStorage.removeItem('aq_access_token');
          localStorage.removeItem('aq_refresh_token');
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
