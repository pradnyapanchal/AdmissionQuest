'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { api } from '@/lib/api';

export const SUPER_ADMIN_SECTIONS: { id: string; label: string; group: string }[] = [
  { id: 'overview', label: 'Dashboard', group: 'Overview & CMS' },
  { id: 'cms', label: 'Homepage Control', group: 'Overview & CMS' },
  { id: 'approvals', label: 'Approval Inbox & Changes', group: 'Approvals' },
  { id: 'review-queue', label: 'Data Review Queue', group: 'Approvals' },
  { id: 'photo-queue', label: 'Photo Queue & Moderation', group: 'Approvals' },
  { id: 'colleges', label: 'All Institutions', group: 'Institutions & People' },
  { id: 'add-new', label: 'Add College / Import', group: 'Institutions & People' },
  { id: 'add-boarding', label: 'Add Boarding School', group: 'Institutions & People' },
  { id: 'owners', label: 'Institution Owners', group: 'Institutions & People' },
  { id: 'users', label: 'Users, Students & Owners', group: 'Institutions & People' },
  { id: 'support-tickets', label: 'Support Tickets', group: 'Institutions & People' },
  { id: 'leads', label: 'Enquiries & Leads', group: 'Leads & CRM' },
  { id: 'bdm-leads', label: 'BDM Lead Generation (B2B)', group: 'Leads & CRM' },
  { id: 'counsellor-leads', label: 'Counsellor Lead CRM (B2C)', group: 'Leads & CRM' },
  { id: 'staff-management', label: 'Staff Management & Roles', group: 'Platform & Security' },
  { id: 'watermark', label: 'Watermark Studio', group: 'Media & SEO' },
  { id: 'top-lists', label: 'Top Institutions & Lists', group: 'Media & SEO' },
  { id: 'seo', label: 'SEO & URLs Manager', group: 'Media & SEO' },
  { id: 'school-seo', label: 'School & College SEO Titles', group: 'Media & SEO' },
  { id: 'landing-seo', label: 'Listing & Editorial SEO', group: 'Media & SEO' },
  { id: 'rank-institutions', label: 'Rank Institutions', group: 'Media & SEO' },
  { id: 'blogs-cms', label: 'Blogs & Scheduler CMS', group: 'Media & SEO' },
  { id: 'editorial-crud', label: 'About Us & Guides CRUD', group: 'Media & SEO' },
  { id: 'seo-suite', label: 'Free SEO Suite & CWV', group: 'Media & SEO' },
  { id: 'plans-billing', label: 'Plans, Sales Report & Billing', group: 'Billing' },
  { id: 'broadcasts', label: 'Broadcast Messages', group: 'Platform & Security' },
  { id: 'security', label: 'Security & Account', group: 'Platform & Security' },
];

