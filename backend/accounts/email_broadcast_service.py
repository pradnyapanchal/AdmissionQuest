import html as html_lib
import os
import re
import secrets
import threading
import time
import urllib.parse
from datetime import timedelta
from typing import Any, Dict, List, Optional

from django.contrib.auth import get_user_model
from django.db import close_old_connections, transaction
from django.db.models import Q
from django.utils import timezone

from .email_service import _is_valid_email, _strip_html, send_email
from .models import (
    EmailBroadcastCampaign,
    EmailBroadcastRecipient,
    EmailBroadcastSettings,
    EmailSendLog,
    EmailUnsubscribe,
    UserProfile,
)

User = get_user_model()

_WORKER_LOCK = threading.Lock()
_WORKER_STARTED = False


def get_broadcast_settings() -> EmailBroadcastSettings:
    obj = EmailBroadcastSettings.objects.order_by('id').first()
    if obj:
        return obj
    return EmailBroadcastSettings.objects.create(
        batch_size=20,
        batch_delay_minutes=5,
        daily_limit=300,
        max_retries=3,
    )


def get_daily_sent_count() -> int:
    since = timezone.now() - timedelta(hours=24)
    return EmailBroadcastRecipient.objects.filter(status='sent', sent_at__gte=since).count()


def filter_owner_recipients(filters: Optional[Dict[str, Any]] = None) -> Dict[str, Any]:
    """Build deduplicated list of institution owner recipients matching optional filters."""
    f = filters or {}
    city_f = str(f.get('city') or '').strip().lower()
    category_f = str(f.get('category') or '').strip().lower()
    plan_f = str(f.get('plan') or f.get('subscription_plan') or '').strip().lower()
    status_f = str(f.get('status') or '').strip().lower()

    unsub_set = set(e.lower() for e in EmailUnsubscribe.objects.values_list('email', flat=True))

    profiles = (
        UserProfile.objects.select_related('user')
        .filter(Q(role='owner') | Q(user__is_staff=False, user__is_superuser=False))
        .order_by('id')
    )

    # Map owner user_id -> primary college/school info if available
    from colleges.models import BoardingSchool, College

    colleges_by_owner: Dict[int, Dict[str, str]] = {}
    for c in College.objects.exclude(owner_id__isnull=True).values('owner_id', 'name', 'city', 'stream', 'category')[:5000]:
        oid = c['owner_id']
        if oid not in colleges_by_owner:
            colleges_by_owner[oid] = {
                'school_name': c.get('name') or '',
                'city': c.get('city') or '',
                'category': c.get('stream') or c.get('category') or 'College',
            }
    for s in BoardingSchool.objects.exclude(owner_id__isnull=True).values('owner_id', 'name', 'city', 'board')[:5000]:
        oid = s['owner_id']
        if oid not in colleges_by_owner:
            colleges_by_owner[oid] = {
                'school_name': s.get('name') or '',
                'city': s.get('city') or '',
                'category': 'Boarding School',
            }

    seen_emails = set()
    recipients: List[Dict[str, Any]] = []
    unsubscribed_excluded = 0
    invalid_excluded = 0

    for prof in profiles:
        if prof.role != 'owner':
            continue
        user = prof.user
        email = (user.email or '').strip().lower()
        if not _is_valid_email(email):
            invalid_excluded += 1
            continue
        if email in seen_emails:
            continue
        if email in unsub_set:
            unsubscribed_excluded += 1
            continue

        inst_meta = colleges_by_owner.get(user.id, {})
        owner_name = (user.get_full_name() or prof.organization_name or email.split('@')[0]).strip()
        school_name = (inst_meta.get('school_name') or prof.organization_name or 'Your Institution').strip()
        city = (inst_meta.get('city') or getattr(prof, 'city', '') or '').strip()
        category = (inst_meta.get('category') or 'Institution').strip()
        plan_name = (getattr(prof, 'subscription_plan', '') or ('Paid' if getattr(prof, 'is_paid_plan', False) else 'Free')).strip()
        acc_status = 'approved' if prof.is_approved else 'pending'

        if city_f and city_f not in city.lower():
            continue
        if category_f and category_f not in category.lower():
            continue
        if plan_f and plan_f != 'all' and plan_f not in plan_name.lower():
            continue
        if status_f and status_f != 'all' and status_f != acc_status:
            continue

        seen_emails.add(email)
        recipients.append({
            'owner_id': user.id,
            'email': email,
            'owner_name': owner_name,
            'school_name': school_name,
            'city': city,
            'category': category,
            'plan_name': plan_name,
            'account_status': acc_status,
        })

    return {
        'recipients': recipients,
        'count': len(recipients),
        'unsubscribed_excluded': unsubscribed_excluded,
        'invalid_excluded': invalid_excluded,
    }


