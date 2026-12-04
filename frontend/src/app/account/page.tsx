'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { api, getStoredUser, PortalUser, setAuthSession } from '@/lib/api';

type TabKey = 'overview' | 'saved' | 'applications' | 'visits' | 'counselling' | 'reviews' | 'support' | 'profile';

export default function StudentAccountPage() {
  const [tab, setTab] = useState<TabKey>('overview');
  const [user, setUser] = useState<PortalUser | null>(null);
  const [saved, setSaved] = useState<any[]>([]);
  const [apps, setApps] = useState<any[]>([]);
  const [visits, setVisits] = useState<any[]>([]);
  const [leads, setLeads] = useState<any[]>([]);
  const [reviews, setReviews] = useState<any[]>([]);
  const [tickets, setTickets] = useState<any[]>([]);
  const [notifications, setNotifications] = useState<any[]>([]);
  const [msg, setMsg] = useState('');

  // Quick form states
  const [visitDate, setVisitDate] = useState('');
  const [visitNotes, setVisitNotes] = useState('');
  const [ticketSubject, setTicketSubject] = useState('');
  const [ticketMessage, setTicketMessage] = useState('');
  const [reviewTitle, setReviewTitle] = useState('');
  const [reviewComment, setReviewComment] = useState('');
  const [reviewRating, setReviewRating] = useState(5);

  // Profile form
  const [profileForm, setProfileForm] = useState({
    name: '',
    phone: '',
    city: '',
    state: '',
    target_category: 'engineering',
  });

  async function loadAll() {
    try {
      const [sRes, aRes, vRes, lRes, rRes, tRes, nRes] = await Promise.all([
        api.get('/saved/').catch(() => ({ data: [] })),
        api.get('/applications/').catch(() => ({ data: [] })),
        api.get('/visits/').catch(() => ({ data: [] })),
        api.get('/leads/').catch(() => ({ data: [] })),
        api.get('/reviews/').catch(() => ({ data: [] })),
        api.get('/auth/tickets/').catch(() => ({ data: [] })),
        api.get('/auth/notifications/').catch(() => ({ data: [] })),
      ]);
      const pick = (d: any) => (Array.isArray(d) ? d : d?.results || []);
      setSaved(pick(sRes.data));
      setApps(pick(aRes.data));
      setVisits(pick(vRes.data));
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
    }
    loadAll();
  }, []);

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    try {
      const res = await api.patch('/auth/profile/', profileForm);
      if (res.data?.user) {
        const token = localStorage.getItem('aq_access_token') || '';
        setAuthSession({ access: token, user: res.data.user });
        setUser(res.data.user);
      }
      setMsg('Profile updated.');
    } catch {
      setMsg('Failed to update profile.');
    }
  }

  async function handleCreateTicket(e: React.FormEvent) {
    e.preventDefault();
    if (!ticketSubject.trim()) return;
    await api.post('/auth/tickets/', {
      subject: ticketSubject,
      message: ticketMessage,
      category: 'admission',
    });
    setTicketSubject('');
    setTicketMessage('');
    setMsg('Support ticket submitted.');
    loadAll();
  }

  async function handleRequestVisit(e: React.FormEvent) {
    e.preventDefault();
    if (!visitDate) return;
    await api.post('/visits/', {
      visit_date: visitDate,
      visitor_name: user?.name || 'Student',
      visitor_phone: user?.phone || '9999999999',
      notes: visitNotes,
    });
    setVisitDate('');
    setVisitNotes('');
    setMsg('Campus visit requested.');
    loadAll();
  }

  async function handleRemoveSaved(id: number) {
    await api.delete(`/saved/${id}/`);
    setSaved((prev) => prev.filter((x) => x.id !== id));
  }

  async function handleToggleCompare(item: any) {
    await api.patch(`/saved/${item.id}/`, { in_compare: !item.in_compare });
    loadAll();
  }

  async function handleSubmitReview(e: React.FormEvent) {
    e.preventDefault();
    await api.post('/reviews/', {
      title: reviewTitle,
      comment: reviewComment,
      rating: reviewRating,
    });
    setReviewTitle('');
    setReviewComment('');
    setMsg('Review submitted for moderation.');
    loadAll();
  }

  const tabs: { key: TabKey; label: string }[] = [
    { key: 'overview', label: 'Overview' },
    { key: 'saved', label: `Saved & Compare (${saved.length})` },
    { key: 'applications', label: `Applications (${apps.length})` },
    { key: 'visits', label: `Visits (${visits.length})` },
    { key: 'counselling', label: `Enquiries (${leads.length})` },
    { key: 'reviews', label: `Reviews (${reviews.length})` },
    { key: 'support', label: `Support (${tickets.length})` },
    { key: 'profile', label: 'Profile' },
  ];

  return (
    <div className="space-y-4">
      {msg && (
        <div className="px-3 py-2 rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs flex items-center justify-between">
          <span>{msg}</span>
          <button onClick={() => setMsg('')} className="text-[11px] underline">Dismiss</button>
        </div>
      )}

      <div className="flex flex-wrap gap-1.5 border-b border-slate-800 pb-3">
        {tabs.map((t) => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            className={`px-3 py-1.5 rounded-lg text-[11px] font-semibold transition ${
              tab === t.key
                ? 'bg-blue-600 text-white'
                : 'bg-slate-900 text-slate-300 hover:bg-slate-800 border border-slate-800'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'overview' && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {[
              { label: 'Saved Shortlist', val: saved.length, color: 'text-blue-400' },
              { label: 'Applications', val: apps.length, color: 'text-emerald-400' },
              { label: 'Campus Visits', val: visits.length, color: 'text-amber-400' },
              { label: 'Notifications', val: notifications.length, color: 'text-violet-400' },
            ].map((k) => (
              <div key={k.label} className="bg-slate-900 border border-slate-800 rounded-xl p-4">
                <div className="text-[11px] text-slate-400">{k.label}</div>
                <div className={`text-xl font-bold mt-1 ${k.color}`}>{k.val}</div>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-4">
              <h2 className="text-xs font-bold text-white mb-2">Quick Actions</h2>
              <div className="flex flex-wrap gap-2">
                <Link href="/colleges?section=engineering" className="px-3 py-1.5 rounded-lg bg-slate-800 text-[11px] text-slate-200 hover:bg-slate-700">
                  Explore Engineering Colleges
                </Link>
                <Link href="/colleges?section=management" className="px-3 py-1.5 rounded-lg bg-slate-800 text-[11px] text-slate-200 hover:bg-slate-700">
                  Explore Management Colleges
                </Link>
                <Link href="/boarding-schools" className="px-3 py-1.5 rounded-lg bg-slate-800 text-[11px] text-slate-200 hover:bg-slate-700">
                  Explore Boarding Schools
                </Link>
                <Link href="/counselling" className="px-3 py-1.5 rounded-lg bg-blue-600 text-[11px] text-white font-semibold">
                  Book 1-on-1 Counselling
                </Link>
              </div>
            </div>

            <div className="bg-slate-900 border border-slate-800 rounded-xl p-4">
              <h2 className="text-xs font-bold text-white mb-2">Notifications &amp; Broadcasts</h2>
              {notifications.length === 0 ? (
                <p className="text-xs text-slate-400">No notifications yet.</p>
              ) : (
                <ul className="space-y-2 max-h-40 overflow-y-auto">
                  {notifications.slice(0, 6).map((n) => (
                    <li key={n.id} className="text-xs bg-slate-950 border border-slate-800 rounded-lg p-2">
                      <div className="font-semibold text-white">{n.title}</div>
                      <div className="text-[11px] text-slate-400">{n.body}</div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      )}

      {tab === 'saved' && (
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4">
          <h2 className="text-xs font-bold text-white mb-3">Saved &amp; Compare Shortlist</h2>
          {saved.length === 0 ? (
            <p className="text-xs text-slate-400">No institutions shortlisted yet.</p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {saved.map((item) => (
                <div key={item.id} className="bg-slate-950 border border-slate-800 rounded-lg p-3 flex flex-col justify-between gap-2">
                  <div>
                    <div className="text-xs font-semibold text-white">{item.institution_name || 'Institution'}</div>
                    <div className="text-[11px] text-slate-400">{item.institution_city}</div>
                  </div>
                  <div className="flex items-center gap-2 pt-2">
                    <button
                      onClick={() => handleToggleCompare(item)}
                      className={`px-2 py-1 rounded text-[10px] font-semibold ${
                        item.in_compare ? 'bg-emerald-600/20 text-emerald-300 border border-emerald-500/30' : 'bg-slate-800 text-slate-300'
                      }`}
                    >
                      {item.in_compare ? 'In Compare' : '+ Compare'}
                    </button>
                    <button
                      onClick={() => handleRemoveSaved(item.id)}
                      className="px-2 py-1 rounded text-[10px] bg-rose-600/20 text-rose-300"
                    >
                      Remove
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {tab === 'applications' && (
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4">
          <h2 className="text-xs font-bold text-white mb-3">Applications &amp; Admission Offers</h2>
          {apps.length === 0 ? (
            <p className="text-xs text-slate-400">No applications submitted yet. Visit any college or boarding school page to apply.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="text-[11px] text-slate-400 border-b border-slate-800">
                  <tr>
                    <th className="py-2 pr-3">Institution</th>
                    <th className="py-2 pr-3">Program / Grade</th>
                    <th className="py-2 pr-3">Status</th>
                    <th className="py-2">Offer Note</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800">
                  {apps.map((a) => (
                    <tr key={a.id}>
                      <td className="py-2 pr-3 font-medium text-white">{a.institution_name}</td>
                      <td className="py-2 pr-3 text-slate-300">{a.course_or_grade || '-'}</td>
                      <td className="py-2 pr-3">
                        <span className="px-2 py-0.5 rounded-full text-[10px] bg-blue-500/20 text-blue-300 uppercase">
                          {a.status}
                        </span>
                      </td>
                      <td className="py-2 text-slate-400">{a.offer_note || '-'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {tab === 'visits' && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <form onSubmit={handleRequestVisit} className="bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-3">
            <h2 className="text-xs font-bold text-white">Schedule Campus Visit</h2>
            <input
              type="date"
              required
              value={visitDate}
              onChange={(e) => setVisitDate(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-lg bg-slate-950 border border-slate-700 text-white"
            />
            <textarea
              rows={3}
              value={visitNotes}
              onChange={(e) => setVisitNotes(e.target.value)}
              placeholder="Mention institution name & preferred time..."
              className="w-full px-3 py-2 text-xs rounded-lg bg-slate-950 border border-slate-700 text-white"
            />
            <button type="submit" className="w-full py-2 rounded-lg bg-blue-600 text-white text-xs font-semibold">
              Request Visit
            </button>
          </form>
          <div className="md:col-span-2 bg-slate-900 border border-slate-800 rounded-xl p-4">
            <h2 className="text-xs font-bold text-white mb-3">Scheduled Visits</h2>
            {visits.length === 0 ? (
              <p className="text-xs text-slate-400">No campus visits scheduled yet.</p>
            ) : (
              <div className="space-y-2">
                {visits.map((v) => (
                  <div key={v.id} className="p-3 rounded-lg bg-slate-950 border border-slate-800 flex items-center justify-between text-xs">
                    <div>
                      <div className="font-semibold text-white">{v.institution_name || 'Campus Visit'}</div>
                      <div className="text-[11px] text-slate-400">{v.visit_date} &bull; {v.notes}</div>
                    </div>
                    <span className="px-2 py-0.5 rounded-full text-[10px] bg-amber-500/20 text-amber-300 uppercase">
                      {v.status}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {tab === 'counselling' && (
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-xs font-bold text-white">Counselling &amp; Enquiries</h2>
            <Link href="/counselling" className="px-3 py-1.5 rounded-lg bg-blue-600 text-white text-[11px] font-semibold">
              + New Request
            </Link>
          </div>
          {leads.length === 0 ? (
            <p className="text-xs text-slate-400">No enquiries submitted yet.</p>
          ) : (
            <div className="space-y-2">
              {leads.map((l) => (
                <div key={l.id} className="p-3 rounded-lg bg-slate-950 border border-slate-800 flex items-center justify-between text-xs">
                  <div>
                    <div className="font-semibold text-white">{l.stream_interest}</div>
                    <div className="text-[11px] text-slate-400">{l.city_preference || 'Any City'} &bull; {l.message || 'Counselling request'}</div>
                  </div>
                  <span className="px-2 py-0.5 rounded-full text-[10px] bg-blue-500/20 text-blue-300 uppercase">
                    {l.stage}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {tab === 'reviews' && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <form onSubmit={handleSubmitReview} className="bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-3">
            <h2 className="text-xs font-bold text-white">Write a Review</h2>
            <input
              type="text"
              required
              value={reviewTitle}
              onChange={(e) => setReviewTitle(e.target.value)}
              placeholder="Institution & headline"
              className="w-full px-3 py-2 text-xs rounded-lg bg-slate-950 border border-slate-700 text-white"
            />
            <select
              value={reviewRating}
              onChange={(e) => setReviewRating(Number(e.target.value))}
              className="w-full px-3 py-2 text-xs rounded-lg bg-slate-950 border border-slate-700 text-white"
            >
              {[5, 4, 3, 2, 1].map((n) => (
                <option key={n} value={n}>{n} Stars</option>
              ))}
            </select>
            <textarea
              rows={3}
              required
              value={reviewComment}
              onChange={(e) => setReviewComment(e.target.value)}
              placeholder="Share campus experience, placements, faculty..."
              className="w-full px-3 py-2 text-xs rounded-lg bg-slate-950 border border-slate-700 text-white"
            />
            <button type="submit" className="w-full py-2 rounded-lg bg-blue-600 text-white text-xs font-semibold">
              Submit Review
            </button>
          </form>
          <div className="md:col-span-2 bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-2">
            <h2 className="text-xs font-bold text-white mb-2">My Reviews</h2>
            {reviews.length === 0 ? (
              <p className="text-xs text-slate-400">No reviews written yet.</p>
            ) : (
              reviews.map((r) => (
                <div key={r.id} className="p-3 rounded-lg bg-slate-950 border border-slate-800 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-white">{r.title || r.institution_name}</span>
                    <span className="text-amber-400">{r.rating}&#9733; &bull; {r.status}</span>
                  </div>
                  <p className="text-[11px] text-slate-400 mt-1">{r.comment}</p>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {tab === 'support' && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <form onSubmit={handleCreateTicket} className="bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-3">
            <h2 className="text-xs font-bold text-white">Raise Support Ticket</h2>
            <input
              type="text"
              required
              value={ticketSubject}
              onChange={(e) => setTicketSubject(e.target.value)}
              placeholder="Subject"
              className="w-full px-3 py-2 text-xs rounded-lg bg-slate-950 border border-slate-700 text-white"
            />
            <textarea
              rows={3}
              required
              value={ticketMessage}
              onChange={(e) => setTicketMessage(e.target.value)}
              placeholder="Describe your query..."
              className="w-full px-3 py-2 text-xs rounded-lg bg-slate-950 border border-slate-700 text-white"
            />
            <button type="submit" className="w-full py-2 rounded-lg bg-blue-600 text-white text-xs font-semibold">
              Submit Ticket
            </button>
          </form>
          <div className="md:col-span-2 bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-2">
            <h2 className="text-xs font-bold text-white mb-2">Support Tickets</h2>
            {tickets.length === 0 ? (
              <p className="text-xs text-slate-400">No support tickets yet.</p>
            ) : (
              tickets.map((t) => (
                <div key={t.id} className="p-3 rounded-lg bg-slate-950 border border-slate-800 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-white">{t.subject}</span>
                    <span className="px-2 py-0.5 rounded-full text-[10px] bg-slate-800 text-slate-300 uppercase">{t.status}</span>
                  </div>
                  <p className="text-[11px] text-slate-400 mt-1">{t.message}</p>
                  {t.admin_reply && (
                    <div className="mt-2 p-2 rounded bg-blue-950/50 border border-blue-800/40 text-[11px] text-blue-200">
                      Reply: {t.admin_reply}
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {tab === 'profile' && (
        <form onSubmit={handleSaveProfile} className="max-w-lg bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-3">
          <h2 className="text-xs font-bold text-white">Profile Settings</h2>
          <div>
            <label className="block text-[11px] text-slate-400 mb-1">Full Name</label>
            <input
              type="text"
              value={profileForm.name}
              onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })}
              className="w-full px-3 py-2 text-xs rounded-lg bg-slate-950 border border-slate-700 text-white"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] text-slate-400 mb-1">Phone</label>
              <input
                type="text"
                value={profileForm.phone}
                onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })}
                className="w-full px-3 py-2 text-xs rounded-lg bg-slate-950 border border-slate-700 text-white"
              />
            </div>
            <div>
              <label className="block text-[11px] text-slate-400 mb-1">Target Category</label>
              <select
                value={profileForm.target_category}
                onChange={(e) => setProfileForm({ ...profileForm, target_category: e.target.value })}
                className="w-full px-3 py-2 text-xs rounded-lg bg-slate-950 border border-slate-700 text-white"
              >
                <option value="engineering">Engineering Colleges</option>
                <option value="management">Management Colleges</option>
                <option value="boarding_school">Boarding Schools</option>
              </select>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] text-slate-400 mb-1">City</label>
              <input
                type="text"
                value={profileForm.city}
                onChange={(e) => setProfileForm({ ...profileForm, city: e.target.value })}
                className="w-full px-3 py-2 text-xs rounded-lg bg-slate-950 border border-slate-700 text-white"
              />
            </div>
            <div>
              <label className="block text-[11px] text-slate-400 mb-1">State</label>
              <input
                type="text"
                value={profileForm.state}
                onChange={(e) => setProfileForm({ ...profileForm, state: e.target.value })}
                className="w-full px-3 py-2 text-xs rounded-lg bg-slate-950 border border-slate-700 text-white"
              />
            </div>
          </div>
          <button type="submit" className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold">
            Save Changes
          </button>
        </form>
      )}
    </div>
  );
}
