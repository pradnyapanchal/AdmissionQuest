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
      <div className="fixed bottom-[68px] right-3 md:bottom-6 md:left-6 md:right-auto z-40">
        <a
          href={`tel:${data.phone.replace(/\s+/g, '')}`}
          className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-emerald-600 to-teal-600 hover:brightness-110 text-white px-4 py-2.5 text-xs font-bold shadow-[0_10px_28px_rgba(5,150,105,0.42)] border border-emerald-300/70 whitespace-nowrap no-underline transition"
          title={data.label ? `${data.label}: ${data.phone}` : `Call ${data.phone}`}
        >
          <span aria-hidden="true">📞</span>
          <span>{data.phone}</span>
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
