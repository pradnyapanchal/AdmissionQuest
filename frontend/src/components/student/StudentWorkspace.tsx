'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { api, getStoredUser, PortalUser, setAuthSession } from '@/lib/api';
import { DataActionsBar } from '@/components/DataActionsBar';

export type StudentSection =
  | 'overview'
  | 'profile'
  | 'children'
  | 'saved'
  | 'compare'
  | 'basket'
  | 'apply'
  | 'applications'
  | 'offers'
  | 'counselling'
  | 'enquiries'
  | 'calendar'
  | 'reviews'
  | 'notifications'
  | 'support'
  | 'appearance';

export function StudentWorkspace({ section }: { section: StudentSection }) {
  const [user, setUser] = useState<PortalUser | null>(null);
  const [saved, setSaved] = useState<any[]>([]);
  const [apps, setApps] = useState<any[]>([]);
  const [leads, setLeads] = useState<any[]>([]);
  const [reviews, setReviews] = useState<any[]>([]);
  const [tickets, setTickets] = useState<any[]>([]);
  const [notifications, setNotifications] = useState<any[]>([]);
  const [msg, setMsg] = useState('');

  const [ticketForm, setTicketForm] = useState({ subject: '', category: 'enquiry', message: '' });
  const [applyForm, setApplyForm] = useState({ institution_name: '', course_or_grade: '', applicant_name: '', applicant_phone: '' });
  const [reviewForm, setReviewForm] = useState({ title: '', rating: 5, comment: '' });
  const [profileForm, setProfileForm] = useState({ name: '', phone: '', city: '', state: '', target_category: 'engineering' });
  const [themeAccent, setThemeAccent] = useState('cyan-blue');

  const pick = (d: any) => (Array.isArray(d) ? d : d?.results || []);

  async function loadAll() {
    try {
      const [sRes, aRes, lRes, rRes, tRes, nRes] = await Promise.all([
        api.get('/saved/').catch(() => ({ data: [] })),
        api.get('/applications/').catch(() => ({ data: [] })),
        api.get('/leads/').catch(() => ({ data: [] })),
        api.get('/reviews/').catch(() => ({ data: [] })),
        api.get('/auth/tickets/').catch(() => ({ data: [] })),
        api.get('/auth/notifications/').catch(() => ({ data: [] })),
      ]);
      setSaved(pick(sRes.data));
      setApps(pick(aRes.data));
      setLeads(pick(lRes.data));
      setReviews(pick(rRes.data));
      setTickets(pick(tRes.data));
      setNotifications(pick(nRes.data));
    } catch { /* ignore */ }
  }

  useEffect(() => {
    const u = getStoredUser();
    setUser(u);
    if (u) {
      setProfileForm({
        name: u.name || '',
        phone: u.phone || '',
        city: u.city || '',
        state: u.state || '',
        target_category: u.target_category || 'engineering',
      });
      setApplyForm((prev) => ({
        ...prev,
        applicant_name: u.name || '',
        applicant_phone: u.phone || '',
      }));
    }
    loadAll();
    const id = setInterval(loadAll, 12000);
    window.addEventListener('focus', loadAll);
    return () => {
      clearInterval(id);
      window.removeEventListener('focus', loadAll);
    };
  }, [section]);

  async function handleDelete(endpoint: string, id: number, label: string) {
    if (!confirm(`Delete ${label} #${id}?`)) return;
    await api.delete(`${endpoint}${id}/`);
    setMsg(`${label} deleted.`);
    loadAll();
  }

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    const res = await api.patch('/auth/profile/', profileForm);
    if (res.data) {
      const token = localStorage.getItem('aq_access_token') || '';
      setAuthSession({ access: token, user: res.data });
      setUser(res.data);
    }
    setMsg('Profile saved.');
  }

  async function handleCreateTicket(e: React.FormEvent) {
    e.preventDefault();
    await api.post('/auth/tickets/', ticketForm);
    setTicketForm({ subject: '', category: 'enquiry', message: '' });
    setMsg('Enquiry ticket sent straight to Super Admin!');
    loadAll();
  }

  async function handleApplySubmit(e: React.FormEvent) {
    e.preventDefault();
    await api.post('/applications/', applyForm);
    setApplyForm((prev) => ({ ...prev, institution_name: '', course_or_grade: '' }));
    setMsg('Application submitted.');
    loadAll();
  }

  async function handleReviewSubmit(e: React.FormEvent) {
    e.preventDefault();
    await api.post('/reviews/', reviewForm);
    setReviewForm({ title: '', rating: 5, comment: '' });
    setMsg('Review submitted.');
    loadAll();
  }

  return (
    <div className="space-y-4">
      {msg && (
        <div className="px-3 py-2 rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs flex items-center justify-between">
          <span>{msg}</span>
          <button onClick={() => setMsg('')} className="underline text-[11px]">Dismiss</button>
        </div>
      )}

      {section === 'overview' && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {[
              { label: 'Saved Shortlist', val: saved.length, color: 'text-cyan-400' },
              { label: 'Applications', val: apps.length, color: 'text-emerald-400' },
              { label: 'Enquiries & Leads', val: leads.length, color: 'text-amber-400' },
              { label: 'Enquiry Tickets', val: tickets.length, color: 'text-violet-400' },
            ].map((k) => (
              <div key={k.label} className="bg-[#071633] border border-blue-400/20 rounded-xl p-4">
                <div className="text-[11px] text-slate-400">{k.label}</div>
                <div className={`text-xl font-bold mt-1 ${k.color}`}>{k.val}</div>
              </div>
            ))}
          </div>
          <div className="bg-[#071633] border border-blue-400/20 rounded-xl p-4">
            <h2 className="text-xs font-bold text-white mb-2">Quick Actions</h2>
            <div className="flex flex-wrap gap-2 text-[11px]">
              <Link href="/colleges?section=engineering" className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200">Engineering Colleges</Link>
              <Link href="/colleges?section=management" className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200">Management Colleges</Link>
              <Link href="/boarding-schools" className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200">Boarding Schools</Link>
              <Link href="/account/apply" className="px-3 py-1.5 rounded-lg bg-blue-600 text-white font-semibold">+ Apply Now</Link>
              <Link href="/account/support" className="px-3 py-1.5 rounded-lg bg-cyan-600 text-white font-semibold">Send Ticket to Super Admin</Link>
            </div>
          </div>
        </div>
      )}

      {(section === 'saved' || section === 'compare' || section === 'basket') && (
        <div className="bg-[#071633] border border-blue-400/20 rounded-xl p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-xs font-bold text-white">
              {section === 'compare' ? 'Compare Shortlisted Institutions' : section === 'basket' ? 'Application Basket' : 'Saved Shortlist'} ({saved.length})
            </h2>
            <DataActionsBar rows={saved} filename={`student_${section}`} title={section} onRefresh={loadAll} dark />
          </div>
          {saved.length === 0 ? (
            <p className="text-xs text-slate-400">No institutions saved yet. Browse Engineering, Management, or Boarding Schools to shortlist.</p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {saved
                .filter((x) => (section === 'compare' ? x.in_compare : true))
                .map((item) => (
                  <div key={item.id} className="bg-slate-950 border border-slate-800 rounded-lg p-3 flex flex-col justify-between gap-2">
                    <div>
                      <div className="text-xs font-semibold text-white">{item.institution_name || 'Institution'}</div>
                      <div className="text-[11px] text-slate-400">{item.institution_city || 'India'}</div>
                    </div>
                    <div className="flex items-center gap-2 pt-1">
                      <button
                        onClick={async () => {
                          await api.patch(`/saved/${item.id}/`, { in_compare: !item.in_compare });
                          loadAll();
                        }}
                        className="px-2 py-1 rounded text-[10px] bg-slate-800 text-cyan-300"
                      >
                        {item.in_compare ? 'In Compare' : '+ Compare'}
                      </button>
                      <button onClick={() => handleDelete('/saved/', item.id, 'Saved Item')} className="px-2 py-1 rounded text-[10px] bg-rose-600/20 text-rose-300">
                        Remove
                      </button>
                    </div>
                  </div>
                ))}
            </div>
          )}
        </div>
      )}

      {section === 'apply' && (
        <form onSubmit={handleApplySubmit} className="max-w-lg bg-[#071633] border border-blue-400/20 rounded-xl p-5 space-y-3">
          <h2 className="text-xs font-bold text-white">Submit Direct Application</h2>
          <input type="text" required value={applyForm.institution_name} onChange={(e) => setApplyForm({ ...applyForm, institution_name: e.target.value })} placeholder="College or Boarding School Name" className="w-full px-3 py-2 text-xs rounded-lg bg-slate-950 border border-slate-700 text-white" />
          <input type="text" required value={applyForm.course_or_grade} onChange={(e) => setApplyForm({ ...applyForm, course_or_grade: e.target.value })} placeholder="Program / Grade (e.g. B.Tech CSE / MBA / Grade 9)" className="w-full px-3 py-2 text-xs rounded-lg bg-slate-950 border border-slate-700 text-white" />
          <div className="grid grid-cols-2 gap-3">
            <input type="text" required value={applyForm.applicant_name} onChange={(e) => setApplyForm({ ...applyForm, applicant_name: e.target.value })} placeholder="Student Name" className="w-full px-3 py-2 text-xs rounded-lg bg-slate-950 border border-slate-700 text-white" />
            <input type="tel" required value={applyForm.applicant_phone} onChange={(e) => setApplyForm({ ...applyForm, applicant_phone: e.target.value })} placeholder="Phone" className="w-full px-3 py-2 text-xs rounded-lg bg-slate-950 border border-slate-700 text-white" />
          </div>
          <button type="submit" className="px-4 py-2 rounded-lg bg-gradient-to-r from-[#14b8a6] to-[#2563eb] text-white text-xs font-semibold">
            Submit Application
          </button>
        </form>
      )}

      {(section === 'applications' || section === 'offers') && (
        <div className="bg-[#071633] border border-blue-400/20 rounded-xl p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-xs font-bold text-white">{section === 'offers' ? 'Admission Offers' : 'My Applications'}</h2>
            <DataActionsBar rows={apps} filename={`student_${section}`} title={section} onRefresh={loadAll} dark />
          </div>
          {apps.length === 0 ? (
            <p className="text-xs text-slate-400">No applications yet.</p>
          ) : (
            <div className="space-y-2">
              {apps
                .filter((a) => (section === 'offers' ? a.status === 'offer_issued' || a.status === 'enrolled' : true))
                .map((a) => (
                  <div key={a.id} className="p-3 rounded-lg bg-slate-950 border border-slate-800 flex items-center justify-between text-xs">
                    <div>
                      <div className="font-semibold text-white">{a.institution_name}</div>
                      <div className="text-[11px] text-slate-400">{a.course_or_grade} &bull; {a.offer_note || 'In progress'}</div>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="px-2 py-0.5 rounded-full text-[10px] bg-blue-500/20 text-blue-300 uppercase">{a.status}</span>
                      <button onClick={() => handleDelete('/applications/', a.id, 'Application')} className="px-2 py-0.5 rounded bg-rose-600/20 text-rose-300 text-[10px]">Delete</button>
                    </div>
                  </div>
                ))}
            </div>
          )}
        </div>
      )}

      {(section === 'counselling' || section === 'enquiries') && (
        <div className="bg-[#071633] border border-blue-400/20 rounded-xl p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-xs font-bold text-white">Counselling &amp; Enquiries ({leads.length})</h2>
            <div className="flex items-center gap-2">
              <DataActionsBar rows={leads} filename="student_enquiries" title="Counselling & Enquiries" onRefresh={loadAll} dark />
              <Link href="/counselling" className="px-3 py-1 rounded bg-blue-600 text-white text-[11px] font-semibold">+ Book Counselling</Link>
            </div>
          </div>
          {leads.map((l) => (
            <div key={l.id} className="p-3 rounded-lg bg-slate-950 border border-slate-800 flex items-center justify-between text-xs">
              <div>
                <div className="font-semibold text-white">{l.stream_interest}</div>
                <div className="text-[11px] text-slate-400">{l.city_preference || 'Any City'} &bull; {l.message || 'Enquiry'}</div>
              </div>
              <div className="flex items-center gap-2">
                <span className="px-2 py-0.5 rounded-full text-[10px] bg-blue-500/20 text-blue-300 uppercase">{l.stage}</span>
                <button onClick={() => handleDelete('/leads/', l.id, 'Enquiry')} className="px-2 py-0.5 rounded bg-rose-600/20 text-rose-300 text-[10px]">Delete</button>
              </div>
            </div>
          ))}
        </div>
      )}

      {section === 'calendar' && (
        <div className="bg-[#071633] border border-blue-400/20 rounded-xl p-4 space-y-2">
          <h2 className="text-xs font-bold text-white">Upcoming Admission Deadlines</h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            {[
              { exam: 'JEE Main 2026', date: 'January & April Cycles', cat: 'Engineering' },
              { exam: 'CAT / XAT / CMAT', date: 'Nov 2026 – Feb 2027', cat: 'Management' },
              { exam: 'Boarding School Admissions', date: 'Rolling / Oct – Mar', cat: 'Boarding Schools' },
            ].map((d) => (
              <div key={d.exam} className="p-3 rounded-lg bg-slate-950 border border-slate-800">
                <div className="text-[10px] text-cyan-300 uppercase font-semibold">{d.cat}</div>
                <div className="font-bold text-white mt-0.5">{d.exam}</div>
                <div className="text-[11px] text-slate-400 mt-1">{d.date}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {section === 'reviews' && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <form onSubmit={handleReviewSubmit} className="bg-[#071633] border border-blue-400/20 rounded-xl p-4 space-y-3">
            <h2 className="text-xs font-bold text-white">Write a Review</h2>
            <input type="text" required value={reviewForm.title} onChange={(e) => setReviewForm({ ...reviewForm, title: e.target.value })} placeholder="Institution & headline" className="w-full px-3 py-2 text-xs rounded-lg bg-slate-950 border border-slate-700 text-white" />
            <select value={reviewForm.rating} onChange={(e) => setReviewForm({ ...reviewForm, rating: Number(e.target.value) })} className="w-full px-3 py-2 text-xs rounded-lg bg-slate-950 border border-slate-700 text-white">
              {[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{n} Stars</option>)}
            </select>
            <textarea rows={3} required value={reviewForm.comment} onChange={(e) => setReviewForm({ ...reviewForm, comment: e.target.value })} placeholder="Share your experience..." className="w-full px-3 py-2 text-xs rounded-lg bg-slate-950 border border-slate-700 text-white" />
            <button type="submit" className="w-full py-2 rounded-lg bg-blue-600 text-white text-xs font-semibold">Submit Review</button>
          </form>
          <div className="md:col-span-2 bg-[#071633] border border-blue-400/20 rounded-xl p-4 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-xs font-bold text-white">My Reviews ({reviews.length})</h2>
              <DataActionsBar rows={reviews} filename="student_reviews" title="My Reviews" onRefresh={loadAll} dark />
            </div>
            {reviews.map((r) => (
              <div key={r.id} className="p-3 rounded-lg bg-slate-950 border border-slate-800 flex items-center justify-between text-xs">
                <div>
                  <div className="font-semibold text-white">{r.title} ({r.rating}&#9733;)</div>
                  <div className="text-[11px] text-slate-400">{r.comment}</div>
                </div>
                <button onClick={() => handleDelete('/reviews/', r.id, 'Review')} className="px-2 py-1 rounded bg-rose-600/20 text-rose-300 text-[10px]">Delete</button>
              </div>
            ))}
          </div>
        </div>
      )}

      {section === 'notifications' && (
        <div className="bg-[#071633] border border-blue-400/20 rounded-xl p-4 space-y-2">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-bold text-white">Notifications ({notifications.length})</h2>
            <button onClick={async () => { await api.post('/auth/notifications/mark-all-read/'); loadAll(); }} className="text-[11px] text-cyan-300 underline">
              Mark all read
            </button>
          </div>
          {notifications.map((n) => (
            <div key={n.id} className="p-3 rounded-lg bg-slate-950 border border-slate-800 text-xs">
              <div className="font-semibold text-white">{n.title}</div>
              <div className="text-[11px] text-slate-400">{n.body}</div>
            </div>
          ))}
        </div>
      )}

      {section === 'support' && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <form onSubmit={handleCreateTicket} className="bg-[#071633] border border-blue-400/20 rounded-xl p-4 space-y-3">
            <h2 className="text-xs font-bold text-white">Enquiry Ticket (Direct to Super Admin)</h2>
            <input type="text" required value={ticketForm.subject} onChange={(e) => setTicketForm({ ...ticketForm, subject: e.target.value })} placeholder="Subject" className="w-full px-3 py-2 text-xs rounded-lg bg-slate-950 border border-slate-700 text-white" />
            <select value={ticketForm.category} onChange={(e) => setTicketForm({ ...ticketForm, category: e.target.value })} className="w-full px-3 py-2 text-xs rounded-lg bg-slate-950 border border-slate-700 text-white">
              <option value="enquiry">Admission Enquiry</option>
              <option value="fees">Fees &amp; Scholarship</option>
              <option value="technical">Account / Technical</option>
            </select>
            <textarea rows={3} required value={ticketForm.message} onChange={(e) => setTicketForm({ ...ticketForm, message: e.target.value })} placeholder="Your question goes directly to Super Admin..." className="w-full px-3 py-2 text-xs rounded-lg bg-slate-950 border border-slate-700 text-white" />
            <button type="submit" className="w-full py-2 rounded-lg bg-gradient-to-r from-[#14b8a6] to-[#2563eb] text-white text-xs font-semibold">
              Send Enquiry Ticket
            </button>
          </form>
          <div className="md:col-span-2 bg-[#071633] border border-blue-400/20 rounded-xl p-4 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-xs font-bold text-white">My Enquiry Tickets ({tickets.length})</h2>
              <DataActionsBar rows={tickets} filename="student_tickets" title="Enquiry Tickets" onRefresh={loadAll} dark />
            </div>
            {tickets.map((t) => (
              <div key={t.id} className="p-3 rounded-lg bg-slate-950 border border-slate-800 text-xs space-y-1">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-white">{t.subject}</span>
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 rounded-full text-[10px] bg-slate-800 text-cyan-300 uppercase">{t.status}</span>
                    <button onClick={() => handleDelete('/auth/tickets/', t.id, 'Ticket')} className="px-2 py-0.5 rounded bg-rose-600/20 text-rose-300 text-[10px]">Delete</button>
                  </div>
                </div>
                <p className="text-[11px] text-slate-400">{t.message}</p>
                {t.admin_reply && <div className="p-2 rounded bg-blue-950/60 border border-blue-700/40 text-[11px] text-blue-200">Super Admin Reply: {t.admin_reply}</div>}
              </div>
            ))}
          </div>
        </div>
      )}

      {(section === 'profile' || section === 'children') && (
        <form onSubmit={handleSaveProfile} className="max-w-lg bg-[#071633] border border-blue-400/20 rounded-xl p-5 space-y-3">
          <h2 className="text-xs font-bold text-white">{section === 'children' ? 'Student / Aspirant Profile' : 'Account Profile'}</h2>
          <input type="text" value={profileForm.name} onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })} placeholder="Full Name" className="w-full px-3 py-2 text-xs rounded-lg bg-slate-950 border border-slate-700 text-white" />
          <div className="grid grid-cols-2 gap-3">
            <input type="text" value={profileForm.phone} onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })} placeholder="Phone" className="w-full px-3 py-2 text-xs rounded-lg bg-slate-950 border border-slate-700 text-white" />
            <select value={profileForm.target_category} onChange={(e) => setProfileForm({ ...profileForm, target_category: e.target.value })} className="w-full px-3 py-2 text-xs rounded-lg bg-slate-950 border border-slate-700 text-white">
              <option value="engineering">Engineering Colleges</option>
              <option value="management">Management Colleges</option>
              <option value="boarding_school">Boarding Schools</option>
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <input type="text" value={profileForm.city} onChange={(e) => setProfileForm({ ...profileForm, city: e.target.value })} placeholder="City" className="w-full px-3 py-2 text-xs rounded-lg bg-slate-950 border border-slate-700 text-white" />
            <input type="text" value={profileForm.state} onChange={(e) => setProfileForm({ ...profileForm, state: e.target.value })} placeholder="State" className="w-full px-3 py-2 text-xs rounded-lg bg-slate-950 border border-slate-700 text-white" />
          </div>
          <button type="submit" className="px-4 py-2 rounded-lg bg-blue-600 text-white text-xs font-semibold">Save Changes</button>
        </form>
      )}

      {section === 'appearance' && (
        <div className="max-w-md bg-[#071633] border border-blue-400/20 rounded-xl p-5 space-y-3">
          <h2 className="text-xs font-bold text-white">Appearance Preferences</h2>
          <div className="flex gap-2">
            {['cyan-blue', 'royal-navy', 'emerald'].map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => { setThemeAccent(t); setMsg(`Theme preset "${t}" saved.`); }}
                className={`px-3 py-2 rounded-lg text-xs border ${themeAccent === t ? 'border-cyan-400 bg-cyan-500/20 text-white' : 'border-slate-700 text-slate-300'}`}
              >
                {t}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
