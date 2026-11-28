'use client';

import React from 'react';
import Link from 'next/link';
import { useCompare } from '@/context/CompareContext';
import { Scale, X, CheckCircle2, ArrowLeft, ArrowRight } from 'lucide-react';

export default function ComparePage() {
  const { selectedInstitutions, removeFromCompare, clearCompare } = useCompare();

  return (
    <div className="min-h-screen bg-[#FBF7EE] text-[#0a1a33]">
      {/* Top Banner (Navy #0a1a33) */}
      <div className="bg-[#0a1a33] text-[#F4EDE0] pt-28 pb-10 border-b border-[#0f1f42]">
        <div className="w">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#ffc766] hover:text-[#f59a0b] transition mb-3"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Home</span>
          </Link>
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div>
              <span className="text-xs uppercase font-bold text-[#ffc766] tracking-widest block">
                Side-by-Side Comparison Matrix
              </span>
              <h1 className="font-serif text-3xl md:text-4xl lg:text-5xl font-bold text-[#F4EDE0] mt-1">
                Compare Selected Campuses
              </h1>
              <p className="text-xs md:text-sm text-[#a9b8d0] max-w-2xl mt-2 leading-relaxed">
                Evaluate institutional rankings, annual fee structures, degree courses, cutoffs, and verified placement credentials side-by-side.
              </p>
            </div>
            {selectedInstitutions.length > 0 && (
              <button
                onClick={clearCompare}
                className="btn o !text-[#F4EDE0] hover:!text-[#0a1a33] text-xs px-4 py-2 rounded-xl border border-[#F4EDE0]/30 self-start"
              >
                Clear All Selected
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Main Content on Cream Light #FBF7EE */}
      <div className="w py-10 pb-24">
        {selectedInstitutions.length === 0 ? (
          <div className="bg-white rounded-3xl p-12 text-center text-[#0a1a33] border border-[#0a1a33]/15 shadow-[var(--sh-paper)] max-w-lg mx-auto my-12">
            <Scale className="w-14 h-14 mx-auto text-[#f59a0b] mb-4 opacity-80" />
            <h2 className="text-2xl font-serif font-bold text-[#0a1a33] mb-2">
              No Campuses Selected
            </h2>
            <p className="text-[#4a5675] text-xs md:text-sm mb-6 leading-relaxed">
              You haven&apos;t added any colleges or schools to compare yet. Browse through our listings and tap the &quot;Compare&quot; button on any card.
            </p>
            <div className="flex justify-center gap-3 flex-wrap">
              <Link
                href="/engineering-colleges"
                className="btn px-4 py-2 text-xs font-bold bg-[#f59a0b] text-[#0a1a33] rounded-xl shadow"
              >
                Browse Engineering
              </Link>
              <Link
                href="/management-colleges"
                className="btn px-4 py-2 text-xs font-bold bg-[#f59a0b] text-[#0a1a33] rounded-xl shadow"
              >
                Browse Management
              </Link>
              <Link
                href="/boarding-schools"
                className="btn px-4 py-2 text-xs font-bold bg-[#f59a0b] text-[#0a1a33] rounded-xl shadow"
              >
                Browse Boarding
              </Link>
            </div>
          </div>
        ) : (
          <div className="bg-white rounded-3xl border border-[#0a1a33]/15 shadow-[var(--sh-paper)] p-6 md:p-8 overflow-x-auto text-[#0a1a33]">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 min-w-[720px]">
              {selectedInstitutions.map(inst => (
                <div
                  key={inst.id}
                  className="bg-[#FBF7EE] border border-[#0a1a33]/15 rounded-2xl p-5 relative shadow-sm flex flex-col justify-between"
                >
                  <button
                    onClick={() => removeFromCompare(inst.id)}
                    className="absolute top-3 right-3 p-1.5 rounded-full bg-white text-[#0a1a33] hover:bg-red-100 hover:text-red-700 transition border border-[#0a1a33]/15"
                    title="Remove"
                  >
                    <X className="w-4 h-4" />
                  </button>

                  <div>
                    <div className="w-full h-44 rounded-xl overflow-hidden relative mb-4 bg-[#0f1f42]">
                      <img
                        src={inst.coverImage}
                        alt={inst.name}
                        className="w-full h-full object-cover"
                      />
                      {inst.verified && (
                        <span className="absolute top-2 left-2 bg-[#0a1a33]/90 text-[#ffc766] text-[10px] font-bold px-2.5 py-0.5 rounded-full flex items-center gap-1 border border-[#f59a0b]/30">
                          <CheckCircle2 className="w-3 h-3 text-[#f59a0b]" />
                          Verified
                        </span>
                      )}
                    </div>

                    <h3 className="font-serif text-xl font-bold text-[#0a1a33] leading-snug mb-1">
                      {inst.name}
                    </h3>
                    <p className="text-xs text-[#4a5675] mb-4">
                      {inst.city}, {inst.state} • Estd {inst.establishedYear}
                    </p>

                    <div className="space-y-3 text-xs border-t border-[#0a1a33]/15 pt-3">
                      <div className="flex justify-between py-1 border-b border-[#0a1a33]/10">
                        <span className="text-[#4a5675]">Category:</span>
                        <span className="font-semibold text-[#0a1a33] capitalize">
                          {inst.category.replace('_', ' ')}
                        </span>
                      </div>

                      <div className="flex justify-between py-1 border-b border-[#0a1a33]/10">
                        <span className="text-[#4a5675]">Ownership:</span>
                        <span className="font-semibold text-[#0a1a33]">{inst.ownership}</span>
                      </div>

                      <div className="flex justify-between py-1 border-b border-[#0a1a33]/10">
                        <span className="text-[#4a5675]">Rating:</span>
                        <span className="font-bold text-[#8a4f00]">
                          ★ {inst.rating} ({inst.reviewCount} reviews)
                        </span>
                      </div>

                      <div className="flex justify-between py-1 border-b border-[#0a1a33]/10">
                        <span className="text-[#4a5675]">Annual Fee:</span>
                        <span className="font-serif font-bold text-[#0a1a33]">
                          ₹{(inst.feeRange.min / 100000).toFixed(1)}L – ₹
                          {(inst.feeRange.max / 100000).toFixed(1)}L
                        </span>
                      </div>

                      {inst.averagePackage && (
                        <div className="flex justify-between py-1 border-b border-[#0a1a33]/10">
                          <span className="text-[#4a5675]">Avg Placement:</span>
                          <span className="font-bold text-[#1f8a5b]">
                            ₹{inst.averagePackage} LPA
                          </span>
                        </div>
                      )}

                      <div className="flex justify-between py-1 border-b border-[#0a1a33]/10">
                        <span className="text-[#4a5675]">Accreditation:</span>
                        <span className="font-semibold text-[#0a1a33]">
                          {inst.naacGrade ? `NAAC ${inst.naacGrade}` : 'AICTE Approved'}
                          {inst.nirfRank && ` • NIRF #${inst.nirfRank}`}
                        </span>
                      </div>

                      <div className="flex justify-between py-1">
                        <span className="text-[#4a5675]">Hostel Facilities:</span>
                        <span className="font-semibold text-[#0a1a33]">
                          {inst.hostelAvailable ? 'Available on Campus' : 'Day Scholar'}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="pt-6 mt-4 border-t border-[#0a1a33]/15 flex items-center gap-2">
                    <Link
                      href={`/institution/${inst.slug}`}
                      className="flex-1 py-2 rounded-xl text-center font-bold text-xs bg-[#f59a0b] text-[#0a1a33] hover:bg-[#dc8700] transition shadow-sm"
                    >
                      View Full Profile
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
