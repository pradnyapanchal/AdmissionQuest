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
      <div className="fixed bottom-[68px] right-3 z-40 md:hidden">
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
    <a
      href={`tel:${data.phone.replace(/\s+/g, '')}`}
      className="hidden md:inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-emerald-600 to-teal-600 hover:brightness-110 text-white px-3.5 py-1.5 text-xs font-bold shadow-sm border border-emerald-400/60 whitespace-nowrap no-underline transition"
      title={data.label ? `${data.label}: ${data.phone}` : `Call ${data.phone}`}
    >
      <span aria-hidden="true">📞</span>
      <span>{data.label ? `${data.label}: ` : ''}{data.phone}</span>
    </a>
  );
}
