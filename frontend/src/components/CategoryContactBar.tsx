'use client';

import React, { useEffect, useState } from 'react';
import { api } from '@/lib/api';

interface PublicContactResp {
  visible: boolean;
  category?: string;
  label?: string;
  phone?: string;
}

export default function CategoryContactBar({
  category,
  state = '',
  city = '',
  placement = 'listing',
}: {
  category: string;
  state?: string;
  city?: string;
  placement?: 'listing' | 'mobile_sticky' | 'detail';
}) {
  const [data, setData] = useState<PublicContactResp | null>(null);

  useEffect(() => {
    api.get(`/auth/contact/?category=${encodeURIComponent(category)}&state=${encodeURIComponent(state)}&city=${encodeURIComponent(city)}&placement=${placement}`)
      .then((res) => {
        if (res.data?.visible && res.data?.phone) setData(res.data);
        else setData(null);
      })
      .catch(() => setData(null));
  }, [category, state, city, placement]);

  if (!data || !data.visible || !data.phone) return null;

  if (placement === 'mobile_sticky') {
    return (
      <div className="sticky top-[62px] z-[45] mx-auto w-fit max-w-[95vw] mb-2 md:hidden">
        <a
          href={`tel:${data.phone.replace(/\s+/g, '')}`}
          className="inline-flex items-center gap-1.5 rounded-full bg-emerald-600/95 backdrop-blur-xs text-white px-3.5 py-1.5 text-[11px] font-bold shadow-md border border-emerald-400/80 whitespace-nowrap max-w-full truncate no-underline"
        >
          <span aria-hidden="true">📞</span>
          <span className="truncate">{data.label ? `${data.label}: ` : ''}{data.phone}</span>
        </a>
      </div>
    );
  }

  return (
    <div className="mt-3 inline-flex flex-wrap items-center gap-2.5 rounded-xl border border-blue-200 bg-blue-50/90 px-3.5 py-2 text-xs text-slate-800">
      <span className="font-bold text-blue-900">{data.label || 'Admissions Helpline'}:</span>
      <a
        href={`tel:${data.phone.replace(/\s+/g, '')}`}
        className="font-extrabold text-blue-700 hover:underline"
      >
        {data.phone}
      </a>
    </div>
  );
}