def render_broadcast_email(
    campaign: EmailBroadcastCampaign,
    recipient: Optional[EmailBroadcastRecipient],
    backend_base_url: str = '',
) -> Dict[str, str]:
    owner_name = html_lib.escape((recipient.owner_name if recipient else '') or 'Partner')
    school_name = html_lib.escape((recipient.school_name if recipient else '') or 'Your Institution')
    city = html_lib.escape((recipient.city if recipient else '') or '')
    plan_name = html_lib.escape((recipient.plan_name if recipient else '') or 'Standard')

    replacements = {
        'owner_name': owner_name,
        'school_name': school_name,
        'college_name': school_name,
        'city': city,
        'plan_name': plan_name,
    }

    def _sub(txt: str) -> str:
        out = txt or ''
        for k, v in replacements.items():
            out = out.replace('{{' + k + '}}', v)
        return out

    subject = _strip_html(_sub(campaign.subject))
    body_html = _sub(campaign.body_html)

    base = (backend_base_url or os.environ.get('BACKEND_PUBLIC_URL') or 'https://admissionquest-production.up.railway.app').rstrip('/')
    token = recipient.tracking_token if recipient else 'preview-token'
    unsub_url = f'{base}/api/auth/broadcasts/unsubscribe/{token}/'
    open_pixel = f'<img src="{base}/api/auth/broadcasts/track/open/{token}.gif" width="1" height="1" alt="" style="display:none;" />'

    if recipient and recipient.tracking_token:
        def _wrap_link(match):
            href = match.group(1)
            if '/unsubscribe/' in href or href.startswith('mailto:') or href.startswith('#'):
                return match.group(0)
            tracked = f'{base}/api/auth/broadcasts/track/click/{token}/?url={urllib.parse.quote(href, safe="")}'
            return f'href="{tracked}"'
        body_html = re.sub(r'href=["\'](https?://[^"\']+)["\']', _wrap_link, body_html)

    banner_block = ''
    if campaign.banner_url:
        banner_block = (
            f'<div style="margin-bottom:18px;border-radius:12px;overflow:hidden;">'
            f'<img src="{html_lib.escape(campaign.banner_url)}" alt="Banner" style="width:100%;max-height:240px;object-fit:cover;display:block;" />'
            f'</div>'
        )

    attachment_block = ''
    if campaign.attachment_url:
        attachment_block = (
            f'<p style="margin:16px 0;padding:10px 14px;background:#eff6ff;border:1px solid #bfdbfe;border-radius:8px;font-size:13px;">'
            f'Attachment: <a href="{html_lib.escape(campaign.attachment_url)}" style="color:#1d4ed8;font-weight:700;">Download Resource ↗</a>'
            f'</p>'
        )

    wrapped_html = (
        '<!doctype html><html><body style="margin:0;padding:24px;background:#f4f8ff;font-family:\'Plus Jakarta Sans\',Segoe UI,Arial,sans-serif;color:#0e2140;">'
        '<div style="max-width:640px;margin:0 auto;background:#ffffff;border:1px solid rgba(30,70,140,0.16);border-radius:14px;overflow:hidden;box-shadow:0 8px 24px rgba(14,33,64,0.06);">'
        '<div style="background:linear-gradient(125deg,#0b1e4d 0%,#162b54 100%);padding:18px 24px;color:#ffffff;">'
        '<span style="font-size:16px;font-weight:700;">Admission<span style="color:#7db4ff;">Quest</span></span>'
        '<span style="float:right;font-size:11px;color:#bfdbfe;padding-top:3px;">Partner Communications</span>'
        '</div>'
        f'<div style="padding:24px;font-size:14px;line-height:1.65;">{banner_block}{body_html}{attachment_block}</div>'
        '<div style="padding:16px 24px;background:#f8fbff;border-top:1px solid #e2e8f0;font-size:11px;color:#64748b;text-align:center;">'
        'You are receiving this email as a registered institution partner on AdmissionQuest. '
        f'<a href="{unsub_url}" style="color:#1d4ed8;text-decoration:underline;">Unsubscribe from future broadcasts</a>'
        f'{open_pixel}'
        '</div></div></body></html>'
    )
    return {
        'subject': subject,
        'html': wrapped_html,
        'text': _strip_html(body_html) + f'\n\nUnsubscribe: {unsub_url}',
    }


