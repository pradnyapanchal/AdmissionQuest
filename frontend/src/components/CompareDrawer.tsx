'use client';

import React from 'react';
import Link from 'next/link';
import { useCompare } from '@/context/CompareContext';
import { X, Scale, ArrowRight, CheckCircle2, Trash2 } from 'lucide-react';

export default function CompareDrawer() {
  const {
    selectedInstitutions,
    removeFromCompare,
    clearCompare,
    isCompareDrawerOpen,
    setIsCompareDrawerOpen,
  } = useCompare();

  if (selectedInstitutions.length === 0 && !isCompareDrawerOpen) {
    return null;
  }

  return (
    <>
      {/* ========================================================= */}
      {/* 1. FIXED NAVY COMPARE TRAY AT BOTTOM */}
      {/* "A navy bar fixed at the bottom with up to 3 college names and an amber Compare button" */}
      {/* ========================================================= */}
      {selectedInstitutions.length > 0 && !isCompareDrawerOpen && (
        <div className="fixed bottom-0 left-0 right-0 z-40 bg-[#0a1a33] text-[#F4EDE0] border-t border-[#f59a0b]/30 shadow-2xl py-3 px-4 md:px-8 flex items-center justify-between gap-4 animate-slide-up backdrop-blur-md">
          {/* Left info & avatars */}
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2">
              <span className="w-7 h-7 rounded-full bg-[#f59a0b] text-[#0a1a33] font-bold text-xs flex items-center justify-center">
                {selectedInstitutions.length}
              </span>
              <span className="font-serif font-bold text-sm hidden sm:inline text-[#F4EDE0]">
                Compare Campuses:
              </span>
            </div>

            {/* Selected names and chips */}
            <div className="flex items-center gap-2 flex-wrap">
              {selectedInstitutions.map(inst => (
                <div
                  key={inst.id}
                  className="inline-flex items-center gap-2 bg-[#0f1f42] border border-[#a9b8d0]/30 text-[#F4EDE0] px-3 py-1 rounded-full text-xs"
                >
                  <span className="font-semibold max-w-[140px] truncate">
                    {inst.name}
                  </span>
                  <button
                    onClick={() => removeFromCompare(inst.id)}
                    className="text-[#a9b8d0] hover:text-[#f59a0b]"
                    title="Remove"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Right Action Buttons */}
          <div className="flex items-center gap-2.5">
            <button
              onClick={clearCompare}
              className="text-xs text-[#a9b8d0] hover:text-[#F4EDE0] underline hidden sm:inline"
            >
              Clear
            </button>
            <button
              onClick={() => setIsCompareDrawerOpen(true)}
              className="btn px-4 py-2 min-h-[38px] text-xs font-bold text-[#0a1a33] bg-[#f59a0b] hover:bg-[#dc8700] rounded-xl shadow-md transition flex items-center gap-1.5"
            >
              <span>Compare Now</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* 2. FULL COMPARISON MODAL */}
      {/* ========================================================= */}
      {isCompareDrawerOpen && (
        <div className="fixed inset-0 z-50 bg-[#0a1a33]/85 backdrop-blur-md flex items-center justify-center p-3 md:p-6 overflow-y-auto">
          <div className="bg-[#FBF7EE] border border-[#0a1a33]/20 rounded-3xl shadow-2xl w-full max-w-6xl max-h-[92vh] flex flex-col text-[#0a1a33] overflow-hidden">
            {/* Modal Header */}
            <div className="p-5 md:p-6 border-b border-[#0a1a33]/15 flex items-center justify-between bg-[#0a1a33] text-[#F4EDE0]">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-[#f59a0b]/20 border border-[#f59a0b]/40 flex items-center justify-center text-[#ffc766]">
                  <Scale className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-serif text-xl font-bold text-[#F4EDE0]">
                    Campus Comparison Matrix
                  </h3>
                  <p className="text-xs text-[#a9b8d0]">
                    Side-by-side evaluation across accreditation, fees, cutoffs, and placements
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3">
                {selectedInstitutions.length > 0 && (
                  <button
                    onClick={clearCompare}
                    className="text-xs text-[#a9b8d0] hover:text-[#ffc766] underline font-medium"
                  >
                    Clear All
                  </button>
                )}
                <button
                  onClick={() => setIsCompareDrawerOpen(false)}
                  className="p-1.5 rounded-lg border border-[#a9b8d0]/30 hover:bg-[#0f1f42] text-[#F4EDE0] transition"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Modal Content */}
            <div className="p-6 overflow-y-auto flex-1 bg-[#FBF7EE]">
              {selectedInstitutions.length === 0 ? (
                <div className="text-center py-16 text-[#4a5675]">
                  <Scale className="w-12 h-12 mx-auto text-[#f59a0b] mb-3 opacity-60" />
                  <p className="font-serif text-xl font-bold text-[#0a1a33]">
                    No institutions selected yet
                  </p>
                  <p className="text-xs max-w-md mx-auto mt-2 mb-6">
                    Browse engineering, management colleges, or boarding schools and click the{' '}
                    <b>Compare</b> button on any ticket card to add them here.
                  </p>
                  <button
                    onClick={() => setIsCompareDrawerOpen(false)}
                    className="px-5 py-2.5 rounded-full bg-[#f59a0b] text-[#0a1a33] text-xs font-bold shadow"
                  >
                    Browse Directory
                  </button>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="border-b border-[#0a1a33]/15">
                        <th className="py-4 px-4 w-48 text-[#4a5675] font-bold uppercase tracking-wider text-[11px] bg-[#EBE1CF]">
                          Metric / Attribute
                        </th>
                        {selectedInstitutions.map(inst => (
                          <th key={inst.id} className="py-4 px-4 min-w-[240px] bg-white align-top">
                            <div className="space-y-2">
                              <div className="h-28 rounded-xl overflow-hidden bg-[#0f1f42]">
                                <img
                                  src={inst.coverImage}
                                  alt={inst.name}
                                  className="w-full h-full object-cover"
                                />
                              </div>
                              <h4 className="font-serif text-base font-bold text-[#0a1a33]">
                                {inst.name}
                              </h4>
                              <p className="text-xs text-[#4a5675]">
                                {inst.city}, {inst.state}
                              </p>
                              <div className="flex items-center gap-2 pt-1">
                                <Link
                                  href={`/institution/${inst.slug}`}
                                  className="text-[11px] font-bold text-[#8a4f00] hover:underline"
                                >
                                  View Profile →
                                </Link>
                                <button
                                  onClick={() => removeFromCompare(inst.id)}
                                  className="text-[11px] text-red-600 hover:underline ml-auto"
                                >
                                  Remove
                                </button>
                              </div>
                            </div>
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#0a1a33]/10">
                      <tr>
                        <td className="py-3 px-4 font-bold text-[#0a1a33] bg-[#EBE1CF]">
                          Student Rating
                        </td>
                        {selectedInstitutions.map(i => (
                          <td key={i.id} className="py-3 px-4 font-bold text-[#8a4f00] bg-white">
                            ★ {i.rating} ({i.reviewCount} reviews)
                          </td>
                        ))}
                      </tr>
                      <tr>
                        <td className="py-3 px-4 font-bold text-[#0a1a33] bg-[#EBE1CF]">
                          Annual Fee Range
                        </td>
                        {selectedInstitutions.map(i => (
                          <td key={i.id} className="py-3 px-4 font-serif text-sm font-bold text-[#0a1a33] bg-white">
                            ₹{(i.feeRange.min / 100000).toFixed(1)}L – ₹
                            {(i.feeRange.max / 100000).toFixed(1)}L/yr
                          </td>
                        ))}
                      </tr>
                      <tr>
                        <td className="py-3 px-4 font-bold text-[#0a1a33] bg-[#EBE1CF]">
                          Average CTC Package
                        </td>
                        {selectedInstitutions.map(i => (
                          <td key={i.id} className="py-3 px-4 font-bold text-[#1f8a5b] bg-white">
                            {i.averagePackage ? `₹${i.averagePackage} LPA` : 'Residential School'}
                          </td>
                        ))}
                      </tr>
                      <tr>
                        <td className="py-3 px-4 font-bold text-[#0a1a33] bg-[#EBE1CF]">
                          Highest Package
                        </td>
                        {selectedInstitutions.map(i => (
                          <td key={i.id} className="py-3 px-4 font-bold text-[#8a4f00] bg-white">
                            {i.highestPackage ? `₹${i.highestPackage} LPA` : 'N/A'}
                          </td>
                        ))}
                      </tr>
                      <tr>
                        <td className="py-3 px-4 font-bold text-[#0a1a33] bg-[#EBE1CF]">
                          Accreditation & Rank
                        </td>
                        {selectedInstitutions.map(i => (
                          <td key={i.id} className="py-3 px-4 text-[#0a1a33] bg-white">
                            {i.naacGrade && `NAAC ${i.naacGrade}`}
                            {i.nirfRank && ` • NIRF #${i.nirfRank}`}
                            {i.aicteApproved && ' • AICTE'}
                          </td>
                        ))}
                      </tr>
                      <tr>
                        <td className="py-3 px-4 font-bold text-[#0a1a33] bg-[#EBE1CF]">
                          Campus Estate & Hostels
                        </td>
                        {selectedInstitutions.map(i => (
                          <td key={i.id} className="py-3 px-4 text-[#4a5675] bg-white">
                            {i.campusSize || '35+ Acres'} •{' '}
                            {i.hostelAvailable ? 'Hostels Available' : 'Day Scholar'}
                          </td>
                        ))}
                      </tr>
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
