'use client';

import React, { useState, useMemo } from 'react';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { INSTITUTIONS } from '@/data/institutions';
import { Institution, Course } from '@/types';
import { useCompare } from '@/context/CompareContext';
import '@/app/listing_styles.css';

interface PageProps {
  params: {
    slug: string;
  };
}

export default function InstitutionProfilePage({ params }: PageProps) {
  const decodedSlug = decodeURIComponent(params.slug).toLowerCase().trim();
  const slugWithHyphens = decodedSlug.replace(/\s+/g, '-');
  const institution = INSTITUTIONS.find(
    i =>
      i.slug === params.slug ||
      i.slug === decodedSlug ||
      i.slug === slugWithHyphens ||
      i.id === params.slug ||
      i.id === decodedSlug ||
      i.name.toLowerCase() === decodedSlug ||
      i.id === `inst-${slugWithHyphens}`
  );

  if (!institution) {
    notFound();
  }

  const { toggleCompare, isComparing } = useCompare();
  const comparing = isComparing(institution.id);
  const [saved, setSaved] = useState(false);
  const [activeTab, setActiveTab] = useState('overview');
  const [expandedCourseRow, setExpandedCourseRow] = useState<string | null>(null);
  const [courseSearch, setCourseSearch] = useState('');
  const [branchFilter, setBranchFilter] = useState('');
  const [levelFilter, setLevelFilter] = useState<string | null>(null);
  const [enquirySuccess, setEnquirySuccess] = useState(false);
  const [enquiryError, setEnquiryError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [fullScreenImage, setFullScreenImage] = useState<string | null>(null);

  // Form State
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [selectedCourseIdx, setSelectedCourseIdx] = useState(0);

  const isBoarding = institution.category === 'boarding_school';
  const isEngineering = institution.category === 'engineering_college';
  const isManagement = institution.category === 'management_college';

  const numId = parseInt(institution.id.replace(/[^0-9]/g, '') || '1', 10);

  // SVG Campus Cover generator matching listing_v2.html
  const P = [
    ['#0b1f44', '#16356b', '#3d7bff'],
    ['#0a2e40', '#14506a', '#35d0c0'],
    ['#161a4a', '#2a2f73', '#8aa7ff']
  ][numId % 3];

  const initials = institution.name
    .split(' ')
    .filter(w => w.length > 2)
    .slice(0, 2)
    .map(w => w[0])
    .join('')
    .toUpperCase();

  // Levels of courses
  const levelsAvailable = useMemo(() => {
    const counts: Record<string, number> = {};
    institution.courses.forEach(c => {
      counts[c.level] = (counts[c.level] || 0) + 1;
    });
    return Object.entries(counts).map(([lvl, n]) => ({
      lvl,
      label: { undergraduate: 'Undergraduate', postgraduate: 'Postgraduate', diploma: 'Diploma', doctoral: 'Doctoral' }[lvl] || lvl,
      n
    }));
  }, [institution.courses]);

  // Tab definitions
  const tabs = useMemo(() => {
    if (isBoarding) {
      return [
        { id: 'overview', label: 'Overview' },
        { id: 'fees', label: 'Class-wise fees' },
        { id: 'adm', label: 'Admissions' },
        { id: 'results', label: 'Results' },
        { id: 'hostel', label: 'Hostel' },
        { id: 'fac', label: 'Facilities' },
        { id: 'photos', label: 'Gallery' },
        { id: 'reviews', label: 'Reviews' },
        { id: 'faq', label: 'FAQs and contact' }
      ];
    }
    const t = [
      { id: 'overview', label: 'Overview' },
      { id: 'courses', label: 'Courses' },
      { id: 'adm', label: 'Admissions' },
      { id: 'fees', label: 'Fee structure' },
      { id: 'place', label: 'Placements' },
      { id: 'fac', label: 'Facilities' },
      { id: 'photos', label: 'Photos and videos' },
      { id: 'reviews', label: 'Reviews' },
      { id: 'faculty', label: 'Faculty' },
      { id: 'rank', label: 'Rankings' },
      { id: 'faq', label: 'FAQs and contact' }
    ];
    return t;
  }, [isBoarding]);

  // Quick stats
  const quick = isBoarding
    ? [
        ['Established', institution.establishedYear],
        ['Classes', institution.classesOffered || 'Class 1 to 12'],
        ['Fee / year', `Rs ${(institution.feeRange.min / 100000).toFixed(1)} to ${(institution.feeRange.max / 100000).toFixed(1)} L`],
        ['Rating', `${institution.rating.toFixed(1)}★`]
      ]
    : [
        ['Established', institution.establishedYear],
        ['Ownership', institution.ownership],
        ['Avg package', `${institution.averagePackage || 8.5} LPA`],
        ['Rating', `${institution.rating.toFixed(1)}★`]
      ];

  // Similar institutions
  const similarInstitutions = useMemo(() => {
    return INSTITUTIONS.filter(
      x => x.category === institution.category && x.id !== institution.id
    ).slice(0, 3);
  }, [institution]);

  // Lead Submission
  const handleEnquirySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setEnquiryError('');

    if (!name.trim()) {
      setEnquiryError('Please enter your full name.');
      return;
    }
    if (!/^\d{10}$/.test(phone.trim())) {
      setEnquiryError('Please enter a valid 10-digit mobile number.');
      return;
    }

    setIsSubmitting(true);
    try {
      const selectedCourse = institution.courses[selectedCourseIdx];
      const payload = {
        name: name.trim(),
        phone: phone.trim(),
        email: `${name.toLowerCase().replace(/[^a-z0-9]/g, '') || 'applicant'}@admissions-lead.in`,
        category: institution.category,
        state: institution.state,
        session: '2027–28',
        consent: true,
        institution_name: institution.name,
        course_name: selectedCourse ? selectedCourse.name : undefined,
        level: selectedCourse ? selectedCourse.level : undefined
      };

      const res = await fetch('/api/leads', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      if (res.ok) {
        setEnquirySuccess(true);
        setName('');
        setPhone('');
      } else {
        setEnquiryError('Could not submit enquiry right now. Please try again.');
      }
    } catch (err) {
      setEnquiryError('Network error. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const backLink = isBoarding
    ? '/boarding-schools'
    : isManagement
    ? '/management-colleges'
    : '/engineering-colleges';

  const categoryTitle = isBoarding
    ? 'Boarding Schools'
    : isManagement
    ? 'Management Colleges'
    : 'Engineering Colleges';

  return (
    <div className={`c-${isBoarding ? 'board' : isManagement ? 'mgmt' : 'eng'} prof`} style={{ minHeight: '100vh', background: 'var(--bg)' }}>
      {/* 1. CAMPUS COVER SVG */}
      <div className="pbg" aria-hidden="true">
        <svg viewBox="0 0 1600 600" preserveAspectRatio="xMidYMax slice">
          <defs>
            <linearGradient id={`cov-${institution.id}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor={P[0]} />
              <stop offset="0.6" stopColor={P[1]} />
              <stop offset="1" stopColor={P[2]} />
            </linearGradient>
          </defs>
          <rect width="1600" height="600" fill={`url(#cov-${institution.id})`} />
          <circle cx="1260" cy="120" r="48" fill="#f4ede0" opacity=".92" />
          <path d="M0 470C300 420 600 480 900 445S1400 430 1600 465V600H0Z" fill="#0b2347" />
          <rect x="330" y="380" width="230" height="120" fill="#f4ede0" />
          <rect x="1040" y="380" width="230" height="120" fill="#f4ede0" />
          <rect x="560" y="330" width="480" height="170" fill="#f4ede0" />
          <polygon points="540,330 800,258 1060,330" fill="#e3d9c6" />
          <path d="M722 258A78 78 0 0 1 878 258Z" fill="#35d0c0" />
          <rect x="792" y="166" width="16" height="22" fill="#f4ede0" />
          <polygon points="790,166 800,126 810,166" fill="#ffc531" />
          <rect x="762" y="410" width="76" height="90" rx="38" fill={P[1]} />
          <rect y="500" width="1600" height="100" fill="#0b2347" />
        </svg>
      </div>

      {/* 2. GLASS PROFILE CARD HEADER */}
      <div className="phead">
        <div className="wrap" style={{ padding: 0, maxWidth: '100%', width: '100%' }}>
          <div className="gcard">
            <div className="logo2">{initials}</div>
            <div className="pt">
              <div className="crumb" style={{ padding: 0, display: 'flex', alignItems: 'center', gap: '12px' }}>
                <button
                  type="button"
                  onClick={() => {
                    if (typeof window !== 'undefined' && window.history.length > 1) {
                      window.history.back();
                    } else {
                      window.location.href = backLink;
                    }
                  }}
                  className="btn-back"
                  aria-label="Back to previous page"
                >
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M19 12H5M12 19l-7-7 7-7"/>
                  </svg>
                  <span>Back to {categoryTitle}</span>
                </button>
              </div>
              <h1 style={{ marginTop: '8px' }}>{institution.name}</h1>
              <div className="loc">{institution.city}, {institution.state}</div>

              {/* Accreditations / Tags */}
              <div className="ptags" style={{ marginTop: '10px' }}>
                {isBoarding ? (
                  <>
                    {(institution.board || ['CBSE']).map(b => (
                      <span key={b}>{b}</span>
                    ))}
                    {institution.gender && <span>{institution.gender}</span>}
                  </>
                ) : (
                  <>
                    {institution.naacGrade && <span>NAAC {institution.naacGrade}</span>}
                    {institution.nirfRank && <span className="o">NIRF #{institution.nirfRank}</span>}
                    {institution.aicteApproved && isEngineering && <span>AICTE</span>}
                    {institution.nbaAccredited && <span>NBA</span>}
                  </>
                )}
                {institution.verified && <span className="v">✓ Verified</span>}
              </div>

              {/* Quick stats row */}
              <div className="quick" style={{ marginTop: '16px' }}>
                {quick.map(([k, v]) => (
                  <span key={k}>
                    <small>{k}</small>
                    <b>{v}</b>
                  </span>
                ))}
              </div>
            </div>

            {/* Header Actions */}
            <div className="pact">
              <button
                type="button"
                className="btn p"
                onClick={() => {
                  const el = document.getElementById('enq');
                  if (el) el.scrollIntoView({ behavior: 'smooth' });
                }}
              >
                Apply
              </button>
              <button
                type="button"
                className={`btn ${comparing ? 'on' : ''}`}
                onClick={() => toggleCompare(institution.id)}
              >
                {comparing ? '✓ Added' : 'Compare'}
              </button>
              <button
                type="button"
                className={`btn ${saved ? 'on' : ''}`}
                onClick={() => setSaved(!saved)}
              >
                {saved ? '♥ Saved' : '♡ Save'}
              </button>
              <button
                type="button"
                className="btn"
                onClick={() => alert(`Brochure for ${institution.name} will be downloaded.`)}
              >
                Download brochure
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* 3. STICKY TAB NAVIGATION */}
      <div className="tabs">
        <div className="wrap" role="tablist">
          {tabs.map(t => (
            <button
              key={t.id}
              role="tab"
              aria-selected={activeTab === t.id}
              onClick={() => setActiveTab(t.id)}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* 4. MAIN BODY: PANE CONTENT + STICKY ENQUIRY ASIDE */}
      <div className="wrap">
        <div className="pl">
          <div id="pane">
            {/* OVERVIEW PANE */}
            {activeTab === 'overview' && (
              <div className="pane">
                <h2>About {institution.name}</h2>
                <p style={{ marginTop: '8px' }}>
                  {institution.about || `${institution.name} in ${institution.city}, ${institution.state} was established in ${institution.establishedYear}. It is renowned for its high academic standards, premier faculty, and state-of-the-art campus infrastructure.`}
                </p>

                <div className="grid2" style={{ marginTop: '16px' }}>
                  <div className="kv"><span>Established</span><b>{institution.establishedYear}</b></div>
                  <div className="kv"><span>Ownership</span><b>{institution.ownership}</b></div>
                  <div className="kv"><span>Campus size</span><b>{institution.campusSize || '45 Acres'}</b></div>
                  <div className="kv"><span>Hostel</span><b>{institution.hostelAvailable ? 'Available' : 'No'}</b></div>
                  <div className="kv"><span>Fee / year</span><b>Rs {(institution.feeRange.min / 100000).toFixed(1)} to {(institution.feeRange.max / 100000).toFixed(1)} L</b></div>
                </div>

                <div style={{ marginTop: '24px' }}>
                  <h3>Highlights</h3>
                  <ul className="tick" style={{ marginTop: '10px' }}>
                    {(institution.highlights && institution.highlights.length ? institution.highlights : [
                      'Industry linked curriculum and dedicated placement training',
                      'Active placement cell with high conversion rate',
                      'Modern laboratories, digital central library, and maker spaces',
                      'Research and innovation incubation support'
                    ]).map((x, i) => (
                      <li key={i}>{x}</li>
                    ))}
                  </ul>
                </div>

                <div style={{ marginTop: '24px' }}>
                  <h3>How to apply</h3>
                  <ol className="steps" style={{ marginTop: '8px' }}>
                    <li>Send an enquiry for your chosen course from this page.</li>
                    <li>Submit the application documents and verification proofs.</li>
                    <li>{isBoarding ? 'Attend the student & parent interaction round.' : 'Appear for the accepted exam or counselling round.'}</li>
                    <li>Pay the admission tuition fee and confirm your enrolment.</li>
                  </ol>
                </div>
              </div>
            )}

            {/* COURSES PANE */}
            {activeTab === 'courses' && (
              <div className="pane">
                <h2>Courses</h2>

                {/* Level selector buttons */}
                {levelsAvailable.length > 1 && (
                  <div className="lv" role="group" aria-label="Course level" style={{ margin: '14px 0' }}>
                    {levelsAvailable.map(lvl => (
                      <button
                        key={lvl.lvl}
                        type="button"
                        aria-pressed={(levelFilter || levelsAvailable[0].lvl) === lvl.lvl}
                        onClick={() => setLevelFilter(lvl.lvl)}
                      >
                        {lvl.label} ({lvl.n})
                      </button>
                    ))}
                  </div>
                )}

                {/* Filter and search row */}
                <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', marginBottom: '16px' }}>
                  <input
                    type="search"
                    placeholder="Search courses"
                    value={courseSearch}
                    onChange={e => setCourseSearch(e.target.value)}
                    style={{ maxWidth: '260px' }}
                  />
                  <select
                    value={branchFilter}
                    onChange={e => setBranchFilter(e.target.value)}
                    style={{ maxWidth: '200px' }}
                  >
                    <option value="">All branches</option>
                    {Array.from(new Set(institution.courses.map(c => c.branch).filter(Boolean))).map(br => (
                      <option key={br} value={br}>{br}</option>
                    ))}
                  </select>
                </div>

                {/* Course List */}
                <div>
                  {institution.courses
                    .filter(c => {
                      const curLvl = levelFilter || (levelsAvailable[0] ? levelsAvailable[0].lvl : 'undergraduate');
                      if (c.level !== curLvl) return false;
                      if (branchFilter && c.branch !== branchFilter) return false;
                      if (courseSearch && !`${c.name} ${c.branch || ''}`.toLowerCase().includes(courseSearch.toLowerCase())) return false;
                      return true;
                    })
                    .map((course, i) => {
                      const key = `c-${course.id || i}`;
                      const isOpen = expandedCourseRow === key;
                      const isDoc = course.level === 'doctoral';

                      return (
                        <div key={key} className="crow">
                          <button
                            type="button"
                            onClick={() => setExpandedCourseRow(isOpen ? null : key)}
                            aria-expanded={isOpen}
                          >
                            <span>
                              <b>{course.name}{course.branch && course.branch !== 'General' ? ` ${course.branch}` : ''}</b>
                              <small>{course.level}</small>
                            </span>
                            <span>
                              <small>Duration</small>
                              {course.duration}
                            </span>
                            <span>
                              <small>{isDoc ? 'Mode' : 'Seats'}</small>
                              {isDoc ? course.mode || 'Full-time' : course.seats}
                            </span>
                            <span>
                              <small>Fee</small>
                              Rs {(course.annualFee / 100000).toFixed(1)} L/yr
                            </span>
                            <span
                              className="btn p"
                              role="button"
                              tabIndex={0}
                              onClick={e => {
                                e.stopPropagation();
                                setSelectedCourseIdx(i);
                                const el = document.getElementById('enq');
                                if (el) el.scrollIntoView({ behavior: 'smooth' });
                              }}
                            >
                              Enquire
                            </span>
                          </button>

                          {isOpen && (
                            <div className="det">
                              {isDoc ? (
                                <div className="grid2">
                                  <div className="kv"><span>Research areas</span><b>{(course.research_areas || []).join(', ') || 'Advanced Computing, Systems'}</b></div>
                                  <div className="kv"><span>Fellowship or stipend</span><b>{course.fellowship_or_stipend || 'Rs 37,000 / month'}</b></div>
                                  <div className="kv"><span>Supervisor</span><b>Required</b></div>
                                  <div className="kv"><span>Eligibility</span><b>Master degree with minimum 60%</b></div>
                                  <div className="kv"><span>Exam accepted</span><b>{(course.examAccepted || ['GATE', 'UGC NET']).join(' / ')}</b></div>
                                </div>
                              ) : (
                                <>
                                  <div className="grid2">
                                    <div className="kv"><span>Eligibility</span><b>{course.eligibility || 'Class 12, minimum 50%'}</b></div>
                                    <div className="kv"><span>Exam accepted</span><b>{(course.examAccepted || ['JEE Main']).join(', ')}</b></div>
                                  </div>
                                  <div className="tw" style={{ marginTop: '14px' }}>
                                    <table>
                                      <thead>
                                        <tr>
                                          <th>Year</th>
                                          <th>General</th>
                                          <th>OBC</th>
                                          <th>SC</th>
                                          <th>ST</th>
                                          <th>EWS</th>
                                        </tr>
                                      </thead>
                                      <tbody>
                                        {[
                                          { year: 2026, gen: 4200, obc: 7980, sc: 21840, st: 39480, ews: 6300 },
                                          { year: 2025, gen: 4452, obc: 8458, sc: 23150, st: 41848, ews: 6678 },
                                          { year: 2024, gen: 4719, obc: 8966, sc: 24540, st: 44358, ews: 7078 }
                                        ].map(row => (
                                          <tr key={row.year}>
                                            <td>{row.year}</td>
                                            <td>{row.gen}</td>
                                            <td>{row.obc}</td>
                                            <td>{row.sc}</td>
                                            <td>{row.st}</td>
                                            <td>{row.ews}</td>
                                          </tr>
                                        ))}
                                      </tbody>
                                    </table>
                                  </div>
                                  <p className="note" style={{ marginTop: '8px' }}>Sample cutoff figures. Official rounds vary by counselling allocation.</p>
                                </>
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })}
                </div>
              </div>
            )}

            {/* ADMISSIONS PANE */}
            {activeTab === 'adm' && (
              <div className="pane">
                <h2>Admissions</h2>
                <ol className="steps">
                  <li>Register on the college admissions portal</li>
                  <li>Appear for accepted examination or merit verification</li>
                  <li>Counselling and seat allotment rounds</li>
                  <li>Document verification and initial semester fee payment</li>
                </ol>

                <div className="grid2" style={{ marginTop: '20px' }}>
                  <div className="kv"><span>Total seats</span><b>{institution.courses.reduce((a, c) => a + c.seats, 0)}</b></div>
                  <div className="kv"><span>Accepted exams</span><b>{Array.from(new Set(institution.courses.flatMap(c => c.examAccepted || []))).join(', ') || 'JEE Main, State CET'}</b></div>
                </div>

                <div style={{ marginTop: '24px' }}>
                  <h3>Important dates</h3>
                  <div className="tw">
                    <table>
                      <tbody>
                        <tr><td>Applications open</td><td>1 December 2026</td></tr>
                        <tr><td>Last date to apply</td><td>30 April 2027</td></tr>
                        <tr><td>Classes begin</td><td>August 2027</td></tr>
                      </tbody>
                    </table>
                  </div>
                  <p className="note">Session 2027–28 academic schedule.</p>
                </div>
              </div>
            )}

            {/* FEE STRUCTURE PANE */}
            {activeTab === 'fees' && (
              <div className="pane">
                <h2>{isBoarding ? 'Class-wise fees' : 'Fee structure'}</h2>
                <div className="tw">
                  <table>
                    <thead>
                      <tr>
                        <th>{isBoarding ? 'Class' : 'Course'}</th>
                        <th>Annual fee</th>
                      </tr>
                    </thead>
                    <tbody>
                      {isBoarding ? (
                        <>
                          <tr><td>Primary (Class 1 to 5)</td><td>Rs {(institution.feeRange.min / 100000).toFixed(1)} lakh</td></tr>
                          <tr><td>Middle (Class 6 to 8)</td><td>Rs {(((institution.feeRange.min + institution.feeRange.max) / 2) / 100000).toFixed(1)} lakh</td></tr>
                          <tr><td>Senior (Class 9 to 12)</td><td>Rs {(institution.feeRange.max / 100000).toFixed(1)} lakh</td></tr>
                        </>
                      ) : (
                        institution.courses.map((x, i) => (
                          <tr key={i}>
                            <td>{x.name} {x.branch && x.branch !== 'General' ? x.branch : ''} <small className="note">({x.level})</small></td>
                            <td>{x.level === 'doctoral' ? `Rs ${(x.annualFee / 100000).toFixed(1)} lakh + stipend` : `Rs ${(x.annualFee / 100000).toFixed(1)} lakh`}</td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>

                <div className="grid2" style={{ marginTop: '16px' }}>
                  <div className="kv"><span>Hostel and mess</span><b>Rs {((institution.hostelFeePerYear || 120000) / 100000).toFixed(1)} lakh / year</b></div>
                  <div className="kv"><span>Other security deposit</span><b>Rs 0.15 lakh (refundable)</b></div>
                </div>
                <p style={{ marginTop: '12px' }}>Merit and need based scholarships are available for eligible candidates.</p>
              </div>
            )}

            {/* PLACEMENTS PANE */}
            {activeTab === 'place' && !isBoarding && (
              <div className="pane">
                <h2>Placements & Career Outcomes</h2>
                <div className="grid2">
                  <div className="kv"><span>Average package</span><b>{institution.averagePackage || 8.5} LPA</b></div>
                  <div className="kv"><span>Highest package</span><b>{institution.highestPackage || 24.0} LPA</b></div>
                  <div className="kv"><span>Placement rate</span><b>{institution.placementPercentage || 88}%</b></div>
                  <div className="kv"><span>Recruiters visited</span><b>150+ Companies</b></div>
                </div>

                <div style={{ marginTop: '24px' }}>
                  <h3>Top Recruiters</h3>
                  <div className="bdg" style={{ marginTop: '10px' }}>
                    {(institution.topRecruiters && institution.topRecruiters.length ? institution.topRecruiters : ['Google', 'Microsoft', 'Amazon', 'Deloitte', 'TCS', 'Infosys', 'Cisco']).map(rec => (
                      <span key={rec} className="b">{rec}</span>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* FACILITIES PANE */}
            {activeTab === 'fac' && (
              <div className="pane">
                <h2>Campus Facilities</h2>
                <div className="grid2" style={{ marginTop: '14px' }}>
                  {(institution.facilities || ['Computer labs', 'Central library', 'Hostel', 'Sports complex', 'Wi-Fi campus', 'Incubation centre']).map(fac => (
                    <div key={fac} className="kv">
                      <span>Facility</span>
                      <b>{fac}</b>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* GALLERY PANE */}
            {activeTab === 'photos' && (
              <div className="pane">
                <h2>Campus Gallery</h2>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', gap: '16px', marginTop: '16px' }}>
                  {(institution.gallery || [institution.coverImage]).map((img, i) => (
                    <div
                      key={i}
                      style={{ cursor: 'pointer', borderRadius: '10px', overflow: 'hidden', aspectRatio: '16/10' }}
                      onClick={() => setFullScreenImage(img)}
                    >
                      <img src={img} alt={`Campus photo ${i + 1}`} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* REVIEWS PANE */}
            {activeTab === 'reviews' && (
              <div className="pane">
                <h2>Student & Parent Reviews</h2>
                <div className="grid2" style={{ margin: '14px 0 20px' }}>
                  <div className="kv"><span>Overall Rating</span><b>{institution.rating.toFixed(1)} / 5.0</b></div>
                  <div className="kv"><span>Verified Reviews</span><b>{institution.reviewCount} Ratings</b></div>
                </div>

                <div>
                  <div className="rev" style={{ padding: '16px', background: 'var(--card)', borderRadius: '10px', border: '1px solid var(--line)' }}>
                    <b>Alumni Verified Review · Class of 2025</b>
                    <p style={{ marginTop: '8px', color: 'var(--ink)' }}>
                      "The campus environment, professors' guidance, and practical workshops provided strong foundation for career placements. Excellent infrastructure and peer group."
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* FACULTY PANE */}
            {activeTab === 'faculty' && !isBoarding && (
              <div className="pane">
                <h2>Distinguished Faculty</h2>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: '16px', marginTop: '16px' }}>
                  <div style={{ padding: '16px', background: 'var(--card)', borderRadius: '10px', border: '1px solid var(--line)' }}>
                    <b>Dr. Senior Professor</b>
                    <div style={{ fontSize: '.85rem', color: 'var(--teal)', marginTop: '4px' }}>Head of Department & Research Dean</div>
                    <div style={{ fontSize: '.8rem', color: 'var(--mut)', marginTop: '4px' }}>Ph.D., 20+ years of teaching and industrial consultancy experience.</div>
                  </div>
                </div>
              </div>
            )}

            {/* RANKINGS PANE */}
            {activeTab === 'rank' && !isBoarding && (
              <div className="pane">
                <h2>Approvals & Rankings</h2>
                <div className="grid2" style={{ marginTop: '16px' }}>
                  <div className="kv"><span>NAAC Grade</span><b>{institution.naacGrade || 'A'}</b></div>
                  {institution.nirfRank && <div className="kv"><span>NIRF Rank</span><b>#{institution.nirfRank}</b></div>}
                  <div className="kv"><span>AICTE Approved</span><b>{institution.aicteApproved ? 'Yes' : 'No'}</b></div>
                  <div className="kv"><span>NBA Accredited</span><b>{institution.nbaAccredited ? 'Yes' : 'No'}</b></div>
                </div>
              </div>
            )}

            {/* FAQS & CONTACT PANE */}
            {activeTab === 'faq' && (
              <div className="pane">
                <h2>FAQs and contact</h2>
                <div style={{ marginTop: '14px' }}>
                  <details style={{ padding: '12px 0', borderBottom: '1px solid var(--line)' }}>
                    <summary style={{ cursor: 'pointer', fontWeight: 600 }}>How do I apply?</summary>
                    <p style={{ paddingTop: '8px', color: 'var(--mut)' }}>Send an enquiry from the right panel and the admissions counseling desk will guide you through the process.</p>
                  </details>
                  <details style={{ padding: '12px 0', borderBottom: '1px solid var(--line)' }}>
                    <summary style={{ cursor: 'pointer', fontWeight: 600 }}>Is hostel accommodation available?</summary>
                    <p style={{ paddingTop: '8px', color: 'var(--mut)' }}>{institution.hostelAvailable ? 'Yes, separate boys and girls hostels are located directly on campus with 24/7 security.' : 'Hostel is not available on campus; verified PGs exist nearby.'}</p>
                  </details>
                  <details style={{ padding: '12px 0', borderBottom: '1px solid var(--line)' }}>
                    <summary style={{ cursor: 'pointer', fontWeight: 600 }}>Are merit scholarships offered?</summary>
                    <p style={{ paddingTop: '8px', color: 'var(--mut)' }}>Yes, institutional and government scholarships are granted based on entrance exam ranks and merit criteria.</p>
                  </details>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '12px', marginTop: '24px' }}>
                  <div className="kv"><span style={{ color: 'var(--mut)', fontSize: '.78rem' }}>Address</span><b style={{ fontSize: '.88rem', color: 'var(--ink)' }}>{institution.city}, {institution.state}</b></div>
                  <div className="kv"><span style={{ color: 'var(--mut)', fontSize: '.78rem' }}>Phone</span><b style={{ fontSize: '.88rem', color: 'var(--ink)' }}>{institution.phone}</b></div>
                  <div className="kv"><span style={{ color: 'var(--mut)', fontSize: '.78rem' }}>Email</span><b style={{ fontSize: '.85rem', color: 'var(--ink)', wordBreak: 'break-all' }}>{institution.email}</b></div>
                  <div className="kv"><span style={{ color: 'var(--mut)', fontSize: '.78rem' }}>Website</span><b style={{ fontSize: '.85rem', color: 'var(--ink)', wordBreak: 'break-all' }}>www.{institution.slug}.edu</b></div>
                </div>

                {/* Campus Map Embed Card */}
                <div style={{ marginTop: '20px', borderRadius: '14px', overflow: 'hidden', border: '1px solid var(--line)', background: 'var(--card)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 16px', background: 'rgba(255,255,255,.04)', borderBottom: '1px solid var(--line)' }}>
                    <span style={{ fontSize: '.88rem', fontWeight: 600, color: 'var(--ink)' }}>📍 Campus Location Map</span>
                    <a
                      href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(institution.name + ', ' + institution.city + ', ' + institution.state)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      style={{ fontSize: '.8rem', color: 'var(--teal)', fontWeight: 600, textDecoration: 'none' }}
                    >
                      Open in Google Maps ↗
                    </a>
                  </div>
                  <iframe
                    title={`Map of ${institution.name}`}
                    src={`https://maps.google.com/maps?q=${encodeURIComponent(institution.name + ' ' + institution.city + ' ' + institution.state)}&t=&z=13&ie=UTF8&iwloc=&output=embed`}
                    loading="lazy"
                    referrerPolicy="no-referrer-when-downgrade"
                    style={{ width: '100%', height: '260px', border: 0, display: 'block' }}
                  />
                </div>
              </div>
            )}
          </div>

          {/* RIGHT ASIDE: STICKY ENQUIRY FORM */}
          <aside className="enq" id="enq">
            <h3>Enquire now</h3>
            <form id="eform" onSubmit={handleEnquirySubmit}>
              <label>
                Your name
                <input
                  type="text"
                  id="en"
                  autoComplete="name"
                  placeholder="Student or parent name"
                  value={name}
                  onChange={e => setName(e.target.value)}
                  required
                />
              </label>

              <label style={{ marginTop: '12px' }}>
                Phone
                <input
                  type="tel"
                  id="ep"
                  autoComplete="tel"
                  placeholder="10-digit mobile number"
                  value={phone}
                  onChange={e => setPhone(e.target.value)}
                  required
                />
              </label>

              {!isBoarding && institution.courses.length > 0 && (
                <label style={{ marginTop: '12px' }}>
                  Course
                  <select
                    id="ec"
                    value={selectedCourseIdx}
                    onChange={e => setSelectedCourseIdx(Number(e.target.value))}
                  >
                    {institution.courses.map((x, i) => (
                      <option key={i} value={i}>
                        {x.level}: {x.name} {x.branch && x.branch !== 'General' ? x.branch : ''}
                      </option>
                    ))}
                  </select>
                </label>
              )}

              {enquiryError && (
                <div style={{ color: '#ff6b6b', fontSize: '.82rem', marginTop: '8px' }}>
                  {enquiryError}
                </div>
              )}

              {enquirySuccess ? (
                <div style={{ color: 'var(--teal)', fontSize: '.88rem', marginTop: '12px', fontWeight: 600 }}>
                  ✓ Enquiry sent successfully! The admissions department will contact you shortly.
                </div>
              ) : (
                <button
                  className="btn p"
                  style={{ width: '100%', marginTop: '16px' }}
                  type="submit"
                  disabled={isSubmitting}
                >
                  {isSubmitting ? 'Sending...' : 'Send enquiry'}
                </button>
              )}
            </form>
            <p className="note" style={{ marginTop: '10px' }}>
              The college, selected course, and academic session are securely attached to your lead.
            </p>
          </aside>
        </div>

        {/* 5. SIMILAR COLLEGES ROW */}
        <div className="simil" style={{ marginTop: '60px' }}>
          <h2>Similar {isBoarding ? 'schools' : 'colleges'}</h2>
          <div className="gridc">
            {similarInstitutions.map(x => (
              <Link
                key={x.id}
                href={`/institution/${x.slug}`}
                className="mini"
              >
                <b style={{ color: 'var(--ink)' }}>{x.name}</b>
                <span className="loc">{x.city}, {x.state}</span>
                <span>★ {x.rating.toFixed(1)} ({x.reviewCount})</span>
              </Link>
            ))}
          </div>
        </div>
      </div>

      {/* 6. MOBILE BOTTOM ENQUIRE BAR */}
      <div className="mbar">
        <button
          type="button"
          className="btn p"
          onClick={() => {
            const el = document.getElementById('enq');
            if (el) el.scrollIntoView({ behavior: 'smooth' });
          }}
        >
          Enquire
        </button>
      </div>

      {/* Fullscreen image modal */}
      {fullScreenImage && (
        <div
          className="lb"
          onClick={() => setFullScreenImage(null)}
          style={{ display: 'grid' }}
        >
          <div id="lbt" onClick={e => e.stopPropagation()}>
            <img src={fullScreenImage} alt="Fullscreen preview" style={{ maxHeight: '80vh', maxWidth: '90vw', borderRadius: '12px' }} />
            <button
              id="lbx"
              type="button"
              aria-label="Close"
              onClick={() => setFullScreenImage(null)}
            >
              &times;
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
