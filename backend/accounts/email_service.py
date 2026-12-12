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


def _provider_config() -> Dict[str, Any]:
    brevo_key = (os.environ.get('BREVO_API_KEY') or '').strip()
    resend_key = (os.environ.get('RESEND_API_KEY') or '').strip()
    smtp_host = (os.environ.get('SMTP_HOST') or os.environ.get('EMAIL_HOST') or '').strip()
    smtp_port = int(os.environ.get('SMTP_PORT') or os.environ.get('EMAIL_PORT') or '587')
    smtp_user = (os.environ.get('SMTP_USER') or os.environ.get('EMAIL_HOST_USER') or '').strip()
    smtp_pass = (
        os.environ.get('SMTP_PASS')
        or os.environ.get('SMTP_PASSWORD')
        or os.environ.get('EMAIL_HOST_PASSWORD')
        or ''
    ).replace(' ', '').strip()
    sender_email = (
        os.environ.get('BREVO_SENDER_EMAIL')
        or os.environ.get('MAIL_FROM_EMAIL')
        or os.environ.get('DEFAULT_FROM_EMAIL')
        or smtp_user
        or 'no-reply@admissionquest.in'
    ).strip()
    sender_name = (os.environ.get('BREVO_SENDER_NAME') or os.environ.get('MAIL_FROM_NAME') or 'AdmissionQuest').strip()
    if '<' in sender_email and '>' in sender_email:
        sender_name = sender_email.split('<')[0].strip() or sender_name
        sender_email = sender_email.split('<')[1].split('>')[0].strip()
    reply_to = (os.environ.get('MAIL_REPLY_TO') or sender_email).strip()
    return {
        'brevo_key': brevo_key,
        'resend_key': resend_key,
        'smtp_host': smtp_host,
        'smtp_port': smtp_port,
        'smtp_user': smtp_user,
        'smtp_pass': smtp_pass,
        'sender_email': sender_email,
        'sender_name': sender_name,
        'reply_to': reply_to,
    }


def get_email_provider_status() -> Dict[str, Any]:
    """Return safe, non-secret diagnostics of active email provider configuration."""
    cfg = _provider_config()
    has_brevo = bool(cfg['brevo_key'])
    has_resend = bool(cfg['resend_key'])
    has_smtp = bool(cfg['smtp_host'] and cfg['smtp_user'] and cfg['smtp_pass'])
    active = 'brevo' if has_brevo else ('resend' if has_resend else ('smtp' if has_smtp else 'none'))
    configured = active != 'none'
    hint = (
        f'Active provider: {active.upper()} (Sender: {cfg["sender_name"]} <{cfg["sender_email"]}>)'
        if configured
        else 'No email provider configured. Set BREVO_API_KEY, RESEND_API_KEY, or SMTP_HOST/SMTP_USER/SMTP_PASS in server environment variables.'
    )
    return {
        'configured': configured,
        'active_provider': active,
        'sender_email': cfg['sender_email'],
        'sender_name': cfg['sender_name'],
        'smtp_host': cfg['smtp_host'] if has_smtp else '',
        'providers': {
            'brevo': has_brevo,
            'resend': has_resend,
            'smtp': has_smtp,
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
    Send a transactional email through the configured provider in priority order:
    1) Brevo API (BREVO_API_KEY)
    2) Resend API (RESEND_API_KEY)
    3) SMTP (SMTP_HOST/SMTP_USER/SMTP_PASS or EMAIL_HOST/EMAIL_HOST_USER/EMAIL_HOST_PASSWORD)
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

    # 1. Brevo API
    if cfg['brevo_key']:
        payload: Dict[str, Any] = {
            'sender': {'name': cfg['sender_name'], 'email': cfg['sender_email']},
            'to': [{'email': recipient, 'name': (to_name or recipient).strip()}],
            'subject': subject,
            'htmlContent': html_content,
            'textContent': text_body,
        }
        if rep and _is_valid_email(rep):
            payload['replyTo'] = {'email': rep, 'name': cfg['sender_name']}
        req = urllib.request.Request(
            'https://api.brevo.com/v3/smtp/email',
            data=json.dumps(payload).encode('utf-8'),
            headers={
                'accept': 'application/json',
                'api-key': cfg['brevo_key'],
                'content-type': 'application/json',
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
                detail = parsed.get('message') or parsed.get('code') or body[:300]
            except Exception:
                detail = str(exc)
            err_msg = f'Brevo HTTP {exc.code}: {detail}'
            print(f'[EMAIL_BREVO_ERROR] To={recipient} | {err_msg}')
            return {'sent': False, 'mode': 'failed', 'provider': 'brevo', 'status': exc.code, 'error': err_msg}
        except Exception as exc:
            err_msg = f'Brevo error: {exc}'
            print(f'[EMAIL_BREVO_ERROR] To={recipient} | {err_msg}')
            return {'sent': False, 'mode': 'failed', 'provider': 'brevo', 'error': err_msg}

    # 2. Resend API
    if cfg['resend_key']:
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
            return {'sent': False, 'mode': 'failed', 'provider': 'resend', 'status': exc.code, 'error': err_msg}
        except Exception as exc:
            err_msg = f'Resend error: {exc}'
            print(f'[EMAIL_RESEND_ERROR] To={recipient} | {err_msg}')
            return {'sent': False, 'mode': 'failed', 'provider': 'resend', 'error': err_msg}

    # 3. SMTP via Django EmailMultiAlternatives
    if cfg['smtp_host'] and cfg['smtp_user'] and cfg['smtp_pass']:
        try:
            from django.core.mail import EmailMultiAlternatives, get_connection
            port = int(cfg['smtp_port'])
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
            err_msg = f'SMTP error ({cfg["smtp_host"]}:{cfg["smtp_port"]}): {exc}'
            print(f'[EMAIL_SMTP_ERROR] To={recipient} | {err_msg}')
            return {'sent': False, 'mode': 'failed', 'provider': 'smtp', 'error': err_msg}

    # No provider configured
    err_msg = 'No email provider configured (set BREVO_API_KEY, RESEND_API_KEY, or SMTP_HOST/SMTP_USER/SMTP_PASS).'
    print(f'[EMAIL_NOT_CONFIGURED] To={recipient} | Subject={subject}')
    return {'sent': False, 'mode': 'not_configured', 'provider': 'none', 'error': err_msg}


def send_brevo_email(to_email: str, subject: str, html_content: str, to_name: str = '') -> Dict[str, Any]:
    """Backwards-compatible wrapper that delegates to the multi-provider send_email dispatcher."""
    return send_email(to_email=to_email, subject=subject, html_content=html_content, to_name=to_name)
