'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { ImageUploadField } from '../ImageUploadField';
import {
  Send,
  Clock,
  Pause,
  Play,
  XCircle,
  RefreshCw,
  Sliders,
  Users,
  Eye,
  AlertTriangle,
  CheckCircle2,
  BookmarkPlus,
  Mail,
  FileText,
  Ban,
  RotateCcw,
  Inbox,
  ShieldCheck,
  Database,
  Trash2,
  Reply,
} from 'lucide-react';
import { api } from '@/lib/api';

interface BroadcastCampaign {
  id: number;
  title: string;
  subject: string;
  body_html: string;
  banner_url: string;
  attachment_url: string;
  status: 'draft' | 'scheduled' | 'running' | 'paused' | 'completed' | 'cancelled' | 'failed';
  scheduled_at: string | null;
  batch_size: number;
  batch_delay_minutes: number;
  total_recipients: number;
  sent_count: number;
  failed_count: number;
  skipped_count: number;
  pending_count: number;
  open_count: number;
  click_count: number;
  bounce_count: number;
  next_run_at: string | null;
  created_at: string;
}

interface RecipientLog {
  id: number;
  email: string;
  owner_name: string;
  school_name: string;
  city: string;
  category: string;
  plan_name: string;
  status: string;
  attempts: number;
  last_error: string;
  opened_at: string | null;
  clicked_at: string | null;
  sent_at: string | null;
}

const PRESET_TEMPLATES: Record<string, { label: string; subject: string; body_html: string }> = {
  offer: {
    label: 'Partner Offer',
    subject: 'Exclusive AdmissionQuest Partner Offer for {{school_name}}',
    body_html:
      '<h2 style="margin:0 0 12px;color:#0b1e4d;">Boost Admissions for {{school_name}}</h2>' +
      '<p>Dear <strong>{{owner_name}}</strong>,</p>' +
      '<p>Unlock featured placement, verified student enquiries, and priority visibility across AdmissionQuest for the upcoming admissions cycle.</p>' +
      '<p style="margin:20px 0;"><a href="https://www.admissionquest.com/owner/dashboard" style="display:inline-block;background:#1d4ed8;color:#ffffff;text-decoration:none;padding:11px 22px;border-radius:8px;font-weight:700;">Claim Partner Upgrade</a></p>' +
      '<p style="color:#4d6288;font-size:13px;">Warm regards,<br/>AdmissionQuest Partner Team</p>',
  },
  announcement: {
    label: 'Platform Announcement',
    subject: 'Important Platform Update for {{school_name}}',
    body_html:
      '<h2 style="margin:0 0 12px;color:#0b1e4d;">New Features Live in Your Partner Portal</h2>' +
      '<p>Dear <strong>{{owner_name}}</strong>,</p>' +
      '<p>We have launched real-time enquiry alerts, enhanced analytics, and updated profile showcases for <strong>{{school_name}}</strong>.</p>' +
      '<p style="margin:20px 0;"><a href="https://www.admissionquest.com/owner/dashboard" style="display:inline-block;background:#0d9488;color:#ffffff;text-decoration:none;padding:11px 22px;border-radius:8px;font-weight:700;">Explore Dashboard</a></p>',
  },
  reminder: {
    label: 'Admissions Reminder',
    subject: 'Action Reminder: Update {{school_name}} Admission Dates & Fees',
    body_html:
      '<h2 style="margin:0 0 12px;color:#0b1e4d;">Keep {{school_name}} Profile Updated</h2>' +
      '<p>Hi <strong>{{owner_name}}</strong>,</p>' +
      '<p>Students and parents are actively shortlisting campuses right now. Please verify your 2027-28 fee structure and admission deadlines in your Partner Portal.</p>' +
      '<p style="margin:20px 0;"><a href="https://www.admissionquest.com/owner/dashboard" style="display:inline-block;background:#f97316;color:#ffffff;text-decoration:none;padding:11px 22px;border-radius:8px;font-weight:700;">Update Institution Profile</a></p>',
  },
};

const BG_DESIGNS = [
  { id: 'classic_navy', name: 'Classic Navy', bg: '#f4f8ff', header: '#0b1e4d', accent: '#1d4ed8', text: '#0b1e4d' },
  { id: 'emerald_modern', name: 'Emerald Modern', bg: '#ecfdf5', header: '#065f46', accent: '#0d9488', text: '#064e3b' },
  { id: 'royal_gold', name: 'Royal Gold', bg: '#fffbeb', header: '#1e3a8a', accent: '#d97706', text: '#1e293b' },
  { id: 'clean_minimal', name: 'Clean Minimal', bg: '#ffffff', header: '#1e293b', accent: '#2563eb', text: '#0f172a' },
  { id: 'sunset_gradient', name: 'Sunset Warm', bg: '#fff7ed', header: '#9a3412', accent: '#ea580c', text: '#431407' },
  { id: 'academic_crest', name: 'Academic Indigo', bg: '#eef2ff', header: '#312e81', accent: '#4f46e5', text: '#1e1b4b' },
] as const;

