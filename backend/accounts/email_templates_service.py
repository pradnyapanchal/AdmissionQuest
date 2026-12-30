import html as html_lib
import re
from typing import Any, Dict, List, Optional

from .email_service import get_email_provider_status, send_email
from .models import EmailSendLog, EmailTemplate

SAMPLE_VARIABLES: Dict[str, str] = {
    'student_name': 'Aarav Sharma',
    'owner_name': 'Dr. Meera Kulkarni',
    'college_name': 'B.V. Bhoomaraddi College of Engineering & Technology',
    'counselor_name': 'Rohan Verma',
    'session_date': '15 Dec 2026',
    'session_time': '11:30 AM IST',
    'meeting_link': 'https://www.admissionquest.com/counselling',
    'profile_url': 'https://www.admissionquest.com/owner/dashboard',
    'verified_on': '08 Dec 2026',
    'otp': '482910',
    'reason': 'Please upload a valid AICTE approval letter and updated fee structure PDF.',
    'role': 'Student',
    'plan_name': 'Growth Annual Plan',
    'amount': '₹9,999',
    'transaction_id': 'TXN-20261215-001',
    'invoice_number': 'INV-AQ-2026-0042',
    'valid_until': '15 Dec 2027',
    'ticket_subject': 'Fee structure update request',
    'admin_reply': 'Your requested update has been verified and applied to your institution profile.',
    'ip_address': '103.42.19.8',
    'user_email': 'partner@example.com',
}

