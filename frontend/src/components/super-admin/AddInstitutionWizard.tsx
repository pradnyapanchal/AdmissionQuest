'use client';
import React, { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { BoardingSchoolWizard } from './BoardingSchoolWizard';
import { ImageUploadField } from '../ImageUploadField';

type ImportMode = 'form' | 'excel' | 'csv' | 'json' | 'sql';

export const AddInstitutionWizard: React.FC<{
  onSaved: (msg: string, createdSlug?: string, createdKind?: string) => Promise<void>;
  onBackgroundProgress?: (st: { active: boolean; progress: number; stage: string } | null) => void;
  defaultMode?: 'college' | 'boarding_school';
  initialData?: any;
  ownerApprovalMode?: boolean;
}> = ({ onSaved, onBackgroundProgress, defaultMode, initialData, ownerApprovalMode }) => {
  // Step 0: Mode Selector
  const [instMode, setInstMode] = useState<'college' | 'boarding_school'>(defaultMode || 'college');
  const [sections, setSections] = useState<string[]>(['engineering']);
  const [importMode, setImportMode] = useState<ImportMode>('form');
  const [activeTab, setActiveTab] = useState<number>(1);
  const [addToFeatured, setAddToFeatured] = useState(true);
  const [featuredBadge, setFeaturedBadge] = useState('Featured');
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [jsonText, setJsonText] = useState('');
  const [sqlText, setSqlText] = useState('');
  const [saving, setSaving] = useState(false);
  const [saveProgress, setSaveProgress] = useState<number>(0);
  const [saveStage, setSaveStage] = useState<string>('');
  const [showPreview, setShowPreview] = useState(false);
  const [previewRows, setPreviewRows] = useState<any[]>([]);
  const [err, setErr] = useState('');

  useEffect(() => {
    if (defaultMode) setInstMode(defaultMode);
  }, [defaultMode]);

  useEffect(() => {
    if (!initialData) return;
    setSections(Array.isArray(initialData.sections) && initialData.sections.length ? initialData.sections : ['engineering']);
    setBasic((prev) => ({
      ...prev,
      name: initialData.name || '',
      popular_name: initialData.popular_name || '',
      slug: initialData.slug || '',
      streams: Array.isArray(initialData.streams) ? initialData.streams.join(', ') : (initialData.streams || 'Engineering'),
      specialties: Array.isArray(initialData.specialties) ? initialData.specialties.join(', ') : (initialData.specialties || ''),
      institution_type: initialData.institution_type || 'Autonomous',
      ownership: initialData.ownership || 'Private',
      established_year: initialData.established_year ? String(initialData.established_year) : '',
      affiliation: initialData.affiliation || '',
      accreditation: Array.isArray(initialData.accreditation) ? initialData.accreditation.join(', ') : (initialData.accreditation || ''),
      description: initialData.description || '',
      campus_description: initialData.campus_description || '',
      country: initialData.country || 'India',
      state: initialData.state || '',
      city: initialData.city || '',
      locality: initialData.locality || '',
      address: initialData.address || '',
      pincode: initialData.pincode || '',
      latitude: initialData.latitude != null ? String(initialData.latitude) : '',
      longitude: initialData.longitude != null ? String(initialData.longitude) : '',
      website: initialData.website || '',
      phone: initialData.phone || '',
      email: initialData.email || '',
      logo_url: initialData.logo_url || '',
      cover_image_url: initialData.cover_image_url || '',
      highest_package_lpa: initialData.highest_package_lpa != null ? String(initialData.highest_package_lpa) : '',
      average_package_lpa: initialData.average_package_lpa != null ? String(initialData.average_package_lpa) : '',
      median_package_lpa: initialData.median_package_lpa != null ? String(initialData.median_package_lpa) : '',
      placement_percent: initialData.placement_percent != null ? String(initialData.placement_percent) : '',
      rating: initialData.rating != null ? String(initialData.rating) : '0',
      manual_rank: initialData.manual_rank != null ? String(initialData.manual_rank) : '',
      seo_title: initialData.seo_title || '',
      seo_description: initialData.seo_description || '',
      source_url: initialData.source_url || '',
      image_alt_text: initialData.image_alt_text || '',
      status: initialData.status || 'published',
      is_verified: Boolean(initialData.is_verified),
    }));
    if (Array.isArray(initialData.sections) && initialData.sections.length) {
      setSections(initialData.sections);
    }
    if (Array.isArray(initialData.highlights)) setHighlights(initialData.highlights);
    if (Array.isArray(initialData.courses)) setCourses(initialData.courses);
    if (Array.isArray(initialData.fees)) setFees(initialData.fees);
    if (Array.isArray(initialData.entrance_exams)) setExams(initialData.entrance_exams);
    if (Array.isArray(initialData.important_dates)) setDates(initialData.important_dates);
    if (Array.isArray(initialData.cutoffs)) setCutoffs(initialData.cutoffs);
    if (Array.isArray(initialData.placements)) setPlacements(initialData.placements);
    if (Array.isArray(initialData.recruiters)) {
      setRecruitersText(
        initialData.recruiters
          .map((r: any) => (typeof r === 'string' ? r : r?.company_name || r?.name || r?.recruiter || r?.company || ''))
          .filter(Boolean)
          .join(', ')
      );
    }
    if (Array.isArray(initialData.rankings)) setRankings(initialData.rankings);
    if (Array.isArray(initialData.scholarships)) setScholarships(initialData.scholarships);
    if (Array.isArray(initialData.facilities)) setFacilities(initialData.facilities);
    if (Array.isArray(initialData.faqs)) setFaqs(initialData.faqs);
    if (Array.isArray(initialData.contacts)) setContacts(initialData.contacts);
    if (initialData.social_links && typeof initialData.social_links === 'object') {
      setSocials((prev) => ({ ...prev, ...initialData.social_links }));
    }
    if (Array.isArray(initialData.documents)) setDocuments(initialData.documents);
    if (Array.isArray(initialData.images)) setImages(initialData.images);
  }, [initialData]);

  useEffect(() => {
    onBackgroundProgress?.(saving ? { active: true, progress: saveProgress, stage: saveStage } : null);
  }, [saving, saveProgress, saveStage, onBackgroundProgress]);

  // Basic + Location + KPIs + SEO
  const [basic, setBasic] = useState({
    name: '',
    popular_name: '',
    slug: '',
    streams: 'Engineering',
    specialties: '',
    institution_type: 'Autonomous',
    ownership: 'Private',
    established_year: '',
    affiliation: '',
    accreditation: '',
    description: '',
    campus_description: '',
    country: 'India',
    state: '',
    city: '',
    locality: '',
    address: '',
    pincode: '',
    latitude: '',
    longitude: '',
    website: '',
    phone: '',
    email: '',
    logo_url: '',
    cover_image_url: '',
    // Boarding School fields
    boards: 'CBSE',
    boarding_type: 'Full Boarding',
    gender_type: 'Co-ed',
    grades_offered: 'Class IV to XII',
    medium_of_instruction: 'English',
    annual_fee_min_inr: '',
    annual_fee_max_inr: '',
    // Placements KPIs
    highest_package_lpa: '',
    average_package_lpa: '',
    median_package_lpa: '',
    placement_percent: '',
    // SEO & Publish
    status: 'published',
    is_verified: true,
    rating: '0',
    manual_rank: '',
    image_alt_text: '',
    seo_title: '',
    seo_description: '',
    source_url: '',
  });

  // Repeater lists
  const [highlights, setHighlights] = useState<any[]>([]);
  const [hlDraft, setHlDraft] = useState({ label: '', value: '' });

  const [courses, setCourses] = useState<any[]>([]);
  const [cDraft, setCDraft] = useState({
    degree: '',
    specialization: '',
    display_name: '',
    level: 'UG',
    stream: 'Engineering',
    duration: '',
    seats: '',
    eligibility: '',
    exams_accepted: '',
    fee_min_inr: '',
    fee_max_inr: '',
    fee_period: 'per_year',
    fee_raw_text: '',
  });

  const [fees, setFees] = useState<any[]>([]);
  const [fDraft, setFDraft] = useState({
    fee_type: 'tuition',
    label: '',
    category: 'All',
    period: 'per_year',
    duration_years: '',
    amount_min_inr: '',
    amount_max_inr: '',
    annual_fee_min_inr: '',
    total_fee_min_inr: '',
    raw_text: '',
  });

  const [exams, setExams] = useState<any[]>([]);
  const [exDraft, setExDraft] = useState({ exam: '', event: '', date_text: '' });

  const [dates, setDates] = useState<any[]>([]);
  const [dtDraft, setDtDraft] = useState({
    date_type: 'admission',
    event: '',
    date_text: '',
    year: '',
    course: '',
    exam: '',
    status: 'upcoming',
    heading: '',
  });

  const [cutoffs, setCutoffs] = useState<any[]>([]);
  const [ctDraft, setCtDraft] = useState({
    exam: '',
    year: '',
    round: '',
    course: '',
    quota: 'AI',
    category: 'General',
    gender: 'Gender-Neutral',
    opening_rank: '',
    closing_rank: '',
    metric_type: 'rank',
    metric_label: '',
  });

  const [placements, setPlacements] = useState<any[]>([]);
  const [pDraft, setPDraft] = useState({
    year: '',
    course: 'Overall',
    highest_package_lpa: '',
    average_package_lpa: '',
    median_package_lpa: '',
    placement_percent: '',
    students_placed: '',
    recruiters_count: '',
  });
  const [recruitersText, setRecruitersText] = useState('');

  const [rankings, setRankings] = useState<any[]>([]);
  const [rkDraft, setRkDraft] = useState({ agency: 'NIRF', year: '', category: 'Overall', rank: '' });

  const [scholarships, setScholarships] = useState<any[]>([]);
  const [scDraft, setScDraft] = useState({ name: '', amount_raw: '', eligibility: '', details: '' });

  const [facilities, setFacilities] = useState<any[]>([]);
  const [facDraft, setFacDraft] = useState({ facility: '', description: '' });

  const [faqs, setFaqs] = useState<any[]>([]);
  const [fqDraft, setFqDraft] = useState({ question: '', answer: '' });

  const [contacts, setContacts] = useState<any[]>([]);
  const [conDraft, setConDraft] = useState({ type: 'phone', value: '', role: 'admissions' });

  const [socials, setSocials] = useState({
    instagram: '',
    linkedin: '',
    youtube: '',
    twitter: '',
    facebook: '',
  });

  const [documents, setDocuments] = useState<any[]>([]);
  const [docDraft, setDocDraft] = useState({ title: '', url: '' });

  const [images, setImages] = useState<any[]>([]);
  const [imgDraft, setImgDraft] = useState({ kind: 'gallery', url: '' });

  const slugify = (val: string) =>
    val
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');

  const handleSubmitAll = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr('');
    setSaving(true);
    setSaveProgress(8);
    setSaveStage('Preparing payload...');
    let progressTimer: ReturnType<typeof setInterval> | null = null;
    const startProcessingTimer = (startPct: number, maxPct: number, stage: string) => {
      setSaveStage(stage);
      if (progressTimer) clearInterval(progressTimer);
      progressTimer = setInterval(() => {
        setSaveProgress((prev) => {
          const base = Math.max(prev, startPct);
          if (base >= maxPct) return maxPct;
          const step = base < 65 ? 4 : base < 85 ? 2 : 1;
          return Math.min(maxPct, base + step);
        });
      }, 280);
    };
    try {
      const targetSec = instMode === 'boarding_school' ? 'boarding_school' : sections[0] || 'engineering';

      if (importMode === 'form') {
        if (!basic.name.trim() || !basic.city.trim() || !basic.state.trim()) {
          setErr('Official Name, State, and City are required.');
          setSaving(false);
          setSaveProgress(0);
          return;
        }
        startProcessingTimer(15, 92, 'Saving institution to PostgreSQL...');
        const payload: any = {
          ...basic,
          section: targetSec,
          sections: instMode === 'boarding_school' ? ['boarding_school'] : sections,
          add_to_featured: addToFeatured,
          featured_badge: featuredBadge,
          highlights,
          courses,
          fees,
          entrance_exams: exams,
          important_dates: dates,
          cutoffs,
          placements,
          recruiters: recruitersText
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean),
          rankings,
          scholarships,
          facilities,
          faqs,
          contacts,
          social_links: Object.fromEntries(Object.entries(socials).filter(([, v]) => v.trim())),
          documents,
          images,
        };
        if (ownerApprovalMode) {
          startProcessingTimer(20, 90, 'Submitting changes for Super Admin approval...');
          const normStr = (v: any) => (v === null || v === undefined ? '' : String(v).trim());
          const stripMeta = (arr: any) =>
            (Array.isArray(arr) ? arr : []).map((x: any) => {
              if (!x || typeof x !== 'object') return normStr(x);
              const clean: any = {};
              for (const [k, v] of Object.entries(x)) {
                if (['id', 'college', 'school', 'boarding_school', 'created_at', 'updated_at'].includes(k)) continue;
                if (v !== null && v !== undefined && v !== '') clean[k] = v;
              }
              return clean;
            });
          const ownerPayload: Record<string, any> = {
            ...payload,
            institution_id: initialData?.id,
            institution_slug: basic.slug,
            institution_kind: instMode,
          };
          delete ownerPayload.add_to_featured;
          delete ownerPayload.featured_badge;
          delete ownerPayload.section;
          delete ownerPayload.rating;
          delete ownerPayload.manual_rank;
          delete ownerPayload.status;
          delete ownerPayload.is_verified;

          const changedKeys: string[] = [];
          if (initialData) {
            const scalarKeys = [
              'name', 'popular_name', 'slug', 'institution_type', 'ownership', 'established_year',
              'affiliation', 'description', 'campus_description', 'country', 'state', 'city',
              'locality', 'address', 'pincode', 'latitude', 'longitude', 'website', 'phone', 'email',
              'logo_url', 'cover_image_url', 'highest_package_lpa', 'average_package_lpa',
              'median_package_lpa', 'placement_percent', 'seo_title', 'seo_description',
              'source_url', 'image_alt_text',
            ];
            for (const k of scalarKeys) {
              if (normStr(ownerPayload[k]) !== normStr(initialData[k])) {
                changedKeys.push(k);
              }
            }
            for (const lk of ['streams', 'specialties', 'accreditation', 'sections']) {
              const prevArr = Array.isArray(initialData[lk]) ? initialData[lk].map(normStr).filter(Boolean) : normStr(initialData[lk]).split(',').map((s: string) => s.trim()).filter(Boolean);
              const nextArr = Array.isArray(ownerPayload[lk]) ? ownerPayload[lk].map(normStr).filter(Boolean) : normStr(ownerPayload[lk]).split(',').map((s: string) => s.trim()).filter(Boolean);
              if (JSON.stringify(prevArr) !== JSON.stringify(nextArr)) changedKeys.push(lk);
            }
            const prevRec = (Array.isArray(initialData.recruiters) ? initialData.recruiters : [])
              .map((r: any) => normStr(typeof r === 'string' ? r : r?.company_name || r?.name || r?.recruiter || r?.company))
              .filter(Boolean);
            if (JSON.stringify(prevRec) !== JSON.stringify(ownerPayload.recruiters || [])) changedKeys.push('recruiters');

            for (const ak of ['highlights', 'courses', 'fees', 'entrance_exams', 'important_dates', 'cutoffs', 'placements', 'rankings', 'scholarships', 'facilities', 'faqs', 'contacts', 'documents', 'images']) {
              if (JSON.stringify(stripMeta(initialData[ak])) !== JSON.stringify(stripMeta(ownerPayload[ak]))) {
                changedKeys.push(ak);
              }
            }
            const prevSocial = initialData.social_links && typeof initialData.social_links === 'object' ? Object.fromEntries(Object.entries(initialData.social_links).filter(([, v]) => normStr(v))) : {};
            if (JSON.stringify(prevSocial) !== JSON.stringify(ownerPayload.social_links || {})) changedKeys.push('social_links');
          }
          ownerPayload.changed_keys = changedKeys;

          await api.post('/auth/owner-changes/', {
            target_type: 'profile',
            action: 'update',
            title: changedKeys.length
              ? `${basic.name}: Updated ${changedKeys.slice(0, 3).map((k) => k.replace(/_/g, ' ')).join(', ')}${changedKeys.length > 3 ? ` (+${changedKeys.length - 3})` : ''}`
              : `Profile Update: ${basic.name}`,
            payload: ownerPayload,
          });
          if (progressTimer) clearInterval(progressTimer);
          setSaveProgress(100);
          setSaveStage('Submitted for Super Admin Approval (100%)');
          await onSaved(
            `Profile update for "${basic.name}" submitted for Super Admin approval! Changes will go live only after approval.`,
            basic.slug,
            instMode
          );
          return;
        }
        const res = await api.post('/auth/universal-import/', payload);
        if (progressTimer) clearInterval(progressTimer);
        setSaveProgress(100);
        setSaveStage('Saved to PostgreSQL (100%)');
        await onSaved(res.data.message || 'Institution saved!', slugify(basic.slug || `${basic.name}-${basic.city}`), instMode);
      } else if (importMode === 'json') {
        let rawText = jsonText.trim();
        if (uploadFile) {
          setSaveStage(`Reading ${uploadFile.name}...`);
          rawText = await uploadFile.text();
        }
        if (!rawText) {
          setErr('Please choose a JSON file or paste JSON data.');
          setSaving(false);
          setSaveProgress(0);
          return;
        }
        const parsed = JSON.parse(rawText);
        const allRows: any[] = Array.isArray(parsed)
          ? parsed
          : parsed?.colleges || parsed?.rows || [parsed];

        if (allRows.length > 100) {
          const batchSize = 100;
          let importedCol = 0;
          let importedSch = 0;
          for (let i = 0; i < allRows.length; i += batchSize) {
            const batch = allRows.slice(i, i + batchSize);
            const doneBefore = i;
            setSaveStage(`Saving ${doneBefore} / ${allRows.length} institutions to PostgreSQL...`);
            const res = await api.post('/auth/universal-import/', {
              section: targetSec,
              add_to_featured: addToFeatured,
              featured_badge: featuredBadge,
              data: batch,
            });
            importedCol += res.data?.colleges_count || 0;
            importedSch += res.data?.boarding_schools_count || 0;
            const doneNow = Math.min(allRows.length, i + batch.length);
            setSaveProgress(Math.round((doneNow / allRows.length) * 100));
            setSaveStage(`Saved ${doneNow} / ${allRows.length} institutions (${Math.round((doneNow / allRows.length) * 100)}%)`);
          }
          setSaveProgress(100);
          await onSaved(`Imported ${importedCol} college(s) and ${importedSch} boarding school(s).`);
          setJsonText('');
          setUploadFile(null);
          setPreviewRows([]);
        } else {
          startProcessingTimer(15, 92, `Importing ${allRows.length} JSON record(s) to PostgreSQL...`);
          const res = await api.post('/auth/universal-import/', {
            section: targetSec,
            add_to_featured: addToFeatured,
            featured_badge: featuredBadge,
            data: allRows,
          });
          if (progressTimer) clearInterval(progressTimer);
          setSaveProgress(100);
          setSaveStage('Imported to PostgreSQL (100%)');
          await onSaved(res.data.message || 'JSON imported!');
          setJsonText('');
          setUploadFile(null);
          setPreviewRows([]);
        }
      } else if (importMode === 'sql') {
        if (!uploadFile && !sqlText.trim()) {
          setErr('Please upload a .sql file or paste SQL statements.');
          setSaving(false);
          setSaveProgress(0);
          return;
        }
        startProcessingTimer(20, 92, 'Executing SQL statements in PostgreSQL...');
        let res;
        if (uploadFile) {
          const fd = new FormData();
          fd.append('file', uploadFile);
          res = await api.post('/auth/import-sql/', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
        } else {
          res = await api.post('/auth/import-sql/', { sql: sqlText });
        }
        if (progressTimer) clearInterval(progressTimer);
        setSaveProgress(100);
        setSaveStage('SQL import complete (100%)');
        await onSaved(`Executed ${res.data?.statements_executed || 0} SQL statement(s) successfully.`);
        setSqlText('');
        setUploadFile(null);
      } else {
        if (!uploadFile) {
          setErr('Please choose a file to upload.');
          setSaving(false);
          setSaveProgress(0);
          return;
        }
        setSaveStage(`Uploading ${uploadFile.name}...`);
        const fd = new FormData();
        fd.append('file', uploadFile);
        fd.append('section', targetSec);
        fd.append('add_to_featured', String(addToFeatured));
        fd.append('featured_badge', featuredBadge);
        const res = await api.post('/auth/universal-import/', fd, {
          headers: { 'Content-Type': 'multipart/form-data' },
          onUploadProgress: (ev) => {
            if (ev.total) {
              const uploadPct = Math.round((ev.loaded / ev.total) * 45);
              setSaveProgress(Math.max(8, uploadPct));
              if (ev.loaded >= ev.total) {
                startProcessingTimer(48, 94, 'Processing & saving records to PostgreSQL...');
              }
            }
          },
        });
        if (progressTimer) clearInterval(progressTimer);
        setSaveProgress(100);
        setSaveStage('Import complete (100%)');
        await onSaved(res.data.message || 'File imported!');
        setUploadFile(null);
      }
    } catch (error: any) {
      if (progressTimer) clearInterval(progressTimer);
      setErr(
        error.response?.status === 401
          ? 'Your session has expired or you are not logged in. Please log in again and retry.'
          : error.response?.data?.error ||
              error.response?.data?.detail ||
              (error.code === 'ECONNABORTED'
                ? 'Import request timed out. Please retry.'
                : error.message === 'Network Error'
                ? 'Server is restarting or temporarily unreachable. Please wait 15–20 seconds and click Submit again.'
                : error.message) ||
              'Save/import failed. Check required fields.'
      );
    } finally {
      if (progressTimer) clearInterval(progressTimer);
      setSaving(false);
    }
  };

  const tabTitles = [
    [1, '1. Identity'],
    [2, '2. Location'],
    [3, '3. Highlights'],
    [4, '4. Courses'],
    [5, '5. Fee Structure'],
    [6, '6. Admissions'],
    [7, '7. Cutoffs'],
    [8, '8. Placements'],
    [9, '9. Facilities & FAQs'],
    [10, '10. Publish'],
  ] as const;

  const inp = 'bg-white border border-slate-300 rounded-lg px-3 py-2 text-xs text-slate-900 outline-none focus:border-[#0f1e3d]';

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-2xs space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-slate-200 pb-0">
        <div className="pb-3">
          <h2 className="text-base font-bold text-slate-900 tracking-tight">
            {ownerApprovalMode ? `Edit Institution Profile: ${basic.name || 'Your Institution'}` : 'Add New School / College'}
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            {ownerApprovalMode
              ? 'All fields below reflect your live institution profile. Every change requires Super Admin approval before going live.'
              : 'Select institution type below, then navigate between manual entry or bulk import tabs.'}
          </p>
        </div>
        {!ownerApprovalMode && (
          <nav className="flex items-center gap-1" aria-label="Import Mode Navigation">
            {(['form', 'excel', 'csv', 'json', 'sql'] as ImportMode[]).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setImportMode(m)}
                className={`px-3.5 py-2 text-xs font-semibold uppercase tracking-wide border-b-2 transition cursor-pointer ${
                  importMode === m
                    ? 'border-[#0f1e3d] text-[#0f1e3d] bg-slate-50/70'
                    : 'border-transparent text-slate-500 hover:text-slate-800 hover:border-slate-300'
                }`}
              >
                {m}
              </button>
            ))}
          </nav>
        )}
      </div>

      {/* STEP 0: TOP SELECTOR */}
      {!ownerApprovalMode && (
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 bg-slate-50/80 border border-slate-200 rounded-lg p-3.5">
        <div className="space-y-1.5">
          <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">Step 0 — Institution Type</div>
          <div className="flex flex-wrap gap-4 text-xs">
            <label className="flex items-center gap-1.5 cursor-pointer font-medium">
              <input
                type="radio"
                checked={instMode === 'college'}
                onChange={() => setInstMode('college')}
              />
              College (Eng / Mgmt)
            </label>
            <label className="flex items-center gap-1.5 cursor-pointer font-medium">
              <input
                type="radio"
                checked={instMode === 'boarding_school'}
                onChange={() => setInstMode('boarding_school')}
              />
              Boarding School
            </label>
          </div>
        </div>

        {instMode === 'college' ? (
          <div className="space-y-1.5">
            <div className="text-xs font-semibold uppercase text-blue-900">College Sections</div>
            <div className="flex gap-4 text-sm">
              {['engineering', 'management'].map((sec) => (
                <label key={sec} className="flex items-center gap-1.5 capitalize cursor-pointer">
                  <input
                    type="checkbox"
                    checked={sections.includes(sec)}
                    onChange={(e) => {
                      const next = e.target.checked
                        ? [...new Set([...sections, sec])]
                        : sections.filter((x) => x !== sec);
                      setSections(next.length ? next : [sec]);
                    }}
                  />
                  {sec}
                </label>
              ))}
            </div>
          </div>
        ) : (
          <div className="space-y-1.5">
            <div className="text-xs font-semibold uppercase text-blue-900">Schema Mode</div>
            <div className="text-sm text-blue-700 font-medium">Boarding Schools (Gurukul Gateway)</div>
          </div>
        )}

        <div className="flex items-center gap-3">
          <label className="flex items-center gap-2 text-sm cursor-pointer">
            <input type="checkbox" checked={addToFeatured} onChange={(e) => setAddToFeatured(e.target.checked)} />
            Pin to Homepage Featured
          </label>
          {addToFeatured && (
            <input
              value={featuredBadge}
              onChange={(e) => setFeaturedBadge(e.target.value)}
              placeholder="Badge"
              className="w-28 bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs"
            />
          )}
        </div>
      </div>
      )}

      {err && <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm">{err}</div>}

      {importMode === 'form' && instMode === 'boarding_school' ? (
        <BoardingSchoolWizard onSaved={onSaved} />
      ) : (
      <form onSubmit={handleSubmitAll} className="space-y-5">
        {importMode === 'form' && (
          <>
            <nav className="flex items-center gap-6 overflow-x-auto border-b border-slate-200 px-1" aria-label="College Form Sections">
              {tabTitles.map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setActiveTab(id)}
                  className={`py-2.5 text-xs whitespace-nowrap border-b-2 transition cursor-pointer ${
                    activeTab === id
                      ? 'border-slate-900 text-slate-900 font-semibold'
                      : 'border-transparent text-slate-500 hover:text-slate-800 hover:border-slate-300 font-medium'
                  }`}
                >
                  {label}
                </button>
              ))}
            </nav>

            {activeTab === 1 && (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">Official Name * <span className="font-normal text-slate-400">(Hero Title)</span></label>
                  <input
                    required
                    placeholder="Official Name *"
                    value={basic.name}
                    onChange={(e) => setBasic({ ...basic, name: e.target.value, slug: basic.slug || slugify(e.target.value) })}
                    className={`w-full ${inp}`}
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">Popular / Short Name <span className="font-normal text-slate-400">(Section Headings)</span></label>
                  <input placeholder="e.g. IIIT Delhi" value={basic.popular_name} onChange={(e) => setBasic({ ...basic, popular_name: e.target.value })} className={`w-full ${inp}`} />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">URL Slug * <span className="font-normal text-slate-400">(/college/slug)</span></label>
                  <input placeholder="URL Slug *" value={basic.slug} onChange={(e) => setBasic({ ...basic, slug: e.target.value })} className={`w-full ${inp}`} />
                </div>
                {instMode === 'college' ? (
                  <>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-700 mb-1">Streams * <span className="font-normal text-slate-400">(Engineering, Management)</span></label>
                      <input placeholder="Streams * (Engineering, Management)" value={basic.streams} onChange={(e) => setBasic({ ...basic, streams: e.target.value })} className={`w-full ${inp}`} />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-700 mb-1">Specialties <span className="font-normal text-slate-400">(Overview &amp; Courses)</span></label>
                      <input placeholder="AI & ML, CSE, Finance" value={basic.specialties} onChange={(e) => setBasic({ ...basic, specialties: e.target.value })} className={`w-full ${inp}`} />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-700 mb-1">Institution Type <span className="font-normal text-slate-400">(Hero Eyebrow)</span></label>
                      <select value={basic.institution_type} onChange={(e) => setBasic({ ...basic, institution_type: e.target.value })} className={`w-full ${inp}`}>
                        <option value="University">University</option>
                        <option value="Autonomous">Autonomous</option>
                        <option value="Affiliated College">Affiliated College</option>
                        <option value="Deemed">Deemed</option>
                        <option value="Institute of National Importance">Institute of National Importance</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-700 mb-1">Affiliation</label>
                      <input placeholder="Affiliation" value={basic.affiliation} onChange={(e) => setBasic({ ...basic, affiliation: e.target.value })} className={`w-full ${inp}`} />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-700 mb-1">Accreditation <span className="font-normal text-slate-400">(Hero Badges)</span></label>
                      <input placeholder="NAAC A+, NBA, AICTE" value={basic.accreditation} onChange={(e) => setBasic({ ...basic, accreditation: e.target.value })} className={`w-full ${inp}`} />
                    </div>
                  </>
                ) : (
                  <>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-700 mb-1">Boards</label>
                      <input placeholder="CBSE, ICSE, IB" value={basic.boards} onChange={(e) => setBasic({ ...basic, boards: e.target.value })} className={`w-full ${inp}`} />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-700 mb-1">Boarding Type</label>
                      <select value={basic.boarding_type} onChange={(e) => setBasic({ ...basic, boarding_type: e.target.value })} className={`w-full ${inp}`}>
                        <option value="Full Boarding">Full Boarding</option>
                        <option value="Day Boarding">Day Boarding</option>
                        <option value="Weekly Boarding">Weekly Boarding</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-700 mb-1">Gender Type</label>
                      <select value={basic.gender_type} onChange={(e) => setBasic({ ...basic, gender_type: e.target.value })} className={`w-full ${inp}`}>
                        <option value="Co-ed">Co-ed</option>
                        <option value="Boys Only">Boys Only</option>
                        <option value="Girls Only">Girls Only</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-700 mb-1">Grades Offered</label>
                      <input placeholder="Class IV to XII" value={basic.grades_offered} onChange={(e) => setBasic({ ...basic, grades_offered: e.target.value })} className={`w-full ${inp}`} />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-700 mb-1">Annual Fee Min (INR)</label>
                      <input placeholder="Annual Fee Min (INR)" value={basic.annual_fee_min_inr} onChange={(e) => setBasic({ ...basic, annual_fee_min_inr: e.target.value })} className={`w-full ${inp}`} />
                    </div>
                  </>
                )}
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">Ownership <span className="font-normal text-slate-400">(Quick Facts)</span></label>
                  <select value={basic.ownership} onChange={(e) => setBasic({ ...basic, ownership: e.target.value })} className={`w-full ${inp}`}>
                    <option value="Private">Private</option>
                    <option value="Government">Government</option>
                    <option value="Public-Private">Public-Private</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">Established Year <span className="font-normal text-slate-400">(Hero &amp; Quick Facts)</span></label>
                  <input type="number" placeholder="e.g. 2008" value={basic.established_year} onChange={(e) => setBasic({ ...basic, established_year: e.target.value })} className={`w-full ${inp}`} />
                </div>
                <div className="md:col-span-3">
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">About / Overview * <span className="font-normal text-slate-400">(Overview Tab — About Card)</span></label>
                  <textarea placeholder="About / Overview *" value={basic.description} onChange={(e) => setBasic({ ...basic, description: e.target.value })} className={`w-full h-24 ${inp}`} />
                </div>
                <div className="md:col-span-3">
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">Campus &amp; Environment <span className="font-normal text-slate-400">(Overview Tab — Campus Card)</span></label>
                  <textarea placeholder="Campus Description" value={basic.campus_description} onChange={(e) => setBasic({ ...basic, campus_description: e.target.value })} className={`w-full h-20 ${inp}`} />
                </div>
              </div>
            )}

            {activeTab === 2 && (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">Country *</label>
                  <input required placeholder="Country *" value={basic.country} onChange={(e) => setBasic({ ...basic, country: e.target.value })} className={`w-full ${inp}`} />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">State *</label>
                  <input required placeholder="State *" value={basic.state} onChange={(e) => setBasic({ ...basic, state: e.target.value })} className={`w-full ${inp}`} />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">City *</label>
                  <input required placeholder="City *" value={basic.city} onChange={(e) => setBasic({ ...basic, city: e.target.value })} className={`w-full ${inp}`} />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">Locality</label>
                  <input placeholder="Locality" value={basic.locality} onChange={(e) => setBasic({ ...basic, locality: e.target.value })} className={`w-full ${inp}`} />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">Pincode</label>
                  <input placeholder="Pincode (6 digits)" value={basic.pincode} onChange={(e) => setBasic({ ...basic, pincode: e.target.value })} className={`w-full ${inp}`} />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">Official Website URL</label>
                  <input placeholder="https://..." value={basic.website} onChange={(e) => setBasic({ ...basic, website: e.target.value })} className={`w-full ${inp}`} />
                </div>
                <div className="md:col-span-3">
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">Full Address <span className="font-normal text-slate-400">(Campus &amp; Contact Tab)</span></label>
                  <textarea placeholder="Full Address" value={basic.address} onChange={(e) => setBasic({ ...basic, address: e.target.value })} className={`w-full h-16 ${inp}`} />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">Latitude</label>
                  <input placeholder="Latitude" value={basic.latitude} onChange={(e) => setBasic({ ...basic, latitude: e.target.value })} className={`w-full ${inp}`} />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">Longitude</label>
                  <input placeholder="Longitude" value={basic.longitude} onChange={(e) => setBasic({ ...basic, longitude: e.target.value })} className={`w-full ${inp}`} />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">Primary Phone</label>
                  <input placeholder="Primary Phone" value={basic.phone} onChange={(e) => setBasic({ ...basic, phone: e.target.value })} className={`w-full ${inp}`} />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">Primary Email</label>
                  <input placeholder="Primary Email" value={basic.email} onChange={(e) => setBasic({ ...basic, email: e.target.value })} className={`w-full ${inp}`} />
                </div>
                <div>
                  <ImageUploadField
                    label="Logo Image (JPG/PNG/WebP)"
                    value={basic.logo_url}
                    onChange={(val) => setBasic({ ...basic, logo_url: val })}
                    placeholder="Logo URL or upload"
                  />
                </div>
                <div>
                  <ImageUploadField
                    label="Cover Banner Image (JPG/PNG/WebP)"
                    value={basic.cover_image_url}
                    onChange={(val) => setBasic({ ...basic, cover_image_url: val })}
                    placeholder="Cover Banner URL or upload"
                  />
                </div>
              </div>
            )}

            {activeTab === 3 && (
              <div className="space-y-3">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
                  <input placeholder="Label (e.g. campus_size, avg_fee)" value={hlDraft.label} onChange={(e) => setHlDraft({ ...hlDraft, label: e.target.value })} className={inp} />
                  <input placeholder="Value (e.g. 295 Acres)" value={hlDraft.value} onChange={(e) => setHlDraft({ ...hlDraft, value: e.target.value })} className={inp} />
                  <button type="button" onClick={() => { if (hlDraft.label) { setHighlights([...highlights, hlDraft]); setHlDraft({ label: '', value: '' }); } }} className="btn o w-fit">+ Add Highlight Row</button>
                </div>
                {highlights.map((h, i) => (
                  <div key={i} className="flex justify-between p-2.5 bg-blue-50/50 border border-blue-100 rounded-lg text-xs">
                    <span><strong>{h.label}:</strong> {h.value}</span>
                    <button type="button" onClick={() => setHighlights(highlights.filter((_, k) => k !== i))} className="text-red-600">Remove</button>
                  </div>
                ))}
              </div>
            )}

            {activeTab === 4 && (
              <div className="space-y-3">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
                  <input placeholder="Degree * (B.Tech, MBA)" value={cDraft.degree} onChange={(e) => setCDraft({ ...cDraft, degree: e.target.value })} className={inp} />
                  <input placeholder="Specialization" value={cDraft.specialization} onChange={(e) => setCDraft({ ...cDraft, specialization: e.target.value })} className={inp} />
                  <input placeholder="Display Name" value={cDraft.display_name} onChange={(e) => setCDraft({ ...cDraft, display_name: e.target.value })} className={inp} />
                  <select value={cDraft.level} onChange={(e) => setCDraft({ ...cDraft, level: e.target.value })} className={inp}>
                    <option value="UG">UG</option><option value="PG">PG</option><option value="PG Diploma">PG Diploma</option><option value="Integrated">Integrated</option><option value="Doctorate">Doctorate</option>
                  </select>
                  <select value={cDraft.stream} onChange={(e) => setCDraft({ ...cDraft, stream: e.target.value })} className={inp}>
                    <option value="Engineering">Engineering</option><option value="Management">Management</option>
                  </select>
                  <input placeholder="Duration (4 Years)" value={cDraft.duration} onChange={(e) => setCDraft({ ...cDraft, duration: e.target.value })} className={inp} />
                  <input placeholder="Seats" value={cDraft.seats} onChange={(e) => setCDraft({ ...cDraft, seats: e.target.value })} className={inp} />
                  <input placeholder="Exams Accepted (JEE Main, CAT)" value={cDraft.exams_accepted} onChange={(e) => setCDraft({ ...cDraft, exams_accepted: e.target.value })} className={inp} />
                  <input placeholder="Fee Raw Text (₹1.31L/yr)" value={cDraft.fee_raw_text} onChange={(e) => setCDraft({ ...cDraft, fee_raw_text: e.target.value })} className={inp} />
                  <textarea placeholder="Admission Eligibility Criteria" value={cDraft.eligibility} onChange={(e) => setCDraft({ ...cDraft, eligibility: e.target.value })} className={`md:col-span-2 h-16 ${inp}`} />
                  <button type="button" onClick={() => { if (cDraft.degree) { setCourses([...courses, cDraft]); setCDraft({ ...cDraft, degree: '', specialization: '', display_name: '', eligibility: '', fee_raw_text: '' }); } }} className="btn o h-fit w-fit">+ Add Course Row</button>
                </div>
                {courses.map((c, i) => (
                  <div key={i} className="flex justify-between p-2.5 bg-blue-50/50 border border-blue-100 rounded-lg text-xs">
                    <span><strong>{c.display_name || c.degree}</strong> ({c.level} · {c.duration})</span>
                    <button type="button" onClick={() => setCourses(courses.filter((_, k) => k !== i))} className="text-red-600">Remove</button>
                  </div>
                ))}
              </div>
            )}

            {activeTab === 5 && (
              <div className="space-y-3">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
                  <select value={fDraft.fee_type} onChange={(e) => setFDraft({ ...fDraft, fee_type: e.target.value })} className={inp}>
                    <option value="tuition">tuition</option><option value="hostel">hostel</option><option value="mess">mess</option><option value="security_deposit">security_deposit</option><option value="application">application</option><option value="exam">exam</option><option value="other">other</option>
                  </select>
                  <input placeholder="Label * (B.Tech)" value={fDraft.label} onChange={(e) => setFDraft({ ...fDraft, label: e.target.value })} className={inp} />
                  <input placeholder="Category (All)" value={fDraft.category} onChange={(e) => setFDraft({ ...fDraft, category: e.target.value })} className={inp} />
                  <input placeholder="Annual Fee Min (INR)" value={fDraft.annual_fee_min_inr} onChange={(e) => setFDraft({ ...fDraft, annual_fee_min_inr: e.target.value })} className={inp} />
                  <input placeholder="Total Fee Min (INR)" value={fDraft.total_fee_min_inr} onChange={(e) => setFDraft({ ...fDraft, total_fee_min_inr: e.target.value })} className={inp} />
                  <input placeholder="Raw Text" value={fDraft.raw_text} onChange={(e) => setFDraft({ ...fDraft, raw_text: e.target.value })} className={inp} />
                  <button type="button" onClick={() => { if (fDraft.label) { setFees([...fees, fDraft]); setFDraft({ ...fDraft, label: '', raw_text: '' }); } }} className="btn o w-fit">+ Add Fee Row</button>
                </div>
                {fees.map((f, i) => (
                  <div key={i} className="flex justify-between p-2.5 bg-blue-50/50 border border-blue-100 rounded-lg text-xs">
                    <span><strong>{f.label}</strong> ({f.fee_type}) — {f.raw_text || f.annual_fee_min_inr}</span>
                    <button type="button" onClick={() => setFees(fees.filter((_, k) => k !== i))} className="text-red-600">Remove</button>
                  </div>
                ))}
              </div>
            )}

            {activeTab === 6 && (
              <div className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-4 gap-2">
                  <input placeholder="Exam (JEE Main, CAT)" value={exDraft.exam} onChange={(e) => setExDraft({ ...exDraft, exam: e.target.value })} className={inp} />
                  <input placeholder="Event" value={exDraft.event} onChange={(e) => setExDraft({ ...exDraft, event: e.target.value })} className={inp} />
                  <input placeholder="Date Text" value={exDraft.date_text} onChange={(e) => setExDraft({ ...exDraft, date_text: e.target.value })} className={inp} />
                  <button type="button" onClick={() => { if (exDraft.exam) { setExams([...exams, exDraft]); setExDraft({ exam: '', event: '', date_text: '' }); } }} className="btn o w-fit">+ Add Exam</button>
                </div>
                {exams.map((ex, i) => (
                  <div key={i} className="flex justify-between p-2.5 bg-blue-50/50 border border-blue-100 rounded-lg text-xs">
                    <span><strong>{ex.exam || ex.name}</strong>{ex.event ? ` · ${ex.event}` : ''}{ex.date_text ? ` — ${ex.date_text}` : ''}</span>
                    <button type="button" onClick={() => setExams(exams.filter((_, k) => k !== i))} className="text-red-600 cursor-pointer">Remove</button>
                  </div>
                ))}
                <div className="grid grid-cols-1 md:grid-cols-4 gap-2 pt-2 border-t border-slate-200">
                  <input placeholder="Important Date Event" value={dtDraft.event} onChange={(e) => setDtDraft({ ...dtDraft, event: e.target.value })} className={inp} />
                  <input placeholder="Date Text" value={dtDraft.date_text} onChange={(e) => setDtDraft({ ...dtDraft, date_text: e.target.value })} className={inp} />
                  <select value={dtDraft.status} onChange={(e) => setDtDraft({ ...dtDraft, status: e.target.value })} className={inp}>
                    <option value="upcoming">upcoming</option><option value="ongoing">ongoing</option><option value="closed">closed</option>
                  </select>
                  <button type="button" onClick={() => { if (dtDraft.event) { setDates([...dates, dtDraft]); setDtDraft({ ...dtDraft, event: '', date_text: '' }); } }} className="btn o w-fit">+ Add Date</button>
                </div>
                {dates.map((d, i) => (
                  <div key={i} className="flex justify-between p-2.5 bg-blue-50/50 border border-blue-100 rounded-lg text-xs">
                    <span><strong>{d.event}</strong> — {d.date_text} ({d.status || 'upcoming'})</span>
                    <button type="button" onClick={() => setDates(dates.filter((_, k) => k !== i))} className="text-red-600 cursor-pointer">Remove</button>
                  </div>
                ))}
              </div>
            )}

            {activeTab === 7 && (
              <div className="space-y-3">
                <div className="grid grid-cols-1 md:grid-cols-4 gap-2">
                  <input placeholder="Exam" value={ctDraft.exam} onChange={(e) => setCtDraft({ ...ctDraft, exam: e.target.value })} className={inp} />
                  <input placeholder="Year" value={ctDraft.year} onChange={(e) => setCtDraft({ ...ctDraft, year: e.target.value })} className={inp} />
                  <input placeholder="Round" value={ctDraft.round} onChange={(e) => setCtDraft({ ...ctDraft, round: e.target.value })} className={inp} />
                  <input placeholder="Course" value={ctDraft.course} onChange={(e) => setCtDraft({ ...ctDraft, course: e.target.value })} className={inp} />
                  <input placeholder="Category" value={ctDraft.category} onChange={(e) => setCtDraft({ ...ctDraft, category: e.target.value })} className={inp} />
                  <input placeholder="Opening Rank" value={ctDraft.opening_rank} onChange={(e) => setCtDraft({ ...ctDraft, opening_rank: e.target.value })} className={inp} />
                  <input placeholder="Closing Rank" value={ctDraft.closing_rank} onChange={(e) => setCtDraft({ ...ctDraft, closing_rank: e.target.value })} className={inp} />
                  <button type="button" onClick={() => { if (ctDraft.exam) { setCutoffs([...cutoffs, ctDraft]); setCtDraft({ ...ctDraft, course: '', opening_rank: '', closing_rank: '' }); } }} className="btn o w-fit">+ Add Cutoff</button>
                </div>
                {cutoffs.map((c, i) => (
                  <div key={i} className="flex justify-between p-2.5 bg-blue-50/50 border border-blue-100 rounded-lg text-xs">
                    <span>{c.exam} {c.year} · {c.course} ({c.category}) — {c.closing_rank}</span>
                    <button type="button" onClick={() => setCutoffs(cutoffs.filter((_, k) => k !== i))} className="text-red-600">Remove</button>
                  </div>
                ))}
              </div>
            )}

            {activeTab === 8 && (
              <div className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-4 gap-2">
                  <input placeholder="Highest Package (LPA)" value={basic.highest_package_lpa} onChange={(e) => setBasic({ ...basic, highest_package_lpa: e.target.value })} className={inp} />
                  <input placeholder="Average Package (LPA)" value={basic.average_package_lpa} onChange={(e) => setBasic({ ...basic, average_package_lpa: e.target.value })} className={inp} />
                  <input placeholder="Median Package (LPA)" value={basic.median_package_lpa} onChange={(e) => setBasic({ ...basic, median_package_lpa: e.target.value })} className={inp} />
                  <input placeholder="Placement %" value={basic.placement_percent} onChange={(e) => setBasic({ ...basic, placement_percent: e.target.value })} className={inp} />
                </div>
                <div className="grid grid-cols-1 md:grid-cols-4 gap-2">
                  <input placeholder="Year (2025)" value={pDraft.year} onChange={(e) => setPDraft({ ...pDraft, year: e.target.value })} className={inp} />
                  <input placeholder="Course" value={pDraft.course} onChange={(e) => setPDraft({ ...pDraft, course: e.target.value })} className={inp} />
                  <input placeholder="Highest LPA" value={pDraft.highest_package_lpa} onChange={(e) => setPDraft({ ...pDraft, highest_package_lpa: e.target.value })} className={inp} />
                  <button type="button" onClick={() => { if (pDraft.year) { setPlacements([...placements, pDraft]); setPDraft({ ...pDraft, year: '', highest_package_lpa: '' }); } }} className="btn o w-fit">+ Add Placement</button>
                </div>
                {placements.map((p, i) => (
                  <div key={i} className="flex justify-between p-2.5 bg-blue-50/50 border border-blue-100 rounded-lg text-xs">
                    <span><strong>{p.year}</strong> · {p.course || 'Overall'} — Highest: {p.highest_package_lpa || '—'} LPA {p.average_package_lpa ? `· Avg: ${p.average_package_lpa} LPA` : ''}</span>
                    <button type="button" onClick={() => setPlacements(placements.filter((_, k) => k !== i))} className="text-red-600 cursor-pointer">Remove</button>
                  </div>
                ))}
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">Top Recruiters (comma-separated)</label>
                  <input placeholder="Top Recruiters (comma-separated: Google, Microsoft, Apple)" value={recruitersText} onChange={(e) => setRecruitersText(e.target.value)} className={`w-full ${inp}`} />
                </div>
              </div>
            )}

            {activeTab === 9 && (
              <div className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-4 gap-2">
                  <input placeholder="Ranking Agency (NIRF)" value={rkDraft.agency} onChange={(e) => setRkDraft({ ...rkDraft, agency: e.target.value })} className={inp} />
                  <input placeholder="Year" value={rkDraft.year} onChange={(e) => setRkDraft({ ...rkDraft, year: e.target.value })} className={inp} />
                  <input placeholder="Rank" value={rkDraft.rank} onChange={(e) => setRkDraft({ ...rkDraft, rank: e.target.value })} className={inp} />
                  <button type="button" onClick={() => { if (rkDraft.rank) { setRankings([...rankings, rkDraft]); setRkDraft({ ...rkDraft, rank: '' }); } }} className="btn o w-fit">+ Add Ranking</button>
                </div>
                {rankings.map((rk, i) => (
                  <div key={i} className="flex justify-between p-2 bg-blue-50/50 border border-blue-100 rounded-lg text-xs">
                    <span><strong>{rk.agency}</strong> ({rk.year}) — Rank #{rk.rank} {rk.category ? `· ${rk.category}` : ''}</span>
                    <button type="button" onClick={() => setRankings(rankings.filter((_, k) => k !== i))} className="text-red-600 cursor-pointer">Remove</button>
                  </div>
                ))}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
                  <input placeholder="Scholarship Name" value={scDraft.name} onChange={(e) => setScDraft({ ...scDraft, name: e.target.value })} className={inp} />
                  <input placeholder="Amount" value={scDraft.amount_raw} onChange={(e) => setScDraft({ ...scDraft, amount_raw: e.target.value })} className={inp} />
                  <button type="button" onClick={() => { if (scDraft.name) { setScholarships([...scholarships, scDraft]); setScDraft({ name: '', amount_raw: '', eligibility: '', details: '' }); } }} className="btn o w-fit">+ Add Scholarship</button>
                </div>
                {scholarships.map((sc, i) => (
                  <div key={i} className="flex justify-between p-2 bg-blue-50/50 border border-blue-100 rounded-lg text-xs">
                    <span><strong>{sc.name}</strong> {sc.amount_raw ? `— ${sc.amount_raw}` : ''}</span>
                    <button type="button" onClick={() => setScholarships(scholarships.filter((_, k) => k !== i))} className="text-red-600 cursor-pointer">Remove</button>
                  </div>
                ))}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
                  <input placeholder="Facility (Library, Hostel)" value={facDraft.facility} onChange={(e) => setFacDraft({ ...facDraft, facility: e.target.value })} className={inp} />
                  <input placeholder="Description (optional)" value={facDraft.description} onChange={(e) => setFacDraft({ ...facDraft, description: e.target.value })} className={inp} />
                  <button type="button" onClick={() => { if (facDraft.facility) { setFacilities([...facilities, facDraft]); setFacDraft({ facility: '', description: '' }); } }} className="btn o w-fit">+ Add Facility</button>
                </div>
                {facilities.map((fc, i) => (
                  <div key={i} className="flex justify-between p-2 bg-blue-50/50 border border-blue-100 rounded-lg text-xs">
                    <span><strong>{fc.facility || fc.name}</strong>{fc.description ? ` — ${fc.description}` : ''}</span>
                    <button type="button" onClick={() => setFacilities(facilities.filter((_, k) => k !== i))} className="text-red-600 cursor-pointer">Remove</button>
                  </div>
                ))}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
                  <input placeholder="FAQ Question" value={fqDraft.question} onChange={(e) => setFqDraft({ ...fqDraft, question: e.target.value })} className={inp} />
                  <input placeholder="FAQ Answer" value={fqDraft.answer} onChange={(e) => setFqDraft({ ...fqDraft, answer: e.target.value })} className={inp} />
                  <button type="button" onClick={() => { if (fqDraft.question) { setFaqs([...faqs, fqDraft]); setFqDraft({ question: '', answer: '' }); } }} className="btn o w-fit">+ Add FAQ</button>
                </div>
                {faqs.map((fq, i) => (
                  <div key={i} className="flex justify-between gap-2 p-2 bg-blue-50/50 border border-blue-100 rounded-lg text-xs">
                    <div><strong>Q: {fq.question}</strong><div className="text-slate-600">{fq.answer}</div></div>
                    <button type="button" onClick={() => setFaqs(faqs.filter((_, k) => k !== i))} className="text-red-600 shrink-0 cursor-pointer">Remove</button>
                  </div>
                ))}
              </div>
            )}

            {activeTab === 10 && (
              <div className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-4 gap-2">
                  <select value={conDraft.type} onChange={(e) => setConDraft({ ...conDraft, type: e.target.value })} className={inp}>
                    <option value="phone">phone</option><option value="email">email</option>
                  </select>
                  <input placeholder="Phone / Email Value" value={conDraft.value} onChange={(e) => setConDraft({ ...conDraft, value: e.target.value })} className={inp} />
                  <input placeholder="Role (admissions)" value={conDraft.role} onChange={(e) => setConDraft({ ...conDraft, role: e.target.value })} className={inp} />
                  <button type="button" onClick={() => { if (conDraft.value) { setContacts([...contacts, conDraft]); setConDraft({ ...conDraft, value: '' }); } }} className="btn o w-fit">+ Add Contact</button>
                </div>
                {contacts.map((ct, i) => (
                  <div key={i} className="flex justify-between p-2 bg-blue-50/50 border border-blue-100 rounded-lg text-xs">
                    <span><strong>{ct.type}</strong> ({ct.role || 'general'}): {ct.value}</span>
                    <button type="button" onClick={() => setContacts(contacts.filter((_, k) => k !== i))} className="text-red-600 cursor-pointer">Remove</button>
                  </div>
                ))}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
                  <input placeholder="Instagram URL" value={socials.instagram} onChange={(e) => setSocials({ ...socials, instagram: e.target.value })} className={inp} />
                  <input placeholder="LinkedIn URL" value={socials.linkedin} onChange={(e) => setSocials({ ...socials, linkedin: e.target.value })} className={inp} />
                  <input placeholder="YouTube URL" value={socials.youtube} onChange={(e) => setSocials({ ...socials, youtube: e.target.value })} className={inp} />
                  <input placeholder="Twitter/X URL" value={socials.twitter} onChange={(e) => setSocials({ ...socials, twitter: e.target.value })} className={inp} />
                  <input placeholder="Facebook URL" value={socials.facebook} onChange={(e) => setSocials({ ...socials, facebook: e.target.value })} className={inp} />
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
                  <input placeholder="Brochure Title" value={docDraft.title} onChange={(e) => setDocDraft({ ...docDraft, title: e.target.value })} className={inp} />
                  <input placeholder="Brochure PDF URL" value={docDraft.url} onChange={(e) => setDocDraft({ ...docDraft, url: e.target.value })} className={inp} />
                  <button type="button" onClick={() => { if (docDraft.url) { setDocuments([...documents, docDraft]); setDocDraft({ title: '', url: '' }); } }} className="btn o w-fit">+ Add Document</button>
                </div>
                {documents.map((dc, i) => (
                  <div key={i} className="flex justify-between p-2 bg-blue-50/50 border border-blue-100 rounded-lg text-xs">
                    <span><strong>{dc.title || 'Document'}</strong> — {dc.url}</span>
                    <button type="button" onClick={() => setDocuments(documents.filter((_, k) => k !== i))} className="text-red-600 cursor-pointer">Remove</button>
                  </div>
                ))}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-2 items-end">
                  <select value={imgDraft.kind} onChange={(e) => setImgDraft({ ...imgDraft, kind: e.target.value })} className={inp}>
                    <option value="gallery">gallery</option><option value="cover">cover</option><option value="logo">logo</option>
                  </select>
                  <div className="md:col-span-2">
                    <ImageUploadField
                      label="Upload or Paste Image URL"
                      value={imgDraft.url}
                      onChange={(url) => {
                        if (url) {
                          setImages((prev) => [...prev, { kind: imgDraft.kind, url }]);
                          setImgDraft({ kind: imgDraft.kind, url: '' });
                        }
                      }}
                      placeholder="Upload photo or paste URL"
                    />
                  </div>
                </div>
                {images.length > 0 && (
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {images.map((im, i) => (
                      <div key={i} className="relative rounded-lg border border-slate-200 bg-slate-50 overflow-hidden p-1.5 text-[10px]">
                        <img src={im.url || im.image} alt={im.kind || 'Image'} className="w-full h-16 object-cover rounded mb-1" />
                        <div className="flex justify-between items-center">
                          <span className="font-semibold uppercase text-slate-600">{im.kind || 'gallery'}</span>
                          <button type="button" onClick={() => setImages(images.filter((_, k) => k !== i))} className="text-red-600 font-bold cursor-pointer">Remove</button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2 pt-2 border-t border-slate-200">
                  <select value={basic.status} onChange={(e) => setBasic({ ...basic, status: e.target.value })} className={inp}>
                    <option value="published">Published</option><option value="draft">Draft</option><option value="archived">Archived</option>
                  </select>
                  <label className="flex items-center gap-2 text-sm px-2">
                    <input type="checkbox" checked={basic.is_verified} onChange={(e) => setBasic({ ...basic, is_verified: e.target.checked })} />
                    Verified Institution
                  </label>
                  <input placeholder="SEO Title Override" value={basic.seo_title} onChange={(e) => setBasic({ ...basic, seo_title: e.target.value })} className={inp} />
                  <input placeholder="Source URL" value={basic.source_url} onChange={(e) => setBasic({ ...basic, source_url: e.target.value })} className={inp} />
                  <input type="number" step="0.1" min="0" max="5" placeholder="Initial Rating (0 = New)" value={basic.rating} onChange={(e) => setBasic({ ...basic, rating: e.target.value })} className={inp} />
                  <input type="number" min="1" placeholder="Manual Rank (optional)" value={basic.manual_rank} onChange={(e) => setBasic({ ...basic, manual_rank: e.target.value })} className={inp} />
                  <input placeholder="Image Alt Text" value={basic.image_alt_text} onChange={(e) => setBasic({ ...basic, image_alt_text: e.target.value })} className={`md:col-span-2 ${inp}`} />
                  <textarea placeholder="Meta Description Override" value={basic.seo_description} onChange={(e) => setBasic({ ...basic, seo_description: e.target.value })} className={`md:col-span-2 h-16 ${inp}`} />
                </div>
              </div>
            )}
          </>
        )}

        {(importMode === 'excel' || importMode === 'csv') && (
          <div className="p-8 border-2 border-dashed border-blue-200 rounded-xl text-center bg-blue-50/40">
            <input type="file" accept={importMode === 'excel' ? '.xlsx,.xls,.xlsm' : '.csv'} onChange={(e) => setUploadFile(e.target.files?.[0] || null)} className="text-sm" />
          </div>
        )}

        {importMode === 'json' && (
          <div className="space-y-3">
            <input
              type="file"
              accept=".json"
              onChange={async (e) => {
                const file = e.target.files?.[0] || null;
                setUploadFile(file);
                if (file) {
                  try {
                    const parsed = JSON.parse(await file.text());
                    const arr = Array.isArray(parsed) ? parsed : parsed?.colleges || parsed?.rows || [parsed];
                    setPreviewRows(arr);
                  } catch {
                    setPreviewRows([]);
                  }
                } else {
                  setPreviewRows([]);
                }
              }}
              className="text-sm"
            />
            <textarea
              value={jsonText}
              onChange={(e) => {
                const val = e.target.value;
                setJsonText(val);
                try {
                  const parsed = JSON.parse(val);
                  const arr = Array.isArray(parsed) ? parsed : parsed?.colleges || parsed?.rows || [parsed];
                  setPreviewRows(arr);
                } catch {
                  setPreviewRows([]);
                }
              }}
              placeholder='[{"name": "Example", "city": "Pune", "state": "Maharashtra"}]'
              className={`w-full h-36 font-mono text-xs ${inp}`}
            />
          </div>
        )}

        {importMode === 'sql' && (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs text-slate-600">
                Upload a PostgreSQL <code>.sql</code> file or paste SQL INSERT statements below.
              </span>
              <input
                type="file"
                accept=".sql,.txt"
                onChange={(e) => setUploadFile(e.target.files?.[0] || null)}
                className="text-xs text-slate-700"
              />
            </div>
            <textarea
              value={sqlText}
              onChange={(e) => setSqlText(e.target.value)}
              placeholder="INSERT INTO colleges (canonical_key, name, state, city) VALUES (...);"
              className={`w-full h-36 font-mono text-xs ${inp}`}
            />
          </div>
        )}

        {showPreview && (
          <div className="bg-slate-50 border border-blue-200 rounded-xl p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="text-sm font-semibold text-blue-900">
                Preview Before Saving ({importMode === 'form' ? 1 : previewRows.length || (uploadFile ? 1 : 0)} record(s))
              </h4>
              <button type="button" onClick={() => setShowPreview(false)} className="text-xs text-slate-500 hover:underline">
                Close Preview
              </button>
            </div>
            {importMode === 'form' ? (
              <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden text-xs space-y-4 shadow-sm">
                {/* Hero Banner matching /college/iiit-delhi */}
                <div className="bg-[#051028] text-white">
                  {basic.cover_image_url && (
                    <img src={basic.cover_image_url} alt={basic.image_alt_text || basic.name} className="w-full h-40 object-cover opacity-80" />
                  )}
                  <div className="p-5 flex items-start gap-4">
                    {basic.logo_url && <img src={basic.logo_url} alt="Logo" className="w-14 h-14 rounded-xl bg-white p-1 object-contain shrink-0" />}
                    <div className="space-y-1">
                      <div className="flex flex-wrap gap-1.5 text-[10px]">
                        <span className="px-2 py-0.5 rounded bg-cyan-500/20 text-cyan-200 font-semibold">{basic.ownership}</span>
                        <span className="px-2 py-0.5 rounded bg-blue-500/20 text-blue-200 font-semibold">{basic.institution_type}</span>
                        <span className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-200 font-semibold">{sections.join(' & ').toUpperCase()}</span>
                        {basic.is_verified && <span className="px-2 py-0.5 rounded bg-amber-400 text-[#051028] font-bold">✓ Verified</span>}
                      </div>
                      <h4 className="text-lg font-extrabold">{basic.name || 'College Name Not Set'} {basic.popular_name ? `(${basic.popular_name})` : ''}</h4>
                      <div className="text-slate-300">
                        {[basic.locality, basic.city || 'City', basic.state || 'State', basic.pincode].filter(Boolean).join(', ')} · Est. {basic.established_year || '—'} · {basic.affiliation || 'Autonomous'}
                      </div>
                    </div>
                  </div>
                </div>

                <div className="p-5 space-y-4">
                  {/* KPIs Strip */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <div className="p-3 rounded-xl bg-slate-50 border border-slate-200"><div className="text-[10px] text-slate-500">Highest Package</div><div className="font-bold text-slate-900">{basic.highest_package_lpa ? `₹${basic.highest_package_lpa} LPA` : '—'}</div></div>
                    <div className="p-3 rounded-xl bg-slate-50 border border-slate-200"><div className="text-[10px] text-slate-500">Average Package</div><div className="font-bold text-slate-900">{basic.average_package_lpa ? `₹${basic.average_package_lpa} LPA` : '—'}</div></div>
                    <div className="p-3 rounded-xl bg-slate-50 border border-slate-200"><div className="text-[10px] text-slate-500">Placement %</div><div className="font-bold text-slate-900">{basic.placement_percent ? `${basic.placement_percent}%` : '—'}</div></div>
                    <div className="p-3 rounded-xl bg-slate-50 border border-slate-200"><div className="text-[10px] text-slate-500">Rating</div><div className="font-bold text-slate-900">{Number(basic.rating) > 0 ? `★ ${basic.rating}` : 'New (Real Rating)'}</div></div>
                  </div>

                  {/* Overview & Campus Description */}
                  {(basic.description || basic.campus_description) && (
                    <div className="p-4 rounded-xl border border-slate-200 space-y-1">
                      <div className="font-bold text-slate-900">About &amp; Campus Overview</div>
                      {basic.description && <p className="text-slate-600">{basic.description}</p>}
                      {basic.campus_description && <p className="text-slate-500">{basic.campus_description}</p>}
                    </div>
                  )}

                  {/* All Repeater Sections */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <div className="p-3 rounded-xl border border-slate-200">
                      <div className="font-bold text-slate-900 mb-1">Highlights ({highlights.length})</div>
                      {highlights.length ? highlights.map((h, i) => <div key={i}>• <b>{h.label}:</b> {h.value}</div>) : <span className="text-slate-400">None added</span>}
                    </div>
                    <div className="p-3 rounded-xl border border-slate-200">
                      <div className="font-bold text-slate-900 mb-1">Courses ({courses.length})</div>
                      {courses.length ? courses.map((c, i) => <div key={i}>• {c.degree} {c.specialization} ({c.seats || '—'} seats)</div>) : <span className="text-slate-400">None added</span>}
                    </div>
                    <div className="p-3 rounded-xl border border-slate-200">
                      <div className="font-bold text-slate-900 mb-1">Fees ({fees.length})</div>
                      {fees.length ? fees.map((f, i) => <div key={i}>• {f.label || f.fee_type}: ₹{f.amount_min_inr || f.annual_fee_min_inr || '—'}</div>) : <span className="text-slate-400">None added</span>}
                    </div>
                    <div className="p-3 rounded-xl border border-slate-200">
                      <div className="font-bold text-slate-900 mb-1">Exams ({exams.length}) &amp; Cutoffs ({cutoffs.length})</div>
                      <div>{exams.map((x) => x.exam).join(', ') || 'No exams'} · {cutoffs.length} cutoff rows</div>
                    </div>
                    <div className="p-3 rounded-xl border border-slate-200">
                      <div className="font-bold text-slate-900 mb-1">Placements ({placements.length}) &amp; Recruiters</div>
                      <div>{recruitersText || 'No recruiters added'}</div>
                    </div>
                    <div className="p-3 rounded-xl border border-slate-200">
                      <div className="font-bold text-slate-900 mb-1">Rankings ({rankings.length}) &amp; Scholarships ({scholarships.length})</div>
                      {rankings.slice(0, 3).map((rk, i) => <div key={i}>• {rk.agency} #{rk.rank} ({rk.year})</div>)}
                    </div>
                    <div className="p-3 rounded-xl border border-slate-200">
                      <div className="font-bold text-slate-900 mb-1">Facilities ({facilities.length}) &amp; FAQs ({faqs.length})</div>
                      <div>{facilities.map((f) => f.facility || f).join(', ') || 'None added'}</div>
                    </div>
                    <div className="p-3 rounded-xl border border-slate-200">
                      <div className="font-bold text-slate-900 mb-1">Contacts ({contacts.length}), Docs ({documents.length}), Media ({images.length})</div>
                      <div>Email: {basic.email || '—'} · Phone: {basic.phone || '—'} · Web: {basic.website || '—'}</div>
                    </div>
                  </div>

                  {/* SEO Preview */}
                  <div className="p-3 rounded-xl border border-slate-200 bg-slate-50">
                    <div className="text-[10px] font-bold uppercase text-slate-400 mb-1">Google Search Preview</div>
                    <div className="text-blue-700 font-semibold">{basic.seo_title || `${basic.name || 'College'} in ${basic.city || 'City'}, ${basic.state || 'State'} | AdmissionQuest`}</div>
                    <div className="text-slate-600 text-[11px]">{basic.seo_description || basic.description || 'Explore fees, courses, placements, and cutoffs.'}</div>
                  </div>
                </div>
              </div>
            ) : previewRows.length > 0 ? (
              <div className="overflow-x-auto max-h-60 border border-slate-200 rounded-lg bg-white">
                <table className="w-full text-xs text-left">
                  <thead className="bg-slate-100 text-slate-600 border-b border-slate-200">
                    <tr>
                      <th className="py-2 px-3">Name</th>
                      <th className="py-2 px-3">Location</th>
                      <th className="py-2 px-3">Courses</th>
                      <th className="py-2 px-3">Fees</th>
                      <th className="py-2 px-3">Cutoffs</th>
                      <th className="py-2 px-3">Facilities</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {previewRows.slice(0, 10).map((r, i) => (
                      <tr key={i}>
                        <td className="py-1.5 px-3 font-medium text-slate-900">{r.name || r.Name || '—'}</td>
                        <td className="py-1.5 px-3 text-slate-600">
                          {[r.city || r.City, r.state || r.State].filter(Boolean).join(', ') || '—'}
                        </td>
                        <td className="py-1.5 px-3 text-slate-600">{Array.isArray(r.courses) ? r.courses.length : '—'}</td>
                        <td className="py-1.5 px-3 text-slate-600">{Array.isArray(r.fees) ? r.fees.length : '—'}</td>
                        <td className="py-1.5 px-3 text-slate-600">{Array.isArray(r.cutoffs) ? r.cutoffs.length : '—'}</td>
                        <td className="py-1.5 px-3 text-slate-600">{Array.isArray(r.facilities) ? r.facilities.length : '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {previewRows.length > 10 && (
                  <div className="p-2 text-[11px] text-slate-500 text-center bg-slate-50">
                    Showing first 10 of {previewRows.length} institutions ready for batched import.
                  </div>
                )}
              </div>
            ) : (
              <p className="text-xs text-slate-600">
                {uploadFile
                  ? `File "${uploadFile.name}" (${Math.round(uploadFile.size / 1024)} KB) is ready to upload.`
                  : 'Enter form fields or upload a JSON/CSV/Excel file to preview.'}
              </p>
            )}
          </div>
        )}

        {saving && (
          <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 space-y-2">
            <div className="flex items-center justify-between text-xs font-semibold text-blue-900">
              <span>{saveStage || 'Saving to PostgreSQL...'}</span>
              <span className="tabular-nums text-blue-700">{saveProgress}%</span>
            </div>
            <div className="w-full h-2.5 bg-blue-100 rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-blue-600 to-blue-500 transition-all duration-300 rounded-full"
                style={{ width: `${saveProgress}%` }}
              />
            </div>
          </div>
        )}

        <div className="flex flex-wrap justify-between items-center gap-3 pt-2 border-t border-slate-200">
          <button
            type="button"
            onClick={() => setShowPreview((v) => !v)}
            className="btn o text-xs"
          >
            {showPreview ? 'Hide Preview' : 'Preview Before Saving'}
          </button>
          <button type="submit" disabled={saving} className="btn">
            {saving
              ? (ownerApprovalMode ? `Submitting for Approval... ${saveProgress}%` : `Saving to PostgreSQL... ${saveProgress}%`)
              : (ownerApprovalMode ? 'Submit Changes for Super Admin Approval →' : 'Save & Publish to PostgreSQL →')}
          </button>
        </div>
      </form>
      )}
    </div>
  );
};

