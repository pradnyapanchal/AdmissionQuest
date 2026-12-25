'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ArrowLeftRight, Building2, Home, User } from 'lucide-react';

export function MobileBottomNav({ institutesHref = '/colleges' }: { institutesHref?: string }) {
  const pathname = usePathname() || '/';

  const items = [
    { label: 'Home', href: '/', icon: Home, active: pathname === '/' },
    {
      label: 'Institutes',
      href: institutesHref,
      icon: Building2,
      active:
        pathname.startsWith('/colleges') ||
        pathname.startsWith('/engineering-colleges') ||
        pathname.startsWith('/management-colleges') ||
        pathname.startsWith('/boarding-schools') ||
        pathname.startsWith('/engineering-college/') ||
        pathname.startsWith('/management-college/') ||
        pathname.startsWith('/college/') ||
        pathname.startsWith('/boarding-school/'),
    },
    { label: 'Compare', href: '/compare', icon: ArrowLeftRight, active: pathname.startsWith('/compare') },
    { label: 'Login', href: '/login', icon: User, active: pathname.startsWith('/login') },
  ];

  return (
    <nav
      aria-label="Mobile quick navigation"
      className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 backdrop-blur-md border-t border-[#dbeafe] shadow-[0_-6px_20px_rgba(11,30,77,0.08)]"
    >
      <div className="grid grid-cols-4 h-14 max-w-md mx-auto">
        {items.map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.label}
              href={item.href}
              className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold no-underline transition ${
                item.active ? 'text-[#1d4ed8]' : 'text-[#4d6288] hover:text-[#0b1e4d]'
              }`}
            >
              <Icon className={`w-4 h-4 ${item.active ? 'stroke-[2.4]' : 'stroke-[1.9]'}`} />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
