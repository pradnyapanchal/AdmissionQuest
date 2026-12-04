'use client';

import React, { useEffect, useState } from 'react';
import { ChevronDown, HelpCircle } from 'lucide-react';
import { api } from '@/lib/api';
import { PublicPageShell } from '@/components/PublicPageShell';

interface FaqItem {
  id: number | string;
  question: string;
  answer: string;
  category?: string;
}

const DEFAULT_FAQS: FaqItem[] = [
  {
    id: 'd1',
    category: 'Admissions',
    question: 'How do I apply to Engineering, Management, or Boarding Schools through AdmissionQuest?',
    answer: 'Create a verified student/parent account, shortlist institutions into your application basket, and submit your Common Application or schedule a free counselling call directly from your dashboard.',
  },
  {
    id: 'd2',
    category: 'Verification',
    question: 'Are institution fee structures, placements, and cutoffs verified?',
    answer: 'Yes. Every partner profile and any subsequent data update made by an institution owner goes through Super Admin verification before appearing publicly.',
  },
  {
    id: 'd3',
    category: 'Support',
    question: 'How do Enquiry Tickets work?',
    answer: 'Students and Institution Owners can raise Enquiry Tickets directly from their portal sidebar. Tickets are routed straight to our central Super Admin support desk for fast resolution.',
  },
];

export default function FaqPage() {
  const [faqs, setFaqs] = useState<FaqItem[]>(DEFAULT_FAQS);
  const [openId, setOpenId] = useState<string | number>('d1');

  useEffect(() => {
    api.get('/sections/faqs/')
      .then((res) => {
        const list = Array.isArray(res.data) ? res.data : res.data?.results || [];
        if (list.length > 0) {
          setFaqs(list);
          setOpenId(list[0].id);
        }
      })
      .catch(() => {});
  }, []);

  return (
    <PublicPageShell
      title="Frequently Asked Questions"
      subtitle="Everything parents, students, and partner institutions need to know about AdmissionQuest."
      badge="Help Center"
    >
      <div className="max-w-3xl mx-auto space-y-3">
        {faqs.map((faq) => {
          const isOpen = openId === faq.id;
          return (
            <div key={faq.id} className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
              <button
                type="button"
                onClick={() => setOpenId(isOpen ? '' : faq.id)}
                className="w-full px-6 py-4 flex items-center justify-between text-left gap-4 hover:bg-slate-50 transition-colors"
              >
                <div className="flex items-center gap-3">
                  <HelpCircle className="w-5 h-5 text-blue-600 shrink-0" />
                  <span className="font-semibold text-slate-900">{faq.question}</span>
                </div>
                <ChevronDown className={`w-4 h-4 text-slate-500 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
              </button>
              {isOpen && (
                <div className="px-6 pb-5 pt-1 text-sm text-slate-600 leading-relaxed border-t border-slate-100">
                  {faq.answer}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </PublicPageShell>
  );
}
