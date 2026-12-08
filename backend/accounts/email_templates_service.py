import html as html_lib
import re
from typing import Any, Dict, Optional

from .email_service import send_brevo_email
from .models import EmailSendLog, EmailTemplate

SAMPLE_VARIABLES: Dict[str, str] = {
    'student_name': 'Aarav Sharma',
    'owner_name': 'Dr. Meera Kulkarni',
    'college_name': 'B.V. Bhoomaraddi College of Engineering & Technology',
    'counselor_name': 'Rohan Verma',
    'session_date': '15 Dec 2026',
    'session_time': '11:30 AM IST',
    'meeting_link': 'https://meet.admissionquest.in/counseling-demo',
    'profile_url': 'https://admissionquest.vercel.app/owner/dashboard',
    'verified_on': '08 Dec 2026',
    'otp': '482910',
    'reason': 'Please upload a valid AICTE approval letter and updated fee structure PDF.',
}

BUILTIN_TEMPLATES = [
    {
        'key': 'college_verified',
        'name': 'College successfully verified',
        'category': 'Verification',
        'send_to': 'College owner',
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
        'name': 'College needs changes',
        'category': 'Verification',
        'send_to': 'College owner',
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
        'category': 'Counseling',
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
        'category': 'Counseling',
        'send_to': 'Student',
        'status': 'active',
        'width': '600px',
        'locked': True,
        'subject': 'Reminder: Counseling session for {{college_name}} at {{session_time}}',
        'body_html': (
            '<h2 style="margin:0 0 12px;color:#0f172a;">Upcoming Counseling Reminder</h2>'
            '<p>Hi <strong>{{student_name}}</strong>,</p>'
            '<p>This is a friendly reminder for your upcoming admission counseling session regarding <strong>{{college_name}}</strong> with <strong>{{counselor_name}}</strong>.</p>'
            '<p><strong>Scheduled:</strong> {{session_date}} at {{session_time}}</p>'
            '<p style="margin:24px 0;"><a href="{{meeting_link}}" style="display:inline-block;background:#16a34a;color:#ffffff;text-decoration:none;padding:12px 22px;border-radius:8px;font-weight:700;">Join Counseling Session</a></p>'
        ),
    },
    {
        'key': 'homepage_counseling_success',
        'name': 'Homepage counselling request received',
        'category': 'Counseling',
        'send_to': 'Student',
        'status': 'active',
        'width': '600px',
        'locked': True,
        'subject': 'Thank you {{student_name}}! Your free counselling request is confirmed',
        'body_html': (
            '<h2 style="margin:0 0 12px;color:#0f172a;">Counselling Request Received Successfully</h2>'
            '<p>Hi <strong>{{student_name}}</strong>,</p>'
            '<p>Thank you for requesting free admission counselling on AdmissionQuest for <strong>{{college_name}}</strong>.</p>'
            '<p>Our senior counsellor <strong>{{counselor_name}}</strong> will contact you within 24 hours with a curated shortlist, fee breakdown, and admission dates.</p>'
            '<p style="margin:24px 0;"><a href="{{profile_url}}" style="display:inline-block;background:#2563eb;color:#ffffff;text-decoration:none;padding:12px 22px;border-radius:8px;font-weight:700;">Explore Institutions</a></p>'
        ),
    },
    {
        'key': 'otp',
        'name': 'Login OTP',
        'category': 'Security',
        'send_to': 'Anyone',
        'status': 'active',
        'width': '480px',
        'locked': True,
        'subject': 'Your AdmissionQuest verification code: {{otp}}',
        'body_html': (
            '<h2 style="margin:0 0 12px;color:#0f172a;">Verification Code</h2>'
            '<p>Use the 6-digit security code below to complete your sign-in or email verification:</p>'
            '<div style="margin:18px 0;padding:14px 20px;background:#eff6ff;border:1px solid #bfdbfe;border-radius:10px;font-size:28px;font-weight:800;letter-spacing:6px;color:#1d4ed8;text-align:center;">{{otp}}</div>'
            '<p style="color:#64748b;font-size:13px;">This code expires in 10 minutes. Never share it with anyone.</p>'
        ),
    },
]