BUILTIN_TEMPLATES = [
    {
        'key': 'college_verified',
        'name': 'College successfully verified',
        'category': 'Verification',
        'send_to': 'Owner',
        'status': 'active',
        'width': '600px',
        'locked': True,
        'subject': 'Congratulations! {{college_name}} is now verified on AdmissionQuest',
        'body_html': (
            '<h2 style="margin:0 0 12px;color:#0f172a;">Institution Verified &amp; Live</h2>'
            '<p>Dear <strong>{{owner_name}}</strong>,</p>'
            '<p>Your institution <strong>{{college_name}}</strong> has been verified on <strong>{{verified_on}}</strong> by the AdmissionQuest verification team.</p>'
            '<p>You can now sign in to your Partner Portal to manage campus details, add branches/schools, and activate a plan to unlock student leads.</p>'
            '<p style="margin:24px 0;"><a href="{{profile_url}}" style="display:inline-block;background:#2563eb;color:#ffffff;text-decoration:none;padding:12px 22px;border-radius:8px;font-weight:700;">Open Partner Portal</a></p>'
            '<p style="color:#64748b;font-size:13px;">Thank you for partnering with AdmissionQuest.</p>'
        ),
    },
    {
        'key': 'college_needs_changes',
        'name': 'College needs changes / Rejected',
        'category': 'Verification',
        'send_to': 'Owner',
        'status': 'active',
        'width': '600px',
        'locked': True,
        'subject': 'Action required: Updates needed for {{college_name}}',
        'body_html': (
            '<h2 style="margin:0 0 12px;color:#b91c1c;">Verification Update Required</h2>'
            '<p>Dear <strong>{{owner_name}}</strong>,</p>'
            '<p>Our review team checked your submission for <strong>{{college_name}}</strong> and requested the following updates before approval:</p>'
            '<blockquote style="margin:14px 0;padding:12px 16px;background:#fef2f2;border-left:4px solid #dc2626;color:#7f1d1d;">{{reason}}</blockquote>'
            '<p>Please update your submission in the Partner Portal and re-submit for quick verification.</p>'
            '<p style="margin:24px 0;"><a href="{{profile_url}}" style="display:inline-block;background:#dc2626;color:#ffffff;text-decoration:none;padding:12px 22px;border-radius:8px;font-weight:700;">Review &amp; Resubmit</a></p>'
        ),
    },
    {
        'key': 'counseling_booked',
        'name': 'Counseling session booked',
        'category': 'Booking',
        'send_to': 'Student',
        'status': 'active',
        'width': '600px',
        'locked': True,
        'subject': 'Counseling confirmed for {{college_name}} on {{session_date}}',
        'body_html': (
            '<h2 style="margin:0 0 12px;color:#0f172a;">Your Counseling Session is Booked</h2>'
            '<p>Hi <strong>{{student_name}}</strong>,</p>'
            '<p>Thank you for requesting admission guidance for <strong>{{college_name}}</strong>. Our counsellor <strong>{{counselor_name}}</strong> has received your request.</p>'
            '<ul style="padding-left:18px;line-height:1.7;">'
            '<li><strong>Date:</strong> {{session_date}}</li>'
            '<li><strong>Time:</strong> {{session_time}}</li>'
            '<li><strong>Meeting Link:</strong> <a href="{{meeting_link}}">{{meeting_link}}</a></li>'
            '</ul>'
            '<p style="margin:24px 0;"><a href="{{profile_url}}" style="display:inline-block;background:#0ea5e9;color:#ffffff;text-decoration:none;padding:12px 22px;border-radius:8px;font-weight:700;">View Institution Profile</a></p>'
        ),
    },
    {
        'key': 'counseling_reminder',
        'name': 'Counseling reminder',
        'category': 'Booking',
        'send_to': 'Student',
        'status': 'active',
        'width': '600px',
        'locked': True,
        'subject': 'Reminder: Counseling session for {{college_name}} at {{session_time}}',
        'body_html': (
            '<h2 style="margin:0 0 12px;color:#0f172a;">Upcoming Counseling Session Reminder</h2>'
            '<p>Hi <strong>{{student_name}}</strong>,</p>'
            '<p>This is a friendly reminder about your counseling session with <strong>{{counselor_name}}</strong> regarding <strong>{{college_name}}</strong>.</p>'
            '<p><strong>Schedule:</strong> {{session_date}} at {{session_time}}</p>'
            '<p style="margin:24px 0;"><a href="{{meeting_link}}" style="display:inline-block;background:#0f172a;color:#ffffff;text-decoration:none;padding:12px 22px;border-radius:8px;font-weight:700;">Join Counseling Session</a></p>'
        ),
    },
    {
        'key': 'homepage_counseling_success',
        'name': 'Homepage counselling request received',
        'category': 'Booking',
        'send_to': 'Student',
        'status': 'active',
        'width': '600px',
        'locked': True,
        'subject': 'We received your free counseling request — AdmissionQuest',
        'body_html': (
            '<h2 style="margin:0 0 12px;color:#0f172a;">Thank You for Connecting with AdmissionQuest</h2>'
            '<p>Hi <strong>{{student_name}}</strong>,</p>'
            '<p>Our admissions counselor <strong>{{counselor_name}}</strong> has received your enquiry for <strong>{{college_name}}</strong> and will reach out shortly with fee details, eligibility, and admission dates.</p>'
            '<p style="margin:24px 0;"><a href="{{profile_url}}" style="display:inline-block;background:#2563eb;color:#ffffff;text-decoration:none;padding:12px 22px;border-radius:8px;font-weight:700;">Explore Verified Institutions</a></p>'
        ),
    },
    {
        'key': 'otp',
        'name': 'One-Time Password (OTP) verification',
        'category': 'Verification',
        'send_to': 'Anyone',
        'status': 'active',
        'width': '480px',
        'locked': True,
        'subject': '{{otp}} is your AdmissionQuest verification code',
        'body_html': (
            '<h2 style="margin:0 0 12px;color:#0f172a;">Verify Your Email Address</h2>'
            '<p>Use the one-time verification code below to complete your sign-in or email verification on AdmissionQuest:</p>'
            '<div style="margin:20px 0;padding:16px;text-align:center;background:#eff6ff;border:1px solid #bfdbfe;border-radius:10px;font-size:30px;font-weight:800;letter-spacing:8px;color:#1d4ed8;">{{otp}}</div>'
            '<p style="color:#64748b;font-size:13px;">This code expires in 10 minutes. If you did not request it, you can safely ignore this email.</p>'
        ),
    },
    {
        'key': 'welcome_registration',
        'name': 'Welcome — New Student / Parent Registration',
        'category': 'Registration',
        'send_to': 'Student',
        'status': 'active',
        'width': '600px',
        'locked': True,
        'subject': 'Welcome to AdmissionQuest, {{student_name}}!',
        'body_html': (
            '<h2 style="margin:0 0 12px;color:#0f172a;">Welcome to AdmissionQuest</h2>'
            '<p>Hi <strong>{{student_name}}</strong>,</p>'
            '<p>Your AdmissionQuest <strong>{{role}}</strong> account is now active. Compare verified Engineering colleges, Management colleges, and Boarding Schools across India.</p>'
            '<p style="margin:24px 0;"><a href="{{profile_url}}" style="display:inline-block;background:#2563eb;color:#ffffff;text-decoration:none;padding:12px 22px;border-radius:8px;font-weight:700;">Explore Institutions</a></p>'
        ),
    },
    {
        'key': 'owner_registration_received',
        'name': 'Partner Registration Received (Pending Approval)',
        'category': 'Registration',
        'send_to': 'Owner',
        'status': 'active',
        'width': '600px',
        'locked': True,
        'subject': 'AdmissionQuest Partner Registration Received — {{college_name}}',
        'body_html': (
            '<h2 style="margin:0 0 12px;color:#0f172a;">Partner Registration Received</h2>'
            '<p>Hi <strong>{{owner_name}}</strong>,</p>'
            '<p>Thank you for registering <strong>{{college_name}}</strong> on AdmissionQuest.</p>'
            '<p>Our Super Admin verification team is reviewing your details. Once approved, you will receive a confirmation email and can log in to your Owner Portal.</p>'
        ),
    },
    {
        'key': 'owner_approved',
        'name': 'Partner Owner Account Approved',
        'category': 'Approval',
        'send_to': 'Owner',
        'status': 'active',
        'width': '600px',
        'locked': True,
        'subject': 'Congratulations! AdmissionQuest Partner Approved: {{college_name}}',
        'body_html': (
            '<h2 style="margin:0 0 12px;color:#15803d;">Partner Account Approved!</h2>'
            '<p>Dear <strong>{{owner_name}}</strong>,</p>'
            '<p>Your partner account for <strong>{{college_name}}</strong> has been approved by Super Admin.</p>'
            '<p>You can now sign in to your Owner Portal to manage your profile, campus media, and student leads.</p>'
            '<p style="margin:24px 0;"><a href="{{profile_url}}" style="display:inline-block;background:#16a34a;color:#ffffff;text-decoration:none;padding:12px 22px;border-radius:8px;font-weight:700;">Open Owner Portal</a></p>'
        ),
    },
    {
        'key': 'payment_receipt',
        'name': 'Subscription Payment Confirmation & Invoice',
        'category': 'Payment',
        'send_to': 'Owner',
        'status': 'active',
        'width': '600px',
        'locked': True,
        'subject': 'AdmissionQuest Plan Activated: {{plan_name}} ({{invoice_number}})',
        'body_html': (
            '<h2 style="margin:0 0 12px;color:#0f172a;">Subscription Activated</h2>'
            '<p>Dear <strong>{{owner_name}}</strong>,</p>'
            '<p>Your <strong>{{plan_name}}</strong> subscription is now active!</p>'
            '<ul style="padding-left:18px;line-height:1.8;">'
            '<li><strong>Amount Paid:</strong> {{amount}}</li>'
            '<li><strong>Transaction ID:</strong> {{transaction_id}}</li>'
            '<li><strong>Invoice Number:</strong> {{invoice_number}}</li>'
            '<li><strong>Valid Until:</strong> {{valid_until}}</li>'
            '</ul>'
            '<p style="margin:24px 0;"><a href="{{profile_url}}" style="display:inline-block;background:#2563eb;color:#ffffff;text-decoration:none;padding:12px 22px;border-radius:8px;font-weight:700;">View Billing &amp; Invoice</a></p>'
        ),
    },
    {
        'key': 'support_approved',
        'name': 'Support Ticket Approved / Resolved',
        'category': 'Approval',
        'send_to': 'Anyone',
        'status': 'active',
        'width': '600px',
        'locked': True,
        'subject': 'AdmissionQuest Support Ticket Resolved: {{ticket_subject}}',
        'body_html': (
            '<h2 style="margin:0 0 12px;color:#15803d;">Support Ticket Resolved</h2>'
            '<p>Your enquiry ticket <strong>{{ticket_subject}}</strong> has been approved/resolved by our team:</p>'
            '<blockquote style="margin:14px 0;padding:12px 16px;background:#f0fdf4;border-left:4px solid #16a34a;color:#14532d;">{{admin_reply}}</blockquote>'
        ),
    },
    {
        'key': 'support_rejected',
        'name': 'Support Ticket Rejected',
        'category': 'Rejection',
        'send_to': 'Anyone',
        'status': 'active',
        'width': '600px',
        'locked': True,
        'subject': 'AdmissionQuest Support Ticket Update: {{ticket_subject}}',
        'body_html': (
            '<h2 style="margin:0 0 12px;color:#b91c1c;">Support Ticket Update</h2>'
            '<p>Your enquiry ticket <strong>{{ticket_subject}}</strong> could not be approved at this time.</p>'
            '<blockquote style="margin:14px 0;padding:12px 16px;background:#fef2f2;border-left:4px solid #dc2626;color:#7f1d1d;">{{reason}}</blockquote>'
        ),
    },
    {
        'key': 'login_alert',
        'name': 'Super Admin Login Security Alert',
        'category': 'Security',
        'send_to': 'Super Admin',
        'status': 'active',
        'width': '520px',
        'locked': True,
        'subject': 'AdmissionQuest Super Admin Sign-in Alert',
        'body_html': (
            '<h2 style="margin:0 0 12px;color:#0f172a;">New Super Admin Login Detected</h2>'
            '<p>A Super Admin sign-in occurred for <strong>{{user_email}}</strong> from IP <strong>{{ip_address}}</strong>.</p>'
            '<p style="color:#64748b;font-size:13px;">If this was not you, change your password immediately.</p>'
        ),
    },
    {
        'key': 'enquiry_status_update',
        'name': 'Enquiry / Counselling Status Update',
        'category': 'Booking',
        'send_to': 'Student',
        'status': 'active',
        'width': '600px',
        'locked': True,
        'subject': 'Enquiry Update for {{college_name}}: {{status}}',
        'body_html': (
            '<h2 style="margin:0 0 12px;color:#0f172a;">Your Enquiry Status Has Been Updated</h2>'
            '<p>Hi <strong>{{student_name}}</strong>,</p>'
            '<p>There is an update regarding your enquiry for <strong>{{college_name}}</strong>:</p>'
            '<p><strong>Current Stage:</strong> {{status}}</p>'
            '<blockquote style="margin:14px 0;padding:12px 16px;background:#eff6ff;border-left:4px solid #2563eb;color:#1e3a8a;">{{response_note}}</blockquote>'
            '<p style="margin:24px 0;"><a href="{{profile_url}}" style="display:inline-block;background:#2563eb;color:#ffffff;text-decoration:none;padding:12px 22px;border-radius:8px;font-weight:700;">Track Enquiry</a></p>'
        ),
    },
]

