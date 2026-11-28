import { NextRequest, NextResponse } from 'next/server';
import { filterInstitutions } from '@/data/filterService';
import { Category, FilterParams } from '@/types';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;

    const categoryParam = searchParams.get('category') as Category | null;
    const state = searchParams.get('state') || undefined;
    const city = searchParams.get('city') || undefined;
    const levelParam = searchParams.get('level');
    const doctoralMode = searchParams.get('doctoralMode') || undefined;
    const branch = searchParams.get('branch') || undefined;
    const programme = searchParams.get('programme') || undefined;
    const exam = searchParams.get('exam') || undefined;
    const board = searchParams.get('board') || undefined;
    const gender = searchParams.get('gender') || undefined;
    const minFee = searchParams.get('minFee') ? Number(searchParams.get('minFee')) : undefined;
    const maxFee = searchParams.get('maxFee') ? Number(searchParams.get('maxFee')) : undefined;
    const ownership = searchParams.get('ownership') || undefined;
    const minRating = searchParams.get('minRating') ? Number(searchParams.get('minRating')) : undefined;
    const verifiedOnly = searchParams.get('verified') === 'true';
    const admissionsOpenOnly = searchParams.get('admissionsOpen') === 'true';
    const hostelOnly = searchParams.get('hostel') === 'true';
    const search = searchParams.get('search') || undefined;
    const sort = (searchParams.get('sort') || 'relevance') as any;
    const page = searchParams.get('page') ? Number(searchParams.get('page')) : 1;
    const limit = searchParams.get('limit') ? Number(searchParams.get('limit')) : 20;

    const level = levelParam ? levelParam.split(',').map(s => s.trim().toLowerCase()) : undefined;

    const filterArgs: FilterParams = {
      category: categoryParam || undefined,
      state,
      city,
      level,
      doctoralMode,
      branch,
      programme,
      exam,
      board,
      gender,
      minFee,
      maxFee,
      ownership,
      minRating,
      verifiedOnly,
      admissionsOpenOnly,
      hostelOnly,
      search,
      sort,
      page,
      limit
    };

    const result = filterInstitutions(filterArgs);

    return NextResponse.json(result, {
      status: 200,
      headers: {
        'Cache-Control': 'public, s-maxage=30, stale-while-revalidate=60',
      },
    });
  } catch (error) {
    console.error('Listings API Error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch listings' },
      { status: 500 }
    );
  }
}
