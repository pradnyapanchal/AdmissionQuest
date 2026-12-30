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
      <div className="fixed bottom-3 left-3 md:left-auto md:bottom-[74px] md:right-5 z-40">
        <a
          href={`tel:${data.phone.replace(/\s+/g, '')}`}
          style={{ color: '#ffffff' }}
          className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-[#059669] via-[#0d9488] to-[#1d4ed8] hover:brightness-110 !text-white px-4 py-2.5 text-xs font-extrabold tracking-wide shadow-[0_12px_30px_rgba(29,78,216,0.45)] ring-2 ring-white/90 whitespace-nowrap no-underline transition"
          title={data.label ? `${data.label}: ${data.phone}` : `Call ${data.phone}`}
        >
          <span aria-hidden="true">📞</span>
          <span className="hidden md:inline">{data.label ? `${data.label}: ` : ''}{data.phone}</span>
          <span className="md:hidden">{data.phone}</span>
        </a>
      </div>
    );
  }

  return (
    <a
      href={`tel:${data.phone.replace(/\s+/g, '')}`}
      style={{ color: '#ffffff' }}
      className="hidden md:inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-[#059669] via-[#0d9488] to-[#1d4ed8] hover:brightness-110 !text-white px-4 py-1.5 text-xs font-extrabold tracking-wide shadow-[0_6px_18px_rgba(29,78,216,0.35)] ring-1 ring-white/70 whitespace-nowrap no-underline transition"
      title={data.label ? `${data.label}: ${data.phone}` : `Call ${data.phone}`}
    >
      <span aria-hidden="true">📞</span>
      <span>{data.label ? `${data.label}: ` : ''}{data.phone}</span>
    </a>
  );
}
