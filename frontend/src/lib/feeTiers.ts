import { api } from '@/lib/api';

export type FeeTierOption = { slug: string; label: string };

// Used until (or if) the API answers. Admin edits override these.
export const DEFAULT_FEE_TIERS: FeeTierOption[] = [
  { slug: 'low', label: 'Low (₹0–2L)' },
  { slug: 'average', label: 'Average (₹2–5L)' },
  { slug: 'elite', label: 'Elite (₹5L+)' },
];

export async function fetchFeeTiers(): Promise<FeeTierOption[]> {
  try {
    const res = await api.get(`/sections/fee-tiers/?_t=${Date.now()}`);
    const rows = Array.isArray(res.data) ? res.data : res.data?.results || [];
    const tiers = rows
      .filter((t: any) => t.is_active !== false)
      .map((t: any) => ({ slug: t.slug, label: t.label || t.name }));
    return tiers.length ? tiers : DEFAULT_FEE_TIERS;
  } catch {
    return DEFAULT_FEE_TIERS;
  }
}