/* ------------------------------------------------------------------ */
/* 1. STAFF MANAGEMENT & SECTION-BASED RBAC                           */
/* ------------------------------------------------------------------ */
export const StaffManagementAdmin: React.FC = () => {
  const [subTab, setSubTab] = useState<'staff' | 'roles'>('staff');
  const [staff, setStaff] = useState<any[]>([]);
  const [roles, setRoles] = useState<any[]>([]);
  const [msg, setMsg] = useState('');

  // Add/Edit Staff Form
  const [staffForm, setStaffForm] = useState({
    staff_type: 'counsellor',
    name: '',
    username: '',
    email: '',
    mobile: '',
    password: '',
    staff_role: '',
    is_approved: true,
    permissions: [] as string[],
  });

  // Add/Edit Role Form
  const [roleForm, setRoleForm] = useState({
    id: null as number | null,
    name: '',
    staff_type: 'custom',
    description: '',
    allowed_sections: [] as string[],
  });

  const load = useCallback(async () => {
    try {
      const [sRes, rRes] = await Promise.all([
        api.get('/auth/team-members/?scope=admin'),
        api.get('/auth/staff-roles/'),
      ]);
      setStaff(Array.isArray(sRes.data) ? sRes.data : sRes.data?.results || []);
      setRoles(Array.isArray(rRes.data) ? rRes.data : rRes.data?.results || []);
    } catch {}
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const toggleStaffSection = (secId: string) => {
    setStaffForm((f) => ({
      ...f,
      permissions: f.permissions.includes(secId)
        ? f.permissions.filter((x) => x !== secId)
        : [...f.permissions, secId],
    }));
  };

  const toggleRoleSection = (secId: string) => {
    setRoleForm((f) => ({
      ...f,
      allowed_sections: f.allowed_sections.includes(secId)
        ? f.allowed_sections.filter((x) => x !== secId)
        : [...f.allowed_sections, secId],
    }));
  };

  const handleCreateStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg('');
    try {
      await api.post('/auth/team-members/', {
        scope: 'admin',
        staff_type: staffForm.staff_type,
        name: staffForm.name || staffForm.username,
        username: staffForm.username || staffForm.email,
        email: staffForm.email,
        mobile: staffForm.mobile,
        password: staffForm.password,
        staff_role: staffForm.staff_role ? Number(staffForm.staff_role) : null,
        is_approved: staffForm.is_approved,
        permissions: staffForm.permissions,
      });
      setMsg('Staff account created with strict section permissions.');
      setStaffForm({
        staff_type: 'counsellor',
        name: '',
        username: '',
        email: '',
        mobile: '',
        password: '',
        staff_role: '',
        is_approved: true,
        permissions: [],
      });
      load();
    } catch (err: any) {
      setMsg(err?.response?.data?.detail || err?.response?.data?.error || 'Could not create staff.');
    }
  };

  const handleSaveRole = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg('');
    try {
      if (roleForm.id) {
        await api.patch(`/auth/staff-roles/${roleForm.id}/`, {
          name: roleForm.name,
          staff_type: roleForm.staff_type,
          description: roleForm.description,
          allowed_sections: roleForm.allowed_sections,
        });
        setMsg('Staff role updated.');
      } else {
        await api.post('/auth/staff-roles/', {
          name: roleForm.name,
          staff_type: roleForm.staff_type,
          description: roleForm.description,
          allowed_sections: roleForm.allowed_sections,
        });
        setMsg('Staff role created.');
      }
      setRoleForm({ id: null, name: '', staff_type: 'custom', description: '', allowed_sections: [] });
      load();
    } catch (err: any) {
      setMsg(err?.response?.data?.name?.[0] || 'Could not save role.');
    }
  };

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-slate-900">Staff Management &amp; Strict Section RBAC</h2>
          <p className="text-xs text-slate-500">
            Create Counsellors, BDMs, or Custom Staff with isolated passwords and exact Super Admin section permissions. Unauthorized pages are hidden in UI and blocked (403) on the server.
          </p>
        </div>
        <div className="flex items-center gap-2">
          {msg && <span className="text-xs px-3 py-1 rounded-full bg-blue-50 text-blue-700 font-semibold">{msg}</span>}
          <button
            type="button"
            onClick={() => setSubTab('staff')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${subTab === 'staff' ? 'bg-[#0f1e3d] text-white' : 'bg-slate-100 text-slate-700'}`}
          >
            Add &amp; Manage Staff ({staff.length})
          </button>
          <button
            type="button"
            onClick={() => setSubTab('roles')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${subTab === 'roles' ? 'bg-[#0f1e3d] text-white' : 'bg-slate-100 text-slate-700'}`}
          >
            Staff Roles ({roles.length})
          </button>
        </div>
      </div>

      {subTab === 'staff' ? (
        <div className="space-y-6">
          <form onSubmit={handleCreateStaff} autoComplete="off" className="border border-slate-200 rounded-xl p-4 bg-slate-50/70 space-y-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">Add New Staff Member</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">Staff Type *</label>
                <div className="flex gap-3 py-1.5 text-xs">
                  {[
                    ['counsellor', 'Counsellor'],
                    ['bdm', 'BDM'],
                    ['custom', 'Custom'],
                  ].map(([v, lbl]) => (
                    <label key={v} className="inline-flex items-center gap-1 cursor-pointer">
                      <input
                        type="radio"
                        name="staff_type"
                        checked={staffForm.staff_type === v}
                        onChange={() => setStaffForm({ ...staffForm, staff_type: v })}
                      />
                      <span>{lbl}</span>
                    </label>
                  ))}
                </div>
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">Full Name *</label>
                <input
                  required
                  value={staffForm.name}
                  onChange={(e) => setStaffForm({ ...staffForm, name: e.target.value })}
                  placeholder="e.g. Riya Sharma"
                  className="w-full px-3 py-1.5 rounded-lg border border-slate-300 text-xs bg-white"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">Username *</label>
                <input
                  required
                  name="staff_new_username"
                  autoComplete="off"
                  value={staffForm.username}
                  onChange={(e) => setStaffForm({ ...staffForm, username: e.target.value })}
                  placeholder="riya.counsellor"
                  className="w-full px-3 py-1.5 rounded-lg border border-slate-300 text-xs bg-white"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">Email *</label>
                <input
                  type="email"
                  required
                  name="staff_new_email"
                  autoComplete="off"
                  value={staffForm.email}
                  onChange={(e) => setStaffForm({ ...staffForm, email: e.target.value })}
                  placeholder="riya@admissionquest.in"
                  className="w-full px-3 py-1.5 rounded-lg border border-slate-300 text-xs bg-white"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">Staff Password * (Different from Admin)</label>
                <div className="flex gap-1">
                  <input
                    type="password"
                    required
                    minLength={6}
                    name="staff_new_password"
                    autoComplete="new-password"
                    value={staffForm.password}
                    onChange={(e) => setStaffForm({ ...staffForm, password: e.target.value })}
                    placeholder="Enter unique staff password"
                    className="flex-1 px-3 py-1.5 rounded-lg border border-slate-300 text-xs bg-white"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789!@#$';
                      let pwd = '';
                      for (let i = 0; i < 10; i++) pwd += chars[Math.floor(Math.random() * chars.length)];
                      setStaffForm({ ...staffForm, password: pwd });
                    }}
                    className="px-2 py-1 rounded-lg border border-slate-300 bg-white text-[10px] font-semibold text-blue-700 hover:bg-blue-50 cursor-pointer"
                  >
                    Generate
                  </button>
                </div>
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">Mobile *</label>
                <input
                  required
                  value={staffForm.mobile}
                  onChange={(e) => setStaffForm({ ...staffForm, mobile: e.target.value })}
                  placeholder="+91 9876543210"
                  className="w-full px-3 py-1.5 rounded-lg border border-slate-300 text-xs bg-white"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">Preset Role (Optional)</label>
                <select
                  value={staffForm.staff_role}
                  onChange={(e) => {
                    const rId = e.target.value;
                    const found = roles.find((r) => String(r.id) === rId);
                    setStaffForm({
                      ...staffForm,
                      staff_role: rId,
                      permissions: found ? [...(found.allowed_sections || [])] : staffForm.permissions,
                    });
                  }}
                  className="w-full px-3 py-1.5 rounded-lg border border-slate-300 text-xs bg-white"
                >
                  <option value="">Custom Sections Below</option>
                  {roles.map((r) => (
                    <option key={r.id} value={r.id}>{r.name} ({r.staff_type})</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">Status *</label>
                <div className="flex gap-4 py-1.5 text-xs">
                  <label className="inline-flex items-center gap-1 cursor-pointer">
                    <input type="radio" checked={staffForm.is_approved} onChange={() => setStaffForm({ ...staffForm, is_approved: true })} />
                    <span className="text-emerald-700 font-semibold">APPROVED</span>
                  </label>
                  <label className="inline-flex items-center gap-1 cursor-pointer">
                    <input type="radio" checked={!staffForm.is_approved} onChange={() => setStaffForm({ ...staffForm, is_approved: false })} />
                    <span className="text-rose-700 font-semibold">UNAPPROVED</span>
                  </label>
                </div>
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-[11px] font-bold text-slate-700">
                  Allowed Super Admin Sections ({staffForm.permissions.length} selected) — all others remain completely hidden &amp; 403 locked
                </label>
                <div className="flex gap-2">
                  <button type="button" onClick={() => setStaffForm({ ...staffForm, permissions: SUPER_ADMIN_SECTIONS.map((s) => s.id) })} className="text-[11px] text-blue-600 font-semibold cursor-pointer">Select All</button>
                  <button type="button" onClick={() => setStaffForm({ ...staffForm, permissions: [] })} className="text-[11px] text-slate-500 font-semibold cursor-pointer">Clear</button>
                </div>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-1.5 bg-white p-3 rounded-lg border border-slate-200 max-h-48 overflow-y-auto">
                {SUPER_ADMIN_SECTIONS.map((sec) => (
                  <label key={sec.id} className="inline-flex items-center gap-1.5 text-[11px] text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={staffForm.permissions.includes(sec.id)}
                      onChange={() => toggleStaffSection(sec.id)}
                    />
                    <span className="truncate">{sec.label}</span>
                  </label>
                ))}
              </div>
            </div>

            <button type="submit" className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold cursor-pointer">
              Create Staff Account
            </button>
          </form>

          <div className="overflow-x-auto border border-slate-200 rounded-xl">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-[10px] uppercase text-slate-500">
                <tr>
                  <th className="px-3 py-2">Staff</th>
                  <th className="px-3 py-2">Type / Role</th>
                  <th className="px-3 py-2">Allowed Sections</th>
                  <th className="px-3 py-2">Status</th>
                  <th className="px-3 py-2 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {staff.map((m) => (
                  <tr key={m.id} className="hover:bg-slate-50">
                    <td className="px-3 py-2">
                      <div className="font-bold text-slate-900">{m.name}</div>
                      <div className="text-[11px] text-slate-500">{m.email} {m.mobile ? `· ${m.mobile}` : ''}</div>
                    </td>
                    <td className="px-3 py-2">
                      <span className="px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 text-[10px] font-bold uppercase mr-1">{m.staff_type || 'custom'}</span>
                      <span className="text-[11px] text-slate-600">{m.staff_role_name || m.role_title}</span>
                    </td>
                    <td className="px-3 py-2 max-w-xs">
                      <div className="flex flex-wrap gap-1">
                        {(m.permissions || []).length === 0 ? (
                          <span className="text-[10px] text-slate-400">No sections assigned</span>
                        ) : (
                          (m.permissions || []).slice(0, 6).map((p: string) => (
                            <span key={p} className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-700 text-[10px]">{p}</span>
                          ))
                        )}
                        {(m.permissions || []).length > 6 && (
                          <span className="text-[10px] text-slate-500">+{m.permissions.length - 6} more</span>
                        )}
                      </div>
                    </td>
                    <td className="px-3 py-2">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${m.is_approved ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'}`}>
                        {m.is_approved ? 'APPROVED' : 'UNAPPROVED'}
                      </span>
                    </td>
                    <td className="px-3 py-2 text-right space-x-1.5 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={async () => {
                          await api.post(`/auth/team-members/${m.id}/toggle-approval/`);
                          load();
                        }}
                        className="px-2.5 py-1 rounded border border-slate-300 text-[11px] font-semibold cursor-pointer"
                      >
                        {m.is_approved ? 'Unapprove' : 'Approve'}
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          const pw = window.prompt(`Enter new password for ${m.name} (min 6 chars):`);
                          if (!pw || pw.length < 6) return;
                          await api.patch(`/auth/team-members/${m.id}/`, { password: pw });
                          setMsg(`Password updated for ${m.name}.`);
                        }}
                        className="px-2.5 py-1 rounded border border-blue-200 bg-blue-50 text-blue-700 text-[11px] font-semibold cursor-pointer"
                      >
                        Reset Password
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          if (!window.confirm(`Remove staff member ${m.name}?`)) return;
                          await api.delete(`/auth/team-members/${m.id}/`);
                          load();
                        }}
                        className="px-2.5 py-1 rounded bg-rose-50 border border-rose-200 text-rose-700 text-[11px] cursor-pointer"
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="space-y-5">
          <form onSubmit={handleSaveRole} className="border border-slate-200 rounded-xl p-4 bg-slate-50/70 space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">
              {roleForm.id ? 'Edit Staff Role' : 'Create Reusable Staff Role'}
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <input
                required
                value={roleForm.name}
                onChange={(e) => setRoleForm({ ...roleForm, name: e.target.value })}
                placeholder="Role Name (e.g. Senior BDM)"
                className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs bg-white"
              />
              <select
                value={roleForm.staff_type}
                onChange={(e) => setRoleForm({ ...roleForm, staff_type: e.target.value })}
                className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs bg-white"
              >
                <option value="counsellor">Counsellor (B2C)</option>
                <option value="bdm">BDM (B2B)</option>
                <option value="custom">Custom Role</option>
              </select>
              <input
                value={roleForm.description}
                onChange={(e) => setRoleForm({ ...roleForm, description: e.target.value })}
                placeholder="Short description"
                className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs bg-white"
              />
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-1.5 bg-white p-3 rounded-lg border border-slate-200 max-h-48 overflow-y-auto">
              {SUPER_ADMIN_SECTIONS.map((sec) => (
                <label key={sec.id} className="inline-flex items-center gap-1.5 text-[11px] text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={roleForm.allowed_sections.includes(sec.id)}
                    onChange={() => toggleRoleSection(sec.id)}
                  />
                  <span className="truncate">{sec.label}</span>
                </label>
              ))}
            </div>
            <div className="flex gap-2">
              <button type="submit" className="px-4 py-2 rounded-lg bg-blue-600 text-white text-xs font-semibold cursor-pointer">
                {roleForm.id ? 'Update Role' : 'Save Role'}
              </button>
              {roleForm.id && (
                <button
                  type="button"
                  onClick={() => setRoleForm({ id: null, name: '', staff_type: 'custom', description: '', allowed_sections: [] })}
                  className="px-3 py-2 rounded-lg border border-slate-300 text-xs cursor-pointer"
                >
                  Cancel
                </button>
              )}
            </div>
          </form>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {roles.map((r) => (
              <div key={r.id} className="border border-slate-200 rounded-xl p-4 flex flex-col justify-between gap-2">
                <div>
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-sm text-slate-900">{r.name}</span>
                    <span className="px-2 py-0.5 rounded bg-blue-50 text-blue-700 text-[10px] font-bold uppercase">{r.staff_type}</span>
                  </div>
                  {r.description && <p className="text-xs text-slate-500 mt-1">{r.description}</p>}
                  <div className="flex flex-wrap gap-1 mt-2">
                    {(r.allowed_sections || []).map((s: string) => (
                      <span key={s} className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-700 text-[10px]">{s}</span>
                    ))}
                  </div>
                </div>
                <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => setRoleForm({ id: r.id, name: r.name, staff_type: r.staff_type, description: r.description || '', allowed_sections: r.allowed_sections || [] })}
                    className="px-2.5 py-1 rounded border border-slate-300 text-[11px] cursor-pointer"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      if (!window.confirm(`Delete role ${r.name}?`)) return;
                      await api.delete(`/auth/staff-roles/${r.id}/`);
                      load();
                    }}
                    className="px-2.5 py-1 rounded bg-rose-50 text-rose-700 border border-rose-200 text-[11px] cursor-pointer"
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

