import html as html_lib
import os
import re
from typing import Any, Dict


def _is_valid_email(addr: str) -> bool:
    s = (addr or '').strip()
    return bool(re.match(r'^[^@\s]+@[^@\s]+\.[^@\s]+$', s))


def _strip_html(raw: str) -> str:
    txt = re.sub(r'<(?:br|BR)\s*/?>', '\n', raw or '')
    txt = re.sub(r'</(?:p|div|h[1-6]|li|tr)>', '\n\n', txt)
    txt = re.sub(r'<[^>]+>', '', txt)
    txt = html_lib.unescape(txt)
    return re.sub(r'\n{3,}', '\n\n', txt).strip()


def get_smtp_settings() -> Dict[str, Any]:
    try:
        from sections.models import HomepageSection
        sec = HomepageSection.objects.filter(section_key='smtp_settings_v1').first()
        raw = sec.content if (sec and isinstance(sec.content, dict)) else {}
    except Exception:
        raw = {}
    pm = str(raw.get('provider_mode') or 'gmail').strip().lower()
    if pm not in ('gmail', 'smtp'):
        pm = 'gmail'
    return {
        'provider_mode': pm,
        'smtp_host': str(raw.get('smtp_host') or ('smtp.gmail.com' if pm == 'gmail' else '')).strip(),
        'smtp_port': int(raw.get('smtp_port') or 587),
        'smtp_user': str(raw.get('smtp_user') or '').strip(),
        'smtp_pass': str(raw.get('smtp_pass') or '').replace(' ', '').strip(),
        'pop3_host': str(raw.get('pop3_host') or 'pop.gmail.com').strip(),
        'pop3_port': int(raw.get('pop3_port') or 995),
        'sender_email': str(raw.get('sender_email') or '').strip(),
        'reply_to_email': str(raw.get('reply_to_email') or '').strip(),
        'sender_name': str(raw.get('sender_name') or 'AdmissionQuest').strip(),
    }


def save_smtp_settings(data: Dict[str, Any]) -> Dict[str, Any]:
    from sections.models import HomepageSection
    cur = get_smtp_settings()
    if 'provider_mode' in data:
        pm = str(data['provider_mode'] or 'gmail').strip().lower()
        if pm in ('gmail', 'smtp'):
            cur['provider_mode'] = pm
            if pm == 'gmail' and not data.get('smtp_host'):
                cur['smtp_host'] = 'smtp.gmail.com'
                cur['smtp_port'] = 587
                cur['pop3_host'] = 'pop.gmail.com'
                cur['pop3_port'] = 995
    for k in ('smtp_host', 'smtp_user', 'pop3_host', 'sender_email', 'reply_to_email', 'sender_name'):
        if k in data:
            cur[k] = str(data[k] or '').strip()
    if 'smtp_port' in data:
        try:
            cur['smtp_port'] = int(data['smtp_port'] or 587)
        except (TypeError, ValueError):
            pass
    if 'pop3_port' in data:
        try:
            cur['pop3_port'] = int(data['pop3_port'] or 995)
        except (TypeError, ValueError):
            pass
    if data.get('smtp_pass') and str(data['smtp_pass']).strip() != '********':
        cur['smtp_pass'] = str(data['smtp_pass']).replace(' ', '').strip()
    HomepageSection.objects.update_or_create(
        section_key='smtp_settings_v1',
        defaults={'content': cur},
    )
    return cur


def _provider_config() -> Dict[str, Any]:
    db_smtp = get_smtp_settings()
    smtp_host = db_smtp['smtp_host'] or (os.environ.get('SMTP_HOST') or os.environ.get('EMAIL_HOST') or '').strip()
    if not smtp_host and db_smtp['provider_mode'] == 'gmail' and db_smtp['smtp_user']:
        smtp_host = 'smtp.gmail.com'
    smtp_port = db_smtp['smtp_port'] or int(os.environ.get('SMTP_PORT') or os.environ.get('EMAIL_PORT') or '587')
    smtp_user = db_smtp['smtp_user'] or (os.environ.get('SMTP_USER') or os.environ.get('EMAIL_HOST_USER') or '').strip()
    smtp_pass = (
        db_smtp['smtp_pass']
        or os.environ.get('SMTP_PASS')
        or os.environ.get('SMTP_PASSWORD')
        or os.environ.get('EMAIL_HOST_PASSWORD')
        or ''
    ).replace(' ', '').strip()

    sender_email = (
        db_smtp['sender_email']
        or os.environ.get('MAIL_FROM')
        or os.environ.get('MAIL_FROM_EMAIL')
        or os.environ.get('DEFAULT_FROM_EMAIL')
        or smtp_user
        or 'info@admissionquest.com'
    ).strip()
    sender_name = (db_smtp['sender_name'] or os.environ.get('MAIL_FROM_NAME') or 'AdmissionQuest').strip()
    if '<' in sender_email and '>' in sender_email:
        sender_name = sender_email.split('<')[0].strip() or sender_name
        sender_email = sender_email.split('<')[1].split('>')[0].strip()
    reply_to = (db_smtp['reply_to_email'] or os.environ.get('MAIL_REPLY_TO') or sender_email).strip()
    return {
        'provider_mode': db_smtp['provider_mode'],
        'smtp_host': smtp_host,
        'smtp_port': smtp_port,
        'smtp_user': smtp_user,
        'smtp_pass': smtp_pass,
        'pop3_host': db_smtp['pop3_host'],
        'pop3_port': db_smtp['pop3_port'],
        'sender_email': sender_email,
        'reply_to_email': db_smtp['reply_to_email'] or sender_email,
        'sender_name': sender_name,
        'reply_to': reply_to,
    }