DEFAULT_EMAIL_CONTROLS: Dict[str, Any] = {
    'global_enabled': True,
    'super_admin_emails': [],
    'templates': {},
}


def get_email_controls() -> Dict[str, Any]:
    from sections.models import HomepageSection
    sec = HomepageSection.objects.filter(section_key='email_controls_v1').first()
    raw = sec.content if (sec and isinstance(sec.content, dict)) else {}
    return {
        'global_enabled': bool(raw.get('global_enabled', True)),
        'super_admin_emails': [str(x).strip() for x in (raw.get('super_admin_emails') or []) if str(x).strip()],
        'templates': dict(raw.get('templates') or {}) if isinstance(raw.get('templates'), dict) else {},
    }


def save_email_controls(data: Dict[str, Any]) -> Dict[str, Any]:
    from sections.models import HomepageSection
    cur = get_email_controls()
    if 'global_enabled' in data:
        cur['global_enabled'] = bool(data['global_enabled'])
    if 'super_admin_emails' in data:
        val = data['super_admin_emails']
        if isinstance(val, str):
            val = [x.strip() for x in val.split(',') if x.strip()]
        if isinstance(val, list):
            cur['super_admin_emails'] = [str(x).strip() for x in val if '@' in str(x)]
    if isinstance(data.get('templates'), dict):
        next_t = dict(cur['templates'])
        for k, v in data['templates'].items():
            if not isinstance(v, dict):
                continue
            prev_t = dict(next_t.get(str(k)) or {})
            if 'enabled' in v:
                prev_t['enabled'] = bool(v['enabled'])
            if 'send_to' in v:
                prev_t['send_to'] = str(v['send_to']).strip()[:48]
            if 'cc_super_admin' in v:
                prev_t['cc_super_admin'] = bool(v['cc_super_admin'])
            next_t[str(k)] = prev_t
        cur['templates'] = next_t
    HomepageSection.objects.update_or_create(
        section_key='email_controls_v1',
        defaults={'title': 'Email System Controls & Recipient Routing', 'content': cur},
    )
    return cur


