'use client';

import React, { useEffect, useState } from 'react';
import { api } from '@/lib/api';

export const BelowListingSeoBlock: React.FC<{ pageKey: string }> = ({ pageKey }) => {
  const [seo, setSeo] = useState<any>(null);

  useEffect(() => {
    api
      .get('/sections/seo-pages/', { params: { page_key: pageKey } })
      .then((res) => {
        const list = Array.isArray(res.data) ? res.data : res.data?.results || [];
        if (list.length > 0 && list[0].status !== 'draft') setSeo(list[0]);
      })
      .catch(() => {});
  }, [pageKey]);

  if (!seo) return null;

  const sections = [
    { title: 'Overview', body: seo.overview_text },
    { title: 'Why Choose This Category', body: seo.why_popular_text },
    { title: 'Admission Process & Timeline', body: seo.admission_process_text },
    { title: 'How to Choose the Right Institution', body: seo.how_to_choose_text },
    { title: 'Ranking & Verification Methodology', body: seo.methodology_text },
    { title: 'Key Takeaways', body: seo.bottom_text },
  ].filter((s) => (s.body || '').trim().length > 0);

  const hasStats =
    seo.institution_count > 0 || seo.fee_min > 0 || seo.avg_fee > 0 || seo.avg_rating > 0;

  if (sections.length === 0 && !seo.intro_paragraph && !hasStats && !(seo.custom_faqs || []).length) {
    return null;
  }

  return (
    <section className="max-w-7xl mx-auto px-4 py-8 space-y-5 text-slate-100">
      {hasStats && (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
          {[
            { label: 'Institutions', val: seo.institution_count || '—' },
            { label: 'Min Fee', val: seo.fee_min ? `₹${Number(seo.fee_min).toLocaleString('en-IN')}` : '—' },
            { label: 'Max Fee', val: seo.fee_max ? `₹${Number(seo.fee_max).toLocaleString('en-IN')}` : '—' },
            { label: 'Avg Fee', val: seo.avg_fee ? `₹${Number(seo.avg_fee).toLocaleString('en-IN')}` : '—' },
            { label: 'Avg Rating', val: seo.avg_rating ? `${seo.avg_rating} ★` : '—' },
            { label: 'Reviews', val: seo.review_count || '—' },
          ].map((k) => (
            <div key={k.label} className="bg-slate-900/80 border border-slate-800 rounded-xl p-3">
              <div className="text-[10px] uppercase tracking-wider text-slate-400">{k.label}</div>
              <div className="text-sm font-bold text-white mt-0.5">{k.val}</div>
            </div>
          ))}
        </div>
      )}

      <div className="bg-slate-900/85 border border-slate-800 rounded-2xl p-5 sm:p-6 space-y-5">
        {seo.h1 && <h2 className="text-base sm:text-lg font-bold text-white">{seo.h1}</h2>}
        {seo.intro_paragraph && (
          <p className="text-xs leading-relaxed text-slate-300 whitespace-pre-line">{seo.intro_paragraph}</p>
        )}

        {sections.map((sec) => (
          <div key={sec.title} className="space-y-1.5 border-t border-slate-800 pt-4">
            <h3 className="text-sm font-bold text-cyan-300">{sec.title}</h3>
            <p className="text-xs leading-relaxed text-slate-300 whitespace-pre-line">{sec.body}</p>
          </div>
        ))}

        {Array.isArray(seo.custom_faqs) && seo.custom_faqs.length > 0 && (
          <div className="space-y-2.5 border-t border-slate-800 pt-4">
            <h3 className="text-sm font-bold text-cyan-300">Frequently Asked Questions</h3>
            <div className="space-y-2">
              {seo.custom_faqs.map((faq: any, idx: number) => (
                <details key={idx} className="bg-slate-950/70 border border-slate-800 rounded-xl p-3">
                  <summary className="text-xs font-semibold text-white cursor-pointer">{faq.question}</summary>
                  <p className="text-xs text-slate-300 mt-2 leading-relaxed">{faq.answer}</p>
                </details>
              ))}
            </div>
          </div>
        )}

        {seo.author_name && (
          <div className="border-t border-slate-800 pt-4 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400">
            <div>
              Written by <strong className="text-slate-200">{seo.author_name}</strong>
              {seo.author_role ? ` • ${seo.author_role}` : ''}
              {seo.author_bio ? ` — ${seo.author_bio}` : ''}
            </div>
            <span>Ranking Mode: {seo.ranking_mode || 'weighted'}</span>
          </div>
        )}
      </div>
    </section>
  );
};
