'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { api, getStoredUser, PortalUser, setAuthSession } from '@/lib/api';
import { DataActionsBar } from '@/components/DataActionsBar';
import { pushPanelNotification } from '@/components/NotificationBell';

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

  useEffect(() => {
    if (msg) {
      pushPanelNotification('Student Portal', msg);
      setMsg('');
    }
  }, [msg]);

  const [ticketForm, setTicketForm] = useState({ subject: '', category: 'enquiry', message: '' });
  const [applyForm, setApplyForm] = useState({ institution_name: '', course_or_grade: '', applicant_name: '', applicant_phone: '' });
  const [reviewForm, setReviewForm] = useState({ title: '', rating: 5, comment: '' });
  const [profileForm, setProfileForm] = useState({ name: '', phone: '', city: '', state: '', target_category: 'engineering' });
  const [themeAccent, setThemeAccent] = useState('aq-navy-royal');
  const [children, setChildren] = useState<any[]>([]);
  const [eligibility, setEligibility] = useState<any[]>([]);
  const [offers, setOffers] = useState<any[]>([]);
  const [childForm, setChildForm] = useState({ name: '', age: '', gender: 'male', current_class: 'Class 12', stream: 'engineering', target_board_or_exam: '', percentage_or_score: '' });
  const [selectedBasketIds, setSelectedBasketIds] = useState<number[]>([]);

  const STUDENT_THEME_PRESETS = [
    { id: 'aq-navy-royal', name: 'AdmissionQuest Navy & Royal Blue', accent: '#2563eb', bg: '#050e24', card: '#071633', font: '#f8fafc' },
    { id: 'gurukul-heritage', name: 'Gurukul Heritage & Gold', accent: '#d97706', bg: '#16110a', card: '#221a10', font: '#fef3c7' },
    { id: 'tuscan-sandalwood', name: 'Tuscan Brown & Sandalwood', accent: '#b45309', bg: '#1c1512', card: '#29201b', font: '#fde68a' },
    { id: 'emerald-ivy', name: 'Emerald Ivy League', accent: '#10b981', bg: '#041a14', card: '#07271e', font: '#ecfdf5' },
    { id: 'super-light-purple', name: 'Super Light Purple', accent: '#7c3aed', bg: '#16102b', card: '#211842', font: '#f5f3ff' },
    { id: 'midnight-slate', name: 'Midnight Slate', accent: '#38bdf8', bg: '#0f172a', card: '#1e293b', font: '#f1f5f9' },
  ];

  const pick = (d: any) => (Array.isArray(d) ? d : d?.results || d?.items || []);

  async function loadAll() {
    try {
      const [sRes, aRes, lRes, rRes, tRes, nRes, cRes, eRes, oRes] = await Promise.all([
        api.get('/saved/').catch(() => ({ data: [] })),
        api.get('/applications/').catch(() => ({ data: [] })),
        api.get('/leads/').catch(() => ({ data: [] })),
        api.get('/reviews/').catch(() => ({ data: [] })),
        api.get('/auth/tickets/').catch(() => ({ data: [] })),
        api.get('/auth/notifications/').catch(() => ({ data: [] })),
        api.get('/parent/children/').catch(() => ({ data: { items: [] } })),
        api.get('/parent/eligibility-check/').catch(() => ({ data: { results: [] } })),
        api.get('/parent/offers/').catch(() => ({ data: { items: [] } })),
      ]);
      setSaved(pick(sRes.data));
      setApps(pick(aRes.data));
      setLeads(pick(lRes.data));
      setReviews(pick(rRes.data));
      setTickets(pick(tRes.data));
      setNotifications(pick(nRes.data));
      setChildren(pick(cRes.data));
      setEligibility(eRes.data?.results || []);
      setOffers(pick(oRes.data));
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
    const id = setInterval(loadAll, 4000);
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
              {section === 'compare' ? 'Compare Shortlisted Institutions' : section === 'basket' ? 'Application Basket & Batch Submit' : 'Saved Shortlist'} ({saved.length})
            </h2>
            <div className="flex flex-wrap items-center gap-2">
              {section === 'basket' && saved.length > 0 && (
                <button
                  type="button"
                  onClick={async () => {
                    const ids = selectedBasketIds.length ? selectedBasketIds : saved.map((s) => s.id);
                    const res = await api.post('/parent/applications/batch-submit/', { saved_ids: ids });
                    setMsg(`Batch submitted ${res.data?.submitted_count || ids.length} application(s)!`);
                    setSelectedBasketIds([]);
                    loadAll();
                  }}
                  className="px-3 py-1 rounded bg-emerald-600 text-white text-[11px] font-semibold cursor-pointer"
                >
                  Batch Submit ({selectedBasketIds.length || saved.length})
                </button>
              )}
              <DataActionsBar rows={saved} filename={`student_${section}`} title={section} onRefresh={loadAll} dark />
            </div>
          </div>
          {saved.length === 0 ? (
            <p className="text-xs text-slate-400">No institutions saved yet. Browse Engineering, Management, or Boarding Schools to shortlist.</p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {saved
                .filter((x) => (section === 'compare' ? x.in_compare : true))
                .map((item) => {
                  const elig = eligibility.find((e) => e.saved_id === item.id);
                  return (
                    <div key={item.id} className="bg-slate-950 border border-slate-800 rounded-lg p-3 flex flex-col justify-between gap-2">
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <div className="text-xs font-semibold text-white">{item.institution_name || 'Institution'}</div>
                          {section === 'basket' && (
                            <input
                              type="checkbox"
                              checked={selectedBasketIds.includes(item.id)}
                              onChange={(e) => setSelectedBasketIds((prev) => (e.target.checked ? [...prev, item.id] : prev.filter((id) => id !== item.id)))}
                            />
                          )}
                        </div>
                        <div className="text-[11px] text-slate-400">{item.institution_city || 'India'}</div>
                        {elig && (
                          <div className={`mt-1.5 text-[10px] px-2 py-1 rounded ${elig.eligible ? 'bg-emerald-500/15 text-emerald-300' : 'bg-amber-500/15 text-amber-300'}`}>
                            {elig.eligible ? '✓ Eligible' : '⚠ Check Eligibility'}: {(elig.reasons || [])[0]}
                          </div>
                        )}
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
                  );
                })}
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

      {section === 'applications' && (
        <div className="bg-[#071633] border border-blue-400/20 rounded-xl p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-xs font-bold text-white">My Applications ({apps.length})</h2>
            <DataActionsBar rows={apps} filename="student_applications" title="My Applications" onRefresh={loadAll} dark />
          </div>
          {apps.length === 0 ? (
            <p className="text-xs text-slate-400">No applications yet.</p>
          ) : (
            <div className="space-y-2">
              {apps.map((a) => (
                <div key={a.id} className="p-3 rounded-lg bg-slate-950 border border-slate-800 flex items-center justify-between text-xs">
                  <div>
                    <div className="font-semibold text-white">{a.institution_name}</div>
                    <div className="text-[11px] text-slate-400">{a.course_or_grade || a.program_name} &bull; {a.offer_note || 'In progress'}</div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 rounded-full text-[10px] bg-blue-500/20 text-blue-300 uppercase">{a.status}</span>
                    {a.status !== 'withdrawn' && (
                      <button
                        onClick={async () => {
                          await api.post(`/parent/applications/${a.id}/withdraw/`);
                          setMsg(`Application #${a.id} withdrawn.`);
                          loadAll();
                        }}
                        className="px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 text-[10px] cursor-pointer"
                      >
                        Withdraw
                      </button>
                    )}
                    <button onClick={() => handleDelete('/applications/', a.id, 'Application')} className="px-2 py-0.5 rounded bg-rose-600/20 text-rose-300 text-[10px]">Delete</button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {section === 'offers' && (
        <div className="bg-[#071633] border border-blue-400/20 rounded-xl p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-xs font-bold text-white">Admission Offers ({offers.length})</h2>
            <DataActionsBar rows={offers} filename="student_offers" title="Admission Offers" onRefresh={loadAll} dark />
          </div>
          {offers.length === 0 ? (
            <p className="text-xs text-slate-400">No admission offers received yet. Accepted or issued offers from Colleges &amp; Boarding Schools appear here.</p>
          ) : (
            <div className="space-y-2">
              {offers.map((o) => (
                <div key={o.id} className="p-3 rounded-lg bg-slate-950 border border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div>
                    <div className="font-semibold text-white">{o.institution_name}</div>
                    <div className="text-[11px] text-slate-400">{o.program_or_grade} {o.scholarship_note ? `· ${o.scholarship_note}` : ''}</div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className={`px-2 py-0.5 rounded-full text-[10px] uppercase ${o.status === 'accepted' ? 'bg-emerald-500/20 text-emerald-300' : o.status === 'declined' ? 'bg-rose-500/20 text-rose-300' : 'bg-amber-500/20 text-amber-300'}`}>
                      {o.status}
                    </span>
                    {o.status === 'pending' && (
                      <>
                        <button
                          onClick={async () => {
                            await api.post(`/parent/offers/${o.id}/decide/`, { decision: 'accepted' });
                            setMsg(`Accepted offer from ${o.institution_name}!`);
                            loadAll();
                          }}
                          className="px-2.5 py-1 rounded bg-emerald-600 text-white text-[10px] font-semibold cursor-pointer"
                        >
                          Accept
                        </button>
                        <button
                          onClick={async () => {
                            await api.post(`/parent/offers/${o.id}/decide/`, { decision: 'declined' });
                            setMsg(`Declined offer from ${o.institution_name}.`);
                            loadAll();
                          }}
                          className="px-2.5 py-1 rounded bg-rose-600/30 text-rose-200 text-[10px] font-semibold cursor-pointer"
                        >
                          Decline
                        </button>
                      </>
                    )}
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

      {section === 'profile' && (
        <div className="space-y-4">
          <form onSubmit={handleSaveProfile} className="max-w-lg bg-[#071633] border border-blue-400/20 rounded-xl p-5 space-y-3">
            <h2 className="text-xs font-bold text-white">Account Profile</h2>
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
            <div className="flex flex-wrap gap-2">
              <button type="submit" className="px-4 py-2 rounded-lg bg-blue-600 text-white text-xs font-semibold cursor-pointer">Save Changes</button>
              <button
                type="button"
                onClick={async () => {
                  const res = await api.get('/parent/privacy-download/');
                  const blob = new Blob([JSON.stringify(res.data, null, 2)], { type: 'application/json' });
                  const url = URL.createObjectURL(blob);
                  const a = document.createElement('a');
                  a.href = url;
                  a.download = `admissionquest-personal-data.json`;
                  a.click();
                  URL.revokeObjectURL(url);
                }}
                className="px-4 py-2 rounded-lg border border-cyan-400/40 text-cyan-300 text-xs font-semibold cursor-pointer"
              >
                Download My Personal Data (JSON)
              </button>
            </div>
          </form>
        </div>
      )}

      {section === 'children' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                await api.post('/parent/children/', childForm);
                setChildForm({ name: '', age: '', gender: 'male', current_class: 'Class 12', stream: 'engineering', target_board_or_exam: '', percentage_or_score: '' });
                setMsg('Child / Student profile added & checked for eligibility!');
                loadAll();
              }}
              className="bg-[#071633] border border-blue-400/20 rounded-xl p-5 space-y-3"
            >
              <h2 className="text-xs font-bold text-white">Add Child / Student Profile (Colleges &amp; Boarding Schools)</h2>
              <div className="grid grid-cols-2 gap-2.5">
                <input required value={childForm.name} onChange={(e) => setChildForm({ ...childForm, name: e.target.value })} placeholder="Student Name" className="px-3 py-2 text-xs rounded-lg bg-slate-950 border border-slate-700 text-white" />
                <input type="number" value={childForm.age} onChange={(e) => setChildForm({ ...childForm, age: e.target.value })} placeholder="Age (e.g. 14 or 18)" className="px-3 py-2 text-xs rounded-lg bg-slate-950 border border-slate-700 text-white" />
                <select value={childForm.gender} onChange={(e) => setChildForm({ ...childForm, gender: e.target.value })} className="px-3 py-2 text-xs rounded-lg bg-slate-950 border border-slate-700 text-white">
                  <option value="male">Male</option>
                  <option value="female">Female</option>
                  <option value="other">Other</option>
                </select>
                <input value={childForm.current_class} onChange={(e) => setChildForm({ ...childForm, current_class: e.target.value })} placeholder="Class (e.g. Class 9, Class 12, Graduate)" className="px-3 py-2 text-xs rounded-lg bg-slate-950 border border-slate-700 text-white" />
                <select value={childForm.stream} onChange={(e) => setChildForm({ ...childForm, stream: e.target.value })} className="px-3 py-2 text-xs rounded-lg bg-slate-950 border border-slate-700 text-white">
                  <option value="engineering">Engineering Colleges</option>
                  <option value="management">Management Colleges</option>
                  <option value="boarding">Boarding Schools</option>
                </select>
                <input type="number" step="0.1" value={childForm.percentage_or_score} onChange={(e) => setChildForm({ ...childForm, percentage_or_score: e.target.value })} placeholder="Score % (optional)" className="px-3 py-2 text-xs rounded-lg bg-slate-950 border border-slate-700 text-white" />
              </div>
              <button type="submit" className="px-4 py-2 rounded-lg bg-blue-600 text-white text-xs font-semibold cursor-pointer">+ Add Child Profile</button>
            </form>

            <div className="bg-[#071633] border border-blue-400/20 rounded-xl p-5 space-y-2.5">
              <h2 className="text-xs font-bold text-white">Saved Child Profiles ({children.length})</h2>
              {children.length === 0 ? (
                <p className="text-xs text-slate-400">Add a child profile to auto-check eligibility across your shortlisted Colleges &amp; Boarding Schools.</p>
              ) : (
                children.map((c) => (
                  <div key={c.id} className="p-2.5 rounded-lg bg-slate-950 border border-slate-800 flex items-center justify-between gap-2 text-xs">
                    <div>
                      <div className="font-semibold text-white">{c.name} {c.is_active && <span className="ml-1 px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 text-[10px]">Active</span>}</div>
                      <div className="text-[11px] text-slate-400">{c.current_class} · {c.stream} {c.age ? `· ${c.age} yrs` : ''}</div>
                    </div>
                    <div className="flex gap-1.5">
                      {!c.is_active && (
                        <button
                          onClick={async () => {
                            await api.post('/parent/active-child/', { child_id: c.id });
                            setMsg(`Switched active profile to ${c.name}.`);
                            loadAll();
                          }}
                          className="px-2 py-1 rounded bg-blue-600 text-white text-[10px] cursor-pointer"
                        >
                          Set Active
                        </button>
                      )}
                      <button
                        onClick={async () => {
                          await api.delete(`/parent/children/${c.id}/`);
                          loadAll();
                        }}
                        className="px-2 py-1 rounded bg-rose-600/20 text-rose-300 text-[10px] cursor-pointer"
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {eligibility.length > 0 && (
            <div className="bg-[#071633] border border-blue-400/20 rounded-xl p-4 space-y-2">
              <h3 className="text-xs font-bold text-white">Automatic Eligibility Results for Basket Institutions</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                {eligibility.map((e, i) => (
                  <div key={i} className="p-2.5 rounded-lg bg-slate-950 border border-slate-800 text-xs flex justify-between items-start gap-2">
                    <div>
                      <div className="font-semibold text-white">{e.institution_name}</div>
                      <div className="text-[11px] text-slate-400">{(e.reasons || []).join(' ')}</div>
                    </div>
                    <span className={`px-2 py-0.5 rounded text-[10px] font-bold shrink-0 ${e.eligible ? 'bg-emerald-500/20 text-emerald-300' : 'bg-rose-500/20 text-rose-300'}`}>
                      {e.eligible ? 'ELIGIBLE' : 'NOT ELIGIBLE'}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {section === 'appearance' && (
        <div className="bg-[#071633] border border-blue-400/20 rounded-xl p-5 space-y-4">
          <div>
            <h2 className="text-sm font-bold text-white">Student &amp; Parent Portal Appearance Studio</h2>
            <p className="text-[11px] text-slate-400">Choose a rich theme preset — saved directly to your account.</p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {STUDENT_THEME_PRESETS.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={async () => {
                  setThemeAccent(p.id);
                  await api.patch('/auth/security-account/', { appearance_prefs: { student_preset: p.id, ...p } }).catch(() => {});
                  setMsg(`Theme preset "${p.name}" saved.`);
                }}
                className={`p-3 rounded-xl border text-left transition cursor-pointer ${themeAccent === p.id ? 'border-cyan-400 ring-2 ring-cyan-400/30' : 'border-slate-700 hover:border-slate-500'}`}
                style={{ backgroundColor: p.card, color: p.font }}
              >
                <div className="flex items-center gap-2 mb-1.5">
                  <span className="w-4 h-4 rounded-full border border-white/30" style={{ backgroundColor: p.accent }} />
                  <span className="w-4 h-4 rounded-full border border-white/30" style={{ backgroundColor: p.bg }} />
                  <span className="text-xs font-bold">{p.name}</span>
                </div>
                <div className="text-[10px] opacity-75">Accent {p.accent} · Surface {p.card}</div>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
