'use client';

import React, { useEffect, useState } from 'react';
import { api } from '@/lib/api';

const STANDARD_CLASSES = [
  'Nursery', 'LKG', 'UKG',
  'Class 1', 'Class 2', 'Class 3', 'Class 4', 'Class 5',
  'Class 6', 'Class 7', 'Class 8', 'Class 9', 'Class 10',
  'Class 11', 'Class 12',
];
const ALL_BOARDS = ['CBSE', 'ICSE', 'IB', 'IGCSE', 'Cambridge', 'State Board'];
const ALL_MEDIUMS = ['English', 'Hindi', 'Bilingual (English & Hindi)', 'Regional'];
const COMMON_LANGUAGES = ['English', 'Hindi', 'Sanskrit', 'French', 'German', 'Spanish', 'Urdu', 'Punjabi'];

const FACILITY_CATALOG: Record<string, string[]> = {
  Academics: ['Smart Classrooms', 'Science Labs', 'Physics Lab', 'Chemistry Lab', 'Biology Lab', 'Computer Lab', 'Library', 'Language Lab', 'Robotics Lab', 'Auditorium'],
  Sports: ['Cricket Ground', 'Football Field', 'Basketball Court', 'Swimming Pool', 'Obstacle Course / NCC Ground', 'Indoor Badminton Court', 'Lawn Tennis Court', 'Horse Riding', 'Gymnasium', 'Athletics Track'],
  Residential: ['AC Hostels', 'Non-AC Hostels', 'Hygienic Mess / Dining Hall', '24x7 Power Backup', 'RO Drinking Water', '24x7 Security & CCTV', 'Medical Infirmary & Doctor', 'Laundry Service', 'Pastoral Care & Warden'],
  CoCurricular: ['Music & Dance Studios', 'Art & Craft Room', 'Martial Arts', 'Wi-Fi Campus', 'GPS Enabled Buses', 'Debate & Drama Society'],
};

const DEFAULT_STEPS = [
  'Online Registration & Application Submission',
  'Written Entrance Aptitude & Academic Assessment',
  'Physical Fitness Test & Candidate Interaction',
  'Document Verification & Admission Fee Payment',
];
const DEFAULT_DOCS_REQ = [
  'Birth Certificate',
  'Transfer Certificate (TC)',
  'Previous Academic Report / Marks Sheet',
  'Passport Size Photographs (Student & Parents)',
  'Aadhaar Card (Student & Parents)',
  'Medical Fitness & Immunization Record',
];
const DEFAULT_DOCS_OPT = [
  'Caste / Category Certificate (if applicable)',
  'Sports / NCC / Extracurricular Achievement Certificates',
  'Income Certificate for Fee Concession / Scholarship',
];

const DRAFT_KEY = 'aq_admin_boarding_wizard_draft_v1';

