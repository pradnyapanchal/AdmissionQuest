import json
import os
import urllib.request


def send_brevo_email(to_email: str, subject: str, html_content: str, to_name: str = '') -> dict:
    """
    Send a transactional email via Brevo (https://api.brevo.com/v3/smtp/email).
    Falls back cleanly in local development if BREVO_API_KEY is not configured.
    """
    api_key = (os.environ.get('BREVO_API_KEY') or '').strip()
    sender_email = (os.environ.get('BREVO_SENDER_EMAIL') or 'no-reply@admissionquest.in').strip()
    sender_name = (os.environ.get('BREVO_SENDER_NAME') or 'AdmissionQuest').strip()

    if not api_key:
        print(f"[BREVO_DEV_FALLBACK] To={to_email} | Subject={subject}")
        return {'sent': False, 'mode': 'dev_fallback'}

    payload = {
        'sender': {'name': sender_name, 'email': sender_email},
        'to': [{'email': to_email, 'name': to_name or to_email}],
        'subject': subject,
        'htmlContent': html_content,
    }
    req = urllib.request.Request(
        'https://api.brevo.com/v3/smtp/email',
        data=json.dumps(payload).encode('utf-8'),
        headers={
            'accept': 'application/json',
            'api-key': api_key,
            'content-type': 'application/json',
        },
        method='POST',
    )
    try:
        with urllib.request.urlopen(req, timeout=8) as resp:
            return {'sent': True, 'mode': 'brevo', 'status': resp.status}
    except Exception as exc:
        print(f"[BREVO_ERROR] {exc}")
        return {'sent': False, 'mode': 'error', 'error': str(exc)}