def _resolve_super_admin_emails(controls: Dict[str, Any]) -> List[str]:
    configured = [e for e in (controls.get('super_admin_emails') or []) if '@' in e]
    if configured:
        return configured
    try:
        from django.contrib.auth.models import User as AuthUser
        return list(
            AuthUser.objects.filter(is_superuser=True, is_active=True)
            .exclude(email='')
            .values_list('email', flat=True)[:5]
        )
    except Exception:
        return []


def html_to_plain_text(html_content: str) -> str:
    txt = re.sub(r'<(?:br|BR)\s*/?>', '\n', html_content or '')
    txt = re.sub(r'</(?:p|div|h[1-6]|li|tr)>', '\n\n', txt)
    txt = re.sub(r'<[^>]+>', '', txt)
    txt = html_lib.unescape(txt)
    txt = re.sub(r'\n{3,}', '\n\n', txt)
    return txt.strip()


def render_template_vars(raw: str, context: Optional[Dict[str, Any]] = None, is_test: bool = False) -> str:
    ctx: Dict[str, Any] = dict(SAMPLE_VARIABLES) if is_test else {}
    if context:
        ctx.update({k: ('' if v is None else str(v)) for k, v in context.items()})

    def _repl(match):
        raw_k = match.group(1).strip()
        norm_k = re.sub(r'\s+', '', raw_k)
        return str(ctx.get(raw_k, ctx.get(norm_k, '')))

    return re.sub(r'\{\{\s*([a-zA-Z0-9_ ]+?)\s*\}\}', _repl, raw or '')