export const EmailBroadcastAdmin: React.FC = () => {
  const [subView, setSubView] = useState<'compose' | 'inbox' | 'campaigns' | 'logs' | 'channels' | 'settings' | 'infra' | 'unsubscribes'>('compose');
  const [selectedBgId, setSelectedBgId] = useState<string>('classic_navy');
  const [visualHeadline, setVisualHeadline] = useState('New Features Live in Your Partner Portal');
  const [visualMessage, setVisualMessage] = useState(
    'Dear {{owner_name}},\n\nWe have launched real-time enquiry alerts, enhanced analytics, and updated profile showcases for {{school_name}}.'
  );
  const [visualCtaText, setVisualCtaText] = useState('Explore Dashboard');
  const [visualCtaUrl, setVisualCtaUrl] = useState('https://www.admissionquest.com/owner/dashboard');
  const [showRawHtml, setShowRawHtml] = useState(false);
  const [emailLogs, setEmailLogs] = useState<any[]>([]);
  const [smtpForm, setSmtpForm] = useState({
    provider_mode: 'gmail',
    smtp_host: 'smtp.gmail.com',
    smtp_port: 587,
    smtp_user: '',
    smtp_pass: '',
    pop3_host: 'pop.gmail.com',
    pop3_port: 995,
    sender_email: 'info@admissionquest.com',
    reply_to_email: 'info@admissionquest.com',
    sender_name: 'AdmissionQuest',
  });
  // Inbox & Direct Reply state
  const [directMail, setDirectMail] = useState({ to_email: '', subject: '', reply_to: '', message: '', channel: '' });
  const [inboxChannel, setInboxChannel] = useState('');
  const [inboxData, setInboxData] = useState<any>({ configured: false, messages: [], hint: '' });
  // Multi-mailbox channels state
  const [channels, setChannels] = useState<any[]>([]);
  const [channelTestTo, setChannelTestTo] = useState<Record<string, string>>({});
  const [newChan, setNewChan] = useState({ key: '', label: '', description: '', sender_email: '', counsellor_emails: '' });
  const [showNewChanForm, setShowNewChanForm] = useState(false);
  // DNS Health & DB Cleanup state
  const [dnsDomain, setDnsDomain] = useState('admissionquest.com');
  const [dnsHealth, setDnsHealth] = useState<any>(null);
  const [dbCleanup, setDbCleanup] = useState<any>(null);
  const [campaigns, setCampaigns] = useState<BroadcastCampaign[]>([]);
  const [settings, setSettings] = useState<any>({
    batch_size: 15,
    batch_delay_minutes: 5,
    daily_limit: 300,
    max_retries: 3,
    daily_sent: 0,
    daily_remaining: 300,
    provider: { configured: false, active_provider: 'none', hint: '' },
  });
  const [unsubscribes, setUnsubscribes] = useState<any[]>([]);

  // Composer state
  const [title, setTitle] = useState('Partner Admissions Update');
  const [subject, setSubject] = useState(PRESET_TEMPLATES.announcement.subject);
  const [bodyHtml, setBodyHtml] = useState(PRESET_TEMPLATES.announcement.body_html);
  const [bannerUrl, setBannerUrl] = useState('');
  const [attachmentUrl, setAttachmentUrl] = useState('');
  const [filters, setFilters] = useState({ city: '', category: '', plan: 'all', status: 'all' });
  const [audiencePreview, setAudiencePreview] = useState<any>({
    count: 0,
    batches: 0,
    estimated_minutes: 0,
    unsubscribed_excluded: 0,
    exceeds_daily_limit: false,
    sample_recipients: [],
  });
  const [sendMode, setSendMode] = useState<'now' | 'schedule'>('now');
  const [scheduledAt, setScheduledAt] = useState('');
  const [testEmail, setTestEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // Delivery Log drawer state
  const [selectedCampaign, setSelectedCampaign] = useState<BroadcastCampaign | null>(null);
  const [recipientLogs, setRecipientLogs] = useState<RecipientLog[]>([]);
  const [logStatusFilter, setLogStatusFilter] = useState('all');

  const loadAll = useCallback(async () => {
    try {
      const [cRes, sRes] = await Promise.all([
        api.get('/auth/email-broadcasts/'),
        api.get('/auth/broadcasts/settings/'),
      ]);
      setCampaigns(Array.isArray(cRes.data) ? cRes.data : cRes.data?.results || []);
      if (sRes.data) {
        setSettings(sRes.data);
        const p = sRes.data.provider;
        if (p) {
          setSmtpForm((prev) => ({
            ...prev,
            provider_mode: p.provider_mode || prev.provider_mode,
            smtp_host: p.smtp_host || prev.smtp_host,
            smtp_port: p.smtp_port || prev.smtp_port,
            smtp_user: p.smtp_user || prev.smtp_user,
            pop3_host: p.pop3_host || prev.pop3_host,
            pop3_port: p.pop3_port || prev.pop3_port,
            sender_email: p.sender_email || prev.sender_email || 'info@admissionquest.com',
            reply_to_email: p.reply_to_email || prev.reply_to_email || p.sender_email || 'info@admissionquest.com',
            sender_name: p.sender_name || prev.sender_name,
          }));
        }
      }
    } catch {
      /* ignore */
    }
  }, []);

  const refreshAudience = useCallback(async () => {
    try {
      const res = await api.post('/auth/broadcasts/audience-preview/', {
        filters,
        batch_size: settings.batch_size,
        batch_delay_minutes: settings.batch_delay_minutes,
      });
      setAudiencePreview(res.data);
    } catch {
      /* ignore */
    }
  }, [filters, settings.batch_size, settings.batch_delay_minutes]);

  const loadChannels = useCallback(async () => {
    try {
      const res = await api.get('/auth/email-channels/');
      const list = Array.isArray(res.data?.channels) ? res.data.channels : [];
      setChannels(
        list.map((c: any) => ({
          ...c,
          counsellor_emails_text: Array.isArray(c.counsellor_emails) ? c.counsellor_emails.join(', ') : '',
          smtp_pass_input: '',
        }))
      );
    } catch {
      /* ignore */
    }
  }, []);

  useEffect(() => {
    loadAll();
    loadChannels();
  }, [loadAll, loadChannels]);

  useEffect(() => {
    refreshAudience();
  }, [refreshAudience]);

  // Poll live progress every 8s when any campaign is running/scheduled
  useEffect(() => {
    const hasActive = campaigns.some((c) => c.status === 'running' || c.status === 'scheduled');
    if (!hasActive) return;
    const t = setInterval(loadAll, 8000);
    return () => clearInterval(t);
  }, [campaigns, loadAll]);

  const loadUnsubscribes = async () => {
    try {
      const res = await api.get('/auth/broadcasts/unsubscribes/');
      setUnsubscribes(Array.isArray(res.data) ? res.data : []);
    } catch {
      /* ignore */
    }
  };

  const openRecipientLogs = async (camp: BroadcastCampaign, statusF = 'all') => {
    setSelectedCampaign(camp);
    setLogStatusFilter(statusF);
    try {
      const res = await api.get(`/auth/email-broadcasts/${camp.id}/recipients/?status=${statusF}`);
      setRecipientLogs(Array.isArray(res.data) ? res.data : []);
    } catch {
      setRecipientLogs([]);
    }
  };

  const insertToken = (tok: string) => {
    setBodyHtml((prev) => `${prev} {{${tok}}}`);
  };

  const handleSaveAsTemplate = async () => {
    if (!title.trim() || !subject.trim()) return;
    setBusy(true);
    try {
      const key = `broadcast_${title.toLowerCase().replace(/[^a-z0-9]+/g, '_').slice(0, 40)}_${Date.now().toString().slice(-4)}`;
      await api.post('/auth/email-templates/', {
        key,
        name: title.trim(),
        category: 'Broadcast',
        send_to: 'Owner',
        status: 'active',
        subject,
        body_html: bodyHtml,
        width: '600px',
      });
      setNotice({ type: 'ok', text: `Saved "${title}" to Email Templates library!` });
    } catch (e: any) {
      setNotice({ type: 'err', text: e?.response?.data?.detail || 'Failed to save template.' });
    } finally {
      setBusy(false);
    }
  };

  const handleSendTest = async () => {
    setBusy(true);
    setNotice(null);
    try {
      const createRes = await api.post('/auth/email-broadcasts/', {
        title: title || 'Test Draft',
        subject,
        body_html: bodyHtml,
        banner_url: bannerUrl,
        attachment_url: attachmentUrl,
        audience_filters: filters,
        send_mode: 'draft',
      });
      const cid = createRes.data.id;
      const testRes = await api.post(`/auth/email-broadcasts/${cid}/send-test/`, {
        to_email: testEmail || undefined,
      });
      setNotice({ type: 'ok', text: `Test email sent to ${testRes.data.to_email} via ${testRes.data.provider}.` });
      loadAll();
    } catch (e: any) {
      setNotice({ type: 'err', text: e?.response?.data?.error || 'Failed to send test email.' });
    } finally {
      setBusy(false);
    }
  };

  const handleLaunchCampaign = async () => {
    if (!title.trim() || !subject.trim() || !bodyHtml.trim()) {
      setNotice({ type: 'err', text: 'Title, subject, and email body are required.' });
      return;
    }
    if (audiencePreview.count === 0) {
      setNotice({ type: 'err', text: 'No matching recipients found for current filters.' });
      return;
    }
    if (sendMode === 'schedule' && !scheduledAt) {
      setNotice({ type: 'err', text: 'Please select a scheduled date and time.' });
      return;
    }
    setBusy(true);
    setNotice(null);
    try {
      await api.post('/auth/email-broadcasts/', {
        title: title.trim(),
        subject: subject.trim(),
        body_html: bodyHtml,
        banner_url: bannerUrl,
        attachment_url: attachmentUrl,
        audience_filters: filters,
        send_mode: sendMode,
        scheduled_at: sendMode === 'schedule' ? new Date(scheduledAt).toISOString() : null,
        batch_size: settings.batch_size,
        batch_delay_minutes: settings.batch_delay_minutes,
      });
      setNotice({
        type: 'ok',
        text:
          sendMode === 'schedule'
            ? `Campaign scheduled for ${audiencePreview.count} owners!`
            : `Campaign queued! Sending ${audiencePreview.count} emails in ${audiencePreview.batches} rate-limited batches.`,
      });
      setSubView('campaigns');
      await loadAll();
    } catch (e: any) {
      setNotice({ type: 'err', text: e?.response?.data?.error || 'Failed to launch campaign.' });
    } finally {
      setBusy(false);
    }
  };

  const campaignAction = async (id: number, action: 'pause' | 'resume' | 'cancel' | 'resend-failed') => {
    try {
      await api.post(`/auth/email-broadcasts/${id}/${action}/`);
      setNotice({ type: 'ok', text: `Campaign ${action.replace('-', ' ')} updated.` });
      await loadAll();
      if (selectedCampaign?.id === id) {
        openRecipientLogs(selectedCampaign, logStatusFilter);
      }
    } catch {
      setNotice({ type: 'err', text: `Action "${action}" failed.` });
    }
  };

  const rebuildVisualHtml = useCallback(
    (bgId: string, headline: string, msgText: string, ctaText: string, ctaUrl: string) => {
      const design = BG_DESIGNS.find((d) => d.id === bgId) || BG_DESIGNS[0];
      const paras = msgText
        .split(/\n{2,}/)
        .map((p) => `<p style="margin:0 0 12px;color:${design.text};line-height:1.6;">${p.replace(/\n/g, '<br/>')}</p>`)
        .join('');
      const btn = ctaText.trim()
        ? `<p style="margin:20px 0;"><a href="${ctaUrl || '#'}" style="display:inline-block;background:${design.accent};color:#ffffff;text-decoration:none;padding:11px 22px;border-radius:8px;font-weight:700;">${ctaText}</a></p>`
        : '';
      return `<div style="background:${design.bg};padding:20px;border-radius:12px;border:1px solid #e2e8f0;"><div style="background:${design.header};color:#ffffff;padding:12px 16px;border-radius:8px;margin-bottom:16px;font-weight:700;font-size:15px;">${headline}</div>${paras}${btn}</div>`;
    },
    []
  );

  const loadEmailLogs = async () => {
    try {
      const res = await api.get('/auth/email-logs/?page_size=100');
      setEmailLogs(res.data?.results || res.data || []);
    } catch {
      setEmailLogs([]);
    }
  };

  const loadInboxPreview = async (chan = inboxChannel) => {
    setBusy(true);
    try {
      const q = chan ? `?channel=${encodeURIComponent(chan)}` : '';
      const res = await api.get(`/auth/email-inbox-preview/${q}`);
      setInboxData(res.data || { configured: false, messages: [] });
    } catch {
      setInboxData({ configured: false, messages: [], hint: 'Could not connect to POP3 inbox.' });
    } finally {
      setBusy(false);
    }
  };

  const sendDirectMail = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await api.post('/auth/email-direct-send/', directMail);
      setNotice({
        type: 'ok',
        text: `Sent from ${res.data?.sender_email || smtpForm.sender_email} via ${String(res.data?.provider || 'smtp').toUpperCase()}!`,
      });
      setDirectMail((prev) => ({ to_email: '', subject: '', reply_to: '', message: '', channel: prev.channel }));
    } catch (err: any) {
      setNotice({ type: 'err', text: err?.response?.data?.error || 'Direct send failed.' });
    } finally {
      setBusy(false);
    }
  };

  const saveSingleChannel = async (ch: any) => {
    setBusy(true);
    try {
      const payload: Record<string, any> = {
        key: ch.key,
        label: ch.label,
        description: ch.description || '',
        enabled: Boolean(ch.enabled),
        sender_name: ch.sender_name || 'AdmissionQuest',
        sender_email: ch.sender_email || '',
        reply_to_email: ch.reply_to_email || '',
        counsellor_emails: ch.counsellor_emails_text ?? ch.counsellor_emails ?? '',
        smtp_mode: ch.smtp_mode || 'inherit',
        provider_mode: ch.provider_mode || 'gmail',
        smtp_host: ch.smtp_host || '',
        smtp_port: Number(ch.smtp_port) || 587,
        smtp_user: ch.smtp_user || '',
        pop3_host: ch.pop3_host || '',
        pop3_port: Number(ch.pop3_port) || 995,
      };
      if (ch.smtp_pass_input && ch.smtp_pass_input.trim()) {
        payload.smtp_pass = ch.smtp_pass_input.trim();
      }
      const res = await api.post('/auth/email-channels/', { channel: payload });
      const list = Array.isArray(res.data?.channels) ? res.data.channels : [];
      setChannels(
        list.map((c: any) => ({
          ...c,
          counsellor_emails_text: Array.isArray(c.counsellor_emails) ? c.counsellor_emails.join(', ') : '',
          smtp_pass_input: '',
        }))
      );
      setNotice({ type: 'ok', text: `Saved "${ch.label}" mailbox & routing!` });
    } catch (err: any) {
      setNotice({ type: 'err', text: err?.response?.data?.error || 'Failed to save mailbox channel.' });
    } finally {
      setBusy(false);
    }
  };

  const testSingleChannel = async (chKey: string) => {
    const toEmail = (channelTestTo[chKey] || '').trim() || smtpForm.sender_email;
    if (!toEmail || !toEmail.includes('@')) {
      setNotice({ type: 'err', text: 'Enter a valid recipient email for channel test.' });
      return;
    }
    setBusy(true);
    try {
      const res = await api.post('/auth/email-channels/test/', { channel: chKey, to_email: toEmail });
      setNotice({
        type: res.data?.ok ? 'ok' : 'err',
        text: res.data?.ok
          ? `Test delivered from ${res.data.sender_email} (${chKey}) to ${toEmail}!`
          : `Test failed (${chKey}): ${res.data?.result?.error || 'Check SMTP credentials.'}`,
      });
    } catch (err: any) {
      setNotice({ type: 'err', text: err?.response?.data?.error || 'Channel test failed.' });
    } finally {
      setBusy(false);
    }
  };

  const handleCreateCustomChannel = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newChan.label.trim()) return;
    setBusy(true);
    try {
      const res = await api.post('/auth/email-channels/', {
        channel: {
          key: (newChan.key || newChan.label).trim().toLowerCase().replace(/[^a-z0-9]+/g, '_'),
          label: newChan.label.trim(),
          description: newChan.description.trim(),
          enabled: true,
          sender_name: `AdmissionQuest ${newChan.label.trim()}`,
          sender_email: newChan.sender_email.trim(),
          reply_to_email: newChan.sender_email.trim(),
          counsellor_emails: newChan.counsellor_emails,
          smtp_mode: 'inherit',
        },
      });
      const list = Array.isArray(res.data?.channels) ? res.data.channels : [];
      setChannels(
        list.map((c: any) => ({
          ...c,
          counsellor_emails_text: Array.isArray(c.counsellor_emails) ? c.counsellor_emails.join(', ') : '',
          smtp_pass_input: '',
        }))
      );
      setNewChan({ key: '', label: '', description: '', sender_email: '', counsellor_emails: '' });
      setShowNewChanForm(false);
      setNotice({ type: 'ok', text: 'Custom counselling mailbox added!' });
    } catch {
      setNotice({ type: 'err', text: 'Could not add custom mailbox.' });
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteCustomChannel = async (delKey: string) => {
    if (!window.confirm(`Delete custom mailbox "${delKey}"?`)) return;
    setBusy(true);
    try {
      const res = await api.post('/auth/email-channels/', { delete_key: delKey });
      const list = Array.isArray(res.data?.channels) ? res.data.channels : [];
      setChannels(
        list.map((c: any) => ({
          ...c,
          counsellor_emails_text: Array.isArray(c.counsellor_emails) ? c.counsellor_emails.join(', ') : '',
          smtp_pass_input: '',
        }))
      );
      setNotice({ type: 'ok', text: `Deleted custom mailbox "${delKey}".` });
    } catch {
      setNotice({ type: 'err', text: 'Could not delete channel.' });
    } finally {
      setBusy(false);
    }
  };

  const autoFillDomainEmails = async () => {
    const defaults: Record<string, string> = {
      general: 'info@admissionquest.com',
      engineering: 'engineering@admissionquest.com',
      management: 'mba@admissionquest.com',
      boarding: 'boarding@admissionquest.com',
      profile_counselling: 'admissions@admissionquest.com',
      owners: 'partners@admissionquest.com',
      otp_auth: 'noreply@admissionquest.com',
    };
    const updated = channels.map((c) => ({
      ...c,
      sender_email: c.sender_email || defaults[c.key] || `${c.key}@admissionquest.com`,
      reply_to_email: c.reply_to_email || c.sender_email || defaults[c.key] || `${c.key}@admissionquest.com`,
    }));
    setChannels(updated);
    setBusy(true);
    try {
      const res = await api.post('/auth/email-channels/', { channels: updated });
      const list = Array.isArray(res.data?.channels) ? res.data.channels : [];
      setChannels(
        list.map((c: any) => ({
          ...c,
          counsellor_emails_text: Array.isArray(c.counsellor_emails) ? c.counsellor_emails.join(', ') : '',
          smtp_pass_input: '',
        }))
      );
      setNotice({ type: 'ok', text: 'Applied @admissionquest.com domain addresses across all counselling streams!' });
    } catch {
      setNotice({ type: 'err', text: 'Auto-fill save failed.' });
    } finally {
      setBusy(false);
    }
  };

  const loadDnsHealth = async (dom = dnsDomain) => {
    setBusy(true);
    try {
      const res = await api.get(`/auth/email-dns-check/?domain=${encodeURIComponent(dom)}`);
      setDnsHealth(res.data);
    } catch {
      setNotice({ type: 'err', text: 'Could not run DNS check.' });
    } finally {
      setBusy(false);
    }
  };

  const loadDbCleanup = async () => {
    try {
      const res = await api.get('/auth/email-db-cleanup/');
      setDbCleanup(res.data);
    } catch {
      /* ignore */
    }
  };

  const handleDbCleanupAction = async (cleanNow: boolean) => {
    setBusy(true);
    try {
      const res = await api.post('/auth/email-db-cleanup/', {
        ...(dbCleanup?.policy || {}),
        clean_now: cleanNow,
      });
      setDbCleanup(res.data);
      setNotice({
        type: 'ok',
        text: cleanNow
          ? `Database cleanup complete! Removed ${res.data?.freed?.total_deleted ?? 0} old rows.`
          : 'Retention cleanup policy saved!',
      });
    } catch {
      setNotice({ type: 'err', text: 'Database cleanup failed.' });
    } finally {
      setBusy(false);
    }
  };

  const saveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await api.patch('/auth/broadcasts/settings/', {
        batch_size: settings.batch_size,
        batch_delay_minutes: settings.batch_delay_minutes,
        daily_limit: settings.daily_limit,
        max_retries: settings.max_retries,
        ...smtpForm,
      });
      setSettings(res.data);
      setNotice({ type: 'ok', text: 'Free SMTP / Gmail / POP3 & rate-limit settings saved!' });
    } catch {
      setNotice({ type: 'err', text: 'Failed to save settings.' });
    } finally {
      setBusy(false);
    }
  };

  const previewHtmlRendered = bodyHtml
    .replaceAll('{{owner_name}}', audiencePreview.sample_recipients?.[0]?.owner_name || 'Dr. Meera Kulkarni')
    .replaceAll('{{school_name}}', audiencePreview.sample_recipients?.[0]?.school_name || 'National Public School')
    .replaceAll('{{city}}', audiencePreview.sample_recipients?.[0]?.city || 'Bengaluru')
    .replaceAll('{{plan_name}}', audiencePreview.sample_recipients?.[0]?.plan_name || 'Growth Annual');

  return (
    <div className="space-y-4">
      {/* Sub-navigation bar */}
      <div className="sa-card p-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          {[
            { id: 'compose', label: 'Compose & Templates', icon: <Send className="w-3.5 h-3.5" /> },
            { id: 'inbox', label: 'Inbox & Direct Reply', icon: <Inbox className="w-3.5 h-3.5" /> },
            { id: 'channels', label: `Counselling Mailboxes (${channels.length || 7})`, icon: <Mail className="w-3.5 h-3.5" /> },
            { id: 'campaigns', label: `Campaigns (${campaigns.length})`, icon: <Mail className="w-3.5 h-3.5" /> },
            { id: 'logs', label: `Email Logs (${emailLogs.length})`, icon: <FileText className="w-3.5 h-3.5" /> },
            { id: 'settings', label: 'Domain Email / SMTP', icon: <Sliders className="w-3.5 h-3.5" /> },
            { id: 'infra', label: 'DNS Auth & DB Cleanup', icon: <ShieldCheck className="w-3.5 h-3.5" /> },
            { id: 'unsubscribes', label: 'Opt-Out List', icon: <Ban className="w-3.5 h-3.5" /> },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => {
                setSubView(t.id as any);
                if (t.id === 'unsubscribes') loadUnsubscribes();
                if (t.id === 'logs') loadEmailLogs();
                if (t.id === 'inbox') loadInboxPreview(inboxChannel);
                if (t.id === 'channels') loadChannels();
                if (t.id === 'infra') {
                  loadDnsHealth();
                  loadDbCleanup();
                }
              }}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition ${
                subView === t.id ? 'bg-blue-700 text-white shadow-xs' : 'bg-slate-100 text-slate-700 hover:bg-blue-50'
              }`}
            >
              {t.icon} {t.label}
            </button>
          ))}
        </div>
        <div className="text-[11px] font-medium text-slate-500">
          24h Quota: <strong className="text-slate-900">{settings.daily_sent}</strong> / {settings.daily_limit} · Provider:{' '}
          <strong className={settings.provider?.configured ? 'text-emerald-700' : 'text-rose-600'}>
            {(settings.provider?.active_provider || 'none').toUpperCase()}
          </strong>
        </div>
      </div>

      {notice && (
        <div
          className={`px-4 py-2.5 rounded-xl border text-xs font-semibold flex items-center justify-between ${
            notice.type === 'ok' ? 'bg-emerald-50 border-emerald-200 text-emerald-800' : 'bg-rose-50 border-rose-200 text-rose-800'
          }`}
        >
          <span>{notice.text}</span>
          <button type="button" onClick={() => setNotice(null)} className="underline text-[11px] cursor-pointer">
            Dismiss
          </button>
        </div>
      )}

      {/* COMPOSE VIEW */}
      {subView === 'compose' && (
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
          <div className="xl:col-span-2 sa-card p-4 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-sm font-bold text-slate-900">Compose Campaign for College &amp; School Profile Owners</h3>
                <p className="text-[11px] text-slate-500">Rate-limited background delivery with unsubscribe compliance &amp; open/click tracking.</p>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {Object.entries(PRESET_TEMPLATES).map(([k, tpl]) => (
                  <button
                    key={k}
                    type="button"
                    onClick={() => {
                      setSubject(tpl.subject);
                      setBodyHtml(tpl.body_html);
                      setTitle(tpl.label);
                    }}
                    className="px-2.5 py-1 rounded-md border border-blue-200 bg-blue-50 text-blue-700 text-[11px] font-semibold hover:bg-blue-100 cursor-pointer"
                  >
                    Use {tpl.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">Campaign Title</label>
                <input
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs"
                  placeholder="e.g. Admissions 2027 Featured Offer"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">Email Subject</label>
                <input
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs"
                  placeholder="Subject with {{owner_name}} or {{school_name}}"
                />
              </div>
              <div>
                <ImageUploadField
                  label="Optional Banner Image (Upload or URL)"
                  value={bannerUrl}
                  onChange={setBannerUrl}
                  placeholder="https://... or upload JPG/PNG"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">Optional Attachment / Brochure URL</label>
                <input
                  value={attachmentUrl}
                  onChange={(e) => setAttachmentUrl(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs"
                  placeholder="https://..."
                />
              </div>
            </div>

            <div>
              <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                <label className="text-[11px] font-bold text-slate-700">Choose Background Design Template (6 Designs)</label>
                <button
                  type="button"
                  onClick={() => setShowRawHtml((v) => !v)}
                  className="text-[11px] font-semibold text-blue-700 hover:underline cursor-pointer"
                >
                  {showRawHtml ? 'Hide Raw HTML' : 'Edit Raw HTML (Optional)'}
                </button>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-2 mb-3">
                {BG_DESIGNS.map((d) => (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => {
                      setSelectedBgId(d.id);
                      setBodyHtml(rebuildVisualHtml(d.id, visualHeadline, visualMessage, visualCtaText, visualCtaUrl));
                    }}
                    className={`p-2 rounded-xl border text-left transition cursor-pointer ${
                      selectedBgId === d.id ? 'border-blue-600 ring-2 ring-blue-500/30' : 'border-slate-200 hover:border-blue-300'
                    }`}
                    style={{ background: d.bg }}
                  >
                    <div className="h-2.5 rounded mb-1.5" style={{ background: d.header }} />
                    <div className="text-[10px] font-bold truncate" style={{ color: d.text }}>{d.name}</div>
                    <div className="mt-1 inline-block px-1.5 py-0.5 rounded text-[8px] font-bold text-white" style={{ background: d.accent }}>
                      Button
                    </div>
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mb-3">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">Template Headline</label>
                  <input
                    value={visualHeadline}
                    onChange={(e) => {
                      setVisualHeadline(e.target.value);
                      setBodyHtml(rebuildVisualHtml(selectedBgId, e.target.value, visualMessage, visualCtaText, visualCtaUrl));
                    }}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">Button Text</label>
                    <input
                      value={visualCtaText}
                      onChange={(e) => {
                        setVisualCtaText(e.target.value);
                        setBodyHtml(rebuildVisualHtml(selectedBgId, visualHeadline, visualMessage, e.target.value, visualCtaUrl));
                      }}
                      className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">Button Link</label>
                    <input
                      value={visualCtaUrl}
                      onChange={(e) => {
                        setVisualCtaUrl(e.target.value);
                        setBodyHtml(rebuildVisualHtml(selectedBgId, visualHeadline, visualMessage, visualCtaText, e.target.value));
                      }}
                      className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs"
                    />
                  </div>
                </div>
              </div>

              <div className="mb-2">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
                  <label className="text-[11px] font-semibold text-slate-600">Message Content (No HTML Needed)</label>
                  <div className="flex flex-wrap items-center gap-1">
                    <span className="text-[10px] text-slate-400 mr-1">Insert token:</span>
                    {['owner_name', 'school_name', 'city', 'plan_name'].map((tok) => (
                      <button
                        key={tok}
                        type="button"
                        onClick={() => {
                          const nextMsg = `${visualMessage} {{${tok}}}`;
                          setVisualMessage(nextMsg);
                          setBodyHtml(rebuildVisualHtml(selectedBgId, visualHeadline, nextMsg, visualCtaText, visualCtaUrl));
                        }}
                        className="px-2 py-0.5 rounded bg-slate-100 hover:bg-blue-100 text-slate-700 text-[10px] font-mono cursor-pointer"
                      >
                        {`{{${tok}}}`}
                      </button>
                    ))}
                  </div>
                </div>
                <textarea
                  rows={5}
                  value={visualMessage}
                  onChange={(e) => {
                    setVisualMessage(e.target.value);
                    setBodyHtml(rebuildVisualHtml(selectedBgId, visualHeadline, e.target.value, visualCtaText, visualCtaUrl));
                  }}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs"
                />
              </div>

              {showRawHtml && (
                <textarea
                  rows={6}
                  value={bodyHtml}
                  onChange={(e) => setBodyHtml(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs font-mono mt-2"
                />
              )}
            </div>

            {/* Live Preview */}
            <div className="border border-slate-200 rounded-xl overflow-hidden bg-[#f4f8ff]">
              <div className="px-3 py-2 bg-slate-100 border-b border-slate-200 flex items-center justify-between text-[11px] font-semibold text-slate-600">
                <span className="flex items-center gap-1.5"><Eye className="w-3.5 h-3.5 text-blue-600" /> Live Personalized Preview</span>
                <span>Includes AdmissionQuest header + Unsubscribe link</span>
              </div>
              <div className="p-4">
                <div className="max-w-lg mx-auto bg-white border border-blue-100 rounded-xl overflow-hidden shadow-xs">
                  <div className="px-4 py-2.5 bg-[#0b1e4d] text-white text-xs font-bold">
                    Admission<span className="text-[#7db4ff]">Quest</span>
                  </div>
                  <div className="p-4 text-xs leading-relaxed">
                    {bannerUrl && (
                      <img src={bannerUrl} alt="Banner preview" className="w-full max-h-40 object-cover rounded-lg mb-3" />
                    )}
                    <div dangerouslySetInnerHTML={{ __html: previewHtmlRendered }} />
                  </div>
                  <div className="px-4 py-2 bg-slate-50 border-t border-slate-100 text-[10px] text-slate-400 text-center">
                    Unsubscribe link automatically appended here
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Right Panel: Audience, Schedule & Launch */}
          <div className="space-y-4">
            <div className="sa-card p-4 space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                  <Users className="w-4 h-4 text-blue-600" /> Target College &amp; School Profile Owners
                </h4>
                <button type="button" onClick={refreshAudience} className="text-[11px] text-blue-700 font-semibold hover:underline cursor-pointer">
                  Recount
                </button>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <input
                  value={filters.city}
                  onChange={(e) => setFilters({ ...filters, city: e.target.value })}
                  placeholder="Filter by city..."
                  className="px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs"
                />
                <input
                  value={filters.category}
                  onChange={(e) => setFilters({ ...filters, category: e.target.value })}
                  placeholder="Category / stream..."
                  className="px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs"
                />
                <select
                  value={filters.plan}
                  onChange={(e) => setFilters({ ...filters, plan: e.target.value })}
                  className="px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs"
                >
                  <option value="all">All Plans</option>
                  <option value="free">Free Plan</option>
                  <option value="paid">Paid / Growth</option>
                </select>
                <select
                  value={filters.status}
                  onChange={(e) => setFilters({ ...filters, status: e.target.value })}
                  className="px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs"
                >
                  <option value="all">All Statuses</option>
                  <option value="approved">Approved Only</option>
                  <option value="pending">Pending Only</option>
                </select>
              </div>

              <div className="p-3 rounded-xl bg-blue-50/80 border border-blue-200 space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-600 font-medium">Matching Recipients:</span>
                  <span className="text-base font-bold text-blue-800">{audiencePreview.count}</span>
                </div>
                <div className="text-[11px] text-slate-600">
                  Rate limit: <strong>{audiencePreview.batches}</strong> batch(es) of {settings.batch_size} · Est. time:{' '}
                  <strong>~{audiencePreview.estimated_minutes} min</strong>
                </div>
                {audiencePreview.unsubscribed_excluded > 0 && (
                  <div className="text-[10px] text-slate-500">
                    {audiencePreview.unsubscribed_excluded} opted-out owner(s) automatically excluded.
                  </div>
                )}
              </div>

              {audiencePreview.exceeds_daily_limit && (
                <div className="p-2.5 rounded-lg bg-amber-50 border border-amber-300 text-amber-900 text-[11px] flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                  <span>
                    Warning: Sending {audiencePreview.count} emails will exceed your configured 24h limit ({settings.daily_limit}).
                  </span>
                </div>
              )}
            </div>

            <div className="sa-card p-4 space-y-3">
              <h4 className="text-xs font-bold text-slate-900">Test &amp; Schedule</h4>
              <div className="flex gap-2">
                <input
                  type="email"
                  value={testEmail}
                  onChange={(e) => setTestEmail(e.target.value)}
                  placeholder="Test email (defaults to yours)"
                  className="flex-1 px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs"
                />
                <button type="button" disabled={busy} onClick={handleSendTest} className="btn o">
                  Send Test
                </button>
              </div>

              <div className="grid grid-cols-2 gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setSendMode('now')}
                  className={`py-2 rounded-lg border text-xs font-semibold cursor-pointer ${
                    sendMode === 'now' ? 'border-blue-600 bg-blue-50 text-blue-800' : 'border-slate-200 text-slate-600'
                  }`}
                >
                  Send Now (Batched)
                </button>
                <button
                  type="button"
                  onClick={() => setSendMode('schedule')}
                  className={`py-2 rounded-lg border text-xs font-semibold cursor-pointer ${
                    sendMode === 'schedule' ? 'border-blue-600 bg-blue-50 text-blue-800' : 'border-slate-200 text-slate-600'
                  }`}
                >
                  Schedule Later
                </button>
              </div>

              {sendMode === 'schedule' && (
                <input
                  type="datetime-local"
                  value={scheduledAt}
                  onChange={(e) => setScheduledAt(e.target.value)}
                  className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs"
                />
              )}

              <div className="flex flex-col gap-2 pt-2">
                <button type="button" disabled={busy} onClick={handleLaunchCampaign} className="btn w-full justify-center py-2.5">
                  <Send className="w-3.5 h-3.5" />
                  {sendMode === 'schedule' ? 'Schedule Broadcast Campaign' : `Start Broadcast (${audiencePreview.count} Owners)`}
                </button>
                <button type="button" disabled={busy} onClick={handleSaveAsTemplate} className="btn o w-full justify-center">
                  <BookmarkPlus className="w-3.5 h-3.5" /> Save as Reusable Template
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* CAMPAIGNS & TRACKING VIEW */}
      {subView === 'campaigns' && (
        <div className="space-y-4">
          <div className="sa-card p-4 overflow-x-auto">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-bold text-slate-900">Broadcast Campaign History &amp; Live Progress</h3>
              <button type="button" onClick={loadAll} className="btn o">
                <RefreshCw className="w-3.5 h-3.5" /> Refresh
              </button>
            </div>
            <table className="w-full text-left text-xs min-w-[760px]">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500">
                  <th className="py-2 pr-3">Campaign</th>
                  <th className="py-2 px-2">Status</th>
                  <th className="py-2 px-2">Progress (Sent / Pending / Failed)</th>
                  <th className="py-2 px-2">Opens</th>
                  <th className="py-2 px-2">Clicks</th>
                  <th className="py-2 px-2">Bounces</th>
                  <th className="py-2 pl-2 text-right">Controls</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {campaigns.map((c) => {
                  const total = Math.max(1, c.total_recipients || 1);
                  const pct = Math.min(100, Math.round(((c.sent_count + c.failed_count + c.skipped_count) / total) * 100));
                  return (
                    <tr key={c.id} className="hover:bg-slate-50/70">
                      <td className="py-2.5 pr-3">
                        <div className="font-bold text-slate-900">{c.title}</div>
                        <div className="text-[11px] text-slate-500">{c.subject}</div>
                        <div className="text-[10px] text-slate-400">
                          {new Date(c.created_at).toLocaleString('en-IN')} · {c.batch_size}/batch every {c.batch_delay_minutes}m
                        </div>
                      </td>
                      <td className="py-2.5 px-2">
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-blue-50 text-blue-700 border border-blue-200">
                          {c.status}
                        </span>
                      </td>
                      <td className="py-2.5 px-2 min-w-[200px]">
                        <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden mb-1">
                          <div className="h-full bg-blue-600 transition-all" style={{ width: `${pct}%` }} />
                        </div>
                        <div className="text-[10px] text-slate-600 tabular-nums">
                          Sent: <strong>{c.sent_count}</strong> · Pending: <strong>{c.pending_count}</strong> · Failed:{' '}
                          <strong className="text-rose-600">{c.failed_count}</strong> / {c.total_recipients}
                        </div>
                      </td>
                      <td className="py-2.5 px-2 tabular-nums font-semibold">{c.open_count}</td>
                      <td className="py-2.5 px-2 tabular-nums font-semibold">{c.click_count}</td>
                      <td className="py-2.5 px-2 tabular-nums font-semibold text-amber-700">{c.bounce_count}</td>
                      <td className="py-2.5 pl-2 text-right">
                        <div className="inline-flex items-center gap-1">
                          {c.status === 'running' && (
                            <button type="button" onClick={() => campaignAction(c.id, 'pause')} className="px-2 py-1 rounded border border-amber-300 bg-amber-50 text-amber-800 text-[10px] font-semibold cursor-pointer">
                              <Pause className="w-3 h-3 inline" /> Pause
                            </button>
                          )}
                          {c.status === 'paused' && (
                            <button type="button" onClick={() => campaignAction(c.id, 'resume')} className="px-2 py-1 rounded border border-emerald-300 bg-emerald-50 text-emerald-800 text-[10px] font-semibold cursor-pointer">
                              <Play className="w-3 h-3 inline" /> Resume
                            </button>
                          )}
                          {(c.status === 'running' || c.status === 'scheduled' || c.status === 'paused') && (
                            <button type="button" onClick={() => campaignAction(c.id, 'cancel')} className="px-2 py-1 rounded border border-rose-300 bg-rose-50 text-rose-700 text-[10px] font-semibold cursor-pointer">
                              <XCircle className="w-3 h-3 inline" /> Cancel
                            </button>
                          )}
                          {c.failed_count > 0 && (
                            <button type="button" onClick={() => campaignAction(c.id, 'resend-failed')} className="px-2 py-1 rounded border border-blue-300 bg-blue-50 text-blue-700 text-[10px] font-semibold cursor-pointer">
                              <RotateCcw className="w-3 h-3 inline" /> Resend Failed
                            </button>
                          )}
                          <button type="button" onClick={() => openRecipientLogs(c)} className="px-2 py-1 rounded border border-slate-200 bg-white text-slate-700 text-[10px] font-semibold cursor-pointer">
                            <FileText className="w-3 h-3 inline" /> Logs
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
                {campaigns.length === 0 && (
                  <tr>
                    <td colSpan={7} className="py-8 text-center text-slate-400">
                      No email broadcast campaigns yet. Compose your first owner broadcast!
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {selectedCampaign && (
            <div className="sa-card p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h4 className="text-xs font-bold text-slate-900">Per-Recipient Delivery Log: {selectedCampaign.title}</h4>
                  <p className="text-[11px] text-slate-500">Showing up to 500 recipients with error reasons &amp; open/click timestamps.</p>
                </div>
                <div className="flex items-center gap-2">
                  <select
                    value={logStatusFilter}
                    onChange={(e) => openRecipientLogs(selectedCampaign, e.target.value)}
                    className="px-2.5 py-1 rounded-lg border border-slate-200 text-xs"
                  >
                    <option value="all">All Statuses</option>
                    <option value="sent">Sent</option>
                    <option value="pending">Pending</option>
                    <option value="failed">Failed</option>
                    <option value="bounced">Bounced</option>
                    <option value="unsubscribed">Unsubscribed</option>
                  </select>
                  {selectedCampaign.failed_count > 0 && (
                    <button type="button" onClick={() => campaignAction(selectedCampaign.id, 'resend-failed')} className="btn">
                      <RotateCcw className="w-3.5 h-3.5" /> Resend Failed
                    </button>
                  )}
                  <button type="button" onClick={() => setSelectedCampaign(null)} className="btn o">
                    Close
                  </button>
                </div>
              </div>
              <div className="overflow-x-auto max-h-80">
                <table className="w-full text-left text-xs min-w-[680px]">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-500">
                      <th className="py-1.5">Email</th>
                      <th className="py-1.5">Owner / School</th>
                      <th className="py-1.5">Status</th>
                      <th className="py-1.5">Attempts</th>
                      <th className="py-1.5">Opened / Clicked</th>
                      <th className="py-1.5">Error Reason</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {recipientLogs.map((r) => (
                      <tr key={r.id}>
                        <td className="py-1.5 font-medium">{r.email}</td>
                        <td className="py-1.5 text-slate-600">{r.owner_name} · {r.school_name}</td>
                        <td className="py-1.5 font-semibold">{r.status}</td>
                        <td className="py-1.5 tabular-nums">{r.attempts}</td>
                        <td className="py-1.5 text-[10px] text-slate-500">
                          {r.opened_at ? 'Opened' : '—'} / {r.clicked_at ? 'Clicked' : '—'}
                        </td>
                        <td className="py-1.5 text-[10px] text-rose-600">{r.last_error || '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* RATE LIMIT SETTINGS VIEW */}
      {/* EMAIL LOGS VIEW */}
      {subView === 'logs' && (
        <div className="sa-card p-4 space-y-3 overflow-x-auto">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-slate-900">Email Delivery Logs ({emailLogs.length})</h3>
              <p className="text-[11px] text-slate-500">Live log of every email sent via Gmail / SMTP, including delivery status and errors.</p>
            </div>
            <button type="button" onClick={loadEmailLogs} className="btn o">
              <RefreshCw className="w-3.5 h-3.5" /> Refresh Logs
            </button>
          </div>
          <table className="w-full text-left text-xs min-w-[680px]">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500">
                <th className="py-2">Time</th>
                <th className="py-2">To Email</th>
                <th className="py-2">Subject</th>
                <th className="py-2">Provider</th>
                <th className="py-2">Status</th>
                <th className="py-2">Error</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {emailLogs.map((l) => (
                <tr key={l.id}>
                  <td className="py-2 text-[11px] text-slate-500 whitespace-nowrap">
                    {l.created_at ? new Date(l.created_at).toLocaleString() : '—'}
                  </td>
                  <td className="py-2 font-medium text-slate-900">{l.to_email}</td>
                  <td className="py-2 text-slate-700 max-w-xs truncate">{l.subject}</td>
                  <td className="py-2 uppercase text-[10px] font-bold text-blue-700">{l.provider_mode || 'smtp'}</td>
                  <td className="py-2">
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${l.status === 'sent' ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'}`}>
                      {l.status}
                    </span>
                  </td>
                  <td className="py-2 text-[11px] text-rose-600 max-w-xs truncate">{l.error || '—'}</td>
                </tr>
              ))}
              {emailLogs.length === 0 && (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-slate-400">
                    No email logs recorded yet. Send a test email or campaign to see logs here.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* INBOX & DIRECT REPLY VIEW */}
      {subView === 'inbox' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <form onSubmit={sendDirectMail} className="sa-card p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  Compose / Reply from{' '}
                  {channels.find((c) => c.key === directMail.channel)?.effective_sender_email || smtpForm.sender_email || 'info@admissionquest.com'}
                </h3>
                <p className="text-[11px] text-slate-500">
                  Pick a counselling mailbox or Global default; sends via SMTP without storing message body blobs in PostgreSQL.
                </p>
              </div>
              <select
                value={directMail.channel}
                onChange={(e) => setDirectMail({ ...directMail, channel: e.target.value })}
                className="px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs bg-white font-semibold"
              >
                <option value="">Global ({smtpForm.sender_email || 'info@admissionquest.com'})</option>
                {channels.map((c) => (
                  <option key={c.key} value={c.key}>
                    {c.label} ({c.effective_sender_email || 'inherited'})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">To Email</label>
              <input
                type="email"
                required
                value={directMail.to_email}
                onChange={(e) => setDirectMail({ ...directMail, to_email: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs"
                placeholder="parent@example.com"
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">Subject</label>
                <input
                  required
                  value={directMail.subject}
                  onChange={(e) => setDirectMail({ ...directMail, subject: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs"
                  placeholder="Re: Admission Enquiry"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">Reply-To (Optional)</label>
                <input
                  type="email"
                  value={directMail.reply_to}
                  onChange={(e) => setDirectMail({ ...directMail, reply_to: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs"
                  placeholder={smtpForm.reply_to_email || 'info@admissionquest.com'}
                />
              </div>
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">Message</label>
              <textarea
                rows={6}
                required
                value={directMail.message}
                onChange={(e) => setDirectMail({ ...directMail, message: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs"
                placeholder="Type your reply or official admission response..."
              />
            </div>
            <button type="submit" disabled={busy} className="btn">
              <Send className="w-3.5 h-3.5" /> Send as{' '}
              {channels.find((c) => c.key === directMail.channel)?.effective_sender_email || smtpForm.sender_email || 'info@admissionquest.com'}
            </button>
          </form>

          <div className="sa-card p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-bold text-slate-900">Live POP3 Header Inbox (Zero DB Storage)</h3>
                <p className="text-[11px] text-slate-500">Reads latest 15 message headers on demand from selected channel.</p>
              </div>
              <div className="flex items-center gap-1.5">
                <select
                  value={inboxChannel}
                  onChange={(e) => {
                    const nextCh = e.target.value;
                    setInboxChannel(nextCh);
                    loadInboxPreview(nextCh);
                  }}
                  className="px-2 py-1.5 rounded-lg border border-slate-300 text-xs bg-white"
                >
                  <option value="">Global POP3</option>
                  {channels.filter((c) => c.smtp_mode === 'custom').map((c) => (
                    <option key={c.key} value={c.key}>{c.label}</option>
                  ))}
                </select>
                <button type="button" onClick={() => loadInboxPreview(inboxChannel)} disabled={busy} className="btn o">
                  <RefreshCw className="w-3.5 h-3.5" /> Check Inbox
                </button>
              </div>
            </div>
            {inboxData?.hint && (
              <div className="p-3 rounded-lg bg-blue-50 border border-blue-200 text-[11px] text-blue-900">
                {inboxData.hint}
              </div>
            )}
            <div className="divide-y divide-slate-100 max-h-96 overflow-y-auto">
              {(inboxData?.messages || []).map((m: any) => (
                <div key={m.id} className="py-2.5 flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-slate-900 truncate">{m.subject}</div>
                    <div className="text-[11px] text-slate-600 truncate">From: {m.from}</div>
                    <div className="text-[10px] text-slate-400">{m.date}</div>
                  </div>
                  {m.from_email && (
                    <button
                      type="button"
                      onClick={() =>
                        setDirectMail((prev) => ({
                          ...prev,
                          to_email: m.from_email,
                          subject: m.subject?.startsWith('Re:') ? m.subject : `Re: ${m.subject || ''}`,
                          reply_to: smtpForm.sender_email || 'info@admissionquest.com',
                          message: '',
                        }))
                      }
                      className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-blue-50 text-blue-700 text-[11px] font-semibold hover:bg-blue-100 cursor-pointer"
                    >
                      <Reply className="w-3 h-3" /> Reply
                    </button>
                  )}
                </div>
              ))}
              {(!inboxData?.messages || inboxData.messages.length === 0) && (
                <div className="py-8 text-center text-xs text-slate-400">
                  Incoming emails forwarded from your domain registrar arrive directly in your Gmail inbox (and appear above when POP3 is connected) with zero email storage on the application database.
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* MULTI-MAILBOX COUNSELLING CHANNELS VIEW */}
      {subView === 'channels' && (
        <div className="space-y-4">
          <div className="sa-card p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  Per-Counselling Stream Mailboxes &amp; Routing (Gmail / Zoho Free / Self-Hosted VPS Mailcow)
                </h3>
                <p className="text-[11px] text-slate-500">
                  Assign dedicated From addresses (<strong>engineering@</strong>, <strong>mba@</strong>, <strong>boarding@</strong>, <strong>admissions@</strong>) and counsellor desk inboxes per enquiry stream. Zero Hostinger, Brevo, or Cloudflare dependencies; cached in memory so pages stay fast.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button type="button" onClick={autoFillDomainEmails} disabled={busy} className="btn o">
                  Auto-Fill @admissionquest.com Addresses
                </button>
                <button type="button" onClick={() => setShowNewChanForm((v) => !v)} className="btn">
                  {showNewChanForm ? 'Close' : '+ Add Custom Mailbox'}
                </button>
              </div>
            </div>

            {showNewChanForm && (
              <form onSubmit={handleCreateCustomChannel} className="p-4 rounded-xl bg-blue-50 border border-blue-200 grid grid-cols-1 sm:grid-cols-4 gap-2.5">
                <input
                  required
                  placeholder="Label (e.g. Medical NEET Desk)"
                  value={newChan.label}
                  onChange={(e) => setNewChan({ ...newChan, label: e.target.value })}
                  className="px-3 py-2 rounded-lg border border-slate-300 text-xs bg-white"
                />
                <input
                  placeholder="Key (e.g. medical)"
                  value={newChan.key}
                  onChange={(e) => setNewChan({ ...newChan, key: e.target.value })}
                  className="px-3 py-2 rounded-lg border border-slate-300 text-xs bg-white"
                />
                <input
                  type="email"
                  placeholder="Sender Email (e.g. medical@admissionquest.com)"
                  value={newChan.sender_email}
                  onChange={(e) => setNewChan({ ...newChan, sender_email: e.target.value })}
                  className="px-3 py-2 rounded-lg border border-slate-300 text-xs bg-white"
                />
                <div className="flex gap-2">
                  <input
                    placeholder="Counsellor Emails (comma-sep)"
                    value={newChan.counsellor_emails}
                    onChange={(e) => setNewChan({ ...newChan, counsellor_emails: e.target.value })}
                    className="flex-1 px-3 py-2 rounded-lg border border-slate-300 text-xs bg-white"
                  />
                  <button type="submit" disabled={busy} className="btn">Add</button>
                </div>
              </form>
            )}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {channels.map((ch, idx) => {
              const updateCh = (patch: Record<string, any>) =>
                setChannels((prev) => prev.map((item, i) => (i === idx ? { ...item, ...patch } : item)));
              return (
                <div key={ch.key} className="sa-card p-4 space-y-3">
                  <div className="flex flex-wrap items-start justify-between gap-2 border-b border-slate-100 pb-2.5">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-slate-900">{ch.label}</span>
                        <span className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 text-[10px] font-mono">{ch.key}</span>
                      </div>
                      <p className="text-[11px] text-slate-500 mt-0.5">{ch.description || 'Custom counselling stream'}</p>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <label className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-700 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={Boolean(ch.enabled)}
                          onChange={(e) => updateCh({ enabled: e.target.checked })}
                        />
                        Enabled
                      </label>
                      {ch.custom && (
                        <button
                          type="button"
                          onClick={() => handleDeleteCustomChannel(ch.key)}
                          className="p-1 rounded border border-rose-200 text-rose-600 hover:bg-rose-50 cursor-pointer"
                          title="Delete custom channel"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                    <div>
                      <label className="block text-[10px] font-semibold text-slate-600 mb-0.5">Sender Display Name</label>
                      <input
                        value={ch.sender_name || ''}
                        onChange={(e) => updateCh({ sender_name: e.target.value })}
                        className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-semibold text-slate-600 mb-0.5">From Email (Blank = Global Default)</label>
                      <input
                        type="email"
                        value={ch.sender_email || ''}
                        onChange={(e) => updateCh({ sender_email: e.target.value })}
                        placeholder={`${ch.key}@admissionquest.com`}
                        className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-semibold text-slate-600 mb-0.5">Reply-To Email</label>
                      <input
                        type="email"
                        value={ch.reply_to_email || ''}
                        onChange={(e) => updateCh({ reply_to_email: e.target.value })}
                        placeholder={`${ch.key}@admissionquest.com`}
                        className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-semibold text-slate-600 mb-0.5">SMTP Credential Mode</label>
                      <select
                        value={ch.smtp_mode || 'inherit'}
                        onChange={(e) => updateCh({ smtp_mode: e.target.value })}
                        className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs bg-white"
                      >
                        <option value="inherit">Inherit Global SMTP (Gmail Send-As / Relay)</option>
                        <option value="custom">Dedicated Mailbox SMTP / POP3 (Mailcow / Gmail)</option>
                      </select>
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block text-[10px] font-semibold text-slate-600 mb-0.5">Counsellor Desk Inboxes (Comma-separated lead alerts)</label>
                      <input
                        value={ch.counsellor_emails_text ?? ''}
                        onChange={(e) => updateCh({ counsellor_emails_text: e.target.value })}
                        placeholder="desk@gmail.com, counsellor@admissionquest.com"
                        className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs"
                      />
                    </div>
                  </div>

                  {ch.smtp_mode === 'custom' && (
                    <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 space-y-2 text-xs">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-[10px] font-bold text-slate-500 uppercase">Preset:</span>
                        <button
                          type="button"
                          onClick={() => updateCh({ provider_mode: 'gmail', smtp_host: 'smtp.gmail.com', smtp_port: 587, pop3_host: 'pop.gmail.com', pop3_port: 995 })}
                          className="px-2 py-0.5 rounded bg-white border border-slate-300 text-[10px] font-semibold cursor-pointer"
                        >
                          Gmail App Password
                        </button>
                        <button
                          type="button"
                          onClick={() => updateCh({ provider_mode: 'smtp', smtp_host: 'mail.admissionquest.com', smtp_port: 587, pop3_host: 'mail.admissionquest.com', pop3_port: 995 })}
                          className="px-2 py-0.5 rounded bg-white border border-slate-300 text-[10px] font-semibold cursor-pointer"
                        >
                          VPS Mailcow (mail.admissionquest.com)
                        </button>
                        <button
                          type="button"
                          onClick={() => updateCh({ provider_mode: 'smtp', smtp_host: 'smtp.zoho.in', smtp_port: 587, pop3_host: 'pop.zoho.in', pop3_port: 995 })}
                          className="px-2 py-0.5 rounded bg-white border border-slate-300 text-[10px] font-semibold cursor-pointer"
                        >
                          Zoho Mail Free
                        </button>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        <input
                          value={ch.smtp_host || ''}
                          onChange={(e) => updateCh({ smtp_host: e.target.value })}
                          placeholder="SMTP Host (e.g. mail.admissionquest.com)"
                          className="px-2.5 py-1.5 rounded border border-slate-300 text-xs bg-white"
                        />
                        <input
                          type="number"
                          value={ch.smtp_port || 587}
                          onChange={(e) => updateCh({ smtp_port: Number(e.target.value) || 587 })}
                          placeholder="587"
                          className="px-2.5 py-1.5 rounded border border-slate-300 text-xs bg-white"
                        />
                        <input
                          value={ch.smtp_user || ''}
                          onChange={(e) => updateCh({ smtp_user: e.target.value })}
                          placeholder="SMTP / Mailbox Login"
                          className="px-2.5 py-1.5 rounded border border-slate-300 text-xs bg-white"
                        />
                        <input
                          type="password"
                          value={ch.smtp_pass_input || ''}
                          onChange={(e) => updateCh({ smtp_pass_input: e.target.value })}
                          placeholder={ch.has_smtp_password ? '•••••••• (saved — blank to keep)' : 'Mailbox / App Password'}
                          className="px-2.5 py-1.5 rounded border border-slate-300 text-xs bg-white"
                        />
                        <input
                          value={ch.pop3_host || ''}
                          onChange={(e) => updateCh({ pop3_host: e.target.value })}
                          placeholder="POP3 Host (optional)"
                          className="px-2.5 py-1.5 rounded border border-slate-300 text-xs bg-white"
                        />
                        <input
                          type="number"
                          value={ch.pop3_port || 995}
                          onChange={(e) => updateCh({ pop3_port: Number(e.target.value) || 995 })}
                          placeholder="995"
                          className="px-2.5 py-1.5 rounded border border-slate-300 text-xs bg-white"
                        />
                      </div>
                    </div>
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100">
                    <button type="button" onClick={() => saveSingleChannel(ch)} disabled={busy} className="btn">
                      Save Mailbox
                    </button>
                    <div className="flex items-center gap-1.5">
                      <input
                        type="email"
                        value={channelTestTo[ch.key] || ''}
                        onChange={(e) => setChannelTestTo((p) => ({ ...p, [ch.key]: e.target.value }))}
                        placeholder="test@example.com"
                        className="px-2 py-1 rounded border border-slate-300 text-[11px] w-40"
                      />
                      <button type="button" onClick={() => testSingleChannel(ch.key)} disabled={busy} className="btn o">
                        Test Send
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="sa-card p-5 space-y-2.5 text-xs text-slate-700">
            <h4 className="text-sm font-bold text-slate-900">
              Setup Blueprint: Unlimited Custom Mailboxes + Unified Gmail &ldquo;From&rdquo; Dropdown (Zero Hostinger / Brevo / Cloudflare)
            </h4>
            <p>
              <strong>Option A — Zoho Mail Free (Up to 5 Custom Mailboxes) or Gmail App Password:</strong> Verify domain via TXT, create <code>info@</code> / <code>engineering@</code> / <code>mba@</code> / <code>boarding@</code>, then in Gmail &rarr; Settings &rarr; Accounts and Import &rarr; <em>Send mail as</em> add each address (<code>smtp.zoho.in:587</code> or <code>smtp.gmail.com:587</code>) and select &ldquo;Reply from the same address the message was sent to&rdquo;.
            </p>
            <p>
              <strong>Option B — Self-Hosted VPS Mailcow (Unlimited @admissionquest.com Mailboxes + 1 GB Quota):</strong> Add DNS <code>A: mail &rarr; &lt;VPS_IP&gt;</code>, <code>MX: mail.admissionquest.com</code>, <code>SPF: v=spf1 mx ip4:&lt;VPS_IP&gt; -all</code>, Mailcow DKIM TXT, <code>DMARC: v=DMARC1; p=none; rua=mailto:info@admissionquest.com</code>, and rDNS PTR. Configure each stream above as <em>Dedicated Mailbox SMTP</em> (<code>mail.admissionquest.com:587</code> + POP3 <code>995</code>), set Mailbox Quota = 1024 MB in Mailcow Admin, and keep inbox storage clean with Dovecot expunge cron.
            </p>
          </div>
        </div>
      )}

      {/* SETTINGS VIEW (FREE GMAIL / SMTP / POP3 + RATE LIMITS) */}
      {subView === 'settings' && (
        <form onSubmit={saveSettings} className="sa-card p-5 max-w-3xl space-y-5">
          <div>
            <h3 className="text-sm font-bold text-slate-900">Global Default SMTP / Gmail / Zoho / VPS Mailcow &amp; POP3 Setup (Zero Hostinger / Brevo / Cloudflare)</h3>
            <p className="text-[11px] text-slate-500">
              Fallback SMTP &amp; POP3 account used by all counselling streams set to <em>Inherit Global SMTP</em>. Credentials stay in PostgreSQL, cached in memory, never hardcoded.
            </p>
            <div className="flex flex-wrap gap-1.5 mt-2">
              <button
                type="button"
                onClick={() => setSmtpForm((p) => ({ ...p, provider_mode: 'gmail', smtp_host: 'smtp.gmail.com', smtp_port: 587, pop3_host: 'pop.gmail.com', pop3_port: 995 }))}
                className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-blue-50 border border-slate-200 text-[11px] font-semibold cursor-pointer"
              >
                Preset: Free Gmail App Password
              </button>
              <button
                type="button"
                onClick={() => setSmtpForm((p) => ({ ...p, provider_mode: 'smtp', smtp_host: 'mail.admissionquest.com', smtp_port: 587, pop3_host: 'mail.admissionquest.com', pop3_port: 995 }))}
                className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-blue-50 border border-slate-200 text-[11px] font-semibold cursor-pointer"
              >
                Preset: VPS Mailcow (mail.admissionquest.com)
              </button>
              <button
                type="button"
                onClick={() => setSmtpForm((p) => ({ ...p, provider_mode: 'smtp', smtp_host: 'smtp.zoho.in', smtp_port: 587, pop3_host: 'pop.zoho.in', pop3_port: 995 }))}
                className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-blue-50 border border-slate-200 text-[11px] font-semibold cursor-pointer"
              >
                Preset: Zoho Mail Free
              </button>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">Provider Mode</label>
              <select
                value={smtpForm.provider_mode}
                onChange={(e) => {
                  const m = e.target.value;
                  setSmtpForm({
                    ...smtpForm,
                    provider_mode: m,
                    smtp_host: m === 'gmail' ? 'smtp.gmail.com' : smtpForm.smtp_host,
                    smtp_port: 587,
                    pop3_host: m === 'gmail' ? 'pop.gmail.com' : smtpForm.pop3_host,
                    pop3_port: m === 'gmail' ? 995 : smtpForm.pop3_port,
                  });
                }}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs"
              >
                <option value="gmail">Free Gmail (smtp.gmail.com + pop.gmail.com App Password)</option>
                <option value="smtp">Custom Free SMTP / POP3</option>
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">Sender Display Name</label>
              <input
                value={smtpForm.sender_name}
                onChange={(e) => setSmtpForm({ ...smtpForm, sender_name: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs"
                placeholder="AdmissionQuest"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">Business From Email Address</label>
              <input
                type="email"
                value={smtpForm.sender_email}
                onChange={(e) => setSmtpForm({ ...smtpForm, sender_email: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs"
                placeholder="info@admissionquest.com"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">Default Reply-To Address</label>
              <input
                type="email"
                value={smtpForm.reply_to_email}
                onChange={(e) => setSmtpForm({ ...smtpForm, reply_to_email: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs"
                placeholder="info@admissionquest.com"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">SMTP Host</label>
              <input
                value={smtpForm.smtp_host}
                onChange={(e) => setSmtpForm({ ...smtpForm, smtp_host: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs"
                placeholder="smtp.gmail.com"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">SMTP Port (587 TLS / 465 SSL)</label>
              <input
                type="number"
                value={smtpForm.smtp_port}
                onChange={(e) => setSmtpForm({ ...smtpForm, smtp_port: Number(e.target.value) })}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">SMTP / Dedicated Gmail Username</label>
              <input
                type="text"
                value={smtpForm.smtp_user}
                onChange={(e) => setSmtpForm({ ...smtpForm, smtp_user: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs"
                placeholder="admissionquest.mailer@gmail.com"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">Google App Password / SMTP Password</label>
              <input
                type="password"
                value={smtpForm.smtp_pass}
                onChange={(e) => setSmtpForm({ ...smtpForm, smtp_pass: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs"
                placeholder={settings.provider?.has_smtp_password ? '•••••••• (saved — leave blank to keep)' : '16-char Google App Password'}
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">POP3 Host (Live Header Inbox)</label>
              <input
                value={smtpForm.pop3_host}
                onChange={(e) => setSmtpForm({ ...smtpForm, pop3_host: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs"
                placeholder="pop.gmail.com"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">POP3 Port (995 SSL)</label>
              <input
                type="number"
                value={smtpForm.pop3_port}
                onChange={(e) => setSmtpForm({ ...smtpForm, pop3_port: Number(e.target.value) })}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs"
              />
            </div>
          </div>

          <h4 className="text-xs font-bold text-slate-800 pt-2 border-t border-slate-200">Batch Rate-Limiting &amp; Retries</h4>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">Emails per Batch (Default 15)</label>
              <input
                type="number"
                min={1}
                max={200}
                value={settings.batch_size}
                onChange={(e) => setSettings({ ...settings, batch_size: Number(e.target.value) })}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">Gap Between Batches (Minutes, Default 5)</label>
              <input
                type="number"
                min={1}
                max={120}
                value={settings.batch_delay_minutes}
                onChange={(e) => setSettings({ ...settings, batch_delay_minutes: Number(e.target.value) })}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">Provider 24h Daily Limit Warning Threshold</label>
              <input
                type="number"
                min={10}
                max={50000}
                value={settings.daily_limit}
                onChange={(e) => setSettings({ ...settings, daily_limit: Number(e.target.value) })}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">Max Retries with Exponential Backoff</label>
              <input
                type="number"
                min={1}
                max={10}
                value={settings.max_retries}
                onChange={(e) => setSettings({ ...settings, max_retries: Number(e.target.value) })}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs"
              />
            </div>
          </div>
          <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 text-[11px] text-slate-600">
            {settings.provider?.hint || 'Configure Free Gmail App Password (smtp.gmail.com:587 + pop.gmail.com:995) above.'}
          </div>
          <button type="submit" disabled={busy} className="btn">
            <CheckCircle2 className="w-3.5 h-3.5" /> Save Domain Email, SMTP &amp; Rate-Limit Settings
          </button>
        </form>
      )}

      {/* DNS AUTH & DATABASE CLEANUP VIEW */}
      {subView === 'infra' && (
        <div className="space-y-4">
          <div className="sa-card p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-bold text-slate-900">Live DNS, SPF, DKIM &amp; DMARC Checker (Zero-Cost Setup)</h3>
                <p className="text-[11px] text-slate-500">
                  Verifies admissionquest.com email authentication records (Gmail + Domain Registrar Forwarding — no Hostinger, no Brevo, no Cloudflare).
                </p>
              </div>
              <div className="flex items-center gap-2">
                <input
                  value={dnsDomain}
                  onChange={(e) => setDnsDomain(e.target.value)}
                  className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs w-48"
                  placeholder="admissionquest.com"
                />
                <button type="button" onClick={() => loadDnsHealth(dnsDomain)} disabled={busy} className="btn o">
                  <RefreshCw className="w-3.5 h-3.5" /> Verify Live DNS
                </button>
              </div>
            </div>

            {dnsHealth?.checks && (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                {[
                  { label: 'MX Routing', ok: dnsHealth.checks.mx?.ok, rec: (dnsHealth.checks.mx?.records || [])[0] || 'Missing MX' },
                  { label: 'SPF (TXT)', ok: dnsHealth.checks.spf?.ok, rec: (dnsHealth.checks.spf?.records || [])[0] || 'Missing v=spf1' },
                  { label: 'DKIM Signing', ok: dnsHealth.checks.dkim?.ok, rec: dnsHealth.checks.dkim?.selectors?.[0]?.selector ? `Selector: ${dnsHealth.checks.dkim.selectors[0].selector}` : 'Missing DKIM selector' },
                  { label: 'DMARC Policy', ok: dnsHealth.checks.dmarc?.ok, rec: (dnsHealth.checks.dmarc?.records || [])[0] || 'Missing _dmarc record' },
                ].map((c) => (
                  <div key={c.label} className={`p-3 rounded-xl border ${c.ok ? 'bg-emerald-50 border-emerald-200' : 'bg-amber-50 border-amber-200'}`}>
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-slate-900">{c.label}</span>
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${c.ok ? 'bg-emerald-600 text-white' : 'bg-amber-600 text-white'}`}>
                        {c.ok ? 'PASS' : 'SETUP'}
                      </span>
                    </div>
                    <p className="mt-1.5 text-[11px] text-slate-700 break-all font-mono">{c.rec}</p>
                  </div>
                ))}
              </div>
            )}

            {dnsHealth?.zero_cost_blueprint && (
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2 text-xs">
                <div className="font-bold text-slate-900">₹0 Pure Gmail + Free SMTP/POP3 Blueprint (Zero Mail Storage on DB/Server)</div>
                <p className="text-slate-700"><strong>1. Incoming:</strong> {dnsHealth.zero_cost_blueprint.incoming}</p>
                <p className="text-slate-700"><strong>2. Outgoing Website:</strong> {dnsHealth.zero_cost_blueprint.outgoing_website}</p>
                <p className="text-slate-700"><strong>3. Reply from Gmail:</strong> {dnsHealth.zero_cost_blueprint.outgoing_gmail_reply}</p>
              </div>
            )}
          </div>

          {/* DATABASE TIME-TO-TIME CLEANUP PANEL */}
          <div className="sa-card p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                  <Database className="w-4 h-4 text-blue-700" /> Application PostgreSQL Retention &amp; Time-to-Time Cleanup
                </h3>
                <p className="text-[11px] text-slate-500">
                  Prevents PostgreSQL database bloat by automatically purging old email logs, expired OTPs, and completed broadcast rows. Colleges, schools, leads, users, and templates are never deleted.
                </p>
              </div>
              <button type="button" onClick={() => handleDbCleanupAction(true)} disabled={busy} className="btn">
                <Trash2 className="w-3.5 h-3.5" /> Clean Up Old DB Logs Now
              </button>
            </div>

            {dbCleanup?.counts && (
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
                {[
                  ['Email Send Logs', dbCleanup.counts.email_send_logs, dbCleanup.stale?.email_send_logs],
                  ['Broadcast Recipients', dbCleanup.counts.broadcast_recipients, dbCleanup.stale?.broadcast_recipients],
                  ['Broadcast Campaigns', dbCleanup.counts.broadcast_campaigns, dbCleanup.stale?.broadcast_campaigns],
                  ['Email OTP Rows', dbCleanup.counts.email_otps, dbCleanup.stale?.email_otps],
                  ['Audit Logs', dbCleanup.counts.audit_logs, dbCleanup.stale?.audit_logs],
                ].map(([label, total, stale]) => (
                  <div key={String(label)} className="p-3 rounded-xl border border-slate-200 bg-white">
                    <div className="text-[10px] font-semibold text-slate-500">{label}</div>
                    <div className="text-lg font-extrabold text-slate-900 tabular-nums">{total ?? 0}</div>
                    <div className="text-[10px] text-amber-700 font-semibold">{stale ?? 0} stale ready to clean</div>
                  </div>
                ))}
              </div>
            )}

            {dbCleanup?.policy && (
              <div className="grid grid-cols-1 sm:grid-cols-5 gap-3 items-end">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">Email Logs Retention (Days)</label>
                  <input
                    type="number"
                    min={1}
                    max={365}
                    value={dbCleanup.policy.log_retention_days}
                    onChange={(e) => setDbCleanup({ ...dbCleanup, policy: { ...dbCleanup.policy, log_retention_days: Number(e.target.value) } })}
                    className="w-full px-3 py-1.5 rounded-lg border border-slate-200 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">Expired OTPs (Days)</label>
                  <input
                    type="number"
                    min={1}
                    max={30}
                    value={dbCleanup.policy.otp_retention_days}
                    onChange={(e) => setDbCleanup({ ...dbCleanup, policy: { ...dbCleanup.policy, otp_retention_days: Number(e.target.value) } })}
                    className="w-full px-3 py-1.5 rounded-lg border border-slate-200 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">Done Campaigns (Days)</label>
                  <input
                    type="number"
                    min={7}
                    max={365}
                    value={dbCleanup.policy.campaign_retention_days}
                    onChange={(e) => setDbCleanup({ ...dbCleanup, policy: { ...dbCleanup.policy, campaign_retention_days: Number(e.target.value) } })}
                    className="w-full px-3 py-1.5 rounded-lg border border-slate-200 text-xs"
                  />
                </div>
                <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 pb-2">
                  <input
                    type="checkbox"
                    checked={Boolean(dbCleanup.policy.auto_cleanup_enabled)}
                    onChange={(e) => setDbCleanup({ ...dbCleanup, policy: { ...dbCleanup.policy, auto_cleanup_enabled: e.target.checked } })}
                  />
                  Auto Daily Cleanup
                </label>
                <button type="button" onClick={() => handleDbCleanupAction(false)} disabled={busy} className="btn o">
                  Save Policy
                </button>
              </div>
            )}

            <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 text-[11px] text-slate-600 font-mono">
              VPS Cron Command (runs automatically at 03:00 AM daily, zero root needed):<br />
              0 3 * * * cd /opt/development/developers/Pradnya/AdmissionQuest/backend &amp;&amp; ../venv/bin/python manage.py cleanup_email_logs &gt; /tmp/aq_cleanup.log 2&gt;&amp;1
            </div>
          </div>
        </div>
      )}

      {/* UNSUBSCRIBES VIEW */}
      {subView === 'unsubscribes' && (
        <div className="sa-card p-4 space-y-3 overflow-x-auto">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900">Opt-Out / Unsubscribed Addresses ({unsubscribes.length})</h3>
            <button type="button" onClick={loadUnsubscribes} className="btn o">
              Refresh
            </button>
          </div>
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500">
                <th className="py-2">Email</th>
                <th className="py-2">Reason</th>
                <th className="py-2">Date</th>
                <th className="py-2 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {unsubscribes.map((u) => (
                <tr key={u.id}>
                  <td className="py-2 font-medium">{u.email}</td>
                  <td className="py-2 text-slate-500">{u.reason}</td>
                  <td className="py-2 text-slate-500">{new Date(u.created_at).toLocaleDateString('en-IN')}</td>
                  <td className="py-2 text-right">
                    <button
                      type="button"
                      onClick={async () => {
                        await api.delete(`/auth/broadcasts/unsubscribes/?email=${encodeURIComponent(u.email)}`);
                        loadUnsubscribes();
                      }}
                      className="text-rose-600 hover:underline font-semibold cursor-pointer"
                    >
                      Remove
                    </button>
                  </td>
                </tr>
              ))}
              {unsubscribes.length === 0 && (
                <tr>
                  <td colSpan={4} className="py-6 text-center text-slate-400">No unsubscribed addresses yet.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
