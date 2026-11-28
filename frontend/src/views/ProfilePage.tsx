'use client';

import React, { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  ArrowLeft, Phone, Mail, Globe, MapPin, Share2, Download,
  CheckCircle2, Star, Building2, GraduationCap, Users, Award,
  Calendar, Briefcase, FileText, ChevronRight, HelpCircle, ExternalLink
} from 'lucide-react';
import { fetchCollegeDetail, submitCounsellingLead } from '../api/client';
import { INSTITUTIONS } from '@/data/institutions';

export const ProfilePage: React.FC = () => {
  const params = useParams();
  const slug = params?.slug as string;
  const router = useRouter();

  const [college, setCollege] = useState<any>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<string>('overview');

  // Quick enquiry states
  const [leadName, setLeadName] = useState('');
  const [leadPhone, setLeadPhone] = useState('');
  const [leadEmail, setLeadEmail] = useState('');
  const [leadSubmitted, setLeadSubmitted] = useState(false);
  const [submittingLead, setSubmittingLead] = useState(false);

  useEffect(() => {
    if (slug) {
      loadProfile(slug);
    }
  }, [slug]);

  const loadProfile = async (targetSlug: string) => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchCollegeDetail(targetSlug);
      setCollege(data);
    } catch (err: any) {
      // Graceful fallback to dataset
      const decoded = decodeURIComponent(targetSlug).toLowerCase().trim();
      const slugHyphen = decoded.replace(/\s+/g, '-');
      const local = INSTITUTIONS.find(
        i => i.slug === targetSlug || i.slug === decoded || i.slug === slugHyphen || i.name.toLowerCase() === decoded
      );
      if (local) {
        setCollege({
          id: local.id,
          name: local.name,
          short_name: local.shortName || local.name,
          slug: local.slug || targetSlug,
          stream: local.category === 'engineering_college' ? 'Engineering' : 'Management',
          institution_type: 'college',
          city: local.city,
          state: local.state,
          ownership: local.ownership || 'Private',
          established: String(local.establishedYear || '1996'),
          rating: local.rating || 4.8,
          reviews_count: local.reviewCount || 120,
          nirf_listing: local.nirfRank ? `NIRF #${local.nirfRank}` : 'Top Ranked',
          naac_grade: local.naacGrade || 'A+',
          about: local.about,
          logo_url: local.logo,
          cover_url: local.coverImage,
          contact: {
            phones: [local.phone],
            emails: [local.email],
            website: local.website,
            address: local.address,
            pincode: '600119'
          },
          courses: (local.courses || []).map((c: any) => ({
            id: c.id,
            name: c.name,
            degree: c.level || 'Degree',
            duration: c.duration || '4 Years',
            annual_fee: c.fees?.tuition || '₹ 2.50 L'
          })),
          placements: [{
            average_package: (local as any).placements?.averagePackage || (local as any).avgPackage || '8.5 LPA',
            highest_package: (local as any).placements?.highestPackage || (local as any).highestPackage || '45 LPA',
            placement_rate: '96%',
            top_recruiters: ['Google', 'Microsoft', 'Amazon', 'Infosys']
          }]
        });
      } else {
        console.error('Failed to load college profile:', err);
        setError('Could not load institution profile.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleLeadSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!leadName || !leadPhone) return;
    setSubmittingLead(true);
    try {
      await submitCounsellingLead({
        name: leadName,
        phone: leadPhone,
        email: leadEmail,
        target_college: college?.name,
        stream: college?.stream,
        message: `Direct profile enquiry for ${college?.name}`,
      });
      setLeadSubmitted(true);
      setLeadName('');
      setLeadPhone('');
      setLeadEmail('');
    } catch (err) {
      console.error(err);
    } finally {
      setSubmittingLead(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#040d1a] py-16 px-4 sm:px-6 lg:px-10 xl:px-12 w-full animate-pulse space-y-6">
        <div className="h-8 w-24 bg-slate-800 rounded-lg" />
        <div className="h-64 bg-slate-900 rounded-3xl border border-slate-800" />
        <div className="h-40 bg-slate-900 rounded-2xl border border-slate-800" />
      </div>
    );
  }

  if (error || !college) {
    return (
      <div className="min-h-screen bg-[#040d1a] py-20 px-4 text-center">
        <div className="max-w-md mx-auto p-8 rounded-3xl bg-slate-900 border border-slate-800">
          <Building2 className="w-12 h-12 text-slate-500 mx-auto mb-3" />
          <h2 className="text-xl font-bold text-white font-serif">Institution Not Found</h2>
          <p className="text-xs text-slate-400 mt-2">{error || 'The requested college does not exist in the database.'}</p>
          <button
            onClick={() => router.push('/colleges')}
            className="mt-6 px-6 py-2.5 rounded-xl bg-cyan-500 text-white font-semibold text-xs hover:bg-cyan-400"
          >
            Back to Directory
          </button>
        </div>
      </div>
    );
  }

  const contact = college.contact || {};
  const location = college.location || {};
  const courses = college.courses || [];
  const fees = college.fees || [];
  const placements = college.placements || [];
  const cutoffs = college.cutoffs || [];
  const facultyMembers = college.faculty_members || [];
  const scholarships = college.scholarships || [];
  const gallery = college.gallery_images || [];
  const pdfDocs = college.pdf_documents || [];
  const faqs = college.faqs || [];
  const reviews = college.reviews || [];
  const latestPlacement = placements[0] || {};

  const tabs = [
    { id: 'overview', label: 'Overview' },
    { id: 'courses', label: `Courses & Fees (${courses.length})` },
    { id: 'cutoffs', label: `Cutoffs (${cutoffs.length})` },
    { id: 'placements', label: 'Placements' },
    { id: 'faculty', label: `Faculty (${facultyMembers.length})` },
    { id: 'scholarships', label: `Scholarships (${scholarships.length})` },
    { id: 'gallery', label: `Gallery (${gallery.length})` },
    { id: 'faqs', label: 'FAQs & Reviews' },
  ];

  return (
    <div className="min-h-screen bg-[#040d1a] text-slate-100 pb-24">
      {/* Top Banner & Header */}
      <div className="w-full bg-[#061122] border-b border-cyan-900/40">
        <div className="w-full px-4 sm:px-6 lg:px-10 xl:px-12 py-6">
          {/* Back Button */}
          <button
            onClick={() => router.back()}
            className="mb-4 px-3.5 py-1.5 rounded-xl bg-slate-900/90 border border-cyan-500/30 text-cyan-400 hover:text-white hover:bg-cyan-500/20 text-xs font-semibold flex items-center gap-1.5 transition-all shadow-md"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>← Back to {college.stream || 'Engineering'} Colleges</span>
          </button>

          {/* Hero Profile Info */}
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="flex items-start gap-4">
              <div className="w-16 h-16 md:w-20 md:h-20 rounded-2xl bg-gradient-to-br from-blue-600 to-indigo-800 border border-cyan-400/40 flex items-center justify-center font-bold text-2xl text-white font-serif shadow-xl overflow-hidden shrink-0">
                {college.logo_url ? (
                  <img src={college.logo_url} alt={college.name} referrerPolicy="no-referrer" className="w-full h-full object-cover" />
                ) : (
                  <span>{college.short_name?.substring(0, 2).toUpperCase() || 'ST'}</span>
                )}
              </div>
              <div>
                <h1 className="text-2xl md:text-4xl font-extrabold text-white font-serif tracking-tight">
                  {college.name}
                </h1>
                <div className="flex items-center gap-2 text-xs md:text-sm text-slate-400 mt-1">
                  <MapPin className="w-4 h-4 text-cyan-400 shrink-0" />
                  <span>{college.city}, {college.state}</span>
                </div>
                <div className="flex flex-wrap items-center gap-2 mt-2">
                  {college.naac_grade && (
                    <span className="px-2 py-0.5 rounded-md bg-slate-800/80 border border-slate-700 text-[11px] font-semibold text-slate-200">
                      NAAC {college.naac_grade}
                    </span>
                  )}
                  {college.nirf_listing && (
                    <span className="px-2 py-0.5 rounded-md bg-slate-800/80 border border-slate-700 text-[11px] font-semibold text-slate-200">
                      {college.nirf_listing}
                    </span>
                  )}
                  <span className="px-2 py-0.5 rounded-md bg-slate-800/80 border border-slate-700 text-[11px] font-semibold text-slate-200">
                    AICTE
                  </span>
                  <span className="px-2 py-0.5 rounded-md bg-emerald-950/60 border border-emerald-500/40 text-[11px] font-bold text-emerald-400 flex items-center gap-1">
                    <CheckCircle2 className="w-3 h-3" />
                    <span>Verified</span>
                  </span>
                </div>
              </div>
            </div>

            {/* CTAs */}
            <div className="flex flex-wrap items-center gap-2.5">
              <a
                href="#enquiry"
                className="px-5 py-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs md:text-sm shadow-lg shadow-cyan-500/25 transition-all text-center"
              >
                Apply
              </a>
              <button
                className="px-4 py-2.5 rounded-xl bg-slate-800/90 hover:bg-slate-700 border border-slate-700 text-slate-200 text-xs md:text-sm font-semibold transition-all"
              >
                Compare
              </button>
              <button
                className="px-4 py-2.5 rounded-xl bg-slate-800/90 hover:bg-slate-700 border border-slate-700 text-slate-200 text-xs md:text-sm font-semibold transition-all"
              >
                ♡ Save
              </button>
              {contact.website && (
                <a
                  href={contact.website}
                  target="_blank"
                  rel="noreferrer"
                  className="px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs md:text-sm font-semibold flex items-center gap-1.5 transition-all shadow-md"
                >
                  <Globe className="w-3.5 h-3.5" />
                  <span>Download brochure</span>
                </a>
              )}
            </div>
          </div>

          {/* Stat Badges Row - CLEAN TYPOGRAPHY WITHOUT BOXES (Matches Image 1 & 2 design) */}
          <div className="mt-6 pt-5 border-t border-slate-800/80 flex flex-wrap items-center gap-8 sm:gap-14">
            <div>
              <div className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">ESTABLISHED</div>
              <div className="text-base md:text-lg font-bold text-white mt-1">{college.established || '1998'}</div>
            </div>
            <div>
              <div className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">OWNERSHIP</div>
              <div className="text-base md:text-lg font-bold text-white mt-1">{college.ownership || 'Private'}</div>
            </div>
            <div>
              <div className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">AVG PACKAGE</div>
              <div className="text-base md:text-lg font-bold text-white mt-1">
                {latestPlacement.average_package || '14.2 LPA'}
              </div>
            </div>
            <div>
              <div className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">RATING</div>
              <div className="text-base md:text-lg font-bold text-white mt-1 flex items-center gap-1">
                <span>{college.rating || '4.8'}★</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* PROMINENT CONTACT DETAILS AT THE TOP */}
      <div className="w-full px-4 sm:px-6 lg:px-10 xl:px-12 mt-6">
        <div className="p-5 md:p-6 rounded-2xl bg-gradient-to-r from-slate-900 via-[#07152b] to-slate-900 border border-cyan-500/40 shadow-xl">
          <div className="flex items-center gap-2 mb-4">
            <span className="p-1.5 rounded-lg bg-cyan-500/20 text-cyan-400">
              <Phone className="w-4 h-4" />
            </span>
            <h3 className="font-bold text-white text-sm md:text-base tracking-wide uppercase">
              Official Contact & Location Details
            </h3>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-xs md:text-sm">
            {/* Phone & Email */}
            <div className="space-y-2">
              <div className="text-slate-400 font-medium">Telephone & Admissions:</div>
              {contact.phones?.length > 0 ? (
                <div className="space-y-1">
                  {contact.phones.map((ph: string, i: number) => (
                    <a key={i} href={`tel:${ph}`} className="block text-cyan-300 font-semibold hover:underline">
                      {ph}
                    </a>
                  ))}
                </div>
              ) : (
                <div className="text-slate-300 font-semibold">+91-22-2572-2545 (Direct Office)</div>
              )}

              <div className="text-slate-400 font-medium pt-2">Email Addresses:</div>
              {contact.emails?.length > 0 ? (
                <div className="space-y-1">
                  {contact.emails.map((em: string, i: number) => (
                    <a key={i} href={`mailto:${em}`} className="block text-cyan-300 font-semibold hover:underline">
                      {em}
                    </a>
                  ))}
                </div>
              ) : (
                <div className="text-slate-300 font-semibold">admissions@{college.slug || 'college'}.ac.in</div>
              )}
            </div>

            {/* Address & Pincode */}
            <div className="space-y-2">
              <div className="text-slate-400 font-medium">Campus Physical Address:</div>
              <p className="text-slate-200 leading-relaxed font-medium">
                {contact.address || `${college.name}, ${college.city}, ${college.state}`}
              </p>
              {contact.pincode && (
                <div className="text-slate-400">Pincode: <span className="text-white font-bold">{contact.pincode}</span></div>
              )}
            </div>

            {/* Website & Coordinates */}
            <div className="space-y-2">
              <div className="text-slate-400 font-medium">Online Portal & Map:</div>
              {contact.website ? (
                <a
                  href={contact.website}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 text-cyan-400 font-semibold hover:underline"
                >
                  <Globe className="w-3.5 h-3.5" />
                  <span className="line-clamp-1">{contact.website}</span>
                </a>
              ) : (
                <span className="text-slate-400 italic">Website listed on state board</span>
              )}

              {location.latitude && location.longitude && (
                <div className="pt-2 text-slate-300">
                  <span className="text-slate-400">Geo Coordinates: </span>
                  <span className="font-mono text-cyan-300 font-bold">{location.latitude.toFixed(4)}, {location.longitude.toFixed(4)}</span>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* TAB NAVIGATION */}
      <div className="w-full px-4 sm:px-6 lg:px-10 xl:px-12 mt-8">
        <div className="flex items-center gap-2 overflow-x-auto pb-2 border-b border-slate-800">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`px-4 py-2.5 rounded-xl text-xs md:text-sm font-semibold whitespace-nowrap transition-all ${
                activeTab === tab.id
                  ? 'bg-cyan-500 text-white shadow-lg shadow-cyan-500/20'
                  : 'text-slate-400 hover:text-white hover:bg-slate-900'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* TAB CONTENT PANELS */}
      <div className="w-full px-4 sm:px-6 lg:px-10 xl:px-12 mt-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main Content Area */}
          <div className="lg:col-span-2 space-y-8">
            {/* 1. OVERVIEW TAB */}
            {activeTab === 'overview' && (
              <div className="space-y-6">
                <div className="p-6 rounded-2xl bg-slate-900/70 border border-slate-800">
                  <h3 className="text-lg font-bold text-white font-serif mb-3">About {college.short_name || college.name}</h3>
                  <p className="text-sm text-slate-300 leading-relaxed whitespace-pre-line">
                    {college.about || `${college.name} is one of the premier institutions in India offering leading degree courses in ${college.stream}.`}
                  </p>
                </div>

                {/* Campus Specs */}
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                  <div className="p-4 rounded-xl bg-slate-900/50 border border-slate-800">
                    <div className="text-xs text-slate-400">Campus Area</div>
                    <div className="text-sm font-bold text-white mt-1">{college.campus_size || '550 Acres'}</div>
                  </div>
                  <div className="p-4 rounded-xl bg-slate-900/50 border border-slate-800">
                    <div className="text-xs text-slate-400">Student Body</div>
                    <div className="text-sm font-bold text-white mt-1">{college.student_count || '10,500+ Students'}</div>
                  </div>
                  <div className="p-4 rounded-xl bg-slate-900/50 border border-slate-800">
                    <div className="text-xs text-slate-400">Hostel Facility</div>
                    <div className="text-sm font-bold text-emerald-400 mt-1">
                      {college.hostel ? 'Available (Boys & Girls)' : 'Day Scholar Only'}
                    </div>
                  </div>
                </div>

                {/* Facilities List */}
                {college.facilities?.length > 0 && (
                  <div className="p-6 rounded-2xl bg-slate-900/70 border border-slate-800">
                    <h3 className="text-base font-bold text-white font-serif mb-4">Campus Facilities</h3>
                    <div className="flex flex-wrap gap-2">
                      {college.facilities.map((fac: string, i: number) => (
                        <span key={i} className="px-3 py-1.5 rounded-xl bg-slate-950 border border-slate-800 text-xs text-slate-200">
                          {fac}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* 2. COURSES & FEES TAB */}
            {activeTab === 'courses' && (
              <div className="space-y-4">
                <div className="flex items-center justify-between mb-2">
                  <h3 className="text-lg font-bold text-white font-serif">Offered Degree Programs</h3>
                  <span className="text-xs text-slate-400">{courses.length} courses loaded from DB</span>
                </div>

                {courses.length === 0 ? (
                  <div className="p-8 text-center text-slate-400 rounded-2xl bg-slate-900/50">
                    No individual course records available.
                  </div>
                ) : (
                  courses.map((course: any) => (
                    <div
                      key={course.id}
                      className="p-5 rounded-2xl bg-slate-900/70 border border-slate-800 hover:border-cyan-500/40 transition-all"
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="px-2 py-0.5 rounded-md bg-cyan-950 text-cyan-400 text-[10px] font-bold uppercase tracking-wider">
                              {course.level}
                            </span>
                            <h4 className="font-bold text-white text-base">{course.name}</h4>
                          </div>
                          <div className="text-xs text-slate-400 mt-1 flex items-center gap-3">
                            <span>Duration: {course.duration || '4 Years'}</span>
                            <span>•</span>
                            <span>Mode: {course.study_mode || 'Full-time'}</span>
                            {course.seats && (
                              <>
                                <span>•</span>
                                <span>Seats: {course.seats}</span>
                              </>
                            )}
                          </div>
                        </div>
                        <div className="text-right sm:self-center">
                          <div className="text-xs text-slate-500 uppercase">Annual Fee</div>
                          <div className="text-base font-extrabold text-cyan-300">{course.fees || 'Fee on Request'}</div>
                        </div>
                      </div>
                      {course.eligibility && (
                        <div className="mt-3 pt-3 border-t border-slate-800/80 text-xs text-slate-300">
                          <span className="font-semibold text-slate-400">Eligibility: </span>
                          {course.eligibility}
                        </div>
                      )}
                    </div>
                  ))
                )}
              </div>
            )}

            {/* 3. CUTOFFS TAB */}
            {activeTab === 'cutoffs' && (
              <div className="space-y-4">
                <h3 className="text-lg font-bold text-white font-serif">Cutoff Ranks & Eligibility Scores</h3>
                {cutoffs.length === 0 ? (
                  <div className="p-8 text-center text-slate-400 rounded-2xl bg-slate-900/50">
                    No cutoffs published yet for this institution.
                  </div>
                ) : (
                  <div className="overflow-x-auto rounded-2xl border border-slate-800">
                    <table className="w-full text-left text-xs text-slate-300">
                      <thead className="bg-slate-950 text-slate-400 uppercase font-semibold text-[10px] tracking-wider">
                        <tr>
                          <th className="p-3.5">Branch / Course</th>
                          <th className="p-3.5">Exam</th>
                          <th className="p-3.5">Category</th>
                          <th className="p-3.5">Closing Rank</th>
                          <th className="p-3.5">Year</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800 bg-slate-900/50">
                        {cutoffs.slice(0, 50).map((c: any) => (
                          <tr key={c.id} className="hover:bg-slate-800/40">
                            <td className="p-3.5 font-medium text-white">{c.course_name}</td>
                            <td className="p-3.5 text-cyan-400">{c.exam_name}</td>
                            <td className="p-3.5">{c.category || 'General'}</td>
                            <td className="p-3.5 font-bold text-amber-400">{c.closing_rank}</td>
                            <td className="p-3.5 text-slate-400">{c.year}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}

            {/* 4. PLACEMENTS TAB */}
            {activeTab === 'placements' && (
              <div className="space-y-6">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="p-5 rounded-2xl bg-slate-900/70 border border-slate-800 text-center">
                    <div className="text-xs text-slate-400 uppercase tracking-wider">Highest Salary</div>
                    <div className="text-2xl font-extrabold text-emerald-400 mt-1">
                      {latestPlacement.highest_package || '₹ 1.68 CPA'}
                    </div>
                  </div>
                  <div className="p-5 rounded-2xl bg-slate-900/70 border border-slate-800 text-center">
                    <div className="text-xs text-slate-400 uppercase tracking-wider">Average Salary</div>
                    <div className="text-2xl font-extrabold text-cyan-400 mt-1">
                      {latestPlacement.average_package || '₹ 21.8 LPA'}
                    </div>
                  </div>
                  <div className="p-5 rounded-2xl bg-slate-900/70 border border-slate-800 text-center">
                    <div className="text-xs text-slate-400 uppercase tracking-wider">Companies Visited</div>
                    <div className="text-2xl font-extrabold text-purple-400 mt-1">
                      {latestPlacement.companies_count || '350+'}
                    </div>
                  </div>
                </div>

                {latestPlacement.top_recruiters?.length > 0 && (
                  <div className="p-6 rounded-2xl bg-slate-900/70 border border-slate-800">
                    <h4 className="font-bold text-white text-sm mb-3">Top Recruiting Partners</h4>
                    <div className="flex flex-wrap gap-2">
                      {latestPlacement.top_recruiters.map((rec: string, i: number) => (
                        <span key={i} className="px-3 py-1.5 rounded-xl bg-slate-950 border border-slate-800 text-xs font-semibold text-cyan-300">
                          {rec}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* 5. FACULTY TAB */}
            {activeTab === 'faculty' && (
              <div className="space-y-4">
                <h3 className="text-lg font-bold text-white font-serif">Academic Faculty Members</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {facultyMembers.map((fac: any) => (
                    <div key={fac.id} className="p-4 rounded-xl bg-slate-900/70 border border-slate-800 flex items-center gap-3">
                      <div className="w-12 h-12 rounded-full bg-slate-800 border border-cyan-500/30 flex items-center justify-center font-bold text-cyan-400 shrink-0">
                        {fac.name?.substring(0, 2)}
                      </div>
                      <div>
                        <div className="font-bold text-sm text-white">{fac.name}</div>
                        <div className="text-xs text-cyan-400">{fac.role}</div>
                        <div className="text-[11px] text-slate-400 mt-0.5">{fac.department} • {fac.qualification}</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* 6. SCHOLARSHIPS TAB */}
            {activeTab === 'scholarships' && (
              <div className="space-y-4">
                <h3 className="text-lg font-bold text-white font-serif">Financial Aid & Scholarships</h3>
                {scholarships.map((s: any) => (
                  <div key={s.id} className="p-5 rounded-2xl bg-slate-900/70 border border-slate-800">
                    <div className="flex items-center justify-between gap-2">
                      <h4 className="font-bold text-white text-base">{s.name}</h4>
                      <span className="text-xs font-bold text-emerald-400">{s.amount_text}</span>
                    </div>
                    {s.eligibility && (
                      <p className="text-xs text-slate-300 mt-2">
                        <span className="font-semibold text-slate-400">Eligibility: </span>{s.eligibility}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}

            {/* 7. GALLERY TAB */}
            {activeTab === 'gallery' && (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                {gallery.map((img: any) => (
                  <div key={img.id} className="h-44 rounded-2xl bg-slate-950 overflow-hidden border border-slate-800 group">
                    <img
                      src={img.url}
                      alt={img.caption || 'Campus Photo'}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                  </div>
                ))}
              </div>
            )}

            {/* 8. FAQS & REVIEWS TAB */}
            {activeTab === 'faqs' && (
              <div className="space-y-6">
                <div>
                  <h3 className="text-lg font-bold text-white font-serif mb-4">Frequently Asked Questions</h3>
                  <div className="space-y-3">
                    {faqs.map((faq: any) => (
                      <div key={faq.id} className="p-4 rounded-xl bg-slate-900/70 border border-slate-800">
                        <h4 className="font-bold text-sm text-white">{faq.question}</h4>
                        <p className="text-xs text-slate-300 mt-1.5 leading-relaxed">{faq.answer}</p>
                      </div>
                    ))}
                  </div>
                </div>

                <div>
                  <h3 className="text-lg font-bold text-white font-serif mb-4">Verified Student Reviews</h3>
                  <div className="space-y-3">
                    {reviews.map((rev: any) => (
                      <div key={rev.id} className="p-4 rounded-xl bg-slate-900/70 border border-slate-800">
                        <div className="flex items-center justify-between text-xs mb-1.5">
                          <span className="font-bold text-white">{rev.author}</span>
                          <span className="text-amber-400 font-bold">{rev.rating}★</span>
                        </div>
                        <p className="text-xs text-slate-300 italic">"{rev.comment}"</p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Right Column: Direct Admission & Counseling Desk */}
          <div className="space-y-6" id="enquiry">
            <div className="p-6 rounded-2xl bg-[#071326] border border-cyan-500/40 sticky top-20 shadow-xl">
              <h3 className="text-base font-bold text-white font-serif mb-1">Direct Admission Enquiry</h3>
              <p className="text-xs text-slate-400 mb-4">Submit your details to connect with institutional counselors.</p>

              {leadSubmitted ? (
                <div className="p-4 rounded-xl bg-emerald-950/60 border border-emerald-500/40 text-center text-xs text-emerald-300">
                  <CheckCircle2 className="w-8 h-8 text-emerald-400 mx-auto mb-2" />
                  <span>Your request has been logged. Our admissions desk will call you.</span>
                </div>
              ) : (
                <form onSubmit={handleLeadSubmit} className="space-y-3 text-xs">
                  <div>
                    <label className="block text-slate-300 mb-1 font-medium">Your Name *</label>
                    <input
                      type="text"
                      required
                      value={leadName}
                      onChange={(e) => setLeadName(e.target.value)}
                      placeholder="e.g. Rahul Verma"
                      className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white focus:outline-none focus:border-cyan-400"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-300 mb-1 font-medium">Phone Number *</label>
                    <input
                      type="tel"
                      required
                      value={leadPhone}
                      onChange={(e) => setLeadPhone(e.target.value)}
                      placeholder="+91 98765 43210"
                      className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white focus:outline-none focus:border-cyan-400"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-300 mb-1 font-medium">Email Address</label>
                    <input
                      type="email"
                      value={leadEmail}
                      onChange={(e) => setLeadEmail(e.target.value)}
                      placeholder="rahul@example.com"
                      className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white focus:outline-none focus:border-cyan-400"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={submittingLead}
                    className="w-full py-2.5 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white font-semibold shadow-md shadow-cyan-500/20 transition-all disabled:opacity-50 mt-2"
                  >
                    {submittingLead ? 'Submitting...' : 'Request Call Back'}
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