def enqueue_campaign_recipients(campaign: EmailBroadcastCampaign, recipient_rows: List[Dict[str, Any]]) -> int:
    created = 0
    for row in recipient_rows:
        email = (row.get('email') or '').strip().lower()
        if not _is_valid_email(email):
            continue
        _, was_created = EmailBroadcastRecipient.objects.get_or_create(
            campaign=campaign,
            email=email,
            defaults={
                'owner_id': row.get('owner_id'),
                'owner_name': (row.get('owner_name') or '')[:160],
                'school_name': (row.get('school_name') or '')[:255],
                'city': (row.get('city') or '')[:120],
                'category': (row.get('category') or '')[:80],
                'plan_name': (row.get('plan_name') or '')[:80],
                'status': 'pending',
                'tracking_token': secrets.token_urlsafe(24),
            },
        )
        if was_created:
            created += 1
    campaign.total_recipients = campaign.recipients.count()
    campaign.save(update_fields=['total_recipients', 'updated_at'])
    return created


def process_due_broadcast_batches() -> int:
    """Process one rate-limited batch per due campaign. Safe against restarts and duplicate sends."""
    now = timezone.now()
    cfg = get_broadcast_settings()
    processed_total = 0

    due_ids = list(
        EmailBroadcastCampaign.objects.filter(
            status__in=['scheduled', 'running'],
        )
        .filter(Q(scheduled_at__isnull=True) | Q(scheduled_at__lte=now))
        .filter(Q(next_run_at__isnull=True) | Q(next_run_at__lte=now))
        .values_list('id', flat=True)
    )

    for cid in due_ids:
        with transaction.atomic():
            campaign = EmailBroadcastCampaign.objects.select_for_update().filter(id=cid).first()
            if not campaign or campaign.status not in ('scheduled', 'running'):
                continue
            if campaign.scheduled_at and campaign.scheduled_at > now:
                continue
            if campaign.next_run_at and campaign.next_run_at > now:
                continue

            if campaign.status == 'scheduled':
                campaign.status = 'running'
                if not campaign.started_at:
                    campaign.started_at = now
                campaign.save(update_fields=['status', 'started_at', 'updated_at'])

            batch_limit = max(1, int(campaign.batch_size or cfg.batch_size or 20))
            delay_mins = max(1, int(campaign.batch_delay_minutes or cfg.batch_delay_minutes or 5))

            pending_rows = list(
                EmailBroadcastRecipient.objects.filter(
                    campaign=campaign,
                    status='pending',
                )
                .filter(Q(next_retry_at__isnull=True) | Q(next_retry_at__lte=now))
                .order_by('id')[:batch_limit]
            )

            if not pending_rows:
                # Check if any delayed retries remain
                waiting_retry = EmailBroadcastRecipient.objects.filter(campaign=campaign, status='pending').exists()
                if waiting_retry:
                    campaign.next_run_at = now + timedelta(minutes=1)
                    campaign.save(update_fields=['next_run_at', 'updated_at'])
                else:
                    campaign.status = 'completed'
                    campaign.completed_at = now
                    campaign.next_run_at = None
                    campaign.save(update_fields=['status', 'completed_at', 'next_run_at', 'updated_at'])
                continue

            unsub_set = set(e.lower() for e in EmailUnsubscribe.objects.values_list('email', flat=True))

            for rec in pending_rows:
                if rec.email.lower() in unsub_set:
                    rec.status = 'unsubscribed'
                    rec.last_error = 'Recipient opted out'
                    rec.save(update_fields=['status', 'last_error'])
                    campaign.skipped_count += 1
                    continue
                if not _is_valid_email(rec.email):
                    rec.status = 'skipped'
                    rec.last_error = 'Invalid email format'
                    rec.save(update_fields=['status', 'last_error'])
                    campaign.skipped_count += 1
                    continue

                rendered = render_broadcast_email(campaign, rec)
                res = send_email(
                    to_email=rec.email,
                    subject=rendered['subject'],
                    html_content=rendered['html'],
                    to_name=rec.owner_name or rec.email,
                    plain_text=rendered['text'],
                )
                rec.attempts += 1
                if res.get('sent'):
                    rec.status = 'sent'
                    rec.sent_at = timezone.now()
                    rec.last_error = ''
                    rec.save(update_fields=['status', 'sent_at', 'attempts', 'last_error'])
                    campaign.sent_count += 1
                    EmailSendLog.objects.create(
                        template_key=f'broadcast:{campaign.id}',
                        template_name=campaign.title[:120],
                        to_email=rec.email,
                        subject=rendered['subject'][:255],
                        status='sent',
                        provider_mode=res.get('provider') or 'smtp',
                        is_test=False,
                    )
                    processed_total += 1
                else:
                    err = str(res.get('error') or 'Delivery failed')[:500]
                    rec.last_error = err
                    if 'bounce' in err.lower() or '550 ' in err:
                        rec.status = 'bounced'
                        campaign.bounce_count += 1
                    elif rec.attempts >= max(1, int(cfg.max_retries or 3)):
                        rec.status = 'failed'
                        campaign.failed_count += 1
                    else:
                        backoff_mins = 2 ** min(rec.attempts, 4)
                        rec.next_retry_at = timezone.now() + timedelta(minutes=backoff_mins)
                    rec.save(update_fields=['status', 'attempts', 'last_error', 'next_retry_at'])
                    EmailSendLog.objects.create(
                        template_key=f'broadcast:{campaign.id}',
                        template_name=campaign.title[:120],
                        to_email=rec.email,
                        subject=rendered['subject'][:255],
                        status='failed',
                        provider_mode=res.get('provider') or 'none',
                        error=err,
                        is_test=False,
                    )

            still_pending = EmailBroadcastRecipient.objects.filter(campaign=campaign, status='pending').exists()
            if still_pending:
                campaign.next_run_at = timezone.now() + timedelta(minutes=delay_mins)
            else:
                campaign.status = 'completed'
                campaign.completed_at = timezone.now()
                campaign.next_run_at = None
            campaign.save(
                update_fields=[
                    'status',
                    'sent_count',
                    'failed_count',
                    'skipped_count',
                    'bounce_count',
                    'next_run_at',
                    'completed_at',
                    'updated_at',
                ]
            )

    return processed_total


def _worker_loop():
    while True:
        try:
            close_old_connections()
            process_due_broadcast_batches()
        except Exception:
            pass
        time.sleep(20)


def start_broadcast_worker_once():
    """Start daemon worker thread once in web/worker process unless disabled via env."""
    global _WORKER_STARTED
    if os.environ.get('DISABLE_BROADCAST_WORKER', '').lower() in ('1', 'true', 'yes'):
        return
    with _WORKER_LOCK:
        if _WORKER_STARTED:
            return
        _WORKER_STARTED = True
        t = threading.Thread(target=_worker_loop, name='aq-email-broadcast-worker', daemon=True)
        t.start()
