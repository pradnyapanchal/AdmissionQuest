import html as html_lib
import json
import os
import re
import urllib.error
import urllib.request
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
    return {
        'provider_mode': str(raw.get('provider_mode') or 'gmail').strip().lower(),
        'smtp_host': str(raw.get('smtp_host') or '').strip(),
        'smtp_port': int(raw.get('smtp_port') or 587),
        'smtp_user': str(raw.get('smtp_user') or '').strip(),
        'smtp_pass': str(raw.get('smtp_pass') or '').replace(' ', '').strip(),
        'brevo_api_key': str(raw.get('brevo_api_key') or '').strip(),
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
        if pm in ('gmail', 'smtp', 'brevo'):
            cur['provider_mode'] = pm
            if pm == 'gmail' and not data.get('smtp_host'):
                cur['smtp_host'] = 'smtp.gmail.com'
                cur['smtp_port'] = 587
                cur['pop3_host'] = 'pop.gmail.com'
                cur['pop3_port'] = 995
            elif pm == 'brevo' and not data.get('smtp_host'):
                cur['smtp_host'] = 'smtp-relay.brevo.com'
                cur['smtp_port'] = 587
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
    if 'brevo_api_key' in data and str(data['brevo_api_key']).strip() != '********':
        cur['brevo_api_key'] = str(data['brevo_api_key']).strip()
    HomepageSection.objects.update_or_create(
        section_key='smtp_settings_v1',
        defaults={'content': cur},
    )
    return cur


def _provider_config() -> Dict[str, Any]:
    db_smtp = get_smtp_settings()
    brevo_key = (
        db_smtp['brevo_api_key']
        or os.environ.get('BREVO_API_KEY')
        or os.environ.get('BRAVO_API_KEY')
        or os.environ.get('BRAVO_KEY')
        or ''
    ).strip()
    resend_key = (os.environ.get('RESEND_API_KEY') or '').strip()
    smtp_host = db_smtp['smtp_host'] or (os.environ.get('SMTP_HOST') or os.environ.get('EMAIL_HOST') or '').strip()
    if not smtp_host and db_smtp['provider_mode'] == 'gmail' and db_smtp['smtp_user']:
        smtp_host = 'smtp.gmail.com'
    smtp_port = db_smtp['smtp_port'] or int(os.environ.get('SMTP_PORT') or os.environ.get('EMAIL_PORT') or '587')
    smtp_user = db_smtp['smtp_user'] or (os.environ.get('SMTP_USER') or os.environ.get('EMAIL_HOST_USER') or '').strip()
    smtp_pass_raw = (
        db_smtp['smtp_pass']
        or os.environ.get('SMTP_PASS')
        or os.environ.get('SMTP_PASSWORD')
        or os.environ.get('EMAIL_HOST_PASSWORD')
        or ''
    ).strip()
    if not brevo_key and smtp_pass_raw.startswith('xkeysib-'):
        brevo_key = smtp_pass_raw
    smtp_pass = smtp_pass_raw.replace(' ', '').strip()

    sender_email = (
        db_smtp['sender_email']
        or smtp_user
        or os.environ.get('MAIL_FROM')
        or os.environ.get('MAIL_FROM_EMAIL')
        or os.environ.get('DEFAULT_FROM_EMAIL')
        or os.environ.get('BREVO_SENDER_EMAIL')
        or 'info@admissionquest.com'
    ).strip()
    sender_name = (db_smtp['sender_name'] or os.environ.get('MAIL_FROM_NAME') or os.environ.get('BREVO_SENDER_NAME') or 'AdmissionQuest').strip()
    if '<' in sender_email and '>' in sender_email:
        sender_name = sender_email.split('<')[0].strip() or sender_name
        sender_email = sender_email.split('<')[1].split('>')[0].strip()
    reply_to = (db_smtp['reply_to_email'] or os.environ.get('MAIL_REPLY_TO') or sender_email).strip()
    return {
        'provider_mode': db_smtp['provider_mode'],
        'brevo_key': brevo_key,
        'resend_key': resend_key,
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
    """Return safe, non-secret diagnostics of active email provider configuration."""
    cfg = _provider_config()
    has_brevo = bool(cfg['brevo_key'])
    has_resend = bool(cfg['resend_key'])
    has_smtp = bool(cfg['smtp_host'] and cfg['smtp_user'] and cfg['smtp_pass'])
    if cfg['provider_mode'] == 'brevo' and has_brevo:
        active = 'brevo'
    elif has_smtp:
        active = 'smtp'
    elif has_brevo:
        active = 'brevo'
    elif has_resend:
        active = 'resend'
    else:
        active = 'none'
    configured = active != 'none'
    hint = (
        f'Active provider: BREVO FREE API / DOMAIN AUTH — Sender: {cfg["sender_name"]} <{cfg["sender_email"]}>'
        if active == 'brevo'
        else (
            f'Active provider: {cfg["provider_mode"].upper()} / SMTP ({cfg["smtp_host"]}:{cfg["smtp_port"]}) — Sender: {cfg["sender_name"]} <{cfg["sender_email"]}>'
            if has_smtp
            else (
                f'Active provider: {active.upper()} (Sender: {cfg["sender_name"]} <{cfg["sender_email"]}>)'
                if configured
                else 'Configure Brevo Free (300/day ₹0) or Free Gmail App Password SMTP below.'
            )
        )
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
        'has_brevo_key': has_brevo,
        'pop3_host': cfg['pop3_host'],
        'pop3_port': cfg['pop3_port'],
        'providers': {
            'smtp': has_smtp,
            'gmail': has_smtp and 'gmail' in (cfg['smtp_host'] or '').lower(),
            'resend': has_resend,
            'brevo': has_brevo,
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
    Send a transactional email through all configured providers with automatic fallback:
    1) Brevo API (BREVO_API_KEY)
    2) Resend API (RESEND_API_KEY)
    3) SMTP (SMTP_HOST/SMTP_USER/SMTP_PASS or EMAIL_HOST/EMAIL_HOST_USER/EMAIL_HOST_PASSWORD, trying configured port then 465/587)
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
    attempted_provider = 'none'

    # Helper for Brevo Free Tier HTTP API (300/day, passes custom domain SPF/DKIM without loading Gmail)
    def _try_brevo() -> Dict[str, Any] | None:
        nonlocal attempted_provider
        if not cfg['brevo_key']:
            return None
        attempted_provider = 'brevo'
        payload: Dict[str, Any] = {
            'sender': {'name': cfg['sender_name'], 'email': cfg['sender_email']},
            'to': [{'email': recipient, 'name': (to_name or recipient.split('@')[0])[:100]}],
            'subject': subject,
            'htmlContent': html_content,
            'textContent': text_body,
        }
        if rep and _is_valid_email(rep):
            payload['replyTo'] = {'email': rep}
        req = urllib.request.Request(
            'https://api.brevo.com/v3/smtp/email',
            data=json.dumps(payload).encode('utf-8'),
            headers={
                'api-key': cfg['brevo_key'],
                'Content-Type': 'application/json',
                'Accept': 'application/json',
            },
            method='POST',
        )
        try:
            with urllib.request.urlopen(req, timeout=15) as resp:
                return {'sent': True, 'mode': 'brevo', 'provider': 'brevo', 'status': resp.status, 'error': ''}
        except urllib.error.HTTPError as exc:
            detail = ''
            try:
                body = exc.read().decode('utf-8', errors='replace')
                parsed = json.loads(body)
                detail = parsed.get('message') or body[:300]
            except Exception:
                detail = str(exc)
            errors.append(f'Brevo HTTP {exc.code}: {detail}')
        except Exception as exc:
            errors.append(f'Brevo error: {exc}')
        return None

    if cfg['provider_mode'] == 'brevo':
        b_res = _try_brevo()
        if b_res:
            return b_res

    # 1. Free SMTP / Gmail via Django EmailMultiAlternatives (try configured port, then fallback 587 <-> 465)
    if cfg['smtp_host'] and cfg['smtp_user'] and cfg['smtp_pass']:
        attempted_provider = 'smtp'
        primary_port = int(cfg['smtp_port'])
        ports_to_try = [primary_port]
        if primary_port == 587:
            ports_to_try.append(465)
        elif primary_port == 465:
            ports_to_try.append(587)
        from django.core.mail import EmailMultiAlternatives, get_connection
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
                return {'sent': True, 'mode': 'smtp', 'provider': 'smtp', 'status': 250, 'error': ''}
            except Exception as exc:
                err_msg = f'SMTP error ({cfg["smtp_host"]}:{port}): {exc}'
                print(f'[EMAIL_SMTP_ERROR] To={recipient} | {err_msg}')
                errors.append(err_msg)

    if cfg['provider_mode'] != 'brevo':
        b_res = _try_brevo()
        if b_res:
            return b_res

    # 2. Resend API (optional fallback)
    if cfg['resend_key']:
        attempted_provider = 'resend'
        from_header = f"{cfg['sender_name']} <{cfg['sender_email']}>"
        payload = {
            'from': from_header,
            'to': [recipient],
            'subject': subject,
            'html': html_content,
            'text': text_body,
        }
        if rep and _is_valid_email(rep):
            payload['reply_to'] = rep
        req = urllib.request.Request(
            'https://api.resend.com/emails',
            data=json.dumps(payload).encode('utf-8'),
            headers={
                'Authorization': f"Bearer {cfg['resend_key']}",
                'Content-Type': 'application/json',
                'Accept': 'application/json',
            },
            method='POST',
        )
        try:
            with urllib.request.urlopen(req, timeout=15) as resp:
                return {'sent': True, 'mode': 'resend', 'provider': 'resend', 'status': resp.status, 'error': ''}
        except urllib.error.HTTPError as exc:
            detail = ''
            try:
                body = exc.read().decode('utf-8', errors='replace')
                parsed = json.loads(body)
                detail = parsed.get('message') or body[:300]
            except Exception:
                detail = str(exc)
            err_msg = f'Resend HTTP {exc.code}: {detail}'
            print(f'[EMAIL_RESEND_ERROR] To={recipient} | {err_msg}')
            errors.append(err_msg)
        except Exception as exc:
            err_msg = f'Resend error: {exc}'
            print(f'[EMAIL_RESEND_ERROR] To={recipient} | {err_msg}')
            errors.append(err_msg)

    if errors:
        return {'sent': False, 'mode': 'failed', 'provider': attempted_provider, 'error': ' | '.join(errors)}

    # No provider configured
    err_msg = 'No email provider configured (set BREVO_API_KEY, RESEND_API_KEY, or SMTP_HOST/SMTP_USER/SMTP_PASS).'
    print(f'[EMAIL_NOT_CONFIGURED] To={recipient} | Subject={subject}')
    return {'sent': False, 'mode': 'not_configured', 'provider': 'none', 'error': err_msg}


def send_brevo_email(to_email: str, subject: str, html_content: str, to_name: str = '') -> Dict[str, Any]:
    """Backwards-compatible wrapper that delegates to the multi-provider send_email dispatcher."""
    return send_email(to_email=to_email, subject=subject, html_content=html_content, to_name=to_name)
