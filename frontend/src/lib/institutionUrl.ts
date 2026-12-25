export function getCollegeBaseRoute(
  sections?: string[] | string | null,
  preferredSection?: string | null,
): '/engineering-college' | '/management-college' {
  const pref = String(preferredSection || '').trim().toLowerCase();
  if (pref === 'management' || pref === 'mba' || pref === 'pgdm' || pref === 'bba') {
    return '/management-college';
  }
  if (pref === 'engineering' || pref === 'btech' || pref === 'mtech') {
    return '/engineering-college';
  }
  const list = Array.isArray(sections)
    ? sections.map((s) => String(s || '').trim().toLowerCase())
    : [String(sections || '').trim().toLowerCase()];
  if (list.some((s) => s.includes('engineering') || s === 'btech' || s === 'mtech')) {
    return '/engineering-college';
  }
  if (list.some((s) => s.includes('management') || s === 'mba' || s === 'pgdm' || s === 'bba')) {
    return '/management-college';
  }
  return '/engineering-college';
}

export function getInstitutionProfilePath(
  item: {
    kind?: string | null;
    section?: string | null;
    sections?: string[] | string | null;
    slug?: string | null;
    id?: string | number | null;
  },
  preferredSection?: string | null,
  tab?: string | null,
): string {
  const slugOrId = String(item?.slug || item?.id || '').trim();
  if (!slugOrId) return '/colleges';
  const isBs = item?.kind === 'boarding_school' || item?.section === 'boarding_school';
  const base = isBs
    ? `/boarding-school/${slugOrId}`
    : `${getCollegeBaseRoute(item?.sections || item?.section, preferredSection)}/${slugOrId}`;
  const cleanTab = String(tab || '').trim().toLowerCase();
  return cleanTab && cleanTab !== 'overview' ? `${base}-${cleanTab}` : base;
}
