import { timingSafeEqual } from 'node:crypto';
import { revalidatePath } from 'next/cache';
import { NextRequest, NextResponse } from 'next/server';

async function isAuthorizedRevalidate(req: NextRequest): Promise<boolean> {
  const secret = process.env.REVALIDATE_SECRET || process.env.SEO_REVALIDATE_SECRET || '';
  const given = req.headers.get('x-revalidate-secret') || '';
  if (secret && given) {
    const a = Buffer.from(secret);
    const b = Buffer.from(given);
    if (a.length === b.length && timingSafeEqual(a, b)) return true;
  }

  const authHeader = req.headers.get('authorization') || '';
  const cookieTok = req.cookies.get('aq_access_token')?.value || '';
  const bearer = authHeader.toLowerCase().startsWith('bearer ')
    ? authHeader
    : cookieTok
    ? `Bearer ${cookieTok}`
    : '';
  if (!bearer) return false;

  const apiOrigin = (process.env.NEXT_PUBLIC_API_ORIGIN || 'http://127.0.0.1:8002').replace(/\/+$/, '');
  try {
    const res = await fetch(`${apiOrigin}/api/auth/me/`, {
      headers: { Authorization: bearer },
      signal: AbortSignal.timeout(3000),
      cache: 'no-store',
    });
    if (!res.ok) return false;
    const data = await res.json().catch(() => null);
    return Boolean(data && (data.is_superuser || data.is_staff || data.role === 'super_admin' || data.role === 'admin'));
  } catch {
    return false;
  }
}

export async function POST(req: NextRequest) {
  try {
    if (!(await isAuthorizedRevalidate(req))) {
      return NextResponse.json({ revalidated: false, error: 'Unauthorized' }, { status: 401 });
    }
    const body = await req.json().catch(() => ({}));
    const paths: string[] = Array.isArray(body?.paths)
      ? body.paths
      : body?.path
      ? [String(body.path)]
      : ['/', '/colleges', '/boarding-schools', '/blogs'];

    for (const p of paths) {
      if (typeof p === 'string' && p.startsWith('/')) {
        revalidatePath(p);
      }
    }
    return NextResponse.json({ revalidated: true, paths, at: new Date().toISOString() });
  } catch (err: any) {
    return NextResponse.json({ revalidated: false, error: err?.message || 'Failed' }, { status: 500 });
  }
}