def get_email_provider_status() -> Dict[str, Any]:
    """Return safe, non-secret diagnostics of Free Gmail / SMTP / POP3 configuration."""
    cfg = _provider_config()
    has_smtp = bool(cfg['smtp_host'] and cfg['smtp_user'] and cfg['smtp_pass'])
    is_gmail = has_smtp and 'gmail' in (cfg['smtp_host'] or '').lower()
    active = 'gmail' if is_gmail else ('smtp' if has_smtp else 'none')
    configured = has_smtp
    hint = (
        f'Active provider: FREE {active.upper()} SMTP ({cfg["smtp_host"]}:{cfg["smtp_port"]}) + POP3 ({cfg["pop3_host"]}:{cfg["pop3_port"]}) — Sender: {cfg["sender_name"]} <{cfg["sender_email"]}>'
        if has_smtp
        else 'Configure your Free Gmail App Password (smtp.gmail.com:587 + pop.gmail.com:995) or Free SMTP/POP3 server below.'
    )
    return {
        'configured': configured,
        'active_provider': active,
        'provider_mode': cfg['provider_mode'],
        'sender_email': cfg['sender_email'],
        'reply_to_email': cfg['reply_to_email'],
        'sender_name': cfg['sender_name'],
        'smtp_host': cfg['smtp_host'],
        'smtp_port': cfg['smtp_port'],
        'smtp_user': cfg['smtp_user'],
        'has_smtp_password': bool(cfg['smtp_pass']),
        'pop3_host': cfg['pop3_host'],
        'pop3_port': cfg['pop3_port'],
        'providers': {
            'smtp': has_smtp,
            'gmail': is_gmail,
            'pop3': bool(cfg['pop3_host'] and cfg['smtp_user'] and cfg['smtp_pass']),
        },
        'hint': hint,
    }


def send_email(
    to_email: str,
    subject: str,
    html_content: str,
    to_name: str = '',
    plain_text: str = '',
    reply_to: str = '',
) -> Dict[str, Any]:
    """
    Send email strictly via Free Gmail / Free SMTP (trying configured port, then fallback 587 <-> 465).
    Returns detailed {sent, mode, provider, status, error}. Never fakes success if unconfigured.
    """
    recipient = (to_email or '').strip()
    if not _is_valid_email(recipient):
        return {
            'sent': False,
            'mode': 'invalid_recipient',
            'provider': 'none',
            'error': f'Invalid recipient email address: "{recipient}"',
        }

    cfg = _provider_config()
    text_body = (plain_text or '').strip() or _strip_html(html_content)
    rep = (reply_to or cfg['reply_to'] or '').strip()
    errors = []

    if cfg['smtp_host'] and cfg['smtp_user'] and cfg['smtp_pass']:
        primary_port = int(cfg['smtp_port'])
        ports_to_try = [primary_port]
        if primary_port == 587:
            ports_to_try.append(465)
        elif primary_port == 465:
            ports_to_try.append(587)
        from django.core.mail import EmailMultiAlternatives, get_connection
        is_gmail = 'gmail' in (cfg['smtp_host'] or '').lower()
        provider_label = 'gmail' if is_gmail else 'smtp'
        for port in ports_to_try:
            try:
                conn = get_connection(
                    'django.core.mail.backends.smtp.EmailBackend',
                    host=cfg['smtp_host'],
                    port=port,
                    username=cfg['smtp_user'],
                    password=cfg['smtp_pass'],
                    use_ssl=(port == 465),
                    use_tls=(port != 465),
                    timeout=15,
                )
                from_header = f"{cfg['sender_name']} <{cfg['sender_email']}>"
                msg = EmailMultiAlternatives(
                    subject=subject,
                    body=text_body,
                    from_email=from_header,
                    to=[recipient],
                    reply_to=[rep] if rep and _is_valid_email(rep) else None,
                    connection=conn,
                )
                msg.attach_alternative(html_content, 'text/html')
                msg.send(fail_silently=False)
                return {'sent': True, 'mode': 'smtp', 'provider': provider_label, 'status': 250, 'error': ''}
            except Exception as exc:
                err_msg = f'SMTP error ({cfg["smtp_host"]}:{port}): {exc}'
                print(f'[EMAIL_SMTP_ERROR] To={recipient} | {err_msg}')
                errors.append(err_msg)

    if errors:
        return {'sent': False, 'mode': 'failed', 'provider': 'smtp', 'error': ' | '.join(errors)}

    err_msg = 'No Free SMTP / Gmail credentials configured (set smtp.gmail.com, username & 16-char App Password).'
    print(f'[EMAIL_NOT_CONFIGURED] To={recipient} | Subject={subject}')
    return {'sent': False, 'mode': 'not_configured', 'provider': 'none', 'error': err_msg}


def send_brevo_email(to_email: str, subject: str, html_content: str, to_name: str = '') -> Dict[str, Any]:
    """Legacy symbol kept only so existing internal callers route seamlessly through Free Gmail / SMTP."""
    return send_email(to_email=to_email, subject=subject, html_content=html_content, to_name=to_name)
