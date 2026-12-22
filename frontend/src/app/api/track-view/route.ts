import { randomUUID } from 'crypto';
import { NextRequest, NextResponse } from 'next/server';

const SLUG_RE = /^[A-Za-z0-9._-]{1,220}$/;
const VID_RE = /^[A-Za-z0-9_-]{12,64}$/;
const VID_COOKIE_NAME = 'vid';
const VID_MAX_AGE = 365 * 24 * 60 * 60; // 1 year

function pickAbsoluteUrl(candidate: string | undefined): string {
  const val = (candidate || '').trim();
  if (!val || !/^https?:\/\//i.test(val)) return '';
  return val.replace(/\/+$/, '');
}

function getBackendApiCandidates(): string[] {
  // Prefer explicit server-side URLs or NEXT_PUBLIC_API_ORIGIN (matches next.config.ts & page.tsx); ignore relative "/api"
  const explicit = [
    pickAbsoluteUrl(process.env.BACKEND_API_URL),
    pickAbsoluteUrl(process.env.BACKEND_URL),
    pickAbsoluteUrl(process.env.NEXT_PUBLIC_API_ORIGIN),
    pickAbsoluteUrl(process.env.NEXT_PUBLIC_API_URL),
  ]
    .filter(Boolean)
    .map((raw) => (raw.endsWith('/api') ? raw : `${raw}/api`));

  if (explicit.length > 0) return Array.from(new Set(explicit));

  if (process.env.VERCEL) {
    return ['https://admissionquest-backend.onrender.com/api'];
  }

  return ['http://127.0.0.1:8002/api', 'http://127.0.0.1:8000/api'];
}

function extractForwardIp(req: NextRequest): string {
  const cf = req.headers.get('cf-connecting-ip')?.trim();
  if (cf) return cf;
  const xff = req.headers.get('x-forwarded-for')?.trim();
  if (xff) return xff;
  const realIp = req.headers.get('x-real-ip')?.trim();
  if (realIp) return realIp;
  return '';
}

function buildCookieHeader(rawCookie: string | null, vid: string): string {
  if (!rawCookie) return `${VID_COOKIE_NAME}=${vid}`;
  const parts = rawCookie
    .split(';')
    .map((p) => p.trim())
    .filter((p) => p && !p.startsWith(`${VID_COOKIE_NAME}=`));
  parts.push(`${VID_COOKIE_NAME}=${vid}`);
  return parts.join('; ');
}

export async function POST(req: NextRequest) {
  let body: { kind?: string; slug?: string } = {};
  try {
    body = (await req.json()) as { kind?: string; slug?: string };
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
  }

  const kind = body.kind === 'boarding_school' ? 'boarding_school' : body.kind === 'college' ? 'college' : '';
  const slug = String(body.slug ?? '').trim();
  if (!kind || !slug || !SLUG_RE.test(slug)) {
    return NextResponse.json({ error: 'Invalid institution parameters' }, { status: 400 });
  }

  // First-party httpOnly visitor cookie ("vid", 1 year)
  const existingVid = req.cookies.get(VID_COOKIE_NAME)?.value?.trim() || '';
  const vid = VID_RE.test(existingVid) ? existingVid : randomUUID().replace(/-/g, '');

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    'X-Visitor-Id': vid,
  };

  const forwardIp = extractForwardIp(req);
  if (forwardIp) {
    headers['X-Forwarded-For'] = forwardIp;
  }

  const ua = req.headers.get('user-agent');
  if (ua) {
    headers['User-Agent'] = ua;
  }

  const authHeader = req.headers.get('authorization');
  if (authHeader) {
    headers['Authorization'] = authHeader;
  }

  headers['Cookie'] = buildCookieHeader(req.headers.get('cookie'), vid);

  const segment = kind === 'boarding_school' ? 'boarding-schools' : 'colleges';
  const candidates = getBackendApiCandidates();

  for (const base of candidates) {
    const backendUrl = `${base}/${segment}/${encodeURIComponent(slug)}/view/`;
    try {
      const upstream = await fetch(backendUrl, {
        method: 'POST',
        headers,
        cache: 'no-store',
        signal: AbortSignal.timeout(10_000),
      });
      if (upstream.status >= 500) continue;

      const data = await upstream.json().catch(() => ({}));
      const res = NextResponse.json(data, { status: upstream.status });
      res.headers.set('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0');
      if (data?.reason) res.headers.set('X-View-Reason', String(data.reason));

      const forwardedProto = (req.headers.get('x-forwarded-proto') || '').split(',')[0]?.trim().toLowerCase();
      const isHttps = req.nextUrl.protocol === 'https:' || forwardedProto === 'https';

      res.cookies.set(VID_COOKIE_NAME, vid, {
        httpOnly: true,
        secure: isHttps,
        sameSite: 'lax',
        maxAge: VID_MAX_AGE,
        path: '/',
      });
      return res;
    } catch {
      // Try next backend candidate
    }
  }

  return NextResponse.json({ error: 'View tracking upstream unavailable' }, { status: 502 });
}