def html_to_plain_text(html_content: str) -> str:
    text = re.sub(r'<\s*br\s*/?>', '\n', html_content or '', flags=re.I)
    text = re.sub(r'</(p|div|h[1-6]|li|blockquote|tr)>', '\n', text, flags=re.I)
    text = re.sub(r'<li[^>]*>', '- ', text, flags=re.I)
    text = re.sub(r'<[^>]+>', '', text)
    text = html_lib.unescape(text)
    lines = [line.strip() for line in text.splitlines()]
    return '\n'.join(line for line in lines if line)


def render_template_vars(raw: str, context: Optional[Dict[str, Any]] = None) -> str:
    ctx = {**SAMPLE_VARIABLES, **{k: ('' if v is None else str(v)) for k, v in (context or {}).items()}}
    def _repl(match):
        k = match.group(1).strip()
        return ctx.get(k, match.group(0))
    return re.sub(r'\{\{\s*([a-zA-Z0-9_]+)\s*\}\}', _repl, raw or '')


def wrap_email_layout(inner_html: str, width: str = '600px') -> str:
    max_w = width if width in ('100%', '720px', '600px', '480px') else '600px'
    return (
        f'<div style="background:#f8fafc;padding:24px 12px;font-family:Arial,Helvetica,sans-serif;color:#1e293b;">'
        f'<div style="max-width:{max_w};margin:0 auto;background:#ffffff;border:1px solid #e2e8f0;border-radius:12px;padding:28px 24px;line-height:1.6;">'
        f'{inner_html}'
        f'</div>'
        f'</div>'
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
) -> Dict[str, Any]:
    ensure_builtin_templates()
    to_email = (to_email or '').strip()
    if not to_email:
        return {'sent': False, 'mode': 'skipped', 'error': 'Missing recipient email'}

    tpl = EmailTemplate.objects.filter(key=key).first()
    if not tpl and not override_body_html:
        return {'sent': False, 'mode': 'missing_template', 'error': f'Template {key} not found'}

    if tpl and tpl.status == 'archived' and not is_test:
        EmailSendLog.objects.create(
            template_key=tpl.key,
            template_name=tpl.name,
            to_email=to_email,
            subject=tpl.subject[:255],
            status='skipped_archived',
            provider_mode='none',
            is_test=False,
            context_preview=context or {},
            sent_by=sent_by,
        )
        return {'sent': False, 'mode': 'archived'}

    raw_subject = override_subject if override_subject is not None else (tpl.subject if tpl else '')
    raw_html = override_body_html if override_body_html is not None else (tpl.body_html if tpl else '')
    width = override_width or (tpl.width if tpl else '600px')

    merged_ctx = {**SAMPLE_VARIABLES} if is_test else {}
    if context:
        merged_ctx.update({k: ('' if v is None else str(v)) for k, v in context.items()})

    rendered_subject = render_template_vars(raw_subject, merged_ctx)
    rendered_inner = render_template_vars(raw_html, merged_ctx)
    full_html = wrap_email_layout(rendered_inner, width=width)

    res = send_brevo_email(
        to_email=to_email,
        subject=rendered_subject,
        html_content=full_html,
        to_name=to_name,
    )
    log_status = 'sent' if res.get('sent') else (res.get('mode') or 'failed')
    EmailSendLog.objects.create(
        template_key=tpl.key if tpl else key,
        template_name=tpl.name if tpl else key,
        to_email=to_email,
        subject=rendered_subject[:255],
        status=log_status,
        provider_mode=str(res.get('mode') or 'brevo'),
        error=str(res.get('error') or ''),
        is_test=is_test,
        context_preview={k: str(v)[:120] for k, v in (context or {}).items()},
        sent_by=sent_by,
    )
    return res
