import { revalidatePath } from 'next/cache';
import { NextRequest, NextResponse } from 'next/server';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    const paths: string[] = Array.isArray(body?.paths)
      ? body.paths
      : body?.path
      ? [String(body.path)]
      : ['/', '/colleges', '/schools', '/blogs'];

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
