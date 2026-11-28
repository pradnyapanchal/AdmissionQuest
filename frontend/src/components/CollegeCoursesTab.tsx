'use client';

import React, { useState, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Course, CourseLevel, Institution } from '@/types';
import {
  GraduationCap,
  ChevronDown,
  ChevronUp,
  Search,
  Filter,
  Clock,
  Sparkles,
  ArrowRight
} from 'lucide-react';

interface Props {
  institution: Institution;
  onEnquireCourse: (course: Course) => void;
}

export default function CollegeCoursesTab({ institution, onEnquireCourse }: Props) {
  const searchParams = useSearchParams();
  const router = useRouter();

  // Levels present in this institution
  const availableLevels = (['undergraduate', 'postgraduate', 'diploma', 'doctoral'] as CourseLevel[]).filter(lvl =>
    institution.courses.some(c => c.level === lvl)
  );

  // Read URL level parameter or default to the first level that has courses
  const urlLevel = searchParams.get('level')?.toLowerCase() as CourseLevel | undefined;
  const initialLevel = urlLevel && availableLevels.includes(urlLevel) ? urlLevel : availableLevels[0] || 'undergraduate';

  const [activeLevel, setActiveLevel] = useState<CourseLevel>(initialLevel);
  const [courseSearch, setCourseSearch] = useState('');
  const [branchFilter, setBranchFilter] = useState('');
  const [expandedRowId, setExpandedRowId] = useState<string | null>(null);

  // Sync state if URL changes
  useEffect(() => {
    if (urlLevel && availableLevels.includes(urlLevel) && urlLevel !== activeLevel) {
      setActiveLevel(urlLevel);
    }
  }, [urlLevel, availableLevels, activeLevel]);

  // Switch level and update URL
  const handleLevelSelect = (lvl: CourseLevel) => {
    setActiveLevel(lvl);
    setExpandedRowId(null);
    setCourseSearch('');
    setBranchFilter('');

    const params = new URLSearchParams(searchParams.toString());
    params.set('level', lvl);
    router.replace(`?${params.toString()}#courses`, { scroll: false });
  };

  // Filter courses for active level
  const coursesInActiveLevel = institution.courses.filter(c => c.level === activeLevel);

  // Extract branches for filter dropdown if > 6 courses
  const branchesInLevel = Array.from(
    new Set(coursesInActiveLevel.map(c => c.branch).filter(Boolean))
  ) as string[];

  // Filter by search and branch
  const filteredCourses = coursesInActiveLevel.filter(c => {
    if (branchFilter && c.branch !== branchFilter) return false;
    if (courseSearch) {
      const q = courseSearch.toLowerCase();
      return (
        c.name.toLowerCase().includes(q) ||
        c.degree.toLowerCase().includes(q) ||
        c.branch?.toLowerCase().includes(q) ||
        c.research_areas?.some(r => r.toLowerCase().includes(q))
      );
    }
    return true;
  });

  const toggleExpand = (id: string) => {
    setExpandedRowId(expandedRowId === id ? null : id);
  };

  return (
    <section id="courses" className="space-y-6 pt-2">
      {/* 
        Rule: "four pills at the top: Undergraduate (12), Postgraduate (6), Diploma (3), Doctoral (2). 
        The active one is navy with cream text. A level with no courses is hidden, and one level only means no switch."
      */}
      {availableLevels.length > 1 && (
        <div className="flex items-center gap-2 pb-4 border-b border-[#0a1a33]/15 overflow-x-auto">
          {availableLevels.map(lvl => {
            const count = institution.courses.filter(c => c.level === lvl).length;
            const isActive = activeLevel === lvl;

            return (
              <button
                key={lvl}
                onClick={() => handleLevelSelect(lvl)}
                className={`px-4 py-2.5 rounded-full font-semibold text-xs md:text-sm capitalize transition flex items-center gap-2 whitespace-nowrap border ${
                  isActive
                    ? 'bg-[#0a1a33] text-[#F4EDE0] border-[#0a1a33] shadow-sm'
                    : 'bg-white text-[#0a1a33] border-[#0a1a33]/20 hover:border-[#0a1a33]'
                }`}
              >
                <span>{lvl}</span>
                <span
                  className={`px-2 py-0.5 rounded-full text-xs font-bold ${
                    isActive ? 'bg-[#f59a0b] text-[#0a1a33]' : 'bg-[#EBE1CF] text-[#0a1a33]'
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>
      )}

      {/* 
        Search and branch filter: shown only when a level has more than 6 courses
      */}
      {coursesInActiveLevel.length > 6 && (
        <div className="flex flex-col sm:flex-row items-center gap-3 bg-[#EBE1CF] p-3 rounded-2xl border border-[#0a1a33]/15">
          <div className="relative flex-1 w-full">
            <input
              type="text"
              value={courseSearch}
              onChange={e => setCourseSearch(e.target.value)}
              placeholder="Search course title or branch..."
              className="w-full bg-white border border-[#0a1a33]/15 rounded-xl px-3 py-2 pl-9 text-xs text-[#0a1a33] outline-none focus:border-[#f59a0b]"
            />
            <Search className="w-3.5 h-3.5 text-[#4a5675] absolute left-3 top-2.5" />
          </div>

          {branchesInLevel.length > 1 && (
            <select
              value={branchFilter}
              onChange={e => setBranchFilter(e.target.value)}
              className="bg-white border border-[#0a1a33]/15 text-[#0a1a33] text-xs font-semibold rounded-xl px-3 py-2 outline-none cursor-pointer focus:border-[#f59a0b]"
            >
              <option value="">All Branches</option>
              {branchesInLevel.map(b => (
                <option key={b} value={b}>
                  {b}
                </option>
              ))}
            </select>
          )}
        </div>
      )}

      {/* COURSES LIST: white-cream card per course */}
      <div className="space-y-4">
        {filteredCourses.length === 0 ? (
          <div className="text-center py-8 text-[#4a5675] text-sm bg-[#EBE1CF] rounded-2xl border border-[#0a1a33]/15">
            No courses found matching your criteria in {activeLevel}.
          </div>
        ) : (
          filteredCourses.map(course => {
            const isDoctoral = course.level === 'doctoral';
            const isDiploma = course.level === 'diploma';
            const isExpanded = expandedRowId === course.id;

            return (
              <div
                key={course.id}
                className="bg-white border border-[#0a1a33]/15 rounded-2xl overflow-hidden shadow-[var(--sh-paper)] hover:shadow-[var(--sh-lift)] transition"
              >
                {/* Main Course Row */}
                <div className="p-4 md:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div className="flex-1 space-y-1.5">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-[11px] font-bold text-[#8a4f00] bg-[#f59a0b]/15 border border-[#f59a0b]/30 px-2.5 py-0.5 rounded-full uppercase tracking-wider">
                        {course.degree}
                      </span>
                      {course.branch && (
                        <span className="text-xs font-semibold text-[#0a1a33] bg-[#EBE1CF] px-2.5 py-0.5 rounded-full border border-[#0a1a33]/15">
                          {course.branch}
                        </span>
                      )}
                      {course.duration && (
                        <span className="text-xs text-[#4a5675] flex items-center gap-1">
                          <Clock className="w-3.5 h-3.5 text-[#f59a0b]" />
                          {course.duration}
                        </span>
                      )}
                      {course.seats && (
                        <span className="text-xs text-[#4a5675]">
                          • {course.seats} Seats
                        </span>
                      )}
                    </div>

                    <h4 className="font-serif text-lg md:text-xl font-bold text-[#0a1a33]">
                      {course.name}
                    </h4>

                    {/* Doctoral specific details row */}
                    {isDoctoral ? (
                      <div className="pt-1 text-xs text-[#4a5675] space-y-1">
                        <div className="flex flex-wrap items-center gap-3">
                          <span className="text-[#0a1a33] font-semibold">
                            Mode: <b>{course.mode || 'Full-time / Part-time'}</b>
                          </span>
                          {course.fellowship_or_stipend && (
                            <span className="text-[#1f8a5b] bg-[#1f8a5b]/10 px-2 py-0.5 rounded font-medium border border-[#1f8a5b]/25">
                              {course.fellowship_or_stipend}
                            </span>
                          )}
                          {course.supervisor_required && (
                            <span className="text-[#8a4f00] bg-[#f59a0b]/10 px-2 py-0.5 rounded font-medium border border-[#f59a0b]/20">
                              Supervisor Consent Required
                            </span>
                          )}
                        </div>
                      </div>
                    ) : (
                      /* UG / PG / Diploma specs */
                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#4a5675] pt-1">
                        <span>
                          Eligibility: <b>{course.eligibility}</b>
                        </span>
                        {course.examAccepted && course.examAccepted.length > 0 && (
                          <span>
                            Exams: <b>{course.examAccepted.join(', ')}</b>
                          </span>
                        )}
                        {course.lastCutoff && (
                          <span className="text-[#8a4f00] font-semibold">
                            Last Cutoff: {course.lastCutoff}
                          </span>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Fee & Action Buttons */}
                  <div className="flex md:flex-col items-end justify-between md:justify-center gap-3 border-t md:border-t-0 md:border-l border-[#0a1a33]/15 pt-3 md:pt-0 md:pl-6">
                    <div className="text-left md:text-right">
                      <span className="block text-[10px] uppercase font-bold text-[#4a5675] tracking-wider">
                        Annual Fee
                      </span>
                      <span className="font-serif text-xl font-bold text-[#0a1a33]">
                        ₹{course.annualFee.toLocaleString('en-IN')}
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      {/* Row expand button for cutoffs / fellowship */}
                      <button
                        onClick={() => toggleExpand(course.id)}
                        className="p-2 rounded-xl border border-[#0a1a33]/20 text-[#0a1a33] bg-[#FBF7EE] hover:bg-[#EBE1CF] transition text-xs font-semibold flex items-center gap-1"
                        title="View Cutoffs & Details"
                      >
                        <span>{isDoctoral ? 'Research Info' : 'Cutoffs'}</span>
                        {isExpanded ? (
                          <ChevronUp className="w-3.5 h-3.5" />
                        ) : (
                          <ChevronDown className="w-3.5 h-3.5" />
                        )}
                      </button>

                      {/* Enquire button */}
                      <button
                        onClick={() => onEnquireCourse(course)}
                        className="btn px-4 py-2 min-h-[38px] text-xs font-bold text-[#0a1a33] bg-[#f59a0b] hover:bg-[#dc8700] rounded-xl shadow-sm transition"
                      >
                        Enquire
                      </button>
                    </div>
                  </div>
                </div>

                {/* Opened Row: Cream #EBE1CF panel with cutoffs or doctoral details */}
                {isExpanded && (
                  <div className="bg-[#EBE1CF] border-t border-[#0a1a33]/15 p-4 md:p-6 text-xs space-y-4 animate-fade-in">
                    {isDoctoral ? (
                      /* Doctoral Details */
                      <div className="space-y-3">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div>
                            <h5 className="font-bold text-[#0a1a33] uppercase tracking-wider text-[11px] mb-2">
                              Identified Research Areas
                            </h5>
                            <div className="flex flex-wrap gap-1.5">
                              {course.research_areas?.map((ra, idx) => (
                                <span
                                  key={idx}
                                  className="px-2.5 py-1 rounded-full bg-white border border-[#0a1a33]/15 text-[#0a1a33] font-medium text-[11px]"
                                >
                                  {ra}
                                </span>
                              ))}
                            </div>
                          </div>

                          <div className="space-y-2 bg-white p-3.5 rounded-xl border border-[#0a1a33]/15">
                            <h5 className="font-bold text-[#0a1a33] uppercase tracking-wider text-[11px]">
                              Doctoral Process & Support
                            </h5>
                            <p className="text-[#4a5675] leading-relaxed">
                              • <b>Stipend / Fellowship:</b>{' '}
                              {course.fellowship_or_stipend ||
                                'Subject to UGC/CSIR/Institute norms'}
                              <br />
                              • <b>Intake Capacity:</b> Up to{' '}
                              {course.intake_per_year || 10} research scholars
                              annually.
                              <br />
                              • <b>Eligibility Criteria:</b> {course.eligibility}
                              <br />
                              • <b>Accepted Exams:</b>{' '}
                              {course.examAccepted.join(', ')}
                            </p>
                          </div>
                        </div>
                      </div>
                    ) : (
                      /* Cutoff Breakdown Table */
                      <div>
                        <h5 className="font-serif text-sm font-bold text-[#0a1a33] mb-2 flex items-center justify-between">
                          <span>Cutoffs by Category & Round (Historic Benchmarks)</span>
                          <span className="text-[11px] text-[#4a5675] font-normal">
                            Official Counselling Records
                          </span>
                        </h5>

                        {course.cutoffsByYear ? (
                          <div className="overflow-x-auto rounded-xl border border-[#0a1a33]/15 bg-white">
                            <table className="w-full text-left border-collapse text-xs">
                              <thead>
                                <tr className="border-b border-[#0a1a33]/15 bg-[#FBF7EE] text-[#4a5675] font-semibold">
                                  <th className="py-2.5 px-3">Session</th>
                                  <th className="py-2.5 px-3">General</th>
                                  <th className="py-2.5 px-3">OBC</th>
                                  <th className="py-2.5 px-3">SC</th>
                                  <th className="py-2.5 px-3">ST</th>
                                  <th className="py-2.5 px-3">EWS</th>
                                </tr>
                              </thead>
                              <tbody>
                                {Object.entries(course.cutoffsByYear).map(
                                  ([yr, catMap]) => (
                                    <tr
                                      key={yr}
                                      className="border-b border-[#0a1a33]/10 hover:bg-[#FBF7EE]"
                                    >
                                      <td className="py-2.5 px-3 font-bold text-[#0a1a33]">
                                        {yr}
                                      </td>
                                      <td className="py-2.5 px-3 font-semibold text-[#0a1a33]">
                                        {catMap.General || '-'}
                                      </td>
                                      <td className="py-2.5 px-3 text-[#4a5675]">
                                        {catMap.OBC || '-'}
                                      </td>
                                      <td className="py-2.5 px-3 text-[#4a5675]">
                                        {catMap.SC || '-'}
                                      </td>
                                      <td className="py-2.5 px-3 text-[#4a5675]">
                                        {catMap.ST || '-'}
                                      </td>
                                      <td className="py-2.5 px-3 text-[#4a5675]">
                                        {catMap.EWS || '-'}
                                      </td>
                                    </tr>
                                  )
                                )}
                              </tbody>
                            </table>
                          </div>
                        ) : (
                          <div className="bg-white p-3 rounded-xl border border-[#0a1a33]/15 text-[#4a5675]">
                            Cutoff for this course is determined by{' '}
                            <b>{course.lastCutoff || 'merit rank'}</b> in
                            prescribed entrance examinations.
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </section>
  );
}