def wrap_email_layout(inner_html: str, width: str = '600px') -> str:
    max_w = width if width in ('100%', '720px', '600px', '480px') else '600px'
    return (
        f'<div style="background:#f1f5f9;padding:24px 12px;font-family:-apple-system,BlinkMacSystemFont,Segoe UI,Roboto,Helvetica,Arial,sans-serif;color:#1e293b;">'
        f'<div style="max-width:{max_w};margin:0 auto;background:#ffffff;border:1px solid #e2e8f0;border-radius:12px;overflow:hidden;">'
        f'<div style="background:#0f1e3d;padding:18px 24px;color:#ffffff;font-weight:800;font-size:18px;letter-spacing:-0.01em;">AdmissionQuest</div>'
        f'<div style="padding:24px;line-height:1.65;font-size:14px;">{inner_html}</div>'
        f'<div style="background:#f8fafc;padding:14px 24px;border-top:1px solid #e2e8f0;font-size:12px;color:#64748b;text-align:center;">'
        f'© AdmissionQuest · Verified Colleges &amp; Boarding Schools Directory</div>'
        f'</div></div>'
    )


def ensure_builtin_templates() -> None:
    for tpl in BUILTIN_TEMPLATES:
        EmailTemplate.objects.get_or_create(
            key=tpl['key'],
            defaults={
                'name': tpl['name'],
                'category': tpl['category'],
                'send_to': tpl['send_to'],
                'status': tpl['status'],
                'width': tpl['width'],
                'locked': tpl['locked'],
                'subject': tpl['subject'],
                'body_html': tpl['body_html'],
                'body_text': html_to_plain_text(tpl['body_html']),
                'version': 1,
                'versions': [],
                'allowed_roles': ['super_admin', 'admin', 'counselor'],
            },
        )


