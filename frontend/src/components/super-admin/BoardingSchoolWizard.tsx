'use client';

import React, { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { ImageUploadField } from '@/components/ImageUploadField';

interface ClassFeeRow {
  grade_group: string;
  session: string;
  boarding_type: string;
  annual_fee_inr: number | '';
  monthly_fee_inr: number | '';
  one_time_fee_inr: number | '';
  first_year_total?: number | '';
  apply_by: string;
  min_age: string;
  age_as_on?: string;
  is_open: boolean;
  items?: Array<{ fee_type: string; frequency: string; amount: number; refundable?: boolean | null }>;
}

const STANDARD_CLASSES = [
  'Nursery', 'LKG', 'UKG',
  'Class 1', 'Class 2', 'Class 3', 'Class 4', 'Class 5',
  'Class 6', 'Class 7', 'Class 8', 'Class 9', 'Class 10',
  'Class 11', 'Class 12',
];
const ALL_BOARDS = ['CBSE', 'ICSE', 'State Board', 'IB', 'IGCSE', 'Cambridge'];
const ALL_MEDIUMS = ['English', 'Hindi', 'Bilingual (English & Hindi)', 'Regional'];
const COMMON_LANGUAGES = ['English', 'Hindi', 'Sanskrit', 'French', 'German', 'Spanish', 'Urdu', 'Punjabi'];

const FACILITY_CATALOG: Record<string, string[]> = {
  Academics: ['Smart Classrooms', 'Science Labs', 'Physics Lab', 'Chemistry Lab', 'Biology Lab', 'Computer Lab', 'Library', 'Language Lab', 'Robotics Lab', 'Auditorium'],
  Sports: ['Cricket Ground', 'Football Field', 'Basketball Court', 'Swimming Pool', 'Obstacle Course / NCC Ground', 'Indoor Badminton Court', 'Lawn Tennis Court', 'Horse Riding', 'Gymnasium', 'Athletics Track', 'Shooting Range'],
  Residential: ['AC Hostels', 'Non-AC Hostels', 'Hygienic Mess / Dining Hall', '24x7 Power Backup', 'RO Drinking Water', '24x7 Security & CCTV', 'Medical Infirmary & Doctor', 'Laundry Service', 'Pastoral Care & Warden'],
  CoCurricular: ['NDA Preparation Wing', 'SSB Interview Coaching', 'Music & Dance Studios', 'Art & Craft Room', 'Martial Arts', 'Wi-Fi Campus', 'GPS Enabled Buses', 'Debate & Drama Society'],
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

const STEPS_META = [
  { num: 1, label: 'Identity', icon: '🏫' },
  { num: 2, label: 'Location', icon: '📍' },
  { num: 3, label: 'Academics', icon: '📚' },
  { num: 4, label: 'Fee Structure', icon: '₹' },
  { num: 5, label: 'Facilities', icon: '🏛️' },
  { num: 6, label: 'Media & Videos', icon: '📸' },
  { num: 7, label: 'Admissions', icon: '📝' },
  { num: 8, label: 'Results & FAQs', icon: '🏆' },
  { num: 9, label: 'Publish', icon: '🚀' },
];

const DRAFT_KEY = 'aq_admin_boarding_wizard_draft_v2';

export const BoardingSchoolWizard: React.FC<{
  initialData?: any;
  onSaved: (msg: string, createdSlug?: string, createdKind?: string) => Promise<void>;
  onCancel?: () => void;
  ownerApprovalMode?: boolean;
}> = ({ initialData, onSaved, onCancel, ownerApprovalMode }) => {
  const isEdit = Boolean(initialData?.id);
  const [step, setStep] = useState(1);
  const [saving, setSaving] = useState(false);
  const [showPreview, setShowPreview] = useState(false);
  const [err, setErr] = useState('');
  const [draftSavedTime, setDraftSavedTime] = useState<string | null>(null);

  // Step 1: Identity & Classification
  const [boardingType, setBoardingType] = useState(initialData?.boarding_type || 'Full Boarding');
  const [genderType, setGenderType] = useState(initialData?.gender_type || 'Co-ed');
  const [name, setName] = useState(initialData?.name || '');
  const [popularName, setPopularName] = useState(initialData?.popular_name || '');
  const [slug, setSlug] = useState(initialData?.slug || '');
  const [branchName, setBranchName] = useState(initialData?.branch_name || '');
  const [isMainCampus, setIsMainCampus] = useState(initialData?.is_main_campus ?? true);
  const [founded, setFounded] = useState(initialData?.established_year ? String(initialData.established_year) : '');
  const [affiliationNo, setAffiliationNo] = useState(initialData?.affiliation_no || '');
  const [ownership, setOwnership] = useState(initialData?.ownership || 'Private');
  const [boards, setBoards] = useState<string[]>(initialData?.boards?.length ? initialData.boards : ['CBSE']);
  const [medium, setMedium] = useState(initialData?.medium_of_instruction || 'English');
  const [languages, setLanguages] = useState<string[]>(initialData?.languages?.length ? initialData.languages : ['English', 'Hindi', 'Sanskrit']);
  const [country, setCountry] = useState(initialData?.country || 'India');
  const [minGrade, setMinGrade] = useState(initialData?.min_grade || '');
  const [maxGrade, setMaxGrade] = useState(initialData?.max_grade || '');
  const [admissionFeeInr, setAdmissionFeeInr] = useState(initialData?.admission_fee_inr ? String(initialData.admission_fee_inr) : '');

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
  const [campusAcres, setCampusAcres] = useState(
    initialData?.campus_area_acres ? String(initialData.campus_area_acres) : initialData?.campus_size || ''
  );
  const [foodOptions, setFoodOptions] = useState(initialData?.food_options || '');
  const [description, setDescription] = useState(initialData?.description || '');
  const [about, setAbout] = useState(initialData?.about || '');
  const [highlights, setHighlights] = useState<string[]>(initialData?.highlights || []);
  const [newHighlight, setNewHighlight] = useState('');
  const [awards, setAwards] = useState<string[]>(initialData?.awards || []);
  const [newAward, setNewAward] = useState('');

  // Step 4: Fees & Class-wise Fee Structure (Gurukul exact model)
  const [feeMin, setFeeMin] = useState(initialData?.annual_fee_min_inr ? String(initialData.annual_fee_min_inr) : '');
  const [feeMax, setFeeMax] = useState(initialData?.annual_fee_max_inr ? String(initialData.annual_fee_max_inr) : '');
  const [applicationFee, setApplicationFee] = useState(initialData?.application_fee ? String(initialData.application_fee) : '');
  const [feeLabel, setFeeLabel] = useState(initialData?.fee_label || 'per year, incl. boarding (indicative)');
  const [feesNote, setFeesNote] = useState(
    initialData?.fees_note ||
      'Fees shown are approximate for {session}. Includes tuition, hostel accommodation, and mess charges.'
  );
  const [classFees, setClassFees] = useState<ClassFeeRow[]>(
    (initialData?.fees?.length ? initialData.fees : initialData?.class_fees?.length ? initialData.class_fees : []).map((f: any) => ({
      grade_group: f.grade_group || f.class_name || 'All',
      session: f.session || f.fee_session || '2027-28',
      boarding_type: f.boarding_type || initialData?.boarding_type || 'Full Boarding',
      annual_fee_inr: f.annual_fee_inr ?? f.annual_fee ?? f.amount_min_inr ?? '',
      monthly_fee_inr: f.monthly_fee_inr ?? f.monthly_fee ?? '',
      one_time_fee_inr: f.one_time_fee_inr ?? f.one_time_fee ?? '',
      first_year_total: f.first_year_total ?? '',
      apply_by: f.apply_by || '',
      min_age: f.min_age || '',
      age_as_on: f.age_as_on || '',
      is_open: f.is_open ?? f.admissions_open ?? true,
      items: Array.isArray(f.items) ? f.items : [],
    }))
  );
  const [manualFeeClass, setManualFeeClass] = useState('');
  const [manualFeeSession, setManualFeeSession] = useState('2027-28');
  const [manualFeeAnnual, setManualFeeAnnual] = useState<number | ''>('');
  const [manualFeeMonthly, setManualFeeMonthly] = useState<number | ''>('');
  const [manualFeeOneTime, setManualFeeOneTime] = useState<number | ''>('');
  const [manualFeeApplyBy, setManualFeeApplyBy] = useState('30 Nov 2026');
  const [manualFeeMinAge, setManualFeeMinAge] = useState('');
  const [manualFeeOpen, setManualFeeOpen] = useState(true);

  // Step 5: Categorized Facilities
  const [facilities, setFacilities] = useState<{ category: string; facility: string }[]>(() => {
    if (Array.isArray(initialData?.facilities) && initialData.facilities.length) {
      return initialData.facilities.map((f: any) =>
        typeof f === 'string' ? { category: 'general', facility: f } : { category: f.category || 'general', facility: f.facility }
      );
    }
    if (initialData?.facility_groups && typeof initialData.facility_groups === 'object') {
      const out: { category: string; facility: string }[] = [];
      for (const [cat, items] of Object.entries(initialData.facility_groups)) {
        if (Array.isArray(items)) {
          items.forEach((item) => out.push({ category: cat, facility: String(item) }));
        }
      }
      return out;
    }
    return [];
  });
  const [customFacility, setCustomFacility] = useState('');

  // Step 6: Media, Gallery & Videos
  const [logoUrl, setLogoUrl] = useState(initialData?.logo_url || '');
  const [coverUrl, setCoverUrl] = useState(initialData?.cover_image_url || '');
  const [images, setImages] = useState<{ kind: string; url: string }[]>(
    initialData?.images?.length
      ? initialData.images.map((im: any) =>
          typeof im === 'string' ? { kind: 'gallery', url: im } : { kind: im.kind || 'gallery', url: im.url || im.image }
        )
      : []
  );
  const [newImg, setNewImg] = useState({ kind: 'Campus Overview', url: '' });
  const [bulkUploading, setBulkUploading] = useState(false);

  const handleBulkMediaFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setBulkUploading(true);
    setErr('');
    try {
      const uploadedGallery: { kind: string; url: string }[] = [];
      for (const file of Array.from(files)) {
        if (!file.type.startsWith('image/')) continue;
        const fd = new FormData();
        fd.append('file', file);
        const res = await api.post('/sections/upload-media/', fd, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
        const url = res.data?.url;
        if (!url) continue;
        const fname = file.name.toLowerCase();
        if (fname.startsWith('logo')) {
          setLogoUrl(url);
        } else if (fname.startsWith('cover')) {
          setCoverUrl(url);
        } else {
          uploadedGallery.push({ kind: file.name.replace(/\.[^.]+$/, ''), url });
        }
      }
      if (uploadedGallery.length > 0) {
        setImages((prev) => [...prev, ...uploadedGallery]);
      }
    } catch (e: any) {
      setErr(e?.response?.data?.error || 'Bulk image upload failed. Please try again.');
    } finally {
      setBulkUploading(false);
    }
  };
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
  const [isFeatured, setIsFeatured] = useState(initialData?.is_featured ?? false);
  const [manualRank, setManualRank] = useState(initialData?.manual_rank ? String(initialData.manual_rank) : '');
  const [rating, setRating] = useState(initialData?.rating ? String(initialData.rating) : '0');
  const [hostel, setHostel] = useState(initialData?.hostel ?? true);
  const [international, setInternational] = useState(initialData?.international ?? false);
  const [partner, setPartner] = useState(initialData?.partner ?? false);
  const [seoTitle, setSeoTitle] = useState(initialData?.seo_title || '');
  const [seoDesc, setSeoDesc] = useState(initialData?.seo_description || '');
  const [focusKeyword, setFocusKeyword] = useState(initialData?.focus_keyword || '');
  const [canonicalUrl, setCanonicalUrl] = useState(initialData?.canonical_url || '');
  const [metaRobots, setMetaRobots] = useState(initialData?.meta_robots || 'index, follow');
  const [imageAltText, setImageAltText] = useState(initialData?.image_alt_text || '');

  // Restore draft on mount for new schools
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
          if (Array.isArray(d.classFees)) setClassFees(d.classFees);
          setDraftSavedTime('Restored saved draft from browser storage');
        }
      }
    } catch {}
  }, [isEdit]);

  const saveDraft = () => {
    try {
      localStorage.setItem(DRAFT_KEY, JSON.stringify({ name, city, state, classFees }));
      setDraftSavedTime(`Draft saved at ${new Date().toLocaleTimeString()}`);
    } catch {}
  };

  const clearDraft = () => {
    localStorage.removeItem(DRAFT_KEY);
    setName('');
    setSlug('');
    setCity('');
    setState('');
    setClassFees([]);
    setDraftSavedTime('Draft cleared');
    setStep(1);
  };

  const toggleArr = (arr: string[], setArr: (v: string[]) => void, val: string) => {
    setArr(arr.includes(val) ? arr.filter((x) => x !== val) : [...arr, val]);
  };

  const toggleFacility = (category: string, facility: string) => {
    const exists = facilities.some((f) => f.facility === facility);
    setFacilities(exists ? facilities.filter((f) => f.facility !== facility) : [...facilities, { category, facility }]);
  };

  const handleManualAddClassFee = () => {
    if (!manualFeeClass.trim()) {
      setErr('Please enter Class / Grade Name before adding a fee row.');
      return;
    }
    const annual = Number(manualFeeAnnual || feeMin || 0);
    const monthly = manualFeeMonthly ? Number(manualFeeMonthly) : annual ? Math.round(annual / 12) : 0;
    const oneTime = Number(manualFeeOneTime || 0);
    setErr('');
    setClassFees((prev) => [
      ...prev,
      {
        grade_group: manualFeeClass.trim(),
        session: manualFeeSession || academicSession || '2027-28',
        boarding_type: boardingType,
        annual_fee_inr: annual || '',
        monthly_fee_inr: monthly || '',
        one_time_fee_inr: oneTime || '',
        apply_by: manualFeeApplyBy.trim(),
        min_age: manualFeeMinAge.trim(),
        is_open: manualFeeOpen,
      },
    ]);
    setManualFeeClass('');
    setManualFeeAnnual('');
    setManualFeeMonthly('');
    setManualFeeOneTime('');
    setManualFeeMinAge('');
  };

  const autoGenerateClassFees = () => {
    const classesToUse = selectedClasses.length ? selectedClasses : ['Class 4', 'Class 5', 'Class 6', 'Class 7', 'Class 8', 'Class 9', 'Class 10', 'Class 11', 'Class 12'];
    const baseMin = Number(feeMin || 200000);
    const baseMax = Number(feeMax || baseMin + 40000);
    const stepAmt = classesToUse.length > 1 ? Math.round((baseMax - baseMin) / (classesToUse.length - 1)) : 0;
    const generated: ClassFeeRow[] = classesToUse.map((cl, idx) => {
      const annual = baseMin + stepAmt * idx;
      return {
        grade_group: cl,
        session: academicSession || '2027-28',
        boarding_type: boardingType,
        annual_fee_inr: annual,
        monthly_fee_inr: Math.round(annual / 12),
        one_time_fee_inr: Number(applicationFee || 15000),
        apply_by: deadlineDate || '30 Nov 2026',
        min_age: '',
        is_open: true,
      };
    });
    setClassFees(generated);
  };

  const updateClassFee = (idx: number, patch: Partial<ClassFeeRow>) => {
    setClassFees((prev) => prev.map((r, i) => (i === idx ? { ...r, ...patch } : r)));
  };

  const handleSave = async () => {
    if (!name.trim()) {
      setErr('School Name is required (Step 1: Identity).');
      setStep(1);
      return;
    }
    if (!city.trim() || !state.trim()) {
      setErr('City and State are required (Step 2: Location).');
      setStep(2);
      return;
    }
    setSaving(true);
    setErr('');
    try {
      const parsedAcres = parseFloat(campusAcres);
      const facilityGroupsPayload: Record<string, string[]> = {};
      facilities.forEach((fc) => {
        const cat = fc.category || 'general';
        if (!facilityGroupsPayload[cat]) facilityGroupsPayload[cat] = [];
        if (!facilityGroupsPayload[cat].includes(fc.facility)) {
          facilityGroupsPayload[cat].push(fc.facility);
        }
      });
      const payload = {
        name: name.trim(),
        popular_name: popularName.trim(),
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
        country: country.trim() || 'India',
        min_grade: minGrade.trim() || (selectedClasses[0] || ''),
        max_grade: maxGrade.trim() || (selectedClasses[selectedClasses.length - 1] || ''),
        established_year: founded ? Number(founded) : null,
        address: address.trim(),
        area: locality.trim(),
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
        student_teacher_ratio: ratio.trim(),
        campus_area_acres: !isNaN(parsedAcres) && isFinite(parsedAcres) ? parsedAcres : null,
        campus_size: campusAcres.trim() ? (isNaN(parsedAcres) ? campusAcres.trim() : `${parsedAcres} Acres`) : '',
        food_options: foodOptions.trim(),
        description: description.trim(),
        about: about.trim(),
        highlights,
        awards,
        annual_fee_min_inr: feeMin ? Number(feeMin) : null,
        annual_fee_max_inr: feeMax ? Number(feeMax) : null,
        admission_fee_inr: admissionFeeInr ? Number(admissionFeeInr) : null,
        application_fee: applicationFee ? Number(applicationFee) : null,
        fee_label: feeLabel.trim(),
        fees_note: feesNote.trim(),
        logo_url: logoUrl.trim(),
        cover_image_url: coverUrl.trim(),
        videos,
        admissions_open: admissionsOpen,
        deadline_date: deadlineDate.trim(),
        urgent_dates: urgentDates,
        admission_steps: admissionSteps,
        documents_required: docsRequired,
        documents_optional: docsOptional,
        show_results: showResults,
        results,
        alumni,
        status,
        is_verified: isVerified,
        is_featured: isFeatured,
        manual_rank: manualRank ? Number(manualRank) : null,
        rating: rating ? Number(rating) : 0,
        hostel,
        international,
        partner,
        seo_title: seoTitle.trim(),
        seo_description: seoDesc.trim(),
        focus_keyword: focusKeyword.trim(),
        canonical_url: canonicalUrl.trim(),
        meta_robots: metaRobots.trim() || 'index, follow',
        image_alt_text: imageAltText.trim(),
        fees: classFees.map((f) => ({
          ...f,
          annual_fee_inr: f.annual_fee_inr ? Number(f.annual_fee_inr) : null,
          monthly_fee_inr: f.monthly_fee_inr ? Number(f.monthly_fee_inr) : null,
          one_time_fee_inr: f.one_time_fee_inr ? Number(f.one_time_fee_inr) : null,
          first_year_total: f.first_year_total ? Number(f.first_year_total) : null,
        })),
        facilities,
        facility_groups: facilityGroupsPayload,
        faqs,
        images,
        social_links: socialLinks,
      };
      let savedSlug = slug.trim();
      if (ownerApprovalMode) {
        await api.post('/auth/owner-changes/', {
          target_type: 'profile',
          action: 'update',
          title: `Full Boarding School Update: ${name}`,
          payload: {
            ...payload,
            institution_id: initialData?.id,
            institution_kind: 'boarding_school',
          },
        });
        await onSaved(
          `Boarding School "${name}" changes submitted for Super Admin approval! Changes will go live only after approval.`,
          savedSlug,
          'boarding_school'
        );
        return;
      }
      if (isEdit) {
        const res = await api.patch(`/boarding-schools/${initialData.slug || initialData.id}/`, payload);
        savedSlug = res.data?.slug || savedSlug;
      } else {
        const res = await api.post('/boarding-schools/', payload);
        savedSlug = res.data?.slug || savedSlug;
        localStorage.removeItem(DRAFT_KEY);
      }
      await onSaved(`Boarding School "${name}" saved successfully!`, savedSlug, 'boarding_school');
    } catch (e: any) {
      setErr(e?.response?.data?.detail || JSON.stringify(e?.response?.data || e?.message || 'Save failed'));
    } finally {
      setSaving(false);
    }
  };

  const inp = 'w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 outline-none focus:border-[#0f1e3d]';
  const lbl = 'block text-[11px] font-semibold text-slate-700 mb-1';

  return (
    <div className="space-y-4">
      {/* Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-3">
        <div>
          <h3 className="text-sm font-bold text-slate-900">
            {isEdit ? `Edit Boarding School: ${initialData.name}` : 'Boarding School Onboarding'}
          </h3>
          <p className="text-[11px] text-slate-500 mt-0.5">
            9-Step Boarding School Profile · Class-wise Fees, Admissions, Results &amp; Alumni
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowPreview(true)}
            className="rounded-lg border border-indigo-300 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-semibold px-3 py-1.5 transition cursor-pointer"
          >
            👁 Preview Before Saving
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={handleSave}
            className="rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold px-3 py-1.5 transition cursor-pointer disabled:opacity-50"
          >
            {saving ? 'Saving...' : isEdit ? 'Update School' : 'Save & Publish'}
          </button>
          <button
            type="button"
            onClick={saveDraft}
            className="rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-medium px-3 py-1.5 transition cursor-pointer"
          >
            Save Draft
          </button>
          {!isEdit && (
            <button
              type="button"
              onClick={clearDraft}
              className="rounded-lg border border-rose-200 bg-white hover:bg-rose-50 text-rose-700 text-xs font-medium px-3 py-1.5 transition cursor-pointer"
            >
              Reset
            </button>
          )}
          {onCancel && (
            <button
              type="button"
              onClick={onCancel}
              className="rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-600 text-xs font-medium px-3 py-1.5 transition cursor-pointer"
            >
              Cancel
            </button>
          )}
        </div>
      </div>

      {draftSavedTime && (
        <div className="text-[11px] font-medium text-emerald-700 bg-emerald-50/70 border border-emerald-200 rounded-lg px-3.5 py-2 flex items-center justify-between">
          <span>{draftSavedTime}</span>
          <span className="text-slate-400">Draft persists locally in browser</span>
        </div>
      )}

      {err && (
        <div className="rounded-lg border border-rose-300 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-800">
          {err}
        </div>
      )}

      {/* 9-Step Underline Navigation Bar */}
      <nav className="flex flex-wrap items-center gap-1 border-b border-slate-200" aria-label="Boarding School Form Steps">
        {STEPS_META.map((s) => (
          <button
            key={s.num}
            type="button"
            onClick={() => setStep(s.num)}
            className={`px-3 py-2 text-xs font-medium border-b-2 transition cursor-pointer ${
              step === s.num
                ? 'border-[#0f1e3d] text-[#0f1e3d] font-semibold'
                : step > s.num
                ? 'border-emerald-500/60 text-emerald-700 hover:text-emerald-900'
                : 'border-transparent text-slate-500 hover:text-slate-800 hover:border-slate-300'
            }`}
          >
            {s.num}. {s.label}
          </button>
        ))}
      </nav>

      {/* STEP 1: IDENTITY & CLASSIFICATION */}
      {step === 1 && (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 space-y-6 shadow-xs">
          <div className="border-b border-slate-100 pb-4">
            <h2 className="text-base font-bold text-slate-900">Step 1: School Identity &amp; Classification</h2>
            <p className="text-xs text-slate-500 mt-0.5">Select boarding type, institutional name, affiliation, and academic foundation.</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className={lbl}>Boarding School Name *</label>
              <input placeholder="e.g. The Doon School" value={name} onChange={(e) => setName(e.target.value)} className={inp} />
            </div>
            <div>
              <label className={lbl}>Popular / Short Name</label>
              <input placeholder="e.g. Doon School" value={popularName} onChange={(e) => setPopularName(e.target.value)} className={inp} />
            </div>
            <div>
              <label className={lbl}>URL Slug (auto if blank)</label>
              <input placeholder="the-doon-school" value={slug} onChange={(e) => setSlug(e.target.value)} className={inp} />
            </div>
            <div>
              <label className={lbl}>Branch / Campus Name</label>
              <input placeholder="Main Campus (optional)" value={branchName} onChange={(e) => setBranchName(e.target.value)} className={inp} />
            </div>
            <div>
              <label className={lbl}>Boarding Type</label>
              <select value={boardingType} onChange={(e) => setBoardingType(e.target.value)} className={inp}>
                <option value="Full Boarding">Full Boarding</option>
                <option value="Day Cum Boarding">Day Cum Boarding</option>
                <option value="Day Boarding">Day Boarding</option>
                <option value="Weekly Boarding">Weekly Boarding</option>
              </select>
            </div>
            <div>
              <label className={lbl}>Gender Type</label>
              <select value={genderType} onChange={(e) => setGenderType(e.target.value)} className={inp}>
                <option value="Co-ed">Co-ed</option>
                <option value="Boys">Boys</option>
                <option value="Girls">Girls</option>
              </select>
            </div>
            <div>
              <label className={lbl}>Ownership</label>
              <select value={ownership} onChange={(e) => setOwnership(e.target.value)} className={inp}>
                <option value="Private">Private</option>
                <option value="Government">Government</option>
                <option value="Trust / Society">Trust / Society</option>
              </select>
            </div>
            <div>
              <label className={lbl}>Founded Year</label>
              <input type="number" placeholder="1935" value={founded} onChange={(e) => setFounded(e.target.value)} className={inp} />
            </div>
            <div>
              <label className={lbl}>Affiliation No.</label>
              <input placeholder="CBSE / ICSE Affiliation Code" value={affiliationNo} onChange={(e) => setAffiliationNo(e.target.value)} className={inp} />
            </div>
            <div>
              <label className={lbl}>Medium of Instruction</label>
              <select value={medium} onChange={(e) => setMedium(e.target.value)} className={inp}>
                {ALL_MEDIUMS.map((m) => <option key={m} value={m}>{m}</option>)}
              </select>
            </div>
          </div>
          <div className="space-y-2">
            <label className={lbl}>Boards Affiliated</label>
            <div className="flex flex-wrap gap-2">
              {ALL_BOARDS.map((b) => (
                <button key={b} type="button" onClick={() => toggleArr(boards, setBoards, b)} className={`px-3 py-1.5 rounded-full text-xs font-semibold border cursor-pointer ${boards.includes(b) ? 'bg-blue-600 text-white border-blue-600' : 'bg-white text-slate-600 border-slate-300'}`}>{b}</button>
              ))}
            </div>
          </div>
          <div className="space-y-2">
            <label className={lbl}>Languages Taught</label>
            <div className="flex flex-wrap gap-2">
              {COMMON_LANGUAGES.map((l) => (
                <button key={l} type="button" onClick={() => toggleArr(languages, setLanguages, l)} className={`px-3 py-1.5 rounded-full text-xs font-semibold border cursor-pointer ${languages.includes(l) ? 'bg-teal-600 text-white border-teal-600' : 'bg-white text-slate-600 border-slate-300'}`}>{l}</button>
              ))}
            </div>
          </div>
          <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700">
            <input type="checkbox" checked={isMainCampus} onChange={(e) => setIsMainCampus(e.target.checked)} /> Main Campus
          </label>
          <div className="flex justify-end pt-4 border-t border-slate-100">
            <button type="button" onClick={() => setStep(2)} className="rounded-xl bg-blue-600 px-6 py-2.5 text-xs font-bold text-white hover:bg-blue-700 transition cursor-pointer">
              Continue to Location &amp; Contact →
            </button>
          </div>
        </div>
      )}

      {/* STEP 2: LOCATION & CONTACT */}
      {step === 2 && (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 space-y-6 shadow-xs">
          <div className="border-b border-slate-100 pb-4">
            <h2 className="text-base font-bold text-slate-900">Step 2: Location, Coordinates &amp; Contact</h2>
            <p className="text-xs text-slate-500 mt-0.5">Phone and Email are stored strictly in Super Admin and never displayed publicly.</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className={lbl}>City *</label>
              <input placeholder="Dehradun" value={city} onChange={(e) => setCity(e.target.value)} className={inp} />
            </div>
            <div>
              <label className={lbl}>State *</label>
              <input placeholder="Uttarakhand" value={state} onChange={(e) => setState(e.target.value)} className={inp} />
            </div>
            <div>
              <label className={lbl}>Locality / Area</label>
              <input placeholder="Mall Road / Sector" value={locality} onChange={(e) => setLocality(e.target.value)} className={inp} />
            </div>
            <div>
              <label className={lbl}>Pincode</label>
              <input placeholder="248001" value={pincode} onChange={(e) => setPincode(e.target.value)} className={inp} />
            </div>
            <div>
              <label className={lbl}>Latitude</label>
              <input placeholder="30.3165" value={lat} onChange={(e) => setLat(e.target.value)} className={inp} />
            </div>
            <div>
              <label className={lbl}>Longitude</label>
              <input placeholder="78.0322" value={lng} onChange={(e) => setLng(e.target.value)} className={inp} />
            </div>
            <div className="md:col-span-3">
              <label className={lbl}>Full Campus Address</label>
              <textarea placeholder="Complete campus street address" value={address} onChange={(e) => setAddress(e.target.value)} className={`h-16 ${inp}`} />
            </div>
            <div>
              <label className={lbl}>Admin-Only Phone</label>
              <input placeholder="+91 ..." value={phone} onChange={(e) => setPhone(e.target.value)} className={inp} />
            </div>
            <div>
              <label className={lbl}>Admin-Only Email</label>
              <input placeholder="admissions@school.edu.in" value={email} onChange={(e) => setEmail(e.target.value)} className={inp} />
            </div>
            <div>
              <label className={lbl}>Official Website URL</label>
              <input placeholder="https://..." value={website} onChange={(e) => setWebsite(e.target.value)} className={inp} />
            </div>
          </div>
          <div className="space-y-2 pt-2 border-t border-slate-100">
            <label className={lbl}>Social Media Links</label>
            <div className="flex flex-wrap gap-2">
              <select value={newSocial.platform} onChange={(e) => setNewSocial({ ...newSocial, platform: e.target.value })} className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs">
                <option value="instagram">Instagram</option><option value="facebook">Facebook</option><option value="youtube">YouTube</option><option value="linkedin">LinkedIn</option><option value="x">X / Twitter</option>
              </select>
              <input placeholder="https://..." value={newSocial.url} onChange={(e) => setNewSocial({ ...newSocial, url: e.target.value })} className="flex-1 min-w-[200px] rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs" />
              <button type="button" onClick={() => { if (newSocial.url) { setSocialLinks([...socialLinks, newSocial]); setNewSocial({ ...newSocial, url: '' }); } }} className="rounded-xl bg-blue-600 text-white px-4 py-2 text-xs font-bold cursor-pointer">+ Add</button>
            </div>
            {socialLinks.map((sl, i) => (
              <div key={i} className="flex justify-between text-xs bg-slate-50 px-3 py-2 rounded-xl border border-slate-200">
                <span><b>{sl.platform}:</b> {sl.url}</span>
                <button type="button" onClick={() => setSocialLinks(socialLinks.filter((_, k) => k !== i))} className="text-rose-600 font-bold cursor-pointer">Remove</button>
              </div>
            ))}
          </div>
          <div className="flex justify-between pt-4 border-t border-slate-100">
            <button type="button" onClick={() => setStep(1)} className="rounded-xl border border-slate-300 bg-white px-5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 transition cursor-pointer">← Back</button>
            <button type="button" onClick={() => setStep(3)} className="rounded-xl bg-blue-600 px-6 py-2.5 text-xs font-bold text-white hover:bg-blue-700 transition cursor-pointer">Continue to Academics &amp; Metrics →</button>
          </div>
        </div>
      )}

      {/* STEP 3: ACADEMICS & CAMPUS METRICS */}
      {step === 3 && (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 space-y-6 shadow-xs">
          <div className="border-b border-slate-100 pb-4">
            <h2 className="text-base font-bold text-slate-900">Step 3: Academics, Classes Offered &amp; Campus Metrics</h2>
            <p className="text-xs text-slate-500 mt-0.5">Selected classes are used to auto-generate Class-wise Fee rows in Step 4.</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div><label className={lbl}>Academic Session</label><input value={academicSession} onChange={(e) => setAcademicSession(e.target.value)} className={inp} /></div>
            <div><label className={lbl}>School Timing / Schedule</label><input value={schoolTiming} onChange={(e) => setSchoolTiming(e.target.value)} className={inp} /></div>
            <div><label className={lbl}>Student-Teacher Ratio</label><input value={ratio} onChange={(e) => setRatio(e.target.value)} className={inp} /></div>
            <div><label className={lbl}>Total Students</label><input type="number" placeholder="650" value={studentCount} onChange={(e) => setStudentCount(e.target.value)} className={inp} /></div>
            <div><label className={lbl}>Total Teachers</label><input type="number" placeholder="55" value={teacherCount} onChange={(e) => setTeacherCount(e.target.value)} className={inp} /></div>
            <div><label className={lbl}>Campus Size (Acres)</label><input type="number" step="0.1" placeholder="25" value={campusAcres} onChange={(e) => setCampusAcres(e.target.value)} className={inp} /></div>
          </div>
          <div className="space-y-2">
            <label className={lbl}>Classes Offered</label>
            <div className="flex flex-wrap gap-1.5">
              {STANDARD_CLASSES.map((cl) => (
                <button key={cl} type="button" onClick={() => toggleArr(selectedClasses, setSelectedClasses, cl)} className={`px-3 py-1 rounded-lg text-xs font-semibold border cursor-pointer ${selectedClasses.includes(cl) ? 'bg-blue-600 text-white border-blue-600' : 'bg-white text-slate-600 border-slate-300'}`}>{cl}</button>
              ))}
            </div>
          </div>
          <div><label className={lbl}>Food &amp; Mess Options</label><input placeholder="e.g. Vegetarian & Non-Vegetarian, Nutritious Mess" value={foodOptions} onChange={(e) => setFoodOptions(e.target.value)} className={inp} /></div>
          <div><label className={lbl}>Short Overview Description</label><textarea placeholder="Concise overview..." value={description} onChange={(e) => setDescription(e.target.value)} className={`h-20 ${inp}`} /></div>
          <div><label className={lbl}>About Us &amp; School Ethos</label><textarea placeholder="Detailed history, residential care, and ethos..." value={about} onChange={(e) => setAbout(e.target.value)} className={`h-24 ${inp}`} /></div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className={lbl}>Key Highlights</label>
              <div className="flex gap-2">
                <input placeholder="Add highlight..." value={newHighlight} onChange={(e) => setNewHighlight(e.target.value)} className={inp} />
                <button type="button" onClick={() => { if (newHighlight.trim()) { setHighlights([...highlights, newHighlight.trim()]); setNewHighlight(''); } }} className="rounded-xl bg-blue-600 text-white px-4 py-2 text-xs font-bold shrink-0 cursor-pointer">+ Add</button>
              </div>
              {highlights.map((h, i) => (
                <div key={i} className="flex justify-between text-xs bg-slate-50 px-3 py-1.5 rounded-xl border border-slate-200">
                  <span>{h}</span><button type="button" onClick={() => setHighlights(highlights.filter((_, k) => k !== i))} className="text-rose-600 font-bold cursor-pointer">×</button>
                </div>
              ))}
            </div>
            <div className="space-y-2">
              <label className={lbl}>Awards &amp; Recognition</label>
              <div className="flex gap-2">
                <input placeholder="Add award..." value={newAward} onChange={(e) => setNewAward(e.target.value)} className={inp} />
                <button type="button" onClick={() => { if (newAward.trim()) { setAwards([...awards, newAward.trim()]); setNewAward(''); } }} className="rounded-xl bg-blue-600 text-white px-4 py-2 text-xs font-bold shrink-0 cursor-pointer">+ Add</button>
              </div>
              {awards.map((a, i) => (
                <div key={i} className="flex justify-between text-xs bg-slate-50 px-3 py-1.5 rounded-xl border border-slate-200">
                  <span>{a}</span><button type="button" onClick={() => setAwards(awards.filter((_, k) => k !== i))} className="text-rose-600 font-bold cursor-pointer">×</button>
                </div>
              ))}
            </div>
          </div>
          <div className="flex justify-between pt-4 border-t border-slate-100">
            <button type="button" onClick={() => setStep(2)} className="rounded-xl border border-slate-300 bg-white px-5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 transition cursor-pointer">← Back</button>
            <button type="button" onClick={() => setStep(4)} className="rounded-xl bg-blue-600 px-6 py-2.5 text-xs font-bold text-white hover:bg-blue-700 transition cursor-pointer">Continue to Fee Structure →</button>
          </div>
        </div>
      )}

      {/* STEP 4: FEES & CLASS-WISE FEE STRUCTURE (EXACT GURUKUL DESIGN) */}
      {step === 4 && (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 space-y-6 shadow-xs">
          <div className="border-b border-slate-100 pb-4">
            <h2 className="text-base font-bold text-slate-900">Step 4: Fee Structure &amp; Class-wise Cost Breakdown</h2>
            <p className="text-xs text-slate-500 mt-0.5">Annual fee ranges, indicative notes, application fees, and class-by-class fee schedule.</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label className={lbl}>Minimum Annual Fee (₹) *</label>
              <input type="number" value={feeMin} onChange={(e) => setFeeMin(e.target.value)} placeholder="225000" className="w-full rounded-xl border border-slate-300 p-2.5 text-xs font-bold text-slate-900" />
            </div>
            <div>
              <label className={lbl}>Maximum Annual Fee (₹) *</label>
              <input type="number" value={feeMax} onChange={(e) => setFeeMax(e.target.value)} placeholder="240000" className="w-full rounded-xl border border-slate-300 p-2.5 text-xs font-bold text-slate-900" />
            </div>
            <div>
              <label className={lbl}>Application Fee (₹)</label>
              <input type="number" value={applicationFee} onChange={(e) => setApplicationFee(e.target.value)} placeholder="1000" className="w-full rounded-xl border border-slate-300 p-2.5 text-xs text-slate-900" />
            </div>
            <div>
              <label className={lbl}>Fee Label Subtitle</label>
              <input type="text" value={feeLabel} onChange={(e) => setFeeLabel(e.target.value)} placeholder="per year, incl. boarding (indicative)" className="w-full rounded-xl border border-slate-300 p-2.5 text-xs text-slate-900" />
            </div>
          </div>

          <div>
            <label className={lbl}>Fee Disclaimer Note</label>
            <input type="text" value={feesNote} onChange={(e) => setFeesNote(e.target.value)} placeholder="Fees shown are approximate for {session}..." className="w-full rounded-xl border border-slate-300 p-2.5 text-xs text-slate-900" />
          </div>

          {/* Manual Class & Fee Row Entry */}
          <div className="rounded-2xl border border-blue-200 bg-blue-50/50 p-4 sm:p-5 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <h3 className="text-xs font-bold text-blue-900 uppercase tracking-wide flex items-center gap-1.5">
                <span>➕</span>
                <span>Manual Class &amp; Fee Row Entry</span>
              </h3>
              <span className="text-[11px] text-blue-700">Add custom class rows or manually override specific class fees</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">Class / Grade Name *</label>
                <input type="text" value={manualFeeClass} onChange={(e) => setManualFeeClass(e.target.value)} placeholder="e.g. Class 6 or Class 11 Science" className="w-full rounded-xl border border-slate-300 bg-white p-2 text-xs font-bold text-slate-900 outline-none focus:border-blue-500" />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">Session</label>
                <input type="text" value={manualFeeSession} onChange={(e) => setManualFeeSession(e.target.value)} placeholder="2027-28" className="w-full rounded-xl border border-slate-300 bg-white p-2 text-xs text-slate-900 outline-none focus:border-blue-500" />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">Annual Fee (₹) *</label>
                <input type="number" value={manualFeeAnnual} onChange={(e) => setManualFeeAnnual(e.target.value ? Number(e.target.value) : '')} placeholder="235000" className="w-full rounded-xl border border-slate-300 bg-white p-2 text-xs font-bold text-slate-900 outline-none focus:border-blue-500" />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">Monthly Equiv (₹)</label>
                <input type="number" value={manualFeeMonthly} onChange={(e) => setManualFeeMonthly(e.target.value ? Number(e.target.value) : '')} placeholder={manualFeeAnnual ? String(Math.round(Number(manualFeeAnnual) / 12)) : '19583'} className="w-full rounded-xl border border-slate-300 bg-white p-2 text-xs text-slate-900 outline-none focus:border-blue-500" />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">One-Time Fee (₹)</label>
                <input type="number" value={manualFeeOneTime} onChange={(e) => setManualFeeOneTime(e.target.value ? Number(e.target.value) : '')} placeholder="15000" className="w-full rounded-xl border border-slate-300 bg-white p-2 text-xs text-slate-900 outline-none focus:border-blue-500" />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">Apply By Date</label>
                <input type="text" value={manualFeeApplyBy} onChange={(e) => setManualFeeApplyBy(e.target.value)} placeholder="30 Nov 2026" className="w-full rounded-xl border border-slate-300 bg-white p-2 text-xs text-slate-900 outline-none focus:border-blue-500" />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">Minimum Age Criteria</label>
                <input type="text" value={manualFeeMinAge} onChange={(e) => setManualFeeMinAge(e.target.value)} placeholder="e.g. 10+ Years" className="w-full rounded-xl border border-slate-300 bg-white p-2 text-xs text-slate-900 outline-none focus:border-blue-500" />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">Admission Status</label>
                <select value={manualFeeOpen ? 'open' : 'closed'} onChange={(e) => setManualFeeOpen(e.target.value === 'open')} className="w-full rounded-xl border border-slate-300 bg-white p-2 text-xs font-semibold text-slate-900 outline-none focus:border-blue-500 cursor-pointer">
                  <option value="open">Open for Admission</option>
                  <option value="closed">Closed / Waitlist</option>
                </select>
              </div>
              <div className="flex items-end">
                <button type="button" onClick={handleManualAddClassFee} className="w-full rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold py-2 px-3 text-xs shadow-xs transition cursor-pointer">
                  + Add Class Fee Row
                </button>
              </div>
            </div>
          </div>

          {/* Class-by-Class Fee Breakdown Table */}
          <div className="border border-slate-200 rounded-2xl overflow-hidden shadow-2xs">
            <div className="bg-slate-50 p-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wide">
                  Class-by-Class Fee Breakdown Table ({classFees.length} rows)
                </h3>
                <p className="text-[11px] text-slate-500">
                  Displays on the Boarding School profile &quot;Fees&quot; tab with class-by-class comparison.
                </p>
              </div>
              <button type="button" onClick={autoGenerateClassFees} className="rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold px-3.5 py-2 transition shadow-xs cursor-pointer">
                ⚡ Auto-Generate Rows From Selected Classes
              </button>
            </div>

            {classFees.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-500">
                No class fee rows configured yet. Click &quot;⚡ Auto-Generate Rows From Selected Classes&quot; or manually enter rows above.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead className="bg-slate-100/70 border-b border-slate-200 text-slate-600 font-bold uppercase text-[10px]">
                    <tr>
                      <th className="p-3">Class</th>
                      <th className="p-3">Session</th>
                      <th className="p-3">Annual Tuition &amp; Boarding (₹)</th>
                      <th className="p-3">Monthly Equiv (₹)</th>
                      <th className="p-3">One-Time Fee (₹)</th>
                      <th className="p-3">Apply By</th>
                      <th className="p-3">Min Age</th>
                      <th className="p-3">Status</th>
                      <th className="p-3 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {classFees.map((row, idx) => (
                      <tr key={idx} className="hover:bg-slate-50/70">
                        <td className="p-3 font-bold text-slate-900">
                          <input type="text" value={row.grade_group} onChange={(e) => updateClassFee(idx, { grade_group: e.target.value })} className="w-24 rounded-lg border border-slate-200 p-1.5 text-xs font-bold" />
                        </td>
                        <td className="p-3 text-slate-600">
                          <input type="text" value={row.session} onChange={(e) => updateClassFee(idx, { session: e.target.value })} className="w-20 rounded-lg border border-slate-200 p-1.5 text-xs" />
                        </td>
                        <td className="p-3">
                          <input
                            type="number"
                            value={row.annual_fee_inr}
                            onChange={(e) => {
                              const val = Number(e.target.value || 0);
                              updateClassFee(idx, { annual_fee_inr: val || '', monthly_fee_inr: val ? Math.round(val / 12) : '' });
                            }}
                            className="w-28 rounded-lg border border-slate-200 p-1.5 text-xs font-semibold"
                          />
                        </td>
                        <td className="p-3 text-slate-600">₹{Number(row.monthly_fee_inr || 0).toLocaleString()}</td>
                        <td className="p-3">
                          <input type="number" value={row.one_time_fee_inr} onChange={(e) => updateClassFee(idx, { one_time_fee_inr: Number(e.target.value || 0) || '' })} className="w-24 rounded-lg border border-slate-200 p-1.5 text-xs" />
                        </td>
                        <td className="p-3">
                          <input type="text" value={row.apply_by} onChange={(e) => updateClassFee(idx, { apply_by: e.target.value })} className="w-28 rounded-lg border border-slate-200 p-1.5 text-xs" />
                        </td>
                        <td className="p-3">
                          <input type="text" value={row.min_age || ''} onChange={(e) => updateClassFee(idx, { min_age: e.target.value })} placeholder="Age criteria" className="w-24 rounded-lg border border-slate-200 p-1.5 text-xs" />
                        </td>
                        <td className="p-3">
                          <button
                            type="button"
                            onClick={() => updateClassFee(idx, { is_open: !row.is_open })}
                            className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold border cursor-pointer ${row.is_open ? 'bg-emerald-50 text-emerald-800 border-emerald-300' : 'bg-slate-100 text-slate-600 border-slate-300'}`}
                          >
                            {row.is_open ? 'Open' : 'Closed'}
                          </button>
                        </td>
                        <td className="p-3 text-right">
                          <button type="button" onClick={() => setClassFees((prev) => prev.filter((_, i) => i !== idx))} className="text-rose-600 hover:text-rose-800 font-bold text-xs cursor-pointer">Delete</button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <div className="flex justify-between pt-4 border-t border-slate-100">
            <button type="button" onClick={() => setStep(3)} className="rounded-xl border border-slate-300 bg-white px-5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 transition cursor-pointer">← Back</button>
            <button type="button" onClick={() => setStep(5)} className="rounded-xl bg-blue-600 px-6 py-2.5 text-xs font-bold text-white hover:bg-blue-700 transition cursor-pointer">Continue to Facilities &amp; Campus →</button>
          </div>
        </div>
      )}

      {/* STEP 5: FACILITIES */}
      {step === 5 && (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 space-y-6 shadow-xs">
          <div className="border-b border-slate-100 pb-4">
            <h2 className="text-base font-bold text-slate-900">Step 5: Campus Facilities &amp; Residential Amenities</h2>
            <p className="text-xs text-slate-500 mt-0.5">Select categorized boarding facilities or add custom amenities.</p>
          </div>
          {Object.entries(FACILITY_CATALOG).map(([cat, items]) => (
            <div key={cat} className="space-y-2">
              <label className="text-xs font-bold uppercase tracking-wider text-slate-700 block">{cat}</label>
              <div className="flex flex-wrap gap-1.5">
                {items.map((fac) => {
                  const on = facilities.some((f) => f.facility === fac);
                  return (
                    <button key={fac} type="button" onClick={() => toggleFacility(cat, fac)} className={`px-3 py-1.5 rounded-full text-xs font-semibold border cursor-pointer ${on ? 'bg-teal-600 text-white border-teal-600' : 'bg-white text-slate-600 border-slate-300'}`}>{fac}</button>
                  );
                })}
              </div>
            </div>
          ))}
          <div className="flex gap-2 pt-2">
            <input placeholder="Add custom facility..." value={customFacility} onChange={(e) => setCustomFacility(e.target.value)} className={inp} />
            <button type="button" onClick={() => { if (customFacility.trim()) { setFacilities([...facilities, { category: 'Custom', facility: customFacility.trim() }]); setCustomFacility(''); } }} className="rounded-xl bg-blue-600 text-white px-4 py-2 text-xs font-bold shrink-0 cursor-pointer">+ Add Custom</button>
          </div>
          <div className="flex justify-between pt-4 border-t border-slate-100">
            <button type="button" onClick={() => setStep(4)} className="rounded-xl border border-slate-300 bg-white px-5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 transition cursor-pointer">← Back</button>
            <button type="button" onClick={() => setStep(6)} className="rounded-xl bg-blue-600 px-6 py-2.5 text-xs font-bold text-white hover:bg-blue-700 transition cursor-pointer">Continue to Media &amp; Videos →</button>
          </div>
        </div>
      )}

      {/* STEP 6: MEDIA & VIDEOS */}
      {step === 6 && (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 space-y-6 shadow-xs">
          <div className="border-b border-slate-100 pb-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-slate-900">Step 6: Media, Gallery Photos &amp; Video Tours</h2>
              <p className="text-xs text-slate-500 mt-0.5">Add school logo, hero cover image, photo gallery, and YouTube campus tours.</p>
            </div>
            <label className="inline-flex items-center gap-2 rounded-xl border border-blue-200 bg-blue-50 hover:bg-blue-100 px-3.5 py-2 text-xs font-bold text-[#1d4ed8] transition cursor-pointer">
              <input
                type="file"
                multiple
                accept="image/*"
                className="hidden"
                disabled={bulkUploading}
                onChange={(e) => handleBulkMediaFiles(e.target.files)}
              />
              <span>{bulkUploading ? 'Uploading images...' : 'Upload School Images (cover, logo, gallery)'}</span>
            </label>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <ImageUploadField label="Logo Image (JPG/PNG/WebP)" value={logoUrl} onChange={setLogoUrl} placeholder="Logo URL or upload" />
            <ImageUploadField label="Cover Banner Image (JPG/PNG/WebP)" value={coverUrl} onChange={setCoverUrl} placeholder="Cover URL or upload" />
          </div>
          <div className="space-y-2">
            <label className={lbl}>Gallery Photos</label>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-2 items-end">
              <div>
                <label className="block text-[10px] font-semibold text-slate-500 mb-1">Photo Label</label>
                <input placeholder="Label (e.g. Campus)" value={newImg.kind} onChange={(e) => setNewImg({ ...newImg, kind: e.target.value })} className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs" />
              </div>
              <div className="md:col-span-2">
                <ImageUploadField
                  label="Upload or Paste Gallery Photo URL"
                  value={newImg.url}
                  onChange={(url) => {
                    if (url) {
                      setImages((prev) => [...prev, { kind: newImg.kind || 'gallery', url }]);
                      setNewImg({ ...newImg, url: '' });
                    }
                  }}
                  placeholder="Upload photo or paste URL"
                />
              </div>
            </div>
            {images.map((im, i) => (
              <div key={i} className="flex justify-between text-xs bg-slate-50 px-3 py-2 rounded-xl border border-slate-200">
                <span className="truncate"><b>{im.kind}:</b> {im.url}</span>
                <button type="button" onClick={() => setImages(images.filter((_, k) => k !== i))} className="text-rose-600 font-bold ml-2 cursor-pointer">Remove</button>
              </div>
            ))}
          </div>
          <div className="space-y-2 pt-2 border-t border-slate-100">
            <label className={lbl}>YouTube Video Tours</label>
            <div className="flex flex-wrap gap-2">
              <input placeholder="Video Title" value={newVid.title} onChange={(e) => setNewVid({ ...newVid, title: e.target.value })} className="flex-1 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs" />
              <input placeholder="YouTube ID (e.g. dQw4w9WgXcQ)" value={newVid.youtubeId} onChange={(e) => setNewVid({ ...newVid, youtubeId: e.target.value })} className="w-52 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs" />
              <button type="button" onClick={() => { if (newVid.youtubeId) { setVideos([...videos, newVid]); setNewVid({ title: '', youtubeId: '' }); } }} className="rounded-xl bg-blue-600 text-white px-4 py-2 text-xs font-bold cursor-pointer">+ Add Video</button>
            </div>
            {videos.map((v, i) => (
              <div key={i} className="flex justify-between text-xs bg-slate-50 px-3 py-2 rounded-xl border border-slate-200">
                <span><b>{v.title || 'Campus Tour'}</b> — YouTube: {v.youtubeId}</span>
                <button type="button" onClick={() => setVideos(videos.filter((_, k) => k !== i))} className="text-rose-600 font-bold cursor-pointer">Remove</button>
              </div>
            ))}
          </div>
          <div className="flex justify-between pt-4 border-t border-slate-100">
            <button type="button" onClick={() => setStep(5)} className="rounded-xl border border-slate-300 bg-white px-5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 transition cursor-pointer">← Back</button>
            <button type="button" onClick={() => setStep(7)} className="rounded-xl bg-blue-600 px-6 py-2.5 text-xs font-bold text-white hover:bg-blue-700 transition cursor-pointer">Continue to Admissions &amp; Docs →</button>
          </div>
        </div>
      )}

      {/* STEP 7: ADMISSIONS, URGENT DATES & DOCUMENTS */}
      {step === 7 && (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 space-y-6 shadow-xs">
          <div className="border-b border-slate-100 pb-4">
            <h2 className="text-base font-bold text-slate-900">Step 7: Admissions, Urgent Dates &amp; Documents</h2>
            <p className="text-xs text-slate-500 mt-0.5">Configure admission status, important dates, step-by-step process, and required documents.</p>
          </div>
          <div className="flex flex-wrap items-center gap-4">
            <label className="inline-flex items-center gap-2 text-xs font-bold text-slate-800">
              <input type="checkbox" checked={admissionsOpen} onChange={(e) => setAdmissionsOpen(e.target.checked)} /> Admissions Open
            </label>
            <div className="flex-1 max-w-xs">
              <label className={lbl}>Application Deadline Date</label>
              <input placeholder="30 Nov 2026" value={deadlineDate} onChange={(e) => setDeadlineDate(e.target.value)} className={inp} />
            </div>
          </div>
          <div className="space-y-2 pt-2 border-t border-slate-100">
            <label className={lbl}>Urgent Admission Dates</label>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-2">
              <input placeholder="Event Title" value={dateDraft.title} onChange={(e) => setDateDraft({ ...dateDraft, title: e.target.value })} className={inp} />
              <input placeholder="Date (e.g. 15 Dec 2026)" value={dateDraft.date} onChange={(e) => setDateDraft({ ...dateDraft, date: e.target.value })} className={inp} />
              <input placeholder="Notes (optional)" value={dateDraft.notes} onChange={(e) => setDateDraft({ ...dateDraft, notes: e.target.value })} className={inp} />
              <div className="flex items-center gap-2">
                <label className="text-xs flex items-center gap-1"><input type="checkbox" checked={dateDraft.isUrgent} onChange={(e) => setDateDraft({ ...dateDraft, isUrgent: e.target.checked })} /> Urgent</label>
                <button type="button" onClick={() => { if (dateDraft.title) { setUrgentDates([...urgentDates, dateDraft]); setDateDraft({ title: '', date: '', isUrgent: false, notes: '' }); } }} className="rounded-xl bg-blue-600 text-white px-4 py-2 text-xs font-bold cursor-pointer">+ Add</button>
              </div>
            </div>
            {urgentDates.map((d, i) => (
              <div key={i} className="flex justify-between text-xs bg-slate-50 px-3 py-2 rounded-xl border border-slate-200">
                <span><b>{d.title}</b> ({d.date}) {d.isUrgent ? '🔥 Urgent' : ''}</span>
                <button type="button" onClick={() => setUrgentDates(urgentDates.filter((_, k) => k !== i))} className="text-rose-600 font-bold cursor-pointer">Remove</button>
              </div>
            ))}
          </div>
          <div className="space-y-2 pt-2 border-t border-slate-100">
            <label className={lbl}>Admission Process Steps</label>
            <div className="flex gap-2">
              <input placeholder="Add admission step..." value={newStep} onChange={(e) => setNewStep(e.target.value)} className={inp} />
              <button type="button" onClick={() => { if (newStep.trim()) { setAdmissionSteps([...admissionSteps, newStep.trim()]); setNewStep(''); } }} className="rounded-xl bg-blue-600 text-white px-4 py-2 text-xs font-bold shrink-0 cursor-pointer">+ Add Step</button>
            </div>
            {admissionSteps.map((s, i) => (
              <div key={i} className="flex justify-between text-xs bg-slate-50 px-3 py-1.5 rounded-xl border border-slate-200">
                <span>{i + 1}. {s}</span><button type="button" onClick={() => setAdmissionSteps(admissionSteps.filter((_, k) => k !== i))} className="text-rose-600 font-bold cursor-pointer">×</button>
              </div>
            ))}
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-slate-100">
            <div className="space-y-2">
              <label className={lbl}>Required Documents</label>
              <div className="flex gap-2">
                <input placeholder="Add required doc..." value={newDocReq} onChange={(e) => setNewDocReq(e.target.value)} className={inp} />
                <button type="button" onClick={() => { if (newDocReq.trim()) { setDocsRequired([...docsRequired, newDocReq.trim()]); setNewDocReq(''); } }} className="rounded-xl bg-blue-600 text-white px-3 py-2 text-xs font-bold shrink-0 cursor-pointer">+</button>
              </div>
              {docsRequired.map((d, i) => (
                <div key={i} className="flex justify-between text-xs bg-slate-50 px-2.5 py-1.5 rounded-xl border border-slate-200">
                  <span>{d}</span><button type="button" onClick={() => setDocsRequired(docsRequired.filter((_, k) => k !== i))} className="text-rose-600 font-bold cursor-pointer">×</button>
                </div>
              ))}
            </div>
            <div className="space-y-2">
              <label className={lbl}>Optional Documents</label>
              <div className="flex gap-2">
                <input placeholder="Add optional doc..." value={newDocOpt} onChange={(e) => setNewDocOpt(e.target.value)} className={inp} />
                <button type="button" onClick={() => { if (newDocOpt.trim()) { setDocsOptional([...docsOptional, newDocOpt.trim()]); setNewDocOpt(''); } }} className="rounded-xl bg-blue-600 text-white px-3 py-2 text-xs font-bold shrink-0 cursor-pointer">+</button>
              </div>
              {docsOptional.map((d, i) => (
                <div key={i} className="flex justify-between text-xs bg-slate-50 px-2.5 py-1.5 rounded-xl border border-slate-200">
                  <span>{d}</span><button type="button" onClick={() => setDocsOptional(docsOptional.filter((_, k) => k !== i))} className="text-rose-600 font-bold cursor-pointer">×</button>
                </div>
              ))}
            </div>
          </div>
          <div className="flex justify-between pt-4 border-t border-slate-100">
            <button type="button" onClick={() => setStep(6)} className="rounded-xl border border-slate-300 bg-white px-5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 transition cursor-pointer">← Back</button>
            <button type="button" onClick={() => setStep(8)} className="rounded-xl bg-blue-600 px-6 py-2.5 text-xs font-bold text-white hover:bg-blue-700 transition cursor-pointer">Continue to Results, Alumni &amp; FAQs →</button>
          </div>
        </div>
      )}

      {/* STEP 8: RESULTS, ALUMNI & FAQs */}
      {step === 8 && (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 space-y-6 shadow-xs">
          <div className="border-b border-slate-100 pb-4">
            <h2 className="text-base font-bold text-slate-900">Step 8: Board Results, Alumni Achievers &amp; FAQs</h2>
            <p className="text-xs text-slate-500 mt-0.5">Highlight academic pass percentages, notable alumni, and parent FAQs.</p>
          </div>
          <label className="inline-flex items-center gap-2 text-xs font-bold text-slate-800">
            <input type="checkbox" checked={showResults} onChange={(e) => setShowResults(e.target.checked)} /> Show Board Results Section on Profile
          </label>
          <div className="space-y-2">
            <label className={lbl}>Board Results</label>
            <div className="grid grid-cols-2 md:grid-cols-6 gap-2">
              <input placeholder="Year" value={resDraft.year} onChange={(e) => setResDraft({ ...resDraft, year: e.target.value })} className={inp} />
              <input placeholder="Board" value={resDraft.board} onChange={(e) => setResDraft({ ...resDraft, board: e.target.value })} className={inp} />
              <input placeholder="Level" value={resDraft.level} onChange={(e) => setResDraft({ ...resDraft, level: e.target.value })} className={inp} />
              <input placeholder="Pass %" value={resDraft.passPercent} onChange={(e) => setResDraft({ ...resDraft, passPercent: e.target.value })} className={inp} />
              <input placeholder="Top Score" value={resDraft.topScore} onChange={(e) => setResDraft({ ...resDraft, topScore: e.target.value })} className={inp} />
              <button type="button" onClick={() => { setResults([...results, resDraft]); setResDraft({ ...resDraft, topScore: '' }); }} className="rounded-xl bg-blue-600 text-white px-3 py-2 text-xs font-bold cursor-pointer">+ Add Result</button>
            </div>
            {results.map((r, i) => (
              <div key={i} className="flex justify-between text-xs bg-slate-50 px-3 py-2 rounded-xl border border-slate-200">
                <span>{r.year} · {r.board} {r.level} — Pass: {r.passPercent}% {r.topScore ? `· Top: ${r.topScore}` : ''}</span>
                <button type="button" onClick={() => setResults(results.filter((_, k) => k !== i))} className="text-rose-600 font-bold cursor-pointer">Remove</button>
              </div>
            ))}
          </div>
          <div className="space-y-2 pt-2 border-t border-slate-100">
            <label className={lbl}>Alumni Achievers</label>
            <div className="grid grid-cols-2 md:grid-cols-5 gap-2">
              <input placeholder="Alumni Name" value={alDraft.name} onChange={(e) => setAlDraft({ ...alDraft, name: e.target.value })} className={inp} />
              <input placeholder="Batch (e.g. 2018)" value={alDraft.batch} onChange={(e) => setAlDraft({ ...alDraft, batch: e.target.value })} className={inp} />
              <input placeholder="Rank / Title" value={alDraft.rank} onChange={(e) => setAlDraft({ ...alDraft, rank: e.target.value })} className={inp} />
              <input placeholder="University / Placement" value={alDraft.wentTo} onChange={(e) => setAlDraft({ ...alDraft, wentTo: e.target.value })} className={inp} />
              <button type="button" onClick={() => { if (alDraft.name) { setAlumni([...alumni, alDraft]); setAlDraft({ name: '', batch: '', rank: '', wentTo: '' }); } }} className="rounded-xl bg-blue-600 text-white px-3 py-2 text-xs font-bold cursor-pointer">+ Add Alumni</button>
            </div>
            {alumni.map((a, i) => (
              <div key={i} className="flex justify-between text-xs bg-slate-50 px-3 py-2 rounded-xl border border-slate-200">
                <span><b>{a.name}</b> ({a.batch}) — {a.rank} · {a.wentTo}</span>
                <button type="button" onClick={() => setAlumni(alumni.filter((_, k) => k !== i))} className="text-rose-600 font-bold cursor-pointer">Remove</button>
              </div>
            ))}
          </div>
          <div className="space-y-2 pt-2 border-t border-slate-100">
            <label className={lbl}>FAQs</label>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
              <input placeholder="Question" value={faqDraft.question} onChange={(e) => setFaqDraft({ ...faqDraft, question: e.target.value })} className={inp} />
              <input placeholder="Answer" value={faqDraft.answer} onChange={(e) => setFaqDraft({ ...faqDraft, answer: e.target.value })} className={inp} />
              <button type="button" onClick={() => { if (faqDraft.question) { setFaqs([...faqs, faqDraft]); setFaqDraft({ question: '', answer: '' }); } }} className="rounded-xl bg-blue-600 text-white px-4 py-2 text-xs font-bold cursor-pointer">+ Add FAQ</button>
            </div>
            {faqs.map((fq, i) => (
              <div key={i} className="flex justify-between text-xs bg-slate-50 px-3 py-2 rounded-xl border border-slate-200">
                <span><b>Q:</b> {fq.question}</span>
                <button type="button" onClick={() => setFaqs(faqs.filter((_, k) => k !== i))} className="text-rose-600 font-bold cursor-pointer">Remove</button>
              </div>
            ))}
          </div>
          <div className="flex justify-between pt-4 border-t border-slate-100">
            <button type="button" onClick={() => setStep(7)} className="rounded-xl border border-slate-300 bg-white px-5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 transition cursor-pointer">← Back</button>
            <button type="button" onClick={() => setStep(9)} className="rounded-xl bg-blue-600 px-6 py-2.5 text-xs font-bold text-white hover:bg-blue-700 transition cursor-pointer">Continue to Publish →</button>
          </div>
        </div>
      )}

      {/* STEP 9: PUBLICATION & SEO */}
      {step === 9 && (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 space-y-6 shadow-xs">
          <div className="border-b border-slate-100 pb-4">
            <h2 className="text-base font-bold text-slate-900">Step 9: Publication Status, Verification &amp; SEO</h2>
            <p className="text-xs text-slate-500 mt-0.5">Review flags and publish this Boarding School directly to PostgreSQL.</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className={lbl}>Publication Status</label>
              <select value={status} onChange={(e) => setStatus(e.target.value)} className={inp}>
                <option value="published">Published</option>
                <option value="draft">Draft</option>
                <option value="pending">Pending Review</option>
                <option value="archived">Archived</option>
              </select>
            </div>
            <div className="flex flex-wrap items-center gap-4 text-xs font-semibold text-slate-700 pt-5">
              <label className="inline-flex items-center gap-1.5"><input type="checkbox" checked={isVerified} onChange={(e) => setIsVerified(e.target.checked)} /> Verified</label>
              <label className="inline-flex items-center gap-1.5"><input type="checkbox" checked={isFeatured} onChange={(e) => setIsFeatured(e.target.checked)} /> Featured</label>
              <label className="inline-flex items-center gap-1.5"><input type="checkbox" checked={hostel} onChange={(e) => setHostel(e.target.checked)} /> Hostel Facility</label>
              <label className="inline-flex items-center gap-1.5"><input type="checkbox" checked={international} onChange={(e) => setInternational(e.target.checked)} /> International</label>
              <label className="inline-flex items-center gap-1.5"><input type="checkbox" checked={partner} onChange={(e) => setPartner(e.target.checked)} /> Featured Partner</label>
            </div>
            <div><label className={lbl}>Rating (1.0 – 5.0)</label><input type="number" step="0.1" min="1" max="5" value={rating} onChange={(e) => setRating(e.target.value)} className={inp} /></div>
            <div><label className={lbl}>Manual Rank (optional)</label><input type="number" min="1" placeholder="e.g. 1" value={manualRank} onChange={(e) => setManualRank(e.target.value)} className={inp} /></div>
            <div><label className={lbl}>One-Time Admission Fee (INR)</label><input type="number" placeholder="e.g. 50000" value={admissionFeeInr} onChange={(e) => setAdmissionFeeInr(e.target.value)} className={inp} /></div>
            <div><label className={lbl}>Min Grade / Max Grade</label><div className="grid grid-cols-2 gap-2"><input placeholder="Min (e.g. Class 4)" value={minGrade} onChange={(e) => setMinGrade(e.target.value)} className={inp} /><input placeholder="Max (e.g. Class 12)" value={maxGrade} onChange={(e) => setMaxGrade(e.target.value)} className={inp} /></div></div>
            <div><label className={lbl}>SEO Meta Title</label><input placeholder="Custom SEO Title" value={seoTitle} onChange={(e) => setSeoTitle(e.target.value)} className={inp} /></div>
            <div><label className={lbl}>SEO Meta Description</label><input placeholder="Custom SEO Description" value={seoDesc} onChange={(e) => setSeoDesc(e.target.value)} className={inp} /></div>
            <div><label className={lbl}>Image Alt Text</label><input placeholder="Campus main building exterior" value={imageAltText} onChange={(e) => setImageAltText(e.target.value)} className={inp} /></div>
          </div>
          <div className="flex justify-between pt-4 border-t border-slate-100">
            <button type="button" onClick={() => setStep(8)} className="rounded-xl border border-slate-300 bg-white px-5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 transition cursor-pointer">← Back</button>
            <div className="flex gap-2">
              <button type="button" onClick={() => setShowPreview(true)} className="rounded-xl border border-indigo-300 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-bold px-5 py-2.5 text-xs transition cursor-pointer">
                👁 Preview Before Saving
              </button>
              <button type="button" disabled={saving} onClick={handleSave} className="rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold px-6 py-2.5 text-xs shadow-xs transition cursor-pointer disabled:opacity-50">
                {saving ? 'Saving Boarding School...' : isEdit ? 'Update Boarding School →' : 'Save & Publish Boarding School →'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* LIVE PROFILE PREVIEW MODAL */}
      {showPreview && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-4xl w-full max-h-[90vh] overflow-y-auto shadow-2xl">
            <div className="sticky top-0 z-10 bg-white border-b border-slate-200 px-6 py-4 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-slate-900">Boarding School Profile Preview</h3>
                <p className="text-[11px] text-slate-500">Live preview of how every field renders on /boarding-school/{slug || 'your-school'}</p>
              </div>
              <div className="flex gap-2">
                <button type="button" onClick={() => setShowPreview(false)} className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-semibold cursor-pointer">Close</button>
                <button type="button" disabled={saving} onClick={() => { setShowPreview(false); handleSave(); }} className="px-4 py-1.5 rounded-lg bg-blue-600 text-white text-xs font-semibold cursor-pointer">
                  {saving ? 'Saving...' : 'Save & Publish'}
                </button>
              </div>
            </div>
            <div className="p-6 space-y-5 text-xs text-slate-800">
              <div className="rounded-2xl overflow-hidden border border-slate-200 bg-[#051028] text-white">
                {coverUrl && <img src={coverUrl} alt={imageAltText || name} className="w-full h-44 object-cover opacity-80" />}
                <div className="p-5 flex items-start gap-4">
                  {logoUrl && <img src={logoUrl} alt="Logo" className="w-14 h-14 rounded-xl bg-white p-1 object-contain shrink-0" />}
                  <div className="space-y-1">
                    <div className="flex flex-wrap gap-1.5 text-[10px]">
                      <span className="px-2 py-0.5 rounded bg-cyan-500/20 text-cyan-200 font-semibold">{boardingType}</span>
                      <span className="px-2 py-0.5 rounded bg-blue-500/20 text-blue-200 font-semibold">{genderType}</span>
                      <span className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-200 font-semibold">{boards.join(', ') || 'CBSE'}</span>
                      {admissionsOpen && <span className="px-2 py-0.5 rounded bg-amber-400 text-[#051028] font-bold">Admissions Open {academicSession}</span>}
                    </div>
                    <h4 className="text-lg font-extrabold">{name || 'School Name Not Set'} {popularName ? `(${popularName})` : ''}</h4>
                    <div className="text-slate-300">{[locality, city || 'City', state || 'State', pincode].filter(Boolean).join(', ')} · Est. {founded || '—'}</div>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200"><div className="text-[10px] text-slate-500">Annual Fee Range</div><div className="font-bold text-slate-900">{feeMin ? `₹${Number(feeMin).toLocaleString('en-IN')}` : '—'} – {feeMax ? `₹${Number(feeMax).toLocaleString('en-IN')}` : '—'}</div></div>
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200"><div className="text-[10px] text-slate-500">Grades Offered</div><div className="font-bold text-slate-900">{selectedClasses.length ? `${selectedClasses[0]} – ${selectedClasses[selectedClasses.length - 1]}` : '—'}</div></div>
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200"><div className="text-[10px] text-slate-500">Campus Area / Ratio</div><div className="font-bold text-slate-900">{campusAcres ? `${campusAcres} Acres` : '—'} · {ratio || '—'}</div></div>
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200"><div className="text-[10px] text-slate-500">Rating &amp; Ownership</div><div className="font-bold text-slate-900">★ {rating} · {ownership}</div></div>
              </div>

              {(about || description) && (
                <div className="p-4 rounded-xl border border-slate-200 space-y-1">
                  <div className="font-bold text-slate-900">About School</div>
                  <p className="text-slate-600 whitespace-pre-line">{about || description}</p>
                </div>
              )}

              {highlights.length > 0 && (
                <div className="p-4 rounded-xl border border-slate-200">
                  <div className="font-bold text-slate-900 mb-2">Key Highlights ({highlights.length})</div>
                  <ul className="list-disc pl-5 space-y-1 text-slate-600">{highlights.map((h, i) => <li key={i}>{h}</li>)}</ul>
                </div>
              )}

              {classFees.length > 0 && (
                <div className="p-4 rounded-xl border border-slate-200">
                  <div className="font-bold text-slate-900 mb-2">Class-wise Fee Structure ({classFees.length} rows)</div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {classFees.slice(0, 8).map((cf, i) => (
                      <div key={i} className="p-2 rounded bg-slate-50 border border-slate-200">
                        <div className="font-bold">{cf.grade_group}</div>
                        <div className="text-blue-700 font-semibold">₹{Number(cf.annual_fee_inr || 0).toLocaleString('en-IN')}/yr</div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-4 rounded-xl border border-slate-200 space-y-1">
                  <div className="font-bold text-slate-900">Contact &amp; Campus Details</div>
                  <div>Phone: <b>{phone || '—'}</b> · Email: <b>{email || '—'}</b></div>
                  <div>Website: <b>{website || '—'}</b> · Affiliation: <b>{affiliationNo || '—'}</b></div>
                  <div>Session: <b>{academicSession}</b> · Timing: <b>{schoolTiming}</b></div>
                  <div>Medium: <b>{medium}</b> · Languages: <b>{languages.join(', ') || '—'}</b></div>
                  <div>Students: <b>{studentCount || '—'}</b> · Teachers: <b>{teacherCount || '—'}</b> · Admission Fee: <b>{admissionFeeInr ? `₹${admissionFeeInr}` : '—'}</b></div>
                </div>
                <div className="p-4 rounded-xl border border-slate-200 space-y-1">
                  <div className="font-bold text-slate-900">Admissions Process &amp; Documents</div>
                  <div>Deadline: <b>{deadlineDate || '—'}</b> · Urgent Dates: <b>{urgentDates.length}</b></div>
                  <div>Admission Steps ({admissionSteps.length}): {admissionSteps.slice(0, 3).join(' → ')}</div>
                  <div>Required Docs ({docsRequired.length}): {docsRequired.slice(0, 4).join(', ')}</div>
                  <div>Optional Docs ({docsOptional.length}): {docsOptional.slice(0, 3).join(', ')}</div>
                </div>
              </div>

              {(results.length > 0 || alumni.length > 0 || faqs.length > 0 || awards.length > 0) && (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <div className="p-3 rounded-xl border border-slate-200"><div className="font-bold text-slate-900 mb-1">Board Results ({results.length})</div>{results.slice(0, 3).map((r, i) => <div key={i}>{r.year} {r.board} {r.level}: {r.passPercent}%</div>)}</div>
                  <div className="p-3 rounded-xl border border-slate-200"><div className="font-bold text-slate-900 mb-1">Alumni ({alumni.length}) &amp; Awards ({awards.length})</div>{alumni.slice(0, 3).map((a, i) => <div key={i}>{a.name} ({a.batch})</div>)}</div>
                  <div className="p-3 rounded-xl border border-slate-200"><div className="font-bold text-slate-900 mb-1">FAQs ({faqs.length}) · Media ({images.length} photos, {videos.length} videos)</div>{faqs.slice(0, 2).map((f, i) => <div key={i} className="truncate">Q: {f.question}</div>)}</div>
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-4 rounded-xl border border-slate-200">
                  <div className="font-bold text-slate-900 mb-1">Facilities ({facilities.length})</div>
                  <div className="flex flex-wrap gap-1">{facilities.length ? facilities.map((f, i) => <span key={i} className="px-2 py-0.5 rounded bg-blue-50 text-blue-700 text-[10px]">{f.facility}</span>) : <span className="text-slate-400">None selected</span>}</div>
                </div>
                <div className="p-4 rounded-xl border border-slate-200">
                  <div className="font-bold text-slate-900 mb-1">SEO Google Preview</div>
                  <div className="text-blue-700 font-semibold truncate">{seoTitle || `${name || 'School Name'} in ${city || 'City'}, ${state || 'State'} | AdmissionQuest`}</div>
                  <div className="text-emerald-700 text-[10px]">https://admission-quest.vercel.app/boarding-school/{slug || 'school-slug'}</div>
                  <div className="text-slate-500 text-[11px] line-clamp-2 mt-0.5">{seoDesc || description || 'Explore fees, admission dates, facilities, and reviews.'}</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
