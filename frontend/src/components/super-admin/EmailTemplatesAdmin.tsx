'use client';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Mail,
  Plus,
  Copy,
  Archive,
  RotateCcw,
  Trash2,
  Send,
  History,
  Monitor,
  Smartphone,
  Check,
  Search,
  Lock,
  Save,
  Bold,
  Italic,
  Underline,
  Strikethrough,
  AlignLeft,
  AlignCenter,
  AlignRight,
  AlignJustify,
  List,
  ListOrdered,
  Indent,
  Outdent,
  Link2,
  Image as ImageIcon,
  Minus,
  Undo2,
  Redo2,
  Eraser,
  Quote,
  MousePointerClick,
  RefreshCw,
} from 'lucide-react';
import { api } from '@/lib/api';
import { EmailBroadcastAdmin } from './EmailBroadcastAdmin';

interface TemplateVersion {
  version: number;
  subject: string;
  body_html: string;
  body_text: string;
  width: string;
  saved_at: string;
  saved_by?: string;
}

interface EmailTemplateItem {
  id: number;
  key: string;
  name: string;
  category: string;
  send_to: string;
  status: 'active' | 'draft' | 'archived';
  enabled?: boolean;
  cc_super_admin?: boolean;
  subject: string;
  body_html: string;
  body_text: string;
  width: '100%' | '720px' | '600px' | '480px';
  version: number;
  versions: TemplateVersion[];
  locked: boolean;
  allowed_roles: string[];
  updated_at: string;
}

interface EmailSendLogItem {
  id: number;
  template_key: string;
  template_name: string;
  to_email: string;
  subject: string;
  status: string;
  provider_mode: string;
  error: string;
  is_test: boolean;
  sent_by_email: string;
  created_at: string;
}

interface ProviderStatus {
  configured: boolean;
  active_provider: string;
  sender_email: string;
  sender_name: string;
  hint: string;
  providers?: Record<string, boolean>;
}

const VARIABLE_CHIPS = [
  'student_name',
  'owner_name',
  'college_name',
  'counselor_name',
  'session_date',
  'session_time',
  'meeting_link',
  'profile_url',
  'verified_on',
  'otp',
  'reason',
];

const SAMPLE_VALUES: Record<string, string> = {
  student_name: 'Aarav Sharma',
  owner_name: 'Dr. Meera Kulkarni',
  college_name: 'B.V. Bhoomaraddi College of Engineering & Technology',
  counselor_name: 'Rohan Verma',
  session_date: '15 Dec 2026',
  session_time: '11:30 AM IST',
  meeting_link: 'https://www.admissionquest.com/counselling',
  profile_url: 'https://www.admissionquest.com/owner/dashboard',
  verified_on: '08 Dec 2026',
  otp: '482910',
  reason: 'Please upload a valid AICTE approval letter and updated fee structure PDF.',
};

const TEMPLATE_CATEGORIES = [
  'Verification',
  'Counseling',
  'Promotional',
  'Admissions',
  'Newsletter',
  'Event',
  'Reminder',
  'Security',
  'Custom',
];

function htmlToPlain(html: string): string {
  if (typeof window === 'undefined') return html.replace(/<[^>]+>/g, '');
  const div = document.createElement('div');
  div.innerHTML = html
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(p|div|h[1-6]|li|blockquote)>/gi, '\n');
  return (div.textContent || div.innerText || '')
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean)
    .join('\n');
}

function fillVariables(raw: string): string {
  return raw.replace(/\{\{\s*([a-zA-Z0-9_]+)\s*\}\}/g, (_, k) => SAMPLE_VALUES[k] ?? `{{${k}}}`);
}

function buildWrappedHtml(inner: string, width: string): string {
  const maxW = ['100%', '720px', '600px', '480px'].includes(width) ? width : '600px';
  return `<div style="background:#f8fafc;padding:24px 12px;font-family:Arial,Helvetica,sans-serif;color:#1e293b;">
  <div style="max-width:${maxW};margin:0 auto;background:#ffffff;border:1px solid #e2e8f0;border-radius:12px;padding:28px 24px;line-height:1.6;">
    ${inner}
  </div>
</div>`;
}

