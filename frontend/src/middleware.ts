import { NextRequest, NextResponse } from 'next/server';
import staticRedirects from './data/redirects_301.json';

const rawApiUrl = process.env.API_URL || process.env.NEXT_PUBLIC_API_URL || '';
const rawOrigin = process.env.NEXT_PUBLIC_API_ORIGIN || 'http://127.0.0.1:8000';
const API_BASE = rawApiUrl.startsWith('http')
  ? rawApiUrl.replace(/\/+$/, '')
  : `${rawOrigin.replace(/\/+$/, '')}/api`;

type RedirectRule = { new_path: string; status_code: number };

const STATIC_REDIRECT_MAP: Record<string, RedirectRule> = {};
for (const r of staticRedirects as Array<{ old_path?: string; new_path?: string; status_code?: number }>) {
  const raw = (r.old_path || '').trim();
  const norm = raw.length > 1 && raw.endsWith('/') ? raw.slice(0, -1) : raw;
  if (norm && r.new_path) {
    STATIC_REDIRECT_MAP[norm] = {
      new_path: r.new_path,
      status_code: r.status_code === 302 ? 302 : 301,
    };
  }
}

let cachedMap: Record<string, RedirectRule> | null = null;
let cachedAt = 0;
const CACHE_TTL_MS = 30_000;

async function getRedirectMap(): Promise<Record<string, RedirectRule>> {
  const now = Date.now();
  if (cachedMap && now - cachedAt < CACHE_TTL_MS) {
    return cachedMap;
  }
  try {
    const res = await fetch(`${API_BASE}/sections/redirect-map/`, {
      next: { revalidate: 30 },
      signal: AbortSignal.timeout(1500),
    });
    if (res.ok) {
      const data = await res.json();
      if (data && typeof data.redirects === 'object') {
        cachedMap = { ...STATIC_REDIRECT_MAP, ...data.redirects };
        cachedAt = now;
        return cachedMap!;
      }
    }
  } catch {
    // Fail open immediately and cache fallback for 30s so requests never hang
    cachedMap = cachedMap || STATIC_REDIRECT_MAP;
    cachedAt = now;
  }
  return cachedMap || STATIC_REDIRECT_MAP;
}

export async function middleware(req: NextRequest) {
  const { pathname, search } = req.nextUrl;
  const host = (req.headers.get('host') || req.nextUrl.hostname || '').split(':')[0].toLowerCase();

  // Force non-www admissionquest.com -> www.admissionquest.com (301) without affecting localhost or *.vercel.app
  if (host === 'admissionquest.com') {
    const target = new URL(`https://www.admissionquest.com${pathname}${search}`);
    return NextResponse.redirect(target, 301);
  }

  if (
    pathname.startsWith('/_next') ||
    pathname.startsWith('/api') ||
    pathname.startsWith('/images') ||
    pathname.startsWith('/super-admin') ||
    pathname.startsWith('/owner') ||
    /\.(png|jpg|jpeg|gif|svg|webp|ico|css|js|woff2?|ttf|map)$/i.test(pathname)
  ) {
    return NextResponse.next();
  }

  const map = await getRedirectMap();
  const fullWithQuery = `${pathname}${search}`;
  const trimmedPath = pathname.length > 1 && pathname.endsWith('/') ? pathname.slice(0, -1) : pathname;

  const match = map[fullWithQuery] || map[pathname] || map[trimmedPath];
  if (match && match.new_path) {
    const dest = match.new_path.startsWith('http')
      ? new URL(match.new_path)
      : new URL(match.new_path, req.url);
    return NextResponse.redirect(dest, match.status_code === 302 ? 302 : 301);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
};
