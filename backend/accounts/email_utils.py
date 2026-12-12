"""Backwards-compatible shim exporting email delivery helpers."""
from .email_service import get_email_provider_status, send_brevo_email, send_email

__all__ = ['send_brevo_email', 'send_email', 'get_email_provider_status']