/* ------------------------------------------------------------------ */
/* 2. BDM (B2B) & COUNSELLOR (B2C) FOLLOW-UP LEAD CRM                 */
/* ------------------------------------------------------------------ */
const BDM_STATUSES: { key: string; label: string; cls: string }[] = [
  { key: 'all', label: 'ALL', cls: 'bg-sky-600 text-white' },
  { key: 'fresh_client', label: 'Fresh Client', cls: 'bg-slate-600 text-white' },
  { key: 'not_responding', label: 'Not Responding Call', cls: 'bg-emerald-600 text-white' },
  { key: 'proposal_sent', label: 'Proposal Sent', cls: 'bg-blue-600 text-white' },
  { key: 'positive_call', label: 'Positive Call', cls: 'bg-teal-600 text-white' },
  { key: 'converted', label: 'Converted into Client', cls: 'bg-cyan-600 text-white' },
  { key: 'hot_call', label: 'Hot Call', cls: 'bg-orange-600 text-white' },
  { key: 'with_client', label: 'With Client / Managed', cls: 'bg-amber-600 text-white' },
  { key: 'not_interested', label: 'Not Interested', cls: 'bg-rose-600 text-white' },
  { key: 'hold_case', label: 'Hold Case', cls: 'bg-yellow-600 text-white' },
  { key: 'fake', label: 'Fake', cls: 'bg-slate-400 text-white' },
];

