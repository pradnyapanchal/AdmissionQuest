'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import {
  ArrowLeft, Save, Plus, Trash2, Building2, Phone, Mail, Globe,
  BookOpen, DollarSign, Image as ImageIcon, CheckCircle2, AlertCircle
} from 'lucide-react';
import { fetchCollegeDetail, apiClient } from '../../api/client';

export const AdminCollegeFormPage: React.FC = () => {
  const params = useParams();
  const slug = params?.slug as string | undefined;
  const router = useRouter();
  const isEdit = Boolean(slug);

  const [loading, setLoading] = useState(isEdit);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // College Basic Fields
  const [name, setName] = useState('');
  const [shortName, setShortName] = useState('');
  const [customSlug, setCustomSlug] = useState('');
  const [stream, setStream] = useState('Engineering');
  const [institutionType, setInstitutionType] = useState('college');
  const [city, setCity] = useState('');
  const [state, setState] = useState('');
  const [ownership, setOwnership] = useState('Public/Govt');
  const [established, setEstablished] = useState('1960');
  const [campusSize, setCampusSize] = useState('300 Acres');
  const [studentCount, setStudentCount] = useState('8000');
  const [facultyCount, setFacultyCount] = useState('500');
  const [gender, setGender] = useState('Co-ed');
  const [rating, setRating] = useState('4.7');
  const [reviewsCount, setReviewsCount] = useState('120');
  const [nirfListing, setNirfListing] = useState('');
  const [careers360Rating, setCareers360Rating] = useState('');
  const [naacGrade, setNaacGrade] = useState('A++');
  const [about, setAbout] = useState('');
  const [hostel, setHostel] = useState(true);
  const [boysHostel, setBoysHostel] = useState(true);
  const [girlsHostel, setGirlsHostel] = useState(true);

  // URLs / Uploads
  const [logoUrl, setLogoUrl] = useState('');
  const [coverUrl, setCoverUrl] = useState('');

  // Contact
  const [address, setAddress] = useState('');
  const [pincode, setPincode] = useState('');
  const [phones, setPhones] = useState(['+91-11-2659-1000']);
  const [emails, setEmails] = useState(['admissions@campus.ac.in']);
  const [website, setWebsite] = useState('');

  // Dynamic Multiple Courses
  const [courses, setCourses] = useState<any[]>([
    { name: 'B.Tech Computer Science and Engineering', level: 'UG', fees: '₹ 8.50 L', duration: '4 Years', seats: '120' }
  ]);

  // Dynamic Multiple Fees
  const [fees, setFees] = useState<any[]>([
    { course_name: 'B.Tech', fee_label: 'Tuition Fee', amount_text: '₹ 2,00,000 / year', fee_type: 'Tuition' }
  ]);

  useEffect(() => {
    if (isEdit && slug) {
      loadCollegeData(slug);
    }
  }, [slug]);

  const loadCollegeData = async (targetSlug: string) => {
    setLoading(true);
    try {
      const data = await fetchCollegeDetail(targetSlug);
      setName(data.name || '');
      setShortName(data.short_name || '');
      setCustomSlug(data.slug || '');
      setStream(data.stream || 'Engineering');
      setInstitutionType(data.institution_type || 'college');
      setCity(data.city || '');
      setState(data.state || '');
      setOwnership(data.ownership || 'Public/Govt');
      setEstablished(data.established || '');
      setCampusSize(data.campus_size || '');
      setStudentCount(data.student_count || '');
      setFacultyCount(data.faculty_count || '');
      setGender(data.gender || 'Co-ed');
      setRating(data.rating?.toString() || '4.5');
      setReviewsCount(data.reviews_count?.toString() || '0');
      setNirfListing(data.nirf_listing || '');
      setCareers360Rating(data.careers360_rating || '');
      setNaacGrade(data.naac_grade || '');
      setAbout(data.about || '');
      setHostel(Boolean(data.hostel));
      setBoysHostel(Boolean(data.boys_hostel));
      setGirlsHostel(Boolean(data.girls_hostel));
      setLogoUrl(data.logo_url || '');
      setCoverUrl(data.cover_url || '');

      if (data.contact) {
        setAddress(data.contact.address || '');
        setPincode(data.contact.pincode || '');
        setPhones(data.contact.phones?.length ? data.contact.phones : ['']);
        setEmails(data.contact.emails?.length ? data.contact.emails : ['']);
        setWebsite(data.contact.website || '');
      }

      if (data.courses?.length) {
        setCourses(data.courses);
      }
      if (data.fees?.length) {
        setFees(data.fees);
      }
    } catch (err: any) {
      console.error(err);
      setError('Could not load college for editing.');
    } finally {
      setLoading(false);
    }
  };

  const addPhone = () => setPhones([...phones, '']);
  const removePhone = (idx: number) => setPhones(phones.filter((_, i) => i !== idx));
  const updatePhone = (idx: number, val: string) => {
    const arr = [...phones];
    arr[idx] = val;
    setPhones(arr);
  };

  const addEmail = () => setEmails([...emails, '']);
  const removeEmail = (idx: number) => setEmails(emails.filter((_, i) => i !== idx));
  const updateEmail = (idx: number, val: string) => {
    const arr = [...emails];
    arr[idx] = val;
    setEmails(arr);
  };

  const addCourseRow = () => {
    setCourses([...courses, { name: '', level: 'UG', fees: '', duration: '4 Years', seats: '' }]);
  };
  const removeCourseRow = (idx: number) => {
    setCourses(courses.filter((_, i) => i !== idx));
  };
  const updateCourse = (idx: number, field: string, val: string) => {
    const arr = [...courses];
    arr[idx] = { ...arr[idx], [field]: val };
    setCourses(arr);
  };

  const addFeeRow = () => {
    setFees([...fees, { course_name: '', fee_label: '', amount_text: '', fee_type: 'Tuition' }]);
  };
  const removeFeeRow = (idx: number) => {
    setFees(fees.filter((_, i) => i !== idx));
  };
  const updateFee = (idx: number, field: string, val: string) => {
    const arr = [...fees];
    arr[idx] = { ...arr[idx], [field]: val };
    setFees(arr);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setSuccessMsg(null);

    const payload = {
      name,
      short_name: shortName,
      slug: customSlug || undefined,
      stream,
      institution_type: institutionType,
      city,
      state,
      ownership,
      established,
      campus_size: campusSize,
      student_count: studentCount,
      faculty_count: facultyCount,
      gender,
      rating: parseFloat(rating) || 4.5,
      reviews_count: parseInt(reviewsCount, 10) || 0,
      nirf_listing: nirfListing,
      careers360_rating: careers360Rating,
      naac_grade: naacGrade,
      about,
      hostel,
      boys_hostel: boysHostel,
      girls_hostel: girlsHostel,
      logo_url: logoUrl,
      cover_url: coverUrl,
    };

    try {
      let savedCollege: any;
      if (isEdit) {
        const res = await apiClient.patch(`/colleges/${slug}/`, payload);
        savedCollege = res.data;
      } else {
        const res = await apiClient.post('/colleges/', payload);
        savedCollege = res.data;
      }

      // Save Contact
      if (savedCollege?.id) {
        await apiClient.post('/contacts/', {
          college: savedCollege.id,
          address,
          pincode,
          phones: phones.filter((p) => p.trim()),
          emails: emails.filter((e) => e.trim()),
          website: website || null,
        }).catch(() => {
          // Contact might already exist on edit, update if so
          if (savedCollege.contact?.id) {
            return apiClient.patch(`/contacts/${savedCollege.contact.id}/`, {
              address,
              pincode,
              phones: phones.filter((p) => p.trim()),
              emails: emails.filter((e) => e.trim()),
              website: website || null,
            });
          }
        });

        // Save new course rows if any
        for (const cr of courses) {
          if (cr.name && !cr.id) {
            await apiClient.post('/courses/', {
              college: savedCollege.id,
              name: cr.name,
              level: cr.level,
              stream,
              fees: cr.fees,
              duration: cr.duration,
              seats: cr.seats,
            }).catch(console.error);
          }
        }
      }

      setSuccessMsg(`College '${name}' successfully ${isEdit ? 'updated' : 'created'} in PostgreSQL!`);
      setTimeout(() => {
        router.push('/admin/colleges');
      }, 1500);
    } catch (err: any) {
      console.error('Save failed:', err);
      const detail = err.response?.data?.detail || JSON.stringify(err.response?.data) || 'Could not save college.';
      setError(detail);
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <div className="p-8 text-center text-slate-400">Loading college details...</div>;
  }

  return (
    <div className="max-w-5xl mx-auto space-y-6 pb-20">
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <button
            onClick={() => router.push('/admin/colleges')}
            className="p-2 rounded-xl bg-slate-900 border border-slate-700 text-slate-300 hover:text-white"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div>
            <h1 className="text-2xl font-bold text-white font-serif tracking-tight">
              {isEdit ? `Edit: ${name}` : 'Add New Institution'}
            </h1>
            <p className="text-xs text-slate-400 mt-0.5">Persisted directly in PostgreSQL database</p>
          </div>
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-rose-950/60 border border-rose-500/40 text-rose-300 text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {successMsg && (
        <div className="p-4 rounded-xl bg-emerald-950/60 border border-emerald-500/40 text-emerald-300 text-xs flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-8 text-xs">
        {/* Section 1: Basic Information */}
        <div className="p-6 rounded-2xl bg-slate-900/70 border border-slate-800 space-y-4">
          <h2 className="text-sm font-bold text-cyan-400 uppercase tracking-wider flex items-center gap-2">
            <Building2 className="w-4 h-4" />
            <span>1. Basic Profile & Identification</span>
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-slate-300 mb-1 font-semibold">Full Institution Name *</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Indian Institute of Technology Bombay"
                className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-white focus:outline-none focus:border-cyan-400"
              />
            </div>
            <div>
              <label className="block text-slate-300 mb-1 font-semibold">Short Name / Acronym</label>
              <input
                type="text"
                value={shortName}
                onChange={(e) => setShortName(e.target.value)}
                placeholder="e.g. IIT Bombay"
                className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-white focus:outline-none focus:border-cyan-400"
              />
            </div>
            <div>
              <label className="block text-slate-300 mb-1 font-semibold">Stream *</label>
              <select
                value={stream}
                onChange={(e) => setStream(e.target.value)}
                className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-white focus:outline-none focus:border-cyan-400"
              >
                <option value="Engineering">Engineering</option>
                <option value="Management">Management</option>
                <option value="Boarding School">Boarding School</option>
              </select>
            </div>
            <div>
              <label className="block text-slate-300 mb-1 font-semibold">Institution Type</label>
              <select
                value={institutionType}
                onChange={(e) => setInstitutionType(e.target.value)}
                className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-white focus:outline-none focus:border-cyan-400"
              >
                <option value="college">College / Institute</option>
                <option value="university">University</option>
                <option value="school">Boarding School</option>
              </select>
            </div>
            <div>
              <label className="block text-slate-300 mb-1 font-semibold">City *</label>
              <input
                type="text"
                required
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="e.g. Mumbai"
                className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-white focus:outline-none focus:border-cyan-400"
              />
            </div>
            <div>
              <label className="block text-slate-300 mb-1 font-semibold">State *</label>
              <input
                type="text"
                required
                value={state}
                onChange={(e) => setState(e.target.value)}
                placeholder="e.g. Maharashtra"
                className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-white focus:outline-none focus:border-cyan-400"
              />
            </div>
            <div>
              <label className="block text-slate-300 mb-1 font-semibold">Ownership</label>
              <select
                value={ownership}
                onChange={(e) => setOwnership(e.target.value)}
                className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-white focus:outline-none focus:border-cyan-400"
              >
                <option value="Public/Govt">Public / Government</option>
                <option value="Private">Private</option>
                <option value="Autonomous">Autonomous</option>
              </select>
            </div>
            <div>
              <label className="block text-slate-300 mb-1 font-semibold">Established Year</label>
              <input
                type="text"
                value={established}
                onChange={(e) => setEstablished(e.target.value)}
                placeholder="1958"
                className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-white focus:outline-none focus:border-cyan-400"
              />
            </div>
          </div>

          <div>
            <label className="block text-slate-300 mb-1 font-semibold">About / Description</label>
            <textarea
              rows={3}
              value={about}
              onChange={(e) => setAbout(e.target.value)}
              placeholder="Detailed description of the campus, research centers, and academic history..."
              className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-white focus:outline-none focus:border-cyan-400"
            />
          </div>
        </div>

        {/* Section 2: Contact & Website */}
        <div className="p-6 rounded-2xl bg-slate-900/70 border border-slate-800 space-y-4">
          <h2 className="text-sm font-bold text-cyan-400 uppercase tracking-wider flex items-center gap-2">
            <Phone className="w-4 h-4" />
            <span>2. Contact Details & Official Links</span>
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="md:col-span-2">
              <label className="block text-slate-300 mb-1 font-semibold">Physical Address</label>
              <input
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="Full campus street address"
                className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-white focus:outline-none focus:border-cyan-400"
              />
            </div>
            <div>
              <label className="block text-slate-300 mb-1 font-semibold">Pincode</label>
              <input
                type="text"
                value={pincode}
                onChange={(e) => setPincode(e.target.value)}
                placeholder="400076"
                className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-white focus:outline-none focus:border-cyan-400"
              />
            </div>
            <div>
              <label className="block text-slate-300 mb-1 font-semibold">Official Website URL</label>
              <input
                type="url"
                value={website}
                onChange={(e) => setWebsite(e.target.value)}
                placeholder="https://www.college.ac.in"
                className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-white focus:outline-none focus:border-cyan-400"
              />
            </div>
          </div>

          {/* Multiple Phone Numbers */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="font-semibold text-slate-300">Contact Phone Numbers</label>
              <button
                type="button"
                onClick={addPhone}
                className="text-cyan-400 hover:underline text-xs flex items-center gap-1"
              >
                <Plus className="w-3 h-3" /> Add Phone
              </button>
            </div>
            <div className="space-y-2">
              {phones.map((ph, idx) => (
                <div key={idx} className="flex items-center gap-2">
                  <input
                    type="text"
                    value={ph}
                    onChange={(e) => updatePhone(idx, e.target.value)}
                    placeholder="+91-22-2572-2545"
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-white focus:outline-none focus:border-cyan-400"
                  />
                  {phones.length > 1 && (
                    <button type="button" onClick={() => removePhone(idx)} className="p-2 text-rose-400">
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Multiple Emails */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="font-semibold text-slate-300">Contact Email Addresses</label>
              <button
                type="button"
                onClick={addEmail}
                className="text-cyan-400 hover:underline text-xs flex items-center gap-1"
              >
                <Plus className="w-3 h-3" /> Add Email
              </button>
            </div>
            <div className="space-y-2">
              {emails.map((em, idx) => (
                <div key={idx} className="flex items-center gap-2">
                  <input
                    type="email"
                    value={em}
                    onChange={(e) => updateEmail(idx, e.target.value)}
                    placeholder="admissions@iitb.ac.in"
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-white focus:outline-none focus:border-cyan-400"
                  />
                  {emails.length > 1 && (
                    <button type="button" onClick={() => removeEmail(idx)} className="p-2 text-rose-400">
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Section 3: Multiple Academic Courses */}
        <div className="p-6 rounded-2xl bg-slate-900/70 border border-slate-800 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-cyan-400 uppercase tracking-wider flex items-center gap-2">
              <BookOpen className="w-4 h-4" />
              <span>3. Offered Degree Programs & Courses</span>
            </h2>
            <button
              type="button"
              onClick={addCourseRow}
              className="px-3 py-1.5 rounded-xl bg-cyan-500/20 text-cyan-400 hover:bg-cyan-500/30 font-semibold flex items-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" /> Add Course
            </button>
          </div>

          <div className="space-y-3">
            {courses.map((cr, idx) => (
              <div key={idx} className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 grid grid-cols-1 md:grid-cols-5 gap-3 items-center">
                <div className="md:col-span-2">
                  <label className="text-[10px] text-slate-500 block mb-1">Course Name</label>
                  <input
                    type="text"
                    value={cr.name}
                    onChange={(e) => updateCourse(idx, 'name', e.target.value)}
                    placeholder="B.Tech Computer Science"
                    className="w-full px-2.5 py-1.5 bg-slate-900 border border-slate-700 rounded-lg text-white"
                  />
                </div>
                <div>
                  <label className="text-[10px] text-slate-500 block mb-1">Level</label>
                  <select
                    value={cr.level}
                    onChange={(e) => updateCourse(idx, 'level', e.target.value)}
                    className="w-full px-2.5 py-1.5 bg-slate-900 border border-slate-700 rounded-lg text-white"
                  >
                    <option value="UG">UG</option>
                    <option value="PG">PG</option>
                    <option value="Doctorate">Doctorate</option>
                    <option value="Diploma">Diploma</option>
                    <option value="Integrated">Integrated</option>
                  </select>
                </div>
                <div>
                  <label className="text-[10px] text-slate-500 block mb-1">Fees</label>
                  <input
                    type="text"
                    value={cr.fees}
                    onChange={(e) => updateCourse(idx, 'fees', e.target.value)}
                    placeholder="₹ 8.50 L"
                    className="w-full px-2.5 py-1.5 bg-slate-900 border border-slate-700 rounded-lg text-white"
                  />
                </div>
                <div className="flex items-center gap-2">
                  <div className="flex-1">
                    <label className="text-[10px] text-slate-500 block mb-1">Duration</label>
                    <input
                      type="text"
                      value={cr.duration}
                      onChange={(e) => updateCourse(idx, 'duration', e.target.value)}
                      placeholder="4 Years"
                      className="w-full px-2.5 py-1.5 bg-slate-900 border border-slate-700 rounded-lg text-white"
                    />
                  </div>
                  {courses.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeCourseRow(idx)}
                      className="p-1.5 text-rose-400 hover:bg-rose-500/10 rounded mt-4"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-800">
          <button
            type="button"
            onClick={() => router.push('/admin/colleges')}
            className="px-5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-medium"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            className="px-7 py-2.5 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white font-bold shadow-lg shadow-cyan-500/25 transition-all flex items-center gap-2 disabled:opacity-50"
          >
            <Save className="w-4 h-4" />
            <span>{saving ? 'Persisting to PostgreSQL...' : isEdit ? 'Update College' : 'Create College'}</span>
          </button>
        </div>
      </form>
    </div>
  );
};