export const EmailTemplatesAdmin: React.FC = () => {
  const [templates, setTemplates] = useState<EmailTemplateItem[]>([]);
  const [logs, setLogs] = useState<EmailSendLogItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [audienceFolder, setAudienceFolder] = useState<'all' | 'students' | 'owners' | 'admin' | 'custom'>('all');
  const [activeTab, setActiveTab] = useState<'edit' | 'html' | 'text' | 'preview' | 'campaign' | 'logs'>('edit');
  const [previewMode, setPreviewMode] = useState<'desktop' | 'mobile'>('desktop');
  const [focusedTarget, setFocusedTarget] = useState<'subject' | 'body'>('body');

  // Bulk template selection state
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [bulkCat, setBulkCat] = useState('Promotional');

  // Bulk Campaign Audience Filter state
  const [campAudience, setCampAudience] = useState<'all' | 'students' | 'owners' | 'leads' | 'institutions'>('all');
  const [campCategory, setCampCategory] = useState('all');
  const [campState, setCampState] = useState('');
  const [campCity, setCampCity] = useState('');
  const [campLocality, setCampLocality] = useState('');
  const [campPreview, setCampPreview] = useState<{ total: number; sample: any[] } | null>(null);
  const [campSending, setCampSending] = useState(false);

  // Editable form state
  const [name, setName] = useState('');
  const [key, setKey] = useState('');
  const [category, setCategory] = useState('Custom');
  const [sendTo, setSendTo] = useState('Anyone');
  const [statusVal, setStatusVal] = useState<'active' | 'draft' | 'archived'>('active');
  const [subject, setSubject] = useState('');
  const [bodyHtml, setBodyHtml] = useState('');
  const [width, setWidth] = useState<'100%' | '720px' | '600px' | '480px'>('600px');

  const [saving, setSaving] = useState(false);
  const [copiedType, setCopiedType] = useState<string | null>(null);
  const [testEmail, setTestEmail] = useState('');
  const [testing, setTesting] = useState(false);
  const [notice, setNotice] = useState<{ ok: boolean; msg: string } | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newForm, setNewForm] = useState({ name: '', key: '', category: 'Custom', send_to: 'Anyone', subject: '' });
  const [providerStatus, setProviderStatus] = useState<ProviderStatus | null>(null);
  const [globalEnabled, setGlobalEnabled] = useState(true);
  const [adminCcEmails, setAdminCcEmails] = useState('');
  const [savingControls, setSavingControls] = useState(false);
  const [tplEnabled, setTplEnabled] = useState(true);
  const [ccSuperAdmin, setCcSuperAdmin] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);
  const [logStatusFilter, setLogStatusFilter] = useState('all');
  const [logSearch, setLogSearch] = useState('');
  const [retryingLogId, setRetryingLogId] = useState<number | null>(null);
  const [studioMode, setStudioMode] = useState<'broadcast' | 'templates'>('broadcast');

  useEffect(() => {
    const onOpenBroadcast = () => setStudioMode('broadcast');
    window.addEventListener('aq-open-broadcast-composer', onOpenBroadcast);
    return () => window.removeEventListener('aq-open-broadcast-composer', onOpenBroadcast);
  }, []);

  const editorRef = useRef<HTMLDivElement | null>(null);
  const subjectRef = useRef<HTMLInputElement | null>(null);

  const selected = useMemo(
    () => templates.find((t) => t.id === selectedId) || null,
    [templates, selectedId]
  );

  const loadData = async (keepId?: number) => {
    setLoading(true);
    try {
      const [tplRes, logRes, ctrlRes] = await Promise.all([
        api.get('/auth/email-templates/'),
        api.get('/auth/email-logs/').catch(() => ({ data: [] })),
        api.get('/auth/email-templates/controls/').catch(() => ({ data: null })),
      ]);
      const list: EmailTemplateItem[] = Array.isArray(tplRes.data) ? tplRes.data : tplRes.data?.results || [];
      const logList: EmailSendLogItem[] = Array.isArray(logRes.data) ? logRes.data : logRes.data?.results || [];
      setTemplates(list);
      setLogs(logList);
      if (ctrlRes?.data) {
        if (ctrlRes.data.provider_status) setProviderStatus(ctrlRes.data.provider_status);
        if (ctrlRes.data.controls) {
          setGlobalEnabled(ctrlRes.data.controls.global_enabled !== false);
          setAdminCcEmails((ctrlRes.data.controls.super_admin_emails || []).join(', '));
        }
      }
      const targetId = keepId || selectedId || (list[0]?.id ?? null);
      if (targetId) {
        const found = list.find((t) => t.id === targetId) || list[0];
        if (found) selectTemplate(found);
      }
    } catch (err: any) {
      const detail = err?.response?.data?.detail || err?.response?.data?.error || err?.message || '';
      setNotice({ ok: false, msg: detail ? `Failed to load email templates: ${detail}` : 'Failed to load email templates.' });
    } finally {
      setLoading(false);
    }
  };

  const selectTemplate = (tpl: EmailTemplateItem) => {
    setSelectedId(tpl.id);
    setName(tpl.name);
    setKey(tpl.key);
    setCategory(tpl.category);
    setSendTo(tpl.send_to);
    setStatusVal(tpl.status);
    setTplEnabled(tpl.enabled !== false && tpl.status === 'active');
    setCcSuperAdmin(Boolean(tpl.cc_super_admin));
    setConfirmDeleteId(null);
    setSubject(tpl.subject);
    setBodyHtml(tpl.body_html);
    setWidth(tpl.width || '600px');
    if (editorRef.current) {
      editorRef.current.innerHTML = tpl.body_html || '';
    }
  };

  useEffect(() => {
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (studioMode === 'templates' && activeTab === 'edit' && editorRef.current && editorRef.current.innerHTML !== bodyHtml) {
      editorRef.current.innerHTML = bodyHtml;
    }
  }, [activeTab, selectedId, studioMode]);

  const categories = useMemo(() => {
    const set = new Set<string>(['All']);
    templates.forEach((t) => {
      if (t.category) set.add(t.category);
    });
    return Array.from(set);
  }, [templates]);

  const filteredTemplates = useMemo(() => {
    return templates.filter((t) => {
      if (audienceFolder === 'students') {
        const st = `${t.send_to} ${t.category} ${t.key}`.toLowerCase();
        if (!st.includes('student') && !st.includes('parent') && !st.includes('counsel')) return false;
      } else if (audienceFolder === 'owners') {
        const st = `${t.send_to} ${t.key}`.toLowerCase();
        if (!st.includes('owner') && !st.includes('institution') && !st.includes('photo')) return false;
      } else if (audienceFolder === 'admin') {
        const st = `${t.send_to} ${t.key}`.toLowerCase();
        if (!st.includes('admin') && !st.includes('otp') && !st.includes('security')) return false;
      } else if (audienceFolder === 'custom') {
        if (t.locked) return false;
      }
      if (categoryFilter !== 'All' && t.category !== categoryFilter) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        return (
          t.name.toLowerCase().includes(q) ||
          t.key.toLowerCase().includes(q) ||
          t.subject.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [templates, audienceFolder, categoryFilter, search]);

  const exec = (cmd: string, val?: string) => {
    if (editorRef.current) {
      editorRef.current.focus();
      document.execCommand(cmd, false, val);
      setBodyHtml(editorRef.current.innerHTML);
    }
  };

  const insertVariable = (varName: string) => {
    const token = `{{${varName}}}`;
    if (focusedTarget === 'subject' && subjectRef.current) {
      const inp = subjectRef.current;
      const start = inp.selectionStart ?? subject.length;
      const end = inp.selectionEnd ?? subject.length;
      const next = subject.slice(0, start) + token + subject.slice(end);
      setSubject(next);
      setTimeout(() => {
        inp.focus();
        inp.setSelectionRange(start + token.length, start + token.length);
      }, 0);
      return;
    }
    if (editorRef.current) {
      editorRef.current.focus();
      document.execCommand('insertText', false, token);
      setBodyHtml(editorRef.current.innerHTML);
    }
  };

  const insertCtaButton = () => {
    const label = window.prompt('Button label:', 'Open Portal');
    if (!label) return;
    const url = window.prompt('Button link URL:', '{{profile_url}}');
    if (!url) return;
    const html = `<p style="margin:20px 0;"><a href="${url}" style="display:inline-block;background:#2563eb;color:#ffffff;text-decoration:none;padding:12px 22px;border-radius:8px;font-weight:700;">${label}</a></p>`;
    exec('insertHTML', html);
  };

  const insertLink = () => {
    const url = window.prompt('Enter URL:', 'https://');
    if (!url) return;
    exec('createLink', url);
  };

  const insertImage = () => {
    const url = window.prompt('Enter Image URL:', 'https://');
    if (!url) return;
    exec('insertHTML', `<img src="${url}" alt="Email image" style="max-width:100%;height:auto;border-radius:8px;margin:12px 0;" />`);
  };

  const handleSave = async () => {
    if (!selected) return;
    setSaving(true);
    setNotice(null);
    try {
      const currentHtml = editorRef.current ? editorRef.current.innerHTML : bodyHtml;
      const res = await api.patch(`/auth/email-templates/${selected.id}/`, {
        name,
        category,
        send_to: sendTo,
        status: statusVal,
        enabled: tplEnabled,
        cc_super_admin: ccSuperAdmin,
        subject,
        body_html: currentHtml,
        body_text: htmlToPlain(currentHtml),
        width,
      });
      setBodyHtml(currentHtml);
      setNotice({ ok: true, msg: `Saved "${res.data.name}" (v${res.data.version}).` });
      await loadData(selected.id);
    } catch {
      setNotice({ ok: false, msg: 'Could not save template changes.' });
    } finally {
      setSaving(false);
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const slug = (newForm.key || newForm.name)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_|_$/g, '');
    if (!newForm.name.trim() || !slug) return;
    try {
      const res = await api.post('/auth/email-templates/', {
        name: newForm.name.trim(),
        key: slug,
        category: newForm.category || 'Custom',
        send_to: newForm.send_to || 'Anyone',
        status: 'draft',
        subject: newForm.subject || `${newForm.name.trim()} — AdmissionQuest`,
        body_html: `<h2 style="margin:0 0 12px;">${newForm.name.trim()}</h2><p>Hi {{student_name}},</p><p>Write your message here...</p>`,
        width: '600px',
      });
      setShowCreateModal(false);
      setNewForm({ name: '', key: '', category: 'Custom', send_to: 'Anyone', subject: '' });
      setNotice({ ok: true, msg: `Created template "${res.data.name}".` });
      await loadData(res.data.id);
    } catch {
      setNotice({ ok: false, msg: 'Template key already exists or invalid fields.' });
    }
  };

  const handleDuplicate = async () => {
    if (!selected) return;
    try {
      const res = await api.post(`/auth/email-templates/${selected.id}/duplicate/`);
      setNotice({ ok: true, msg: `Duplicated as "${res.data.name}".` });
      await loadData(res.data.id);
    } catch {
      setNotice({ ok: false, msg: 'Failed to duplicate template.' });
    }
  };

  const handleArchiveToggle = async () => {
    if (!selected) return;
    const action = selected.status === 'archived' ? 'restore' : 'archive';
    try {
      await api.post(`/auth/email-templates/${selected.id}/${action}/`);
      setNotice({ ok: true, msg: action === 'archive' ? 'Template archived.' : 'Template restored to active.' });
      await loadData(selected.id);
    } catch {
      setNotice({ ok: false, msg: `Failed to ${action} template.` });
    }
  };

  const handleToggleGlobal = async (nextVal: boolean) => {
    setSavingControls(true);
    try {
      const res = await api.post('/auth/email-templates/controls/', { global_enabled: nextVal });
      setGlobalEnabled(nextVal);
      if (res.data?.provider_status) setProviderStatus(res.data.provider_status);
      setNotice({
        ok: true,
        msg: nextVal ? 'Global email sending ENABLED.' : 'Global email sending PAUSED. Automated emails will be skipped until re-enabled.',
      });
    } catch {
      setNotice({ ok: false, msg: 'Failed to update global email switch.' });
    } finally {
      setSavingControls(false);
    }
  };

  const handleSaveAdminCc = async () => {
    setSavingControls(true);
    try {
      const res = await api.post('/auth/email-templates/controls/', { super_admin_emails: adminCcEmails });
      if (res.data?.controls) setAdminCcEmails((res.data.controls.super_admin_emails || []).join(', '));
      setNotice({ ok: true, msg: 'Saved Super Admin notification email(s).' });
    } catch {
      setNotice({ ok: false, msg: 'Failed to save Super Admin emails.' });
    } finally {
      setSavingControls(false);
    }
  };

  const handleQuickToggleTemplate = async (tpl: EmailTemplateItem) => {
    try {
      const nextEnabled = !(tpl.enabled !== false && tpl.status === 'active');
      await api.post(`/auth/email-templates/${tpl.id}/toggle/`, { enabled: nextEnabled });
      setNotice({ ok: true, msg: `"${tpl.name}" ${nextEnabled ? 'ENABLED' : 'DISABLED'}.` });
      await loadData(selectedId || tpl.id);
    } catch {
      setNotice({ ok: false, msg: `Could not toggle "${tpl.name}".` });
    }
  };

  const handleRetryLog = async (logId: number) => {
    setRetryingLogId(logId);
    try {
      const res = await api.post(`/auth/email-logs/${logId}/retry/`);
      const r = res.data?.result || {};
      setNotice({
        ok: Boolean(r.sent),
        msg: r.sent
          ? `Retried and delivered to ${res.data?.to_email} via ${String(r.provider || r.mode || 'provider').toUpperCase()}!`
          : `Retry did not deliver (${r.mode || 'failed'}): ${r.error || 'Check email provider configuration.'}`,
      });
      await loadData(selectedId || undefined);
    } catch {
      setNotice({ ok: false, msg: 'Retry request failed.' });
    } finally {
      setRetryingLogId(null);
    }
  };

  const handleDelete = async () => {
    if (!selected) return;
    if (selected.locked) {
      setNotice({ ok: false, msg: 'Built-in templates cannot be deleted. Disable or archive them instead.' });
      return;
    }
    if (confirmDeleteId !== selected.id) {
      setConfirmDeleteId(selected.id);
      return;
    }
    try {
      await api.delete(`/auth/email-templates/${selected.id}/`);
      setConfirmDeleteId(null);
      setNotice({ ok: true, msg: `Template "${selected.name}" permanently deleted.` });
      setSelectedId(null);
      await loadData();
    } catch {
      setNotice({ ok: false, msg: 'Could not delete template.' });
    }
  };

  const handleTestSend = async () => {
    if (!selected) return;
    const target = testEmail.trim();
    if (!target || !target.includes('@')) {
      setNotice({ ok: false, msg: 'Enter a valid email address for Test Send.' });
      return;
    }
    setTesting(true);
    setNotice(null);
    try {
      const currentHtml = editorRef.current ? editorRef.current.innerHTML : bodyHtml;
      const res = await api.post(`/auth/email-templates/${selected.id}/test-send/`, {
        to_email: target,
        subject,
        body_html: currentHtml,
        width,
      });
      const r = res.data?.result || {};
      const sent = Boolean(r.sent);
      setNotice({
        ok: sent,
        msg: sent
          ? `Test email delivered to ${target} via ${String(r.provider || r.mode || 'provider').toUpperCase()}!`
          : `Test email NOT delivered (${r.mode || 'failed'}): ${r.error || 'Open Domain Email / SMTP tab to configure your Free Gmail App Password.'}`,
      });
      await loadData(selected.id);
    } catch (e: any) {
      setNotice({ ok: false, msg: e?.response?.data?.error || 'Test send request failed.' });
    } finally {
      setTesting(false);
    }
  };

  const handleBulkTemplateAction = async (action: string) => {
    if (!selectedIds.length) return;
    if (action === 'delete' && !window.confirm(`Delete ${selectedIds.length} selected custom template(s)? Built-in templates will be preserved.`)) {
      return;
    }
    try {
      const res = await api.post('/auth/email-templates/bulk-action/', {
        ids: selectedIds,
        action,
        category: action === 'set_category' ? bulkCat : undefined,
      });
      setNotice({ ok: true, msg: `Bulk action "${action}" applied to ${res.data.affected} template(s).` });
      setSelectedIds([]);
      await loadData(selectedId || undefined);
    } catch {
      setNotice({ ok: false, msg: 'Bulk action failed.' });
    }
  };

  const handlePreviewAudience = async () => {
    setNotice(null);
    try {
      const res = await api.post('/auth/email-templates/audience-preview/', {
        audience: campAudience,
        category: campCategory,
        state: campState,
        city: campCity,
        locality: campLocality,
      });
      setCampPreview(res.data);
    } catch {
      setNotice({ ok: false, msg: 'Failed to preview matching recipients.' });
    }
  };

  const handleBulkCampaignSend = async () => {
    if (!selected) return;
    if (!window.confirm(`Send "${selected.name}" to matching recipients (${campPreview?.total ?? 'all matched'})?`)) return;
    setCampSending(true);
    setNotice(null);
    try {
      const currentHtml = editorRef.current ? editorRef.current.innerHTML : bodyHtml;
      const res = await api.post(`/auth/email-templates/${selected.id}/bulk-send/`, {
        audience: campAudience,
        category: campCategory,
        state: campState,
        city: campCity,
        locality: campLocality,
        subject,
        body_html: currentHtml,
        width,
      });
      setNotice({
        ok: true,
        msg: `Bulk campaign complete: ${res.data.sent} dispatched (${res.data.failed} failed) out of ${res.data.matched} matched recipients.`,
      });
      await loadData(selected.id);
    } catch {
      setNotice({ ok: false, msg: 'No recipients matched or bulk campaign failed.' });
    } finally {
      setCampSending(false);
    }
  };

  const copyContent = (type: 'html' | 'text', text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedType(type);
    setTimeout(() => setCopiedType(null), 1500);
  };

  const fullWrappedHtml = useMemo(() => buildWrappedHtml(bodyHtml, width), [bodyHtml, width]);
  const autoPlainText = useMemo(() => htmlToPlain(bodyHtml), [bodyHtml]);
  const previewHtml = useMemo(() => buildWrappedHtml(fillVariables(bodyHtml), width), [bodyHtml, width]);

  return (
    <div className="space-y-4">
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3 shadow-2xs">
        <div>
          <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <Mail className="w-4 h-4 text-blue-600" />
            Email Template Manager &amp; Live Dispatch Logs
          </h2>
          <p className="text-xs text-slate-500">
            DB-backed templates powered strictly by Free Gmail App Password (smtp.gmail.com + pop.gmail.com) &amp; Custom Free SMTP.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setStudioMode('broadcast')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${
              studioMode === 'broadcast'
                ? 'bg-[#1d4ed8] text-white border-[#1d4ed8]'
                : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
            }`}
          >
            <Send className="w-3.5 h-3.5 inline mr-1" /> School &amp; College Profile Owner Studio
          </button>
          <button
            type="button"
            onClick={() => setStudioMode('templates')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${
              studioMode === 'templates'
                ? 'bg-[#0f1e3d] text-white border-[#0f1e3d]'
                : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
            }`}
          >
            Transactional Templates &amp; Logs
          </button>
          {studioMode === 'templates' && (
            <>
              <button
                type="button"
                onClick={() => setActiveTab('logs')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${
                  activeTab === 'logs'
                    ? 'bg-blue-600 text-white border-blue-600'
                    : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                }`}
              >
                Send Logs ({logs.length})
              </button>
              <button
                type="button"
                onClick={() => setShowCreateModal(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0f1e3d] hover:bg-[#1a3366] text-white text-xs font-semibold cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> New Template
              </button>
            </>
          )}
        </div>
      </div>

      {studioMode === 'broadcast' ? (
        <EmailBroadcastAdmin />
      ) : (
        <>

      {/* Provider Diagnostics & Global Master Switch */}
      <div className="bg-white border border-slate-200 rounded-xl p-3.5 shadow-2xs flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5 text-xs">
          <span className={`px-2.5 py-1 rounded-lg font-bold ${providerStatus?.configured ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-900'}`}>
            Provider: {providerStatus?.configured ? providerStatus.active_provider.toUpperCase() : 'NOT CONFIGURED'}
          </span>
          <span className="text-slate-600">{providerStatus?.hint || 'Checking email provider status...'}</span>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <input
            value={adminCcEmails}
            onChange={(e) => setAdminCcEmails(e.target.value)}
            placeholder="Super Admin alert emails (comma-separated)"
            className="border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs w-64"
          />
          <button
            type="button"
            disabled={savingControls}
            onClick={handleSaveAdminCc}
            className="px-2.5 py-1.5 rounded-lg border border-slate-300 bg-slate-50 hover:bg-slate-100 text-xs font-semibold text-slate-700 cursor-pointer"
          >
            Save Admin Emails
          </button>
          <button
            type="button"
            disabled={savingControls}
            onClick={() => handleToggleGlobal(!globalEnabled)}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition ${
              globalEnabled ? 'bg-emerald-600 hover:bg-emerald-700 text-white' : 'bg-rose-600 hover:bg-rose-700 text-white'
            }`}
          >
            {globalEnabled ? '● All System Emails: ON' : '○ All System Emails: PAUSED'}
          </button>
        </div>
      </div>

      {notice && (
        <div
          className={`px-4 py-2.5 rounded-xl text-xs font-medium border ${
            notice.ok
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-rose-50 border-rose-200 text-rose-800'
          }`}
        >
          {notice.msg}
        </div>
      )}

      {activeTab === 'logs' ? (
        <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3 shadow-2xs">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-800">Recent Email Dispatch Logs</h3>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => loadData(selectedId || undefined)}
                className="inline-flex items-center gap-1 text-xs px-2.5 py-1 rounded border border-slate-300 hover:bg-slate-50 cursor-pointer"
              >
                <RefreshCw className="w-3 h-3" /> Refresh
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('edit')}
                className="text-xs px-3 py-1 rounded bg-slate-900 text-white font-semibold cursor-pointer"
              >
                Back to Editor
              </button>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {(['all', 'sent', 'failed', 'not_configured', 'skipped_disabled', 'disabled_global'] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setLogStatusFilter(st)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer ${
                  logStatusFilter === st ? 'bg-[#0f1e3d] text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {st === 'all' ? `All (${logs.length})` : st}
              </button>
            ))}
            <input
              value={logSearch}
              onChange={(e) => setLogSearch(e.target.value)}
              placeholder="Search recipient, template, error..."
              className="ml-auto border border-slate-300 rounded-lg px-2.5 py-1 text-xs w-64"
            />
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                <tr>
                  <th className="py-2 px-3">Time</th>
                  <th className="py-2 px-3">Template</th>
                  <th className="py-2 px-3">Recipient</th>
                  <th className="py-2 px-3">Subject</th>
                  <th className="py-2 px-3">Status &amp; Provider</th>
                  <th className="py-2 px-3">Delivery Details / Error</th>
                  <th className="py-2 px-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {logs
                  .filter((l) => logStatusFilter === 'all' || l.status === logStatusFilter)
                  .filter((l) => {
                    const q = logSearch.trim().toLowerCase();
                    if (!q) return true;
                    return `${l.to_email} ${l.template_name} ${l.template_key} ${l.subject} ${l.error || ''}`.toLowerCase().includes(q);
                  })
                  .map((l) => (
                  <tr key={l.id} className="hover:bg-slate-50">
                    <td className="py-2 px-3 text-slate-500 whitespace-nowrap">
                      {new Date(l.created_at).toLocaleString('en-IN', { dateStyle: 'short', timeStyle: 'short' })}
                    </td>
                    <td className="py-2 px-3 font-semibold text-slate-800">
                      {l.template_name || l.template_key}
                      {l.is_test && (
                        <span className="ml-1.5 px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 text-[10px]">TEST</span>
                      )}
                    </td>
                    <td className="py-2 px-3 text-slate-700">{l.to_email}</td>
                    <td className="py-2 px-3 text-slate-600 max-w-xs truncate">{l.subject}</td>
                    <td className="py-2 px-3 whitespace-nowrap">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          l.status === 'sent'
                            ? 'bg-emerald-100 text-emerald-800'
                            : l.status.startsWith('skipped') || l.status === 'disabled_global'
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-rose-100 text-rose-800'
                        }`}
                      >
                        {l.status}
                      </span>
                      <span className="ml-1.5 text-[10px] text-slate-400">{l.provider_mode}</span>
                    </td>
                    <td className="py-2 px-3 text-[11px] text-rose-700 max-w-xs truncate" title={l.error || ''}>
                      {l.error || (l.status === 'sent' ? 'Delivered' : '—')}
                    </td>
                    <td className="py-2 px-3 text-right">
                      {l.status !== 'sent' && (
                        <button
                          type="button"
                          disabled={retryingLogId === l.id}
                          onClick={() => handleRetryLog(l.id)}
                          className="px-2.5 py-1 rounded border border-blue-200 bg-blue-50 hover:bg-blue-100 text-blue-800 text-[11px] font-semibold cursor-pointer disabled:opacity-50"
                        >
                          {retryingLogId === l.id ? 'Retrying...' : '↻ Retry'}
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
                {logs.length === 0 && (
                  <tr>
                    <td colSpan={7} className="py-8 text-center text-slate-400">
                      No email logs recorded yet. Send a test email or trigger an approval/OTP event.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          {/* Left sidebar: template list */}
          <div className="lg:col-span-4 bg-white border border-slate-200 rounded-xl p-3 space-y-3 shadow-2xs h-fit">
            <div className="flex flex-wrap gap-1">
              {([
                ['all', 'All Folders'],
                ['students', 'Students & Parents'],
                ['owners', 'College & School Owners'],
                ['admin', 'Super Admin & Security'],
                ['custom', 'Custom Templates'],
              ] as const).map(([fId, fLbl]) => (
                <button
                  key={fId}
                  type="button"
                  onClick={() => setAudienceFolder(fId)}
                  className={`px-2 py-1 rounded-lg text-[10px] font-bold cursor-pointer ${
                    audienceFolder === fId ? 'bg-blue-700 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {fLbl}
                </button>
              ))}
            </div>
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search templates..."
                className="w-full pl-8 pr-3 py-1.5 border border-slate-300 rounded-lg text-xs"
              />
            </div>
            <div className="flex flex-wrap gap-1">
              {categories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategoryFilter(cat)}
                  className={`px-2 py-0.5 rounded-full text-[11px] font-semibold cursor-pointer ${
                    categoryFilter === cat
                      ? 'bg-[#0f1e3d] text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] bg-slate-50 p-2 rounded-lg border border-slate-200">
              <label className="inline-flex items-center gap-1.5 font-semibold text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={filteredTemplates.length > 0 && filteredTemplates.every((t) => selectedIds.includes(t.id))}
                  onChange={(e) =>
                    setSelectedIds(e.target.checked ? filteredTemplates.map((t) => t.id) : [])
                  }
                />
                Select All ({selectedIds.length})
              </label>
              {selectedIds.length > 0 && (
                <div className="flex flex-wrap gap-1">
                  <button type="button" onClick={() => handleBulkTemplateAction('activate')} className="px-2 py-0.5 rounded bg-emerald-600 text-white text-[10px] font-semibold cursor-pointer">Activate</button>
                  <button type="button" onClick={() => handleBulkTemplateAction('draft')} className="px-2 py-0.5 rounded bg-amber-500 text-white text-[10px] font-semibold cursor-pointer">Draft</button>
                  <button type="button" onClick={() => handleBulkTemplateAction('archive')} className="px-2 py-0.5 rounded bg-slate-600 text-white text-[10px] font-semibold cursor-pointer">Archive</button>
                  <button type="button" onClick={() => handleBulkTemplateAction('delete')} className="px-2 py-0.5 rounded bg-rose-600 text-white text-[10px] font-semibold cursor-pointer">Delete</button>
                  <div className="flex items-center gap-1">
                    <select value={bulkCat} onChange={(e) => setBulkCat(e.target.value)} className="border rounded px-1 py-0.5 text-[10px] bg-white">
                      {TEMPLATE_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                    </select>
                    <button type="button" onClick={() => handleBulkTemplateAction('set_category')} className="px-2 py-0.5 rounded bg-blue-600 text-white text-[10px] font-semibold cursor-pointer">Move</button>
                  </div>
                </div>
              )}
            </div>
            <div className="space-y-1.5 max-h-[500px] overflow-y-auto pr-1">
              {loading && <div className="text-xs text-slate-400 p-3">Loading templates...</div>}
              {filteredTemplates.map((t) => (
                <div
                  key={t.id}
                  onClick={() => selectTemplate(t)}
                  className={`w-full text-left p-2.5 rounded-lg border transition cursor-pointer flex items-start gap-2 ${
                    t.id === selectedId
                      ? 'bg-blue-50 border-blue-400'
                      : 'bg-white border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={selectedIds.includes(t.id)}
                    onClick={(e) => e.stopPropagation()}
                    onChange={(e) =>
                      setSelectedIds((prev) =>
                        e.target.checked ? [...prev, t.id] : prev.filter((id) => id !== t.id)
                      )
                    }
                    className="mt-1 shrink-0"
                  />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-slate-900 truncate flex items-center gap-1">
                        {t.locked && <Lock className="w-3 h-3 text-slate-400 shrink-0" />}
                        {t.name}
                      </span>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          void handleQuickToggleTemplate(t);
                        }}
                        title="Click to enable or disable this email notification"
                        className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase cursor-pointer transition ${
                          t.enabled !== false && t.status === 'active'
                            ? 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200'
                            : 'bg-rose-100 text-rose-700 hover:bg-rose-200'
                        }`}
                      >
                        {t.enabled !== false && t.status === 'active' ? 'ON' : 'OFF'}
                      </button>
                    </div>
                    <div className="flex items-center justify-between mt-1 text-[10px] text-slate-500">
                      <span className="font-mono truncate">{t.category} · {t.key}</span>
                      <span>
                        {t.send_to} · v{t.version}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Right workspace */}
          <div className="lg:col-span-8 bg-white border border-slate-200 rounded-xl p-4 space-y-4 shadow-2xs">
            {!selected ? (
              <div className="py-12 text-center text-xs text-slate-400">Select a template to edit.</div>
            ) : (
              <>
                {/* Metadata */}
                <div className="grid grid-cols-1 md:grid-cols-4 gap-2.5">
                  <div>
                    <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">Name</label>
                    <input
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className="w-full border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs font-semibold"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">Category</label>
                    <input
                      list="aq-tpl-categories"
                      value={category}
                      onChange={(e) => setCategory(e.target.value)}
                      placeholder="Counseling, Promotional..."
                      className="w-full border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs"
                    />
                    <datalist id="aq-tpl-categories">
                      {TEMPLATE_CATEGORIES.map((c) => <option key={c} value={c} />)}
                    </datalist>
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">Send To</label>
                    <select
                      value={sendTo}
                      onChange={(e) => setSendTo(e.target.value)}
                      className="w-full border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs"
                    >
                      <option value="Student">Student</option>
                      <option value="Parent">Parent</option>
                      <option value="Owner">College / School Profile Owner</option>
                      <option value="College owner">College / School Profile Owner (Primary)</option>
                      <option value="Super Admin">Super Admin</option>
                      <option value="Lead">Lead</option>
                      <option value="Anyone">Anyone</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">Status &amp; Width</label>
                    <div className="flex gap-1.5">
                      <select
                        value={statusVal}
                        onChange={(e) => setStatusVal(e.target.value as 'active' | 'draft' | 'archived')}
                        className="w-1/2 border border-slate-300 rounded-lg px-2 py-1.5 text-xs"
                      >
                        <option value="active">Active</option>
                        <option value="draft">Draft</option>
                        <option value="archived">Archived</option>
                      </select>
                      <select
                        value={width}
                        onChange={(e) => setWidth(e.target.value as '100%' | '720px' | '600px' | '480px')}
                        className="w-1/2 border border-slate-300 rounded-lg px-2 py-1.5 text-xs"
                      >
                        <option value="100%">Full 100%</option>
                        <option value="720px">Wide 720px</option>
                        <option value="600px">Std 600px</option>
                        <option value="480px">Small 480px</option>
                      </select>
                    </div>
                  </div>
                </div>

                {/* Subject */}
                <div>
                  <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">Subject Line</label>
                  <input
                    ref={subjectRef}
                    onFocus={() => setFocusedTarget('subject')}
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs font-medium"
                  />
                </div>

                {/* Variable chips */}
                <div className="bg-slate-50 border border-slate-200 rounded-lg p-2.5">
                  <div className="text-[10px] font-bold uppercase text-slate-500 mb-1.5">
                    Insert Variable (into focused {focusedTarget}):
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {VARIABLE_CHIPS.map((v) => (
                      <button
                        key={v}
                        type="button"
                        onClick={() => insertVariable(v)}
                        className="px-2 py-0.5 rounded bg-white border border-blue-200 text-blue-700 hover:bg-blue-50 text-[11px] font-mono cursor-pointer"
                      >
                        {`{{${v}}}`}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Tabs + Action buttons */}
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-2">
                  <div className="flex flex-wrap items-center gap-1">
                    {(['edit', 'html', 'text', 'preview', 'campaign'] as const).map((tb) => (
                      <button
                        key={tb}
                        type="button"
                        onClick={() => setActiveTab(tb)}
                        className={`px-3 py-1 rounded-lg text-xs font-semibold capitalize cursor-pointer ${
                          activeTab === tb
                            ? 'bg-blue-600 text-white'
                            : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                        }`}
                      >
                        {tb === 'text' ? 'Plain text' : tb === 'campaign' ? 'Bulk Campaign' : tb}
                      </button>
                    ))}
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {selected.versions && selected.versions.length > 0 && (
                      <div className="relative inline-flex items-center">
                        <History className="w-3.5 h-3.5 text-slate-500 mr-1" />
                        <select
                          value=""
                          onChange={(e) => {
                            const idx = Number(e.target.value);
                            const ver = selected.versions[idx];
                            if (ver) {
                              setSubject(ver.subject);
                              setBodyHtml(ver.body_html);
                              setWidth((ver.width as '100%' | '720px' | '600px' | '480px') || '600px');
                              if (editorRef.current) editorRef.current.innerHTML = ver.body_html;
                              setNotice({ ok: true, msg: `Loaded v${ver.version} into editor. Click Save to apply.` });
                            }
                          }}
                          className="border border-slate-300 rounded px-2 py-1 text-[11px] bg-white"
                        >
                          <option value="">History (v{selected.version})</option>
                          {selected.versions.map((ver, i) => (
                            <option key={i} value={i}>
                              v{ver.version} · {new Date(ver.saved_at).toLocaleDateString('en-IN')}
                            </option>
                          ))}
                        </select>
                      </div>
                    )}
                    <button
                      type="button"
                      onClick={handleDuplicate}
                      title="Duplicate"
                      className="p-1.5 rounded border border-slate-300 hover:bg-slate-50 text-slate-700 cursor-pointer"
                    >
                      <Copy className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={handleArchiveToggle}
                      title={selected.status === 'archived' ? 'Restore' : 'Archive'}
                      className="p-1.5 rounded border border-slate-300 hover:bg-slate-50 text-slate-700 cursor-pointer"
                    >
                      {selected.status === 'archived' ? <RotateCcw className="w-3.5 h-3.5" /> : <Archive className="w-3.5 h-3.5" />}
                    </button>
                    <label className="inline-flex items-center gap-1.5 px-2 py-1 rounded border border-slate-200 bg-slate-50 text-[11px] font-semibold text-slate-700 cursor-pointer">
                      <input type="checkbox" checked={tplEnabled} onChange={(e) => setTplEnabled(e.target.checked)} />
                      Enabled
                    </label>
                    <label className="inline-flex items-center gap-1.5 px-2 py-1 rounded border border-slate-200 bg-slate-50 text-[11px] font-semibold text-slate-700 cursor-pointer">
                      <input type="checkbox" checked={ccSuperAdmin} onChange={(e) => setCcSuperAdmin(e.target.checked)} />
                      CC Super Admin
                    </label>
                    {!selected.locked && (
                      confirmDeleteId === selected.id ? (
                        <div className="inline-flex items-center gap-1 bg-rose-50 border border-rose-300 rounded-lg px-2 py-1 text-[11px]">
                          <span className="font-semibold text-rose-800">Delete?</span>
                          <button type="button" onClick={handleDelete} className="px-2 py-0.5 rounded bg-rose-600 text-white font-bold cursor-pointer">Yes</button>
                          <button type="button" onClick={() => setConfirmDeleteId(null)} className="px-2 py-0.5 rounded bg-white border border-slate-300 text-slate-700 cursor-pointer">No</button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={handleDelete}
                          title="Delete"
                          className="p-1.5 rounded border border-rose-200 hover:bg-rose-50 text-rose-600 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )
                    )}
                    <button
                      type="button"
                      disabled={saving}
                      onClick={handleSave}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0f1e3d] hover:bg-[#1a3366] text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
                    >
                      <Save className="w-3.5 h-3.5" /> {saving ? 'Saving...' : 'Save'}
                    </button>
                  </div>
                </div>

                {/* Tab bodies */}
                {activeTab === 'edit' && (
                  <div className="space-y-2">
                    {/* Formatting Toolbar */}
                    <div className="flex flex-wrap items-center gap-1 p-2 bg-slate-50 border border-slate-200 rounded-lg">
                      <select
                        onChange={(e) => {
                          if (e.target.value) exec('formatBlock', e.target.value);
                          e.target.value = '';
                        }}
                        className="border border-slate-300 rounded px-1.5 py-1 text-[11px] bg-white"
                      >
                        <option value="">Heading / Quote</option>
                        <option value="P">Paragraph</option>
                        <option value="H1">Heading 1</option>
                        <option value="H2">Heading 2</option>
                        <option value="H3">Heading 3</option>
                        <option value="H4">Heading 4</option>
                        <option value="H5">Heading 5</option>
                        <option value="H6">Heading 6</option>
                        <option value="BLOCKQUOTE">Quote</option>
                      </select>
                      <select
                        onChange={(e) => {
                          if (e.target.value) exec('fontName', e.target.value);
                        }}
                        className="border border-slate-300 rounded px-1.5 py-1 text-[11px] bg-white"
                      >
                        <option value="Arial">Arial</option>
                        <option value="Georgia">Georgia</option>
                        <option value="Verdana">Verdana</option>
                        <option value="Courier New">Monospace</option>
                      </select>
                      <select
                        onChange={(e) => {
                          if (e.target.value) exec('fontSize', e.target.value);
                        }}
                        className="border border-slate-300 rounded px-1.5 py-1 text-[11px] bg-white"
                      >
                        <option value="3">Normal</option>
                        <option value="2">Small</option>
                        <option value="4">Medium</option>
                        <option value="5">Large</option>
                        <option value="6">XL</option>
                      </select>
                      <button type="button" onClick={() => exec('bold')} className="p-1.5 rounded hover:bg-slate-200 cursor-pointer" title="Bold"><Bold className="w-3.5 h-3.5" /></button>
                      <button type="button" onClick={() => exec('italic')} className="p-1.5 rounded hover:bg-slate-200 cursor-pointer" title="Italic"><Italic className="w-3.5 h-3.5" /></button>
                      <button type="button" onClick={() => exec('underline')} className="p-1.5 rounded hover:bg-slate-200 cursor-pointer" title="Underline"><Underline className="w-3.5 h-3.5" /></button>
                      <button type="button" onClick={() => exec('strikeThrough')} className="p-1.5 rounded hover:bg-slate-200 cursor-pointer" title="Strikethrough"><Strikethrough className="w-3.5 h-3.5" /></button>
                      <input type="color" title="Text color" onChange={(e) => exec('foreColor', e.target.value)} className="w-6 h-6 p-0 border-0 cursor-pointer" />
                      <input type="color" title="Highlight" defaultValue="#fef08a" onChange={(e) => exec('hiliteColor', e.target.value)} className="w-6 h-6 p-0 border-0 cursor-pointer" />
                      <button type="button" onClick={() => exec('justifyLeft')} className="p-1.5 rounded hover:bg-slate-200 cursor-pointer" title="Align left"><AlignLeft className="w-3.5 h-3.5" /></button>
                      <button type="button" onClick={() => exec('justifyCenter')} className="p-1.5 rounded hover:bg-slate-200 cursor-pointer" title="Align center"><AlignCenter className="w-3.5 h-3.5" /></button>
                      <button type="button" onClick={() => exec('justifyRight')} className="p-1.5 rounded hover:bg-slate-200 cursor-pointer" title="Align right"><AlignRight className="w-3.5 h-3.5" /></button>
                      <button type="button" onClick={() => exec('justifyFull')} className="p-1.5 rounded hover:bg-slate-200 cursor-pointer" title="Justify"><AlignJustify className="w-3.5 h-3.5" /></button>
                      <button type="button" onClick={() => exec('insertUnorderedList')} className="p-1.5 rounded hover:bg-slate-200 cursor-pointer" title="Bullet list"><List className="w-3.5 h-3.5" /></button>
                      <button type="button" onClick={() => exec('insertOrderedList')} className="p-1.5 rounded hover:bg-slate-200 cursor-pointer" title="Numbered list"><ListOrdered className="w-3.5 h-3.5" /></button>
                      <button type="button" onClick={() => exec('indent')} className="p-1.5 rounded hover:bg-slate-200 cursor-pointer" title="Indent"><Indent className="w-3.5 h-3.5" /></button>
                      <button type="button" onClick={() => exec('outdent')} className="p-1.5 rounded hover:bg-slate-200 cursor-pointer" title="Outdent"><Outdent className="w-3.5 h-3.5" /></button>
                      <button type="button" onClick={() => exec('formatBlock', 'BLOCKQUOTE')} className="p-1.5 rounded hover:bg-slate-200 cursor-pointer" title="Quote"><Quote className="w-3.5 h-3.5" /></button>
                      <button type="button" onClick={insertLink} className="p-1.5 rounded hover:bg-slate-200 cursor-pointer" title="Insert link"><Link2 className="w-3.5 h-3.5" /></button>
                      <button type="button" onClick={insertImage} className="p-1.5 rounded hover:bg-slate-200 cursor-pointer" title="Insert image URL"><ImageIcon className="w-3.5 h-3.5" /></button>
                      <button type="button" onClick={insertCtaButton} className="p-1.5 rounded hover:bg-slate-200 cursor-pointer inline-flex items-center gap-0.5 text-[11px] font-semibold" title="Insert CTA Button"><MousePointerClick className="w-3.5 h-3.5" /> CTA</button>
                      <button type="button" onClick={() => exec('insertHorizontalRule')} className="p-1.5 rounded hover:bg-slate-200 cursor-pointer" title="Divider"><Minus className="w-3.5 h-3.5" /></button>
                      <button type="button" onClick={() => exec('undo')} className="p-1.5 rounded hover:bg-slate-200 cursor-pointer" title="Undo"><Undo2 className="w-3.5 h-3.5" /></button>
                      <button type="button" onClick={() => exec('redo')} className="p-1.5 rounded hover:bg-slate-200 cursor-pointer" title="Redo"><Redo2 className="w-3.5 h-3.5" /></button>
                      <button type="button" onClick={() => exec('removeFormat')} className="p-1.5 rounded hover:bg-slate-200 cursor-pointer" title="Clear formatting"><Eraser className="w-3.5 h-3.5" /></button>
                    </div>
                    <div className="bg-slate-100 p-4 rounded-xl overflow-x-auto">
                      <div
                        ref={editorRef}
                        contentEditable
                        suppressContentEditableWarning
                        onFocus={() => setFocusedTarget('body')}
                        onInput={(e) => setBodyHtml(e.currentTarget.innerHTML)}
                        style={{ maxWidth: width }}
                        className="mx-auto bg-white border border-slate-200 rounded-xl p-6 min-h-[280px] text-sm text-slate-800 outline-none focus:ring-2 focus:ring-blue-500"
                      />
                    </div>
                  </div>
                )}

                {activeTab === 'html' && (
                  <div className="space-y-2">
                    <div className="flex justify-end">
                      <button
                        type="button"
                        onClick={() => copyContent('html', fullWrappedHtml)}
                        className="inline-flex items-center gap-1 px-3 py-1 rounded bg-slate-900 text-white text-xs cursor-pointer"
                      >
                        {copiedType === 'html' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                        {copiedType === 'html' ? 'Copied HTML' : 'Copy Email HTML'}
                      </button>
                    </div>
                    <pre className="p-3 bg-slate-900 text-emerald-300 rounded-xl text-[11px] overflow-x-auto max-h-[360px]">
                      {fullWrappedHtml}
                    </pre>
                  </div>
                )}

                {activeTab === 'text' && (
                  <div className="space-y-2">
                    <div className="flex justify-end">
                      <button
                        type="button"
                        onClick={() => copyContent('text', autoPlainText)}
                        className="inline-flex items-center gap-1 px-3 py-1 rounded bg-slate-900 text-white text-xs cursor-pointer"
                      >
                        {copiedType === 'text' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                        {copiedType === 'text' ? 'Copied Text' : 'Copy Plain Text'}
                      </button>
                    </div>
                    <textarea
                      readOnly
                      rows={12}
                      value={autoPlainText}
                      className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono text-slate-700"
                    />
                  </div>
                )}

                {activeTab === 'preview' && (
                  <div className="space-y-3">
                    <div className="flex items-center justify-between bg-slate-50 p-2.5 rounded-lg border border-slate-200">
                      <div className="text-xs">
                        <span className="font-bold text-slate-500 mr-1.5">Subject:</span>
                        <span className="font-semibold text-slate-900">{fillVariables(subject)}</span>
                      </div>
                      <div className="flex gap-1">
                        <button
                          type="button"
                          onClick={() => setPreviewMode('desktop')}
                          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded text-xs cursor-pointer ${
                            previewMode === 'desktop' ? 'bg-slate-900 text-white' : 'bg-white border border-slate-300'
                          }`}
                        >
                          <Monitor className="w-3.5 h-3.5" /> Desktop
                        </button>
                        <button
                          type="button"
                          onClick={() => setPreviewMode('mobile')}
                          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded text-xs cursor-pointer ${
                            previewMode === 'mobile' ? 'bg-slate-900 text-white' : 'bg-white border border-slate-300'
                          }`}
                        >
                          <Smartphone className="w-3.5 h-3.5" /> Mobile
                        </button>
                      </div>
                    </div>
                    <div className="bg-slate-200 p-4 rounded-xl flex justify-center">
                      <div
                        style={{ width: previewMode === 'mobile' ? '375px' : '100%' }}
                        className="transition-all"
                        dangerouslySetInnerHTML={{ __html: previewHtml }}
                      />
                    </div>
                  </div>
                )}

                {activeTab === 'campaign' && (
                  <div className="space-y-3 bg-slate-50 border border-slate-200 rounded-xl p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <h4 className="text-xs font-bold text-slate-900">Bulk Email Campaign — Filter by State, City, Locality &amp; Category</h4>
                        <p className="text-[11px] text-slate-500">Target specific students, parents, leads, College &amp; School Profile Owners, or institutions using live database filters.</p>
                      </div>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-5 gap-2">
                      <select value={campAudience} onChange={(e) => setCampAudience(e.target.value as any)} className="bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs">
                        <option value="all">All Audiences</option>
                        <option value="students">Students / Parents</option>
                        <option value="leads">Counselling Leads</option>
                        <option value="owners">College &amp; School Profile Owners</option>
                        <option value="institutions">Colleges &amp; Schools</option>
                      </select>
                      <select value={campCategory} onChange={(e) => setCampCategory(e.target.value)} className="bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs">
                        <option value="all">All Categories</option>
                        <option value="engineering">Engineering</option>
                        <option value="management">Management</option>
                        <option value="boarding_school">Boarding School</option>
                      </select>
                      <input value={campState} onChange={(e) => setCampState(e.target.value)} placeholder="State (e.g. Karnataka)" className="bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs" />
                      <input value={campCity} onChange={(e) => setCampCity(e.target.value)} placeholder="City (e.g. Bengaluru)" className="bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs" />
                      <input value={campLocality} onChange={(e) => setCampLocality(e.target.value)} placeholder="Locality / Area" className="bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs" />
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <button type="button" onClick={handlePreviewAudience} className="px-3 py-1.5 rounded-lg bg-white border border-slate-300 text-xs font-semibold hover:bg-slate-100 cursor-pointer">
                        Preview Matching Recipients
                      </button>
                      <button type="button" disabled={campSending} onClick={handleBulkCampaignSend} className="px-4 py-1.5 rounded-lg bg-[#0f1e3d] text-white text-xs font-semibold cursor-pointer disabled:opacity-50">
                        {campSending ? 'Dispatching...' : `Send Bulk Email (${campPreview ? campPreview.total : 'Matched'})`}
                      </button>
                    </div>
                    {campPreview && (
                      <div className="bg-white border border-slate-200 rounded-lg p-3 space-y-2">
                        <div className="text-xs font-bold text-slate-800">Matched Recipients: {campPreview.total}</div>
                        <div className="max-h-48 overflow-y-auto divide-y divide-slate-100 text-[11px]">
                          {campPreview.sample.map((r, idx) => (
                            <div key={idx} className="py-1.5 flex items-center justify-between gap-2">
                              <span className="font-semibold text-slate-800">{r.name} ({r.email})</span>
                              <span className="text-slate-500">{[r.role, r.category, r.city, r.state, r.locality].filter(Boolean).join(' · ')}</span>
                            </div>
                          ))}
                          {campPreview.sample.length === 0 && <div className="text-slate-400 py-3 text-center">No matching emails found for these filters.</div>}
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* Live Test Send Bar */}
                <div className="pt-3 border-t border-slate-200 flex flex-wrap items-center gap-2">
                  <input
                    type="email"
                    value={testEmail}
                    onChange={(e) => setTestEmail(e.target.value)}
                    placeholder="Send test email to (e.g. you@example.com)..."
                    className="flex-1 min-w-[220px] border border-slate-300 rounded-lg px-3 py-1.5 text-xs"
                  />
                  <button
                    type="button"
                    disabled={testing}
                    onClick={handleTestSend}
                    className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
                  >
                    <Send className="w-3.5 h-3.5" /> {testing ? 'Sending...' : 'Send Test Email'}
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {showCreateModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <form onSubmit={handleCreate} className="bg-white rounded-2xl max-w-md w-full p-5 space-y-3 shadow-xl">
            <h3 className="text-sm font-bold text-slate-900">Create New Email Template</h3>
            <input
              required
              value={newForm.name}
              onChange={(e) => setNewForm({ ...newForm, name: e.target.value })}
              placeholder="Template Name (e.g. Welcome Email)"
              className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs"
            />
            <input
              value={newForm.key}
              onChange={(e) => setNewForm({ ...newForm, key: e.target.value })}
              placeholder="Key slug (optional, auto-generated e.g. welcome_email)"
              className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs font-mono"
            />
            <div className="grid grid-cols-2 gap-2">
              <input
                list="aq-new-tpl-cats"
                value={newForm.category}
                onChange={(e) => setNewForm({ ...newForm, category: e.target.value })}
                placeholder="Category (Promotional, Counseling...)"
                className="border border-slate-300 rounded-lg px-3 py-2 text-xs"
              />
              <datalist id="aq-new-tpl-cats">
                {TEMPLATE_CATEGORIES.map((c) => <option key={c} value={c} />)}
              </datalist>
              <select
                value={newForm.send_to}
                onChange={(e) => setNewForm({ ...newForm, send_to: e.target.value })}
                className="border border-slate-300 rounded-lg px-3 py-2 text-xs"
              >
                <option value="Anyone">Anyone</option>
                <option value="Student">Student</option>
                <option value="College owner">College / School Profile Owner</option>
                <option value="Admin">Admin</option>
              </select>
            </div>
            <input
              value={newForm.subject}
              onChange={(e) => setNewForm({ ...newForm, subject: e.target.value })}
              placeholder="Default Subject Line"
              className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs"
            />
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowCreateModal(false)}
                className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs cursor-pointer"
              >
                Cancel
              </button>
              <button type="submit" className="px-4 py-1.5 rounded-lg bg-[#0f1e3d] text-white text-xs font-semibold cursor-pointer">
                Create Template
              </button>
            </div>
          </form>
        </div>
      )}
        </>
      )}
    </div>
  );
};