export const BdmCounsellorCrmAdmin: React.FC<{ mode: 'bdm' | 'counsellor' }> = ({ mode }) => {
  const [rows, setRows] = useState<any[]>([]);
  const [staffList, setStaffList] = useState<any[]>([]);
  const [summary, setSummary] = useState<any>({});
  const [bucket, setBucket] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [unassignedOnly, setUnassignedOnly] = useState(false);
  const [search, setSearch] = useState('');
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [assignStaffId, setAssignStaffId] = useState('');
  const [showAdd, setShowAdd] = useState(false);
  const [msg, setMsg] = useState('');
  const [newBdm, setNewBdm] = useState({
    institution_name: '',
    category: 'Engineering',
    contact_person: '',
    email: '',
    phone: '',
    city: '',
    state: '',
    status: 'fresh_client',
    next_followup_at: '',
    notes: '',
  });

  const baseEndpoint = mode === 'bdm' ? '/bdm-leads' : '/leads';

  const load = useCallback(async () => {
    try {
      const p = new URLSearchParams();
      if (bucket !== 'all') p.set('followup_bucket', bucket);
      if (statusFilter !== 'all') p.set(mode === 'bdm' ? 'status' : 'stage', statusFilter);
      if (unassignedOnly) p.set('unassigned', '1');
      if (search.trim()) p.set('search', search.trim());
      const [res, sumRes, stRes] = await Promise.all([
        api.get(`${baseEndpoint}/?${p.toString()}`),
        api.get(mode === 'bdm' ? '/bdm-leads/summary/' : '/leads/followup-counts/').catch(() => ({ data: {} })),
        api.get('/auth/team-members/?scope=admin').catch(() => ({ data: [] })),
      ]);
      const data = Array.isArray(res.data) ? res.data : res.data?.results || [];
      setRows(data);
      setSummary(sumRes.data || {});
      setStaffList(Array.isArray(stRes.data) ? stRes.data : stRes.data?.results || []);
      setSelectedIds([]);
    } catch {}
  }, [baseEndpoint, bucket, statusFilter, unassignedOnly, search, mode]);

  useEffect(() => {
    load();
  }, [load]);

  const toggleAll = () => {
    if (selectedIds.length === rows.length) setSelectedIds([]);
    else setSelectedIds(rows.map((r) => r.id));
  };

  const toggleOne = (id: number) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const handleBulkAssign = async () => {
    if (!selectedIds.length || !assignStaffId) return;
    await api.post(`${baseEndpoint}/bulk-assign/`, { ids: selectedIds, staff_id: Number(assignStaffId) });
    setMsg(`Assigned ${selectedIds.length} lead(s).`);
    load();
  };

  const handleBulkUnassign = async () => {
    if (!selectedIds.length) return;
    await api.post(`${baseEndpoint}/bulk-unassign/`, { ids: selectedIds });
    setMsg(`Unassigned ${selectedIds.length} lead(s).`);
    load();
  };

  const handleBulkDelete = async () => {
    if (!selectedIds.length || !window.confirm(`Delete ${selectedIds.length} selected lead(s)?`)) return;
    await api.post(`${baseEndpoint}/bulk-delete/`, { ids: selectedIds });
    setMsg(`Deleted ${selectedIds.length} lead(s).`);
    load();
  };

  const handleCreateBdm = async (e: React.FormEvent) => {
    e.preventDefault();
    await api.post('/bdm-leads/', {
      ...newBdm,
      next_followup_at: newBdm.next_followup_at || null,
    });
    setShowAdd(false);
    setNewBdm({
      institution_name: '',
      category: 'Engineering',
      contact_person: '',
      email: '',
      phone: '',
      city: '',
      state: '',
      status: 'fresh_client',
      next_followup_at: '',
      notes: '',
    });
    setMsg('BDM Lead added.');
    load();
  };

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-bold text-slate-900">
            {mode === 'bdm' ? 'BDM Lead Generation & Follow-Up CRM (B2B)' : 'Counsellor Follow-Up Lead CRM (B2C)'}
          </h2>
          <p className="text-xs text-slate-500">
            {mode === 'bdm'
              ? 'Manage College & Boarding School outreach, BDM statuses, follow-up buckets, and staff assignment.'
              : 'Track student & parent counselling leads across Today, Previous, Next, and Future follow-up dates.'}
          </p>
        </div>
        <div className="flex items-center gap-2">
          {msg && <span className="text-xs px-3 py-1 rounded-full bg-blue-50 text-blue-700 font-semibold">{msg}</span>}
          {mode === 'bdm' && (
            <button type="button" onClick={() => setShowAdd((s) => !s)} className="px-3 py-1.5 rounded-lg bg-[#0f1e3d] text-white text-xs font-semibold cursor-pointer">
              + Add New BDM Lead
            </button>
          )}
        </div>
      </div>

      {/* Follow-up Date Bucket Tabs */}
      <div className="flex flex-wrap gap-2">
        {[
          { key: 'all', label: `All (${summary.all ?? rows.length})`, cls: 'bg-sky-600 text-white' },
          { key: 'today', label: `Today Followup (${summary.today ?? 0})`, cls: 'bg-emerald-600 text-white' },
          { key: 'previous', label: `Previous Followup (${summary.previous ?? 0})`, cls: 'bg-rose-600 text-white' },
          { key: 'next', label: `Next Followup (${summary.next ?? 0})`, cls: 'bg-cyan-600 text-white' },
          { key: 'future', label: `Future Followup (${summary.future ?? 0})`, cls: 'bg-amber-500 text-white' },
        ].map((b) => (
          <button
            key={b.key}
            type="button"
            onClick={() => setBucket(b.key)}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-opacity ${
              bucket === b.key ? b.cls : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            {b.label}
          </button>
        ))}
        <button
          type="button"
          onClick={() => setUnassignedOnly((u) => !u)}
          className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
            unassignedOnly ? 'bg-purple-600 text-white' : 'bg-slate-100 text-slate-700'
          }`}
        >
          Unassigned Leads ({summary.unassigned ?? 0})
        </button>
      </div>

      {/* BDM Status Pills */}
      {mode === 'bdm' && (
        <div className="flex flex-wrap gap-1.5 pt-1">
          {BDM_STATUSES.map((st) => {
            const count = st.key === 'all' ? (summary.all ?? rows.length) : (summary.status_counts?.[st.key] ?? 0);
            return (
              <button
                key={st.key}
                type="button"
                onClick={() => setStatusFilter(st.key)}
                className={`px-2.5 py-1 rounded text-[11px] font-semibold cursor-pointer ${
                  statusFilter === st.key ? st.cls : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {st.label} ({count})
              </button>
            );
          })}
        </div>
      )}

      {/* Add BDM Lead Form */}
      {mode === 'bdm' && showAdd && (
        <form onSubmit={handleCreateBdm} className="border border-slate-200 rounded-xl p-4 bg-slate-50 grid grid-cols-1 sm:grid-cols-3 gap-3">
          <input required value={newBdm.institution_name} onChange={(e) => setNewBdm({ ...newBdm, institution_name: e.target.value })} placeholder="Institution Name *" className="px-3 py-1.5 rounded border border-slate-300 text-xs bg-white" />
          <select value={newBdm.category} onChange={(e) => setNewBdm({ ...newBdm, category: e.target.value })} className="px-3 py-1.5 rounded border border-slate-300 text-xs bg-white">
            <option value="Engineering">Engineering</option>
            <option value="Management">Management</option>
            <option value="Boarding School">Boarding School</option>
          </select>
          <input value={newBdm.contact_person} onChange={(e) => setNewBdm({ ...newBdm, contact_person: e.target.value })} placeholder="Contact Person / Director" className="px-3 py-1.5 rounded border border-slate-300 text-xs bg-white" />
          <input value={newBdm.email} onChange={(e) => setNewBdm({ ...newBdm, email: e.target.value })} placeholder="Email" className="px-3 py-1.5 rounded border border-slate-300 text-xs bg-white" />
          <input value={newBdm.phone} onChange={(e) => setNewBdm({ ...newBdm, phone: e.target.value })} placeholder="Phone / Mobile" className="px-3 py-1.5 rounded border border-slate-300 text-xs bg-white" />
          <input value={newBdm.city} onChange={(e) => setNewBdm({ ...newBdm, city: e.target.value })} placeholder="City" className="px-3 py-1.5 rounded border border-slate-300 text-xs bg-white" />
          <input value={newBdm.state} onChange={(e) => setNewBdm({ ...newBdm, state: e.target.value })} placeholder="State" className="px-3 py-1.5 rounded border border-slate-300 text-xs bg-white" />
          <input type="datetime-local" value={newBdm.next_followup_at} onChange={(e) => setNewBdm({ ...newBdm, next_followup_at: e.target.value })} className="px-3 py-1.5 rounded border border-slate-300 text-xs bg-white" />
          <button type="submit" className="px-3 py-1.5 rounded bg-blue-600 text-white text-xs font-semibold cursor-pointer">Save BDM Lead</button>
        </form>
      )}

      {/* Bulk Action Bar + Search */}
      <div className="flex flex-wrap items-center gap-2 bg-slate-50 border border-slate-200 rounded-lg p-2.5">
        <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 cursor-pointer px-2">
          <input type="checkbox" checked={rows.length > 0 && selectedIds.length === rows.length} onChange={toggleAll} />
          Select All ({selectedIds.length})
        </label>
        <select value={assignStaffId} onChange={(e) => setAssignStaffId(e.target.value)} className="px-2.5 py-1.5 rounded border border-slate-300 text-xs bg-white">
          <option value="">Select Staff...</option>
          {staffList.map((s) => (
            <option key={s.id} value={s.id}>{s.name} ({s.staff_type || 'staff'})</option>
          ))}
        </select>
        <button type="button" onClick={handleBulkAssign} className="px-3 py-1.5 rounded bg-blue-600 text-white text-xs font-semibold cursor-pointer">
          Assign Staff
        </button>
        <button type="button" onClick={handleBulkUnassign} className="px-3 py-1.5 rounded bg-slate-700 text-white text-xs font-semibold cursor-pointer">
          Unassign Staff
        </button>
        <button type="button" onClick={handleBulkDelete} className="px-3 py-1.5 rounded bg-rose-600 text-white text-xs font-semibold cursor-pointer">
          Delete
        </button>
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search name, phone, email, city..."
          className="ml-auto px-3 py-1.5 rounded border border-slate-300 text-xs bg-white min-w-[210px]"
        />
      </div>

      {/* Leads Table */}
      <div className="overflow-x-auto border border-slate-200 rounded-xl">
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-50 border-b border-slate-200 text-[10px] uppercase text-slate-500">
            <tr>
              <th className="px-3 py-2 w-8"></th>
              <th className="px-3 py-2">{mode === 'bdm' ? 'Institution' : 'Student / Parent'}</th>
              <th className="px-3 py-2">Contact &amp; Location</th>
              <th className="px-3 py-2">Assigned Staff</th>
              <th className="px-3 py-2">Status / Stage</th>
              <th className="px-3 py-2">Next Follow-Up</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {rows.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-slate-400">No leads found for this filter.</td>
              </tr>
            ) : (
              rows.map((r) => (
                <tr key={r.id} className="hover:bg-slate-50">
                  <td className="px-3 py-2">
                    <input type="checkbox" checked={selectedIds.includes(r.id)} onChange={() => toggleOne(r.id)} />
                  </td>
                  <td className="px-3 py-2">
                    <div className="font-bold text-slate-900">{mode === 'bdm' ? r.institution_name : r.name}</div>
                    <div className="text-[11px] text-slate-500">{mode === 'bdm' ? `${r.category} · ${r.contact_person || '—'}` : (r.stream_interest || r.college_name || r.boarding_school_name)}</div>
                  </td>
                  <td className="px-3 py-2 text-[11px] text-slate-600">
                    <div>{r.phone || '—'} · {r.email || '—'}</div>
                    <div className="text-slate-400">{[r.city || r.city_preference, r.state].filter(Boolean).join(', ') || '—'}</div>
                  </td>
                  <td className="px-3 py-2">
                    <span className={`px-2 py-0.5 rounded text-[10px] font-semibold ${r.assigned_staff_name || r.assigned_to ? 'bg-blue-50 text-blue-700' : 'bg-slate-100 text-slate-500'}`}>
                      {r.assigned_staff_name || r.assigned_to || 'Unassigned'}
                    </span>
                  </td>
                  <td className="px-3 py-2">
                    <select
                      value={mode === 'bdm' ? r.status : r.stage}
                      onChange={async (e) => {
                        const val = e.target.value;
                        await api.patch(`${baseEndpoint}/${r.id}/`, mode === 'bdm' ? { status: val } : { stage: val });
                        load();
                      }}
                      className="px-2 py-1 rounded border border-slate-300 text-[11px] bg-white"
                    >
                      {mode === 'bdm'
                        ? BDM_STATUSES.filter((s) => s.key !== 'all').map((s) => (
                            <option key={s.key} value={s.key}>{s.label}</option>
                          ))
                        : ['new', 'contacted', 'qualified', 'counselled', 'enrolled', 'closed'].map((st) => (
                            <option key={st} value={st}>{st}</option>
                          ))}
                    </select>
                  </td>
                  <td className="px-3 py-2">
                    <input
                      type="datetime-local"
                      value={r.next_followup_at ? String(r.next_followup_at).slice(0, 16) : ''}
                      onChange={async (e) => {
                        await api.patch(`${baseEndpoint}/${r.id}/`, { next_followup_at: e.target.value || null });
                        load();
                      }}
                      className="px-2 py-1 rounded border border-slate-300 text-[11px] bg-white"
                    />
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};