export const BoardingSchoolWizard: React.FC<{
  initialData?: any;
  onSaved: (msg: string, createdSlug?: string, createdKind?: string) => Promise<void>;
  onCancel?: () => void;
}> = ({ initialData, onSaved, onCancel }) => {
  const isEdit = Boolean(initialData?.id);
  const [step, setStep] = useState(1);
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState('');
  const [draftNote, setDraftNote] = useState('');

  // Step 1: Classification
  const [boardingType, setBoardingType] = useState(initialData?.boarding_type || 'Full Boarding');
  const [genderType, setGenderType] = useState(initialData?.gender_type || 'Co-ed');
  const [name, setName] = useState(initialData?.name || '');
  const [slug, setSlug] = useState(initialData?.slug || '');
  const [branchName, setBranchName] = useState(initialData?.branch_name || '');
  const [isMainCampus, setIsMainCampus] = useState(initialData?.is_main_campus ?? true);
  const [founded, setFounded] = useState(initialData?.established_year ? String(initialData.established_year) : '');
  const [affiliationNo, setAffiliationNo] = useState(initialData?.affiliation_no || '');
  const [ownership, setOwnership] = useState(initialData?.ownership || 'Private');
  const [boards, setBoards] = useState<string[]>(initialData?.boards?.length ? initialData.boards : ['CBSE']);
  const [medium, setMedium] = useState(initialData?.medium_of_instruction || 'English');
  const [languages, setLanguages] = useState<string[]>(initialData?.languages?.length ? initialData.languages : ['English', 'Hindi']);

  // Step 2: Location & Contact (Phone/Email stored admin-only)
  const [address, setAddress] = useState(initialData?.address || '');
  const [locality, setLocality] = useState(initialData?.locality || '');
  const [city, setCity] = useState(initialData?.city || '');
  const [state, setState] = useState(initialData?.state || '');
  const [pincode, setPincode] = useState(initialData?.pincode || '');
  const [lat, setLat] = useState(initialData?.latitude ? String(initialData.latitude) : '');
  const [lng, setLng] = useState(initialData?.longitude ? String(initialData.longitude) : '');
  const [phone, setPhone] = useState(initialData?.phone || '');
  const [email, setEmail] = useState(initialData?.email || '');
  const [website, setWebsite] = useState(initialData?.website || '');
  const [socialLinks, setSocialLinks] = useState<{ platform: string; url: string }[]>(
    initialData?.social_links?.length
      ? initialData.social_links.map((s: any) => ({ platform: s.platform, url: s.url }))
      : []
  );
  const [newSocial, setNewSocial] = useState({ platform: 'instagram', url: '' });

  // Step 3: Academics & Campus Metrics
  const [selectedClasses, setSelectedClasses] = useState<string[]>(
    initialData?.grades_offered
      ? String(initialData.grades_offered).split(',').map((s: string) => s.trim()).filter(Boolean)
      : ['Class 4', 'Class 5', 'Class 6', 'Class 7', 'Class 8', 'Class 9', 'Class 10', 'Class 11', 'Class 12']
  );
  const [academicSession, setAcademicSession] = useState(initialData?.academic_session || '2027-28');
  const [schoolTiming, setSchoolTiming] = useState(initialData?.school_timing || 'Residential Schedule (24×7 Pastoral Care)');
  const [studentCount, setStudentCount] = useState(initialData?.student_count ? String(initialData.student_count) : '');
  const [teacherCount, setTeacherCount] = useState(initialData?.teacher_count ? String(initialData.teacher_count) : '');
  const [ratio, setRatio] = useState(initialData?.student_teacher_ratio || '12:1');
  const [campusAcres, setCampusAcres] = useState(initialData?.campus_area_acres ? String(initialData.campus_area_acres) : '');
  const [description, setDescription] = useState(initialData?.description || '');
  const [about, setAbout] = useState(initialData?.about || '');
  const [highlights, setHighlights] = useState<string[]>(initialData?.highlights || []);
  const [newHighlight, setNewHighlight] = useState('');
  const [awards, setAwards] = useState<string[]>(initialData?.awards || []);
  const [newAward, setNewAward] = useState('');

  // Step 4: Fees & Class-wise Fee Structure
  const [feeMin, setFeeMin] = useState(initialData?.annual_fee_min_inr ? String(initialData.annual_fee_min_inr) : '');
  const [feeMax, setFeeMax] = useState(initialData?.annual_fee_max_inr ? String(initialData.annual_fee_max_inr) : '');
  const [applicationFee, setApplicationFee] = useState(initialData?.application_fee ? String(initialData.application_fee) : '');
  const [feesNote, setFeesNote] = useState(
    initialData?.fees_note ||
      'Fees shown are approximate for {session}. Includes tuition, hostel accommodation, and mess charges.'
  );
  const [classFees, setClassFees] = useState<any[]>(
    initialData?.fees?.length
      ? initialData.fees.map((f: any) => ({
          grade_group: f.grade_group || 'All',
          session: f.session || '2027-28',
          boarding_type: f.boarding_type || 'Full Boarding',
          annual_fee_inr: f.annual_fee_inr || f.amount_min_inr || '',
          monthly_fee_inr: f.monthly_fee_inr || '',
          one_time_fee_inr: f.one_time_fee_inr || '',
          apply_by: f.apply_by || '',
          min_age: f.min_age || '',
          is_open: f.is_open ?? true,
        }))
      : []
  );
  const [feeDraft, setFeeDraft] = useState({
    grade_group: 'Class 6 to 8',
    session: '2027-28',
    boarding_type: 'Full Boarding',
    annual_fee_inr: '',
    monthly_fee_inr: '',
    one_time_fee_inr: '',
    apply_by: '',
    min_age: '',
    is_open: true,
  });

  // Step 5: Categorized Facilities
  const [facilities, setFacilities] = useState<{ category: string; facility: string }[]>(
    initialData?.facilities?.length
      ? initialData.facilities.map((f: any) => ({ category: f.category || 'general', facility: f.facility }))
      : []
  );
  const [customFacility, setCustomFacility] = useState('');

  // Step 6: Media, Gallery & Videos
  const [logoUrl, setLogoUrl] = useState(initialData?.logo_url || '');
  const [coverUrl, setCoverUrl] = useState(initialData?.cover_image_url || '');
  const [images, setImages] = useState<{ kind: string; url: string }[]>(
    initialData?.images?.length ? initialData.images.map((im: any) => ({ kind: im.kind || 'gallery', url: im.url || im.image })) : []
  );
  const [newImg, setNewImg] = useState({ kind: 'Campus Overview', url: '' });
  const [videos, setVideos] = useState<{ title: string; youtubeId: string }[]>(initialData?.videos || []);
  const [newVid, setNewVid] = useState({ title: '', youtubeId: '' });

  // Step 7: Admissions, Urgent Dates & Documents
  const [admissionsOpen, setAdmissionsOpen] = useState(initialData?.admissions_open ?? true);
  const [deadlineDate, setDeadlineDate] = useState(initialData?.deadline_date || '');
  const [urgentDates, setUrgentDates] = useState<any[]>(initialData?.urgent_dates || []);
  const [dateDraft, setDateDraft] = useState({ title: '', date: '', isUrgent: false, notes: '' });
  const [admissionSteps, setAdmissionSteps] = useState<string[]>(initialData?.admission_steps?.length ? initialData.admission_steps : DEFAULT_STEPS);
  const [newStep, setNewStep] = useState('');
  const [docsRequired, setDocsRequired] = useState<string[]>(initialData?.documents_required?.length ? initialData.documents_required : DEFAULT_DOCS_REQ);
  const [newDocReq, setNewDocReq] = useState('');
  const [docsOptional, setDocsOptional] = useState<string[]>(initialData?.documents_optional?.length ? initialData.documents_optional : DEFAULT_DOCS_OPT);
  const [newDocOpt, setNewDocOpt] = useState('');

  // Step 8: Board Results, Alumni & FAQs
  const [showResults, setShowResults] = useState(initialData?.show_results ?? true);
  const [results, setResults] = useState<any[]>(initialData?.results || []);
  const [resDraft, setResDraft] = useState({ year: '2026', board: 'CBSE', level: 'Class 12', passPercent: '100', distinction: '85', topScore: '' });
  const [alumni, setAlumni] = useState<any[]>(initialData?.alumni || []);
  const [alDraft, setAlDraft] = useState({ name: '', batch: '', rank: '', wentTo: '' });
  const [faqs, setFaqs] = useState<{ question: string; answer: string }[]>(
    initialData?.faqs?.length ? initialData.faqs.map((f: any) => ({ question: f.question, answer: f.answer })) : []
  );
  const [faqDraft, setFaqDraft] = useState({ question: '', answer: '' });

  // Step 9: Publication & Flags
  const [status, setStatus] = useState(initialData?.status || 'published');
  const [isVerified, setIsVerified] = useState(initialData?.is_verified ?? true);
  const [hostel, setHostel] = useState(initialData?.hostel ?? true);
  const [international, setInternational] = useState(initialData?.international ?? false);
  const [partner, setPartner] = useState(initialData?.partner ?? false);
  const [seoTitle, setSeoTitle] = useState(initialData?.seo_title || '');
  const [seoDesc, setSeoDesc] = useState(initialData?.seo_description || '');

  // Auto-save draft for new school creation
  useEffect(() => {
    if (isEdit) return;
    try {
      const saved = localStorage.getItem(DRAFT_KEY);
      if (saved) {
        const d = JSON.parse(saved);
        if (d?.name) {
          setName(d.name);
          setCity(d.city || '');
          setState(d.state || '');
          setDraftNote('Draft restored');
        }
      }
    } catch {}
  }, [isEdit]);

  useEffect(() => {
    if (isEdit || !name) return;
    try {
      localStorage.setItem(DRAFT_KEY, JSON.stringify({ name, city, state }));
      setDraftNote('Draft auto-saved');
    } catch {}
  }, [isEdit, name, city, state]);

  const toggleArr = (arr: string[], setArr: (v: string[]) => void, val: string) => {
    setArr(arr.includes(val) ? arr.filter((x) => x !== val) : [...arr, val]);
  };

  const toggleFacility = (category: string, facility: string) => {
    const exists = facilities.some((f) => f.facility === facility);
    setFacilities(exists ? facilities.filter((f) => f.facility !== facility) : [...facilities, { category, facility }]);
  };

  const handleSave = async () => {
    if (!name.trim() || !city.trim() || !state.trim()) {
      setErr('School Name, City, and State are required.');
      return;
    }
    setSaving(true);
    setErr('');
    try {
      const payload = {
        name: name.trim(),
        slug: slug.trim() || undefined,
        branch_name: branchName.trim(),
        is_main_campus: isMainCampus,
        affiliation_no: affiliationNo.trim(),
        ownership,
        boarding_type: boardingType,
        gender_type: genderType,
        boards,
        medium_of_instruction: medium,
        languages,
        established_year: founded ? Number(founded) : null,
        address: address.trim(),
        locality: locality.trim(),
        city: city.trim(),
        state: state.trim(),
        pincode: pincode.trim(),
        latitude: lat ? Number(lat) : null,
        longitude: lng ? Number(lng) : null,
        phone: phone.trim(),
        email: email.trim(),
        website: website.trim(),
        grades_offered: selectedClasses.join(', '),
        academic_session: academicSession,
        school_timing: schoolTiming,
        student_count: studentCount ? Number(studentCount) : null,
        teacher_count: teacherCount ? Number(teacherCount) : null,
        student_teacher_ratio: ratio,
        campus_area_acres: campusAcres ? Number(campusAcres) : null,
        description,
        about,
        highlights,
        awards,
        annual_fee_min_inr: feeMin ? Number(feeMin) : null,
        annual_fee_max_inr: feeMax ? Number(feeMax) : null,
        application_fee: applicationFee ? Number(applicationFee) : null,
        fees_note: feesNote,
        logo_url: logoUrl.trim(),
        cover_image_url: coverUrl.trim(),
        videos,
        admissions_open: admissionsOpen,
        deadline_date: deadlineDate,
        urgent_dates: urgentDates,
        admission_steps: admissionSteps,
        documents_required: docsRequired,
        documents_optional: docsOptional,
        show_results: showResults,
        results: results.map((r) => ({ ...r, year: Number(r.year) || 2026, passPercent: Number(r.passPercent) || 0, distinction: Number(r.distinction) || 0 })),
        alumni,
        status,
        is_verified: isVerified,
        hostel,
        international,
        partner,
        seo_title: seoTitle.trim(),
        seo_description: seoDesc.trim(),
        fees: classFees.map((f) => ({
          ...f,
          annual_fee_inr: f.annual_fee_inr ? Number(f.annual_fee_inr) : null,
          monthly_fee_inr: f.monthly_fee_inr ? Number(f.monthly_fee_inr) : null,
          one_time_fee_inr: f.one_time_fee_inr ? Number(f.one_time_fee_inr) : null,
        })),
        facilities,
        faqs,
        images,
        social_links: socialLinks,
      };

      const res = isEdit
        ? await api.patch(`/boarding-schools/${initialData.id}/`, payload)
        : await api.post('/boarding-schools/', payload);

      if (!isEdit) {
        try { localStorage.removeItem(DRAFT_KEY); } catch {}
      }
      await onSaved(
        isEdit ? `Updated Boarding School "${res.data.name}"` : `Created Boarding School "${res.data.name}"`,
        res.data.slug,
        'boarding_school'
      );
    } catch (e: any) {
      setErr(e?.response?.data?.detail || JSON.stringify(e?.response?.data || 'Save failed'));
    } finally {
      setSaving(false);
    }
  };

  const inp = 'w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-600';
  const stepNames = [
    '1. Classification',
    '2. Location & Contact',
    '3. Academics & Metrics',
    '4. Class-wise Fees',
    '5. Facilities',
    '6. Media & Videos',
    '7. Admissions & Docs',
    '8. Results, Alumni & FAQs',
    '9. Publish',
  ];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-1.5">
          {stepNames.map((label, idx) => (
            <button
              key={label}
              type="button"
              onClick={() => setStep(idx + 1)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer transition ${
                step === idx + 1 ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
        {draftNote && <span className="text-[11px] text-emerald-700 font-medium">{draftNote}</span>}
      </div>

      {err && <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">{err}</div>}

      <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-4">
        {step === 1 && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <input placeholder="Boarding School Name *" value={name} onChange={(e) => setName(e.target.value)} className={inp} />
            <input placeholder="Slug (auto if blank)" value={slug} onChange={(e) => setSlug(e.target.value)} className={inp} />
            <input placeholder="Branch Name (optional)" value={branchName} onChange={(e) => setBranchName(e.target.value)} className={inp} />
            <select value={boardingType} onChange={(e) => setBoardingType(e.target.value)} className={inp}>
              <option value="Full Boarding">Full Boarding</option>
              <option value="Day Cum Boarding">Day Cum Boarding</option>
              <option value="Day Boarding">Day Boarding</option>
              <option value="Weekly Boarding">Weekly Boarding</option>
            </select>
            <select value={genderType} onChange={(e) => setGenderType(e.target.value)} className={inp}>
              <option value="Co-ed">Co-ed</option>
              <option value="Boys">Boys</option>
              <option value="Girls">Girls</option>
            </select>
            <select value={ownership} onChange={(e) => setOwnership(e.target.value)} className={inp}>
              <option value="Private">Private</option>
              <option value="Government">Government</option>
              <option value="Trust / Society">Trust / Society</option>
            </select>
            <input type="number" placeholder="Founded Year (e.g. 1935)" value={founded} onChange={(e) => setFounded(e.target.value)} className={inp} />
            <input placeholder="Affiliation No." value={affiliationNo} onChange={(e) => setAffiliationNo(e.target.value)} className={inp} />
            <select value={medium} onChange={(e) => setMedium(e.target.value)} className={inp}>
              {ALL_MEDIUMS.map((m) => <option key={m} value={m}>{m}</option>)}
            </select>
            <div className="md:col-span-3 space-y-1.5">
              <label className="text-xs font-semibold text-slate-700 block">Boards Affiliated</label>
              <div className="flex flex-wrap gap-2">
                {ALL_BOARDS.map((b) => (
                  <button key={b} type="button" onClick={() => toggleArr(boards, setBoards, b)} className={`px-3 py-1 rounded-full text-xs border cursor-pointer ${boards.includes(b) ? 'bg-blue-600 text-white border-blue-600' : 'bg-white text-slate-600 border-slate-300'}`}>{b}</button>
                ))}
              </div>
            </div>
            <div className="md:col-span-3 space-y-1.5">
              <label className="text-xs font-semibold text-slate-700 block">Languages Taught</label>
              <div className="flex flex-wrap gap-2">
                {COMMON_LANGUAGES.map((l) => (
                  <button key={l} type="button" onClick={() => toggleArr(languages, setLanguages, l)} className={`px-3 py-1 rounded-full text-xs border cursor-pointer ${languages.includes(l) ? 'bg-teal-600 text-white border-teal-600' : 'bg-white text-slate-600 border-slate-300'}`}>{l}</button>
                ))}
              </div>
            </div>
            <label className="inline-flex items-center gap-2 text-xs text-slate-700"><input type="checkbox" checked={isMainCampus} onChange={(e) => setIsMainCampus(e.target.checked)} /> Main Campus</label>
          </div>
        )}

        {step === 2 && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <input placeholder="City *" value={city} onChange={(e) => setCity(e.target.value)} className={inp} />
            <input placeholder="State *" value={state} onChange={(e) => setState(e.target.value)} className={inp} />
            <input placeholder="Locality / Area" value={locality} onChange={(e) => setLocality(e.target.value)} className={inp} />
            <input placeholder="Pincode" value={pincode} onChange={(e) => setPincode(e.target.value)} className={inp} />
            <input placeholder="Latitude" value={lat} onChange={(e) => setLat(e.target.value)} className={inp} />
            <input placeholder="Longitude" value={lng} onChange={(e) => setLng(e.target.value)} className={inp} />
            <textarea placeholder="Full Campus Address" value={address} onChange={(e) => setAddress(e.target.value)} className={`md:col-span-3 h-16 ${inp}`} />
            <input placeholder="Admin-Only Phone" value={phone} onChange={(e) => setPhone(e.target.value)} className={inp} />
            <input placeholder="Admin-Only Email" value={email} onChange={(e) => setEmail(e.target.value)} className={inp} />
            <input placeholder="Official Website URL" value={website} onChange={(e) => setWebsite(e.target.value)} className={inp} />
            <div className="md:col-span-3 space-y-2 pt-2 border-t border-slate-200">
              <label className="text-xs font-semibold text-slate-700 block">Social Media Links</label>
              <div className="flex flex-wrap gap-2">
                <select value={newSocial.platform} onChange={(e) => setNewSocial({ ...newSocial, platform: e.target.value })} className="bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs">
                  <option value="instagram">Instagram</option><option value="facebook">Facebook</option><option value="youtube">YouTube</option><option value="linkedin">LinkedIn</option><option value="x">X / Twitter</option>
                </select>
                <input placeholder="https://..." value={newSocial.url} onChange={(e) => setNewSocial({ ...newSocial, url: e.target.value })} className="flex-1 min-w-[200px] bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs" />
                <button type="button" onClick={() => { if (newSocial.url) { setSocialLinks([...socialLinks, newSocial]); setNewSocial({ ...newSocial, url: '' }); } }} className="btn o text-xs">+ Add</button>
              </div>
              {socialLinks.map((sl, i) => (
                <div key={i} className="flex justify-between text-xs bg-white px-3 py-1.5 rounded border border-slate-200">
                  <span><b>{sl.platform}:</b> {sl.url}</span>
                  <button type="button" onClick={() => setSocialLinks(socialLinks.filter((_, k) => k !== i))} className="text-red-600">Remove</button>
                </div>
              ))}
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-3">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <input placeholder="Academic Session (e.g. 2027-28)" value={academicSession} onChange={(e) => setAcademicSession(e.target.value)} className={inp} />
              <input placeholder="School Timing / Daily Schedule" value={schoolTiming} onChange={(e) => setSchoolTiming(e.target.value)} className={inp} />
              <input placeholder="Student-Teacher Ratio (e.g. 12:1)" value={ratio} onChange={(e) => setRatio(e.target.value)} className={inp} />
              <input type="number" placeholder="Total Students" value={studentCount} onChange={(e) => setStudentCount(e.target.value)} className={inp} />
              <input type="number" placeholder="Total Teachers" value={teacherCount} onChange={(e) => setTeacherCount(e.target.value)} className={inp} />
              <input type="number" step="0.1" placeholder="Campus Size (Acres)" value={campusAcres} onChange={(e) => setCampusAcres(e.target.value)} className={inp} />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-700 block">Classes Offered</label>
              <div className="flex flex-wrap gap-1.5">
                {STANDARD_CLASSES.map((cl) => (
                  <button key={cl} type="button" onClick={() => toggleArr(selectedClasses, setSelectedClasses, cl)} className={`px-2.5 py-1 rounded text-xs border cursor-pointer ${selectedClasses.includes(cl) ? 'bg-blue-600 text-white border-blue-600' : 'bg-white text-slate-600 border-slate-300'}`}>{cl}</button>
                ))}
              </div>
            </div>
            <textarea placeholder="Short Overview Description" value={description} onChange={(e) => setDescription(e.target.value)} className={`h-20 ${inp}`} />
            <textarea placeholder="Long 'About Us' & School Ethos" value={about} onChange={(e) => setAbout(e.target.value)} className={`h-24 ${inp}`} />
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="text-xs font-semibold text-slate-700 block">Key Highlights</label>
                <div className="flex gap-2">
                  <input placeholder="Add highlight..." value={newHighlight} onChange={(e) => setNewHighlight(e.target.value)} className={inp} />
                  <button type="button" onClick={() => { if (newHighlight.trim()) { setHighlights([...highlights, newHighlight.trim()]); setNewHighlight(''); } }} className="btn o text-xs shrink-0">+ Add</button>
                </div>
                {highlights.map((h, i) => (
                  <div key={i} className="flex justify-between text-xs bg-white px-2.5 py-1.5 rounded border border-slate-200">
                    <span>{h}</span>
                    <button type="button" onClick={() => setHighlights(highlights.filter((_, k) => k !== i))} className="text-red-600">×</button>
                  </div>
                ))}
              </div>
              <div className="space-y-2">
                <label className="text-xs font-semibold text-slate-700 block">Awards &amp; Recognition</label>
                <div className="flex gap-2">
                  <input placeholder="Add award..." value={newAward} onChange={(e) => setNewAward(e.target.value)} className={inp} />
                  <button type="button" onClick={() => { if (newAward.trim()) { setAwards([...awards, newAward.trim()]); setNewAward(''); } }} className="btn o text-xs shrink-0">+ Add</button>
                </div>
                {awards.map((a, i) => (
                  <div key={i} className="flex justify-between text-xs bg-white px-2.5 py-1.5 rounded border border-slate-200">
                    <span>{a}</span>
                    <button type="button" onClick={() => setAwards(awards.filter((_, k) => k !== i))} className="text-red-600">×</button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {step === 4 && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <input type="number" placeholder="Annual Fee Min (INR)" value={feeMin} onChange={(e) => setFeeMin(e.target.value)} className={inp} />
              <input type="number" placeholder="Annual Fee Max (INR)" value={feeMax} onChange={(e) => setFeeMax(e.target.value)} className={inp} />
              <input type="number" placeholder="Application Fee (INR)" value={applicationFee} onChange={(e) => setApplicationFee(e.target.value)} className={inp} />
              <textarea placeholder="Fees Note (use {session} placeholder)" value={feesNote} onChange={(e) => setFeesNote(e.target.value)} className={`md:col-span-3 h-16 ${inp}`} />
            </div>
            <div className="pt-2 border-t border-slate-200 space-y-2">
              <label className="text-xs font-semibold text-slate-700 block">Add Class-Wise Fee Row</label>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                <input placeholder="Class / Grade (e.g. Class 6)" value={feeDraft.grade_group} onChange={(e) => setFeeDraft({ ...feeDraft, grade_group: e.target.value })} className={inp} />
                <input placeholder="Session" value={feeDraft.session} onChange={(e) => setFeeDraft({ ...feeDraft, session: e.target.value })} className={inp} />
                <input type="number" placeholder="Annual Fee (INR)" value={feeDraft.annual_fee_inr} onChange={(e) => setFeeDraft({ ...feeDraft, annual_fee_inr: e.target.value })} className={inp} />
                <input type="number" placeholder="Monthly Fee (INR)" value={feeDraft.monthly_fee_inr} onChange={(e) => setFeeDraft({ ...feeDraft, monthly_fee_inr: e.target.value })} className={inp} />
                <input type="number" placeholder="One-Time Fee (INR)" value={feeDraft.one_time_fee_inr} onChange={(e) => setFeeDraft({ ...feeDraft, one_time_fee_inr: e.target.value })} className={inp} />
                <input placeholder="Apply By (e.g. 30 Nov 2026)" value={feeDraft.apply_by} onChange={(e) => setFeeDraft({ ...feeDraft, apply_by: e.target.value })} className={inp} />
                <input placeholder="Min Age (e.g. 10+ Years)" value={feeDraft.min_age} onChange={(e) => setFeeDraft({ ...feeDraft, min_age: e.target.value })} className={inp} />
                <button type="button" onClick={() => { setClassFees([...classFees, feeDraft]); setFeeDraft({ ...feeDraft, grade_group: '', annual_fee_inr: '', monthly_fee_inr: '', one_time_fee_inr: '' }); }} className="btn o text-xs">+ Add Fee Row</button>
              </div>
              {classFees.map((f, i) => (
                <div key={i} className="flex justify-between items-center text-xs bg-white px-3 py-2 rounded border border-slate-200">
                  <span><b>{f.grade_group}</b> ({f.session}) — Annual: ₹{f.annual_fee_inr || 0} · One-Time: ₹{f.one_time_fee_inr || 0}</span>
                  <button type="button" onClick={() => setClassFees(classFees.filter((_, k) => k !== i))} className="text-red-600">Remove</button>
                </div>
              ))}
            </div>
          </div>
        )}

        {step === 5 && (
          <div className="space-y-4">
            {Object.entries(FACILITY_CATALOG).map(([cat, items]) => (
              <div key={cat} className="space-y-1.5">
                <label className="text-xs font-bold uppercase tracking-wider text-slate-700 block">{cat}</label>
                <div className="flex flex-wrap gap-1.5">
                  {items.map((fac) => {
                    const on = facilities.some((f) => f.facility === fac);
                    return (
                      <button key={fac} type="button" onClick={() => toggleFacility(cat, fac)} className={`px-2.5 py-1 rounded-full text-xs border cursor-pointer ${on ? 'bg-teal-600 text-white border-teal-600' : 'bg-white text-slate-600 border-slate-300'}`}>{fac}</button>
                    );
                  })}
                </div>
              </div>
            ))}
            <div className="flex gap-2 pt-2">
              <input placeholder="Add custom facility..." value={customFacility} onChange={(e) => setCustomFacility(e.target.value)} className={inp} />
              <button type="button" onClick={() => { if (customFacility.trim()) { setFacilities([...facilities, { category: 'Custom', facility: customFacility.trim() }]); setCustomFacility(''); } }} className="btn o text-xs shrink-0">+ Add Custom</button>
            </div>
          </div>
        )}

        {step === 6 && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <input placeholder="Logo URL" value={logoUrl} onChange={(e) => setLogoUrl(e.target.value)} className={inp} />
              <input placeholder="Cover Image URL" value={coverUrl} onChange={(e) => setCoverUrl(e.target.value)} className={inp} />
            </div>
            <div className="space-y-2">
              <label className="text-xs font-semibold text-slate-700 block">Gallery Photos</label>
              <div className="flex flex-wrap gap-2">
                <input placeholder="Label (e.g. Campus)" value={newImg.kind} onChange={(e) => setNewImg({ ...newImg, kind: e.target.value })} className="w-40 bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs" />
                <input placeholder="Image URL" value={newImg.url} onChange={(e) => setNewImg({ ...newImg, url: e.target.value })} className="flex-1 bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs" />
                <button type="button" onClick={() => { if (newImg.url) { setImages([...images, newImg]); setNewImg({ ...newImg, url: '' }); } }} className="btn o text-xs">+ Add Photo</button>
              </div>
              {images.map((im, i) => (
                <div key={i} className="flex justify-between text-xs bg-white px-3 py-1.5 rounded border border-slate-200">
                  <span className="truncate"><b>{im.kind}:</b> {im.url}</span>
                  <button type="button" onClick={() => setImages(images.filter((_, k) => k !== i))} className="text-red-600 ml-2">Remove</button>
                </div>
              ))}
            </div>
            <div className="space-y-2 pt-2 border-t border-slate-200">
              <label className="text-xs font-semibold text-slate-700 block">YouTube Video Tours</label>
              <div className="flex flex-wrap gap-2">
                <input placeholder="Video Title" value={newVid.title} onChange={(e) => setNewVid({ ...newVid, title: e.target.value })} className="flex-1 bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs" />
                <input placeholder="YouTube Video ID (e.g. dQw4w9WgXcQ)" value={newVid.youtubeId} onChange={(e) => setNewVid({ ...newVid, youtubeId: e.target.value })} className="w-56 bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs" />
                <button type="button" onClick={() => { if (newVid.youtubeId) { setVideos([...videos, newVid]); setNewVid({ title: '', youtubeId: '' }); } }} className="btn o text-xs">+ Add Video</button>
              </div>
              {videos.map((v, i) => (
                <div key={i} className="flex justify-between text-xs bg-white px-3 py-1.5 rounded border border-slate-200">
                  <span><b>{v.title || 'Tour'}:</b> {v.youtubeId}</span>
                  <button type="button" onClick={() => setVideos(videos.filter((_, k) => k !== i))} className="text-red-600">Remove</button>
                </div>
              ))}
            </div>
          </div>
        )}

        {step === 7 && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-4">
              <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700">
                <input type="checkbox" checked={admissionsOpen} onChange={(e) => setAdmissionsOpen(e.target.checked)} /> Admissions Open
              </label>
              <input placeholder="Application Deadline (e.g. 30 Nov 2026)" value={deadlineDate} onChange={(e) => setDeadlineDate(e.target.value)} className="w-64 bg-white border border-slate-300 rounded-lg px-3 py-1.5 text-xs" />
            </div>
            <div className="space-y-2">
              <label className="text-xs font-semibold text-slate-700 block">Urgent / Key Admission Dates</label>
              <div className="grid grid-cols-1 md:grid-cols-4 gap-2">
                <input placeholder="Milestone Title" value={dateDraft.title} onChange={(e) => setDateDraft({ ...dateDraft, title: e.target.value })} className={inp} />
                <input placeholder="Date (e.g. 15 Dec 2026)" value={dateDraft.date} onChange={(e) => setDateDraft({ ...dateDraft, date: e.target.value })} className={inp} />
                <input placeholder="Notes" value={dateDraft.notes} onChange={(e) => setDateDraft({ ...dateDraft, notes: e.target.value })} className={inp} />
                <button type="button" onClick={() => { if (dateDraft.title) { setUrgentDates([...urgentDates, { ...dateDraft, id: `ud-${Date.now()}` }]); setDateDraft({ title: '', date: '', isUrgent: false, notes: '' }); } }} className="btn o text-xs">+ Add Date</button>
              </div>
              {urgentDates.map((ud, i) => (
                <div key={i} className="flex justify-between text-xs bg-white px-3 py-1.5 rounded border border-slate-200">
                  <span><b>{ud.title}</b> ({ud.date}) — {ud.notes}</span>
                  <button type="button" onClick={() => setUrgentDates(urgentDates.filter((_, k) => k !== i))} className="text-red-600">Remove</button>
                </div>
              ))}
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2 border-t border-slate-200">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-700 block">Admission Steps</label>
                <div className="flex gap-1"><input placeholder="Add step..." value={newStep} onChange={(e) => setNewStep(e.target.value)} className={inp} /><button type="button" onClick={() => { if (newStep.trim()) { setAdmissionSteps([...admissionSteps, newStep.trim()]); setNewStep(''); } }} className="btn o text-xs">+</button></div>
                {admissionSteps.map((s, i) => <div key={i} className="flex justify-between text-xs bg-white px-2 py-1 rounded border"><span>{i + 1}. {s}</span><button type="button" onClick={() => setAdmissionSteps(admissionSteps.filter((_, k) => k !== i))} className="text-red-600">×</button></div>)}
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-700 block">Required Documents</label>
                <div className="flex gap-1"><input placeholder="Add doc..." value={newDocReq} onChange={(e) => setNewDocReq(e.target.value)} className={inp} /><button type="button" onClick={() => { if (newDocReq.trim()) { setDocsRequired([...docsRequired, newDocReq.trim()]); setNewDocReq(''); } }} className="btn o text-xs">+</button></div>
                {docsRequired.map((d, i) => <div key={i} className="flex justify-between text-xs bg-white px-2 py-1 rounded border"><span>{d}</span><button type="button" onClick={() => setDocsRequired(docsRequired.filter((_, k) => k !== i))} className="text-red-600">×</button></div>)}
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-700 block">Optional Documents</label>
                <div className="flex gap-1"><input placeholder="Add doc..." value={newDocOpt} onChange={(e) => setNewDocOpt(e.target.value)} className={inp} /><button type="button" onClick={() => { if (newDocOpt.trim()) { setDocsOptional([...docsOptional, newDocOpt.trim()]); setNewDocOpt(''); } }} className="btn o text-xs">+</button></div>
                {docsOptional.map((d, i) => <div key={i} className="flex justify-between text-xs bg-white px-2 py-1 rounded border"><span>{d}</span><button type="button" onClick={() => setDocsOptional(docsOptional.filter((_, k) => k !== i))} className="text-red-600">×</button></div>)}
              </div>
            </div>
          </div>
        )}

        {step === 8 && (
          <div className="space-y-4">
            <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700">
              <input type="checkbox" checked={showResults} onChange={(e) => setShowResults(e.target.checked)} /> Show Board Results on Profile Page
            </label>
            <div className="grid grid-cols-2 md:grid-cols-6 gap-2">
              <input placeholder="Year" value={resDraft.year} onChange={(e) => setResDraft({ ...resDraft, year: e.target.value })} className={inp} />
              <input placeholder="Board" value={resDraft.board} onChange={(e) => setResDraft({ ...resDraft, board: e.target.value })} className={inp} />
              <input placeholder="Level (Class 12)" value={resDraft.level} onChange={(e) => setResDraft({ ...resDraft, level: e.target.value })} className={inp} />
              <input placeholder="Pass %" value={resDraft.passPercent} onChange={(e) => setResDraft({ ...resDraft, passPercent: e.target.value })} className={inp} />
              <input placeholder="Top Score" value={resDraft.topScore} onChange={(e) => setResDraft({ ...resDraft, topScore: e.target.value })} className={inp} />
              <button type="button" onClick={() => { setResults([...results, resDraft]); setResDraft({ ...resDraft, topScore: '' }); }} className="btn o text-xs">+ Add Result</button>
            </div>
            {results.map((r, i) => (
              <div key={i} className="flex justify-between text-xs bg-white px-3 py-1.5 rounded border border-slate-200">
                <span><b>{r.year} {r.board} ({r.level}):</b> Pass {r.passPercent}% · Top {r.topScore}</span>
                <button type="button" onClick={() => setResults(results.filter((_, k) => k !== i))} className="text-red-600">Remove</button>
              </div>
            ))}

            <div className="pt-2 border-t border-slate-200 space-y-2">
              <label className="text-xs font-semibold text-slate-700 block">Notable Alumni</label>
              <div className="grid grid-cols-2 md:grid-cols-5 gap-2">
                <input placeholder="Name" value={alDraft.name} onChange={(e) => setAlDraft({ ...alDraft, name: e.target.value })} className={inp} />
                <input placeholder="Batch (e.g. 2018)" value={alDraft.batch} onChange={(e) => setAlDraft({ ...alDraft, batch: e.target.value })} className={inp} />
                <input placeholder="Rank / Achievement" value={alDraft.rank} onChange={(e) => setAlDraft({ ...alDraft, rank: e.target.value })} className={inp} />
                <input placeholder="Current Role / College" value={alDraft.wentTo} onChange={(e) => setAlDraft({ ...alDraft, wentTo: e.target.value })} className={inp} />
                <button type="button" onClick={() => { if (alDraft.name) { setAlumni([...alumni, alDraft]); setAlDraft({ name: '', batch: '', rank: '', wentTo: '' }); } }} className="btn o text-xs">+ Add Alumni</button>
              </div>
              {alumni.map((al, i) => (
                <div key={i} className="flex justify-between text-xs bg-white px-3 py-1.5 rounded border border-slate-200">
                  <span><b>{al.name}</b> ({al.batch}) — {al.rank} · {al.wentTo}</span>
                  <button type="button" onClick={() => setAlumni(alumni.filter((_, k) => k !== i))} className="text-red-600">Remove</button>
                </div>
              ))}
            </div>

            <div className="pt-2 border-t border-slate-200 space-y-2">
              <label className="text-xs font-semibold text-slate-700 block">FAQs</label>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
                <input placeholder="Question" value={faqDraft.question} onChange={(e) => setFaqDraft({ ...faqDraft, question: e.target.value })} className={inp} />
                <input placeholder="Answer" value={faqDraft.answer} onChange={(e) => setFaqDraft({ ...faqDraft, answer: e.target.value })} className={inp} />
                <button type="button" onClick={() => { if (faqDraft.question) { setFaqs([...faqs, faqDraft]); setFaqDraft({ question: '', answer: '' }); } }} className="btn o text-xs">+ Add FAQ</button>
              </div>
              {faqs.map((f, i) => (
                <div key={i} className="flex justify-between text-xs bg-white px-3 py-1.5 rounded border border-slate-200">
                  <span><b>Q:</b> {f.question}</span>
                  <button type="button" onClick={() => setFaqs(faqs.filter((_, k) => k !== i))} className="text-red-600">Remove</button>
                </div>
              ))}
            </div>
          </div>
        )}

        {step === 9 && (
          <div className="space-y-3">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <select value={status} onChange={(e) => setStatus(e.target.value)} className={inp}>
                <option value="published">Published</option>
                <option value="draft">Draft</option>
              </select>
              <input placeholder="SEO Title (optional)" value={seoTitle} onChange={(e) => setSeoTitle(e.target.value)} className={inp} />
              <input placeholder="SEO Description (optional)" value={seoDesc} onChange={(e) => setSeoDesc(e.target.value)} className={inp} />
            </div>
            <div className="flex flex-wrap gap-4 text-xs text-slate-700 pt-1">
              <label className="inline-flex items-center gap-1.5"><input type="checkbox" checked={isVerified} onChange={(e) => setIsVerified(e.target.checked)} /> Verified School</label>
              <label className="inline-flex items-center gap-1.5"><input type="checkbox" checked={hostel} onChange={(e) => setHostel(e.target.checked)} /> Residential Hostel</label>
              <label className="inline-flex items-center gap-1.5"><input type="checkbox" checked={international} onChange={(e) => setInternational(e.target.checked)} /> International Curriculum</label>
              <label className="inline-flex items-center gap-1.5"><input type="checkbox" checked={partner} onChange={(e) => setPartner(e.target.checked)} /> Partner School</label>
            </div>
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex gap-2">
          {step > 1 && (
            <button type="button" onClick={() => setStep(step - 1)} className="btn o text-xs">
              &larr; Previous Step
            </button>
          )}
          {step < 9 && (
            <button type="button" onClick={() => setStep(step + 1)} className="btn o text-xs">
              Next Step &rarr;
            </button>
          )}
          {onCancel && (
            <button type="button" onClick={onCancel} className="btn o text-xs">
              Cancel
            </button>
          )}
        </div>
        <button type="button" disabled={saving} onClick={handleSave} className="btn">
          {saving ? 'Saving Boarding School...' : isEdit ? 'Update Boarding School →' : 'Save & Publish Boarding School →'}
        </button>
      </div>
    </div>
  );
};