def is_template_enabled(tpl: Optional[EmailTemplate], controls: Optional[Dict[str, Any]] = None) -> bool:
    if not tpl:
        return True
    if tpl.status in ('archived', 'draft', 'disabled'):
        return False
    ctrls = controls if controls is not None else get_email_controls()
    t_ctrl = (ctrls.get('templates') or {}).get(tpl.key)
    if isinstance(t_ctrl, dict) and 'enabled' in t_ctrl:
        return bool(t_ctrl['enabled'])
    return True


def _infer_channel_from_key(key: str) -> str:
    k = (key or '').strip().lower()
    if not k:
        return ''
    if any(tok in k for tok in ('otp', 'forgot_password', 'password_reset', 'email_change', 'verify_email')):
        return 'otp_auth'
    if k.startswith(('owner_', 'claim_', 'institution_live')) or 'owner_' in k:
        return 'owners'
    if 'boarding' in k:
        return 'boarding'
    return ''


def send_templated_email(
    key: str,
    to_email: str,
    context: Optional[Dict[str, Any]] = None,
    to_name: str = '',
    sent_by=None,
    is_test: bool = False,
    override_subject: Optional[str] = None,
    override_body_html: Optional[str] = None,
    override_width: Optional[str] = None,
    reply_to: str = '',
    channel: str = '',
) -> Dict[str, Any]:
    ensure_builtin_templates()
    controls = get_email_controls()
    tpl = EmailTemplate.objects.filter(key=key).first()
    t_ctrl = (controls.get('templates') or {}).get(key) if isinstance(controls.get('templates'), dict) else {}
    t_ctrl = t_ctrl if isinstance(t_ctrl, dict) else {}

    to_email = (to_email or '').strip()
    if not to_email and (t_ctrl.get('send_to') == 'Super Admin' or (tpl and tpl.send_to == 'Super Admin')):
        admins = _resolve_super_admin_emails(controls)
        if admins:
            to_email = admins[0]

    if not to_email:
        return {'sent': False, 'mode': 'skipped', 'error': 'Missing recipient email'}

    if not tpl and not override_body_html:
        return {'sent': False, 'mode': 'missing_template', 'error': f'Template {key} not found'}

    # Global kill-switch check (real sends only; Super Admin test sends still work for diagnostics)
    if not controls.get('global_enabled', True) and not is_test:
        EmailSendLog.objects.create(
            template_key=tpl.key if tpl else key,
            template_name=tpl.name if tpl else key,
            to_email=to_email,
            subject=(tpl.subject if tpl else key)[:255],
            status='disabled_global',
            provider_mode='none',
            error='All outgoing emails are paused by Super Admin global switch.',
            is_test=False,
            context_preview={k: ('******' if k == 'otp' else str(v)[:160]) for k, v in (context or {}).items()},
            sent_by=sent_by,
        )
        return {'sent': False, 'mode': 'disabled_global', 'error': 'All outgoing emails are paused by Super Admin.'}

    # Per-template enable/disable & status check
    if tpl and not is_template_enabled(tpl, controls) and not is_test:
        EmailSendLog.objects.create(
            template_key=tpl.key,
            template_name=tpl.name,
            to_email=to_email,
            subject=tpl.subject[:255],
            status='skipped_disabled',
            provider_mode='none',
            error=f'Email template "{tpl.name}" is disabled or not active (status={tpl.status}).',
            is_test=False,
            context_preview={k: ('******' if k == 'otp' else str(v)[:160]) for k, v in (context or {}).items()},
            sent_by=sent_by,
        )
        return {'sent': False, 'mode': 'skipped_disabled', 'error': f'Template "{tpl.name}" is disabled.'}

    raw_subject = override_subject if override_subject is not None else (tpl.subject if tpl else '')
    raw_html = override_body_html if override_body_html is not None else (tpl.body_html if tpl else '')
    width = override_width or (tpl.width if tpl else '600px')

    rendered_subject = render_template_vars(raw_subject, context, is_test=is_test)
    rendered_inner = render_template_vars(raw_html, context, is_test=is_test)
    full_html = wrap_email_layout(rendered_inner, width=width)
    plain = html_to_plain_text(rendered_inner)

    effective_channel = (channel or '').strip().lower() or _infer_channel_from_key(key)
    send_kwargs: Dict[str, Any] = {
        'to_email': to_email,
        'subject': rendered_subject,
        'html_content': full_html,
        'to_name': to_name,
        'plain_text': plain,
        'reply_to': reply_to,
    }
    if effective_channel:
        send_kwargs['channel'] = effective_channel
    res = send_email(**send_kwargs)
    ctx_log = {k: ('******' if k == 'otp' else str(v)[:160]) for k, v in (context or {}).items()}
    if effective_channel:
        ctx_log['_channel'] = effective_channel
    if res.get('sender_email'):
        ctx_log['_sender_email'] = str(res.get('sender_email'))[:120]
    log_status = 'sent' if res.get('sent') else (res.get('mode') or 'failed')
    EmailSendLog.objects.create(
        template_key=tpl.key if tpl else key,
        template_name=tpl.name if tpl else key,
        to_email=to_email,
        subject=rendered_subject[:255],
        status=log_status,
        provider_mode=str(res.get('provider') or res.get('mode') or 'none'),
        error=str(res.get('error') or ''),
        is_test=is_test,
        context_preview=ctx_log,
        sent_by=sent_by,
    )

    # Optional Super Admin CC copy for non-test sends
    if not is_test and bool(t_ctrl.get('cc_super_admin')):
        for admin_email in _resolve_super_admin_emails(controls):
            if admin_email.lower() == to_email.lower():
                continue
            cc_kwargs = {
                'to_email': admin_email,
                'subject': f'[Admin Copy] {rendered_subject}',
                'html_content': full_html,
                'to_name': 'Super Admin',
                'plain_text': plain,
                'reply_to': reply_to,
            }
            if effective_channel:
                cc_kwargs['channel'] = effective_channel
            cc_res = send_email(**cc_kwargs)
            EmailSendLog.objects.create(
                template_key=tpl.key if tpl else key,
                template_name=f'{tpl.name if tpl else key} (Admin Copy)',
                to_email=admin_email,
                subject=f'[Admin Copy] {rendered_subject}'[:255],
                status='sent' if cc_res.get('sent') else (cc_res.get('mode') or 'failed'),
                provider_mode=str(cc_res.get('provider') or cc_res.get('mode') or 'none'),
                error=str(cc_res.get('error') or ''),
                is_test=False,
                context_preview=ctx_log,
                sent_by=sent_by,
            )

    return res
