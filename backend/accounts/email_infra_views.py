from __future__ import annotations

import email
import html as html_lib
import poplib
import re
import subprocess
from datetime import timedelta
from email.header import decode_header
from typing import Any, Dict, List

from django.db import transaction
from django.utils import timezone
from rest_framework import permissions, status
from rest_framework.response import Response
from rest_framework.views import APIView

from sections.models import HomepageSection

from .email_service import (
    _provider_config,
    get_email_provider_status,
    get_mail_channels,
    public_mail_channels_list,
    save_mail_channels,
    send_email,
)
from .email_templates_service import wrap_email_layout
from .models import (
    AuditLog,
    EmailBroadcastCampaign,
    EmailBroadcastRecipient,
    EmailOTP,
    EmailSendLog,
)


class IsSuperAdminOrStaff(permissions.BasePermission):
    def has_permission(self, request, view):
        u = request.user
        return bool(u and u.is_authenticated and (u.is_superuser or u.is_staff))


def _decode_mime_header(raw: str) -> str:
    if not raw:
        return ''
    parts = []
    for val, enc in decode_header(raw):
        if isinstance(val, bytes):
            try:
                parts.append(val.decode(enc or 'utf-8', errors='replace'))
            except Exception:
                parts.append(val.decode('utf-8', errors='replace'))
        else:
            parts.append(str(val))
    return ''.join(parts).strip()


def _query_dns(rrtype: str, qname: str) -> List[str]:
    """Query DNS records using dnspython if present, otherwise nslookup/dig with short timeout."""
    clean_name = re.sub(r'[^a-zA-Z0-9._-]', '', (qname or '').strip())
    if not clean_name:
        return []
    try:
        import dns.resolver  # type: ignore

        ans = dns.resolver.resolve(clean_name, rrtype, lifetime=3.5)
        return [str(r).strip().strip('"') for r in ans]
    except Exception:
        pass

    records: List[str] = []
    try:
        proc = subprocess.run(
            ['nslookup', f'-type={rrtype}', clean_name],
            capture_output=True,
            text=True,
            timeout=4,
        )
        out = (proc.stdout or '') + '\n' + (proc.stderr or '')
        for line in out.splitlines():
            s = line.strip()
            if rrtype == 'MX' and ('mail exchanger' in s.lower() or 'mx preference' in s.lower()):
                records.append(s)
            elif rrtype == 'TXT' and ('text =' in s.lower() or 'v=spf1' in s.lower() or 'v=dmarc1' in s.lower() or 'v=dkim1' in s.lower()):
                records.append(s)
            elif rrtype == 'CNAME' and 'canonical name' in s.lower():
                records.append(s)
    except Exception:
        pass
    if not records:
        try:
            proc = subprocess.run(
                ['dig', '+short', rrtype, clean_name],
                capture_output=True,
                text=True,
                timeout=4,
            )
            for line in (proc.stdout or '').splitlines():
                s = line.strip().strip('"')
                if s:
                    records.append(s)
        except Exception:
            pass
    return records


def get_cleanup_policy() -> Dict[str, Any]:
    sec = HomepageSection.objects.filter(section_key='email_cleanup_policy_v1').first()
    raw = sec.content if (sec and isinstance(sec.content, dict)) else {}
    return {
        'auto_cleanup_enabled': bool(raw.get('auto_cleanup_enabled', True)),
        'log_retention_days': max(1, min(365, int(raw.get('log_retention_days') or 30))),
        'otp_retention_days': max(1, min(30, int(raw.get('otp_retention_days') or 1))),
        'campaign_retention_days': max(7, min(365, int(raw.get('campaign_retention_days') or 90))),
        'audit_retention_days': max(7, min(730, int(raw.get('audit_retention_days') or 90))),
        'last_cleanup_at': raw.get('last_cleanup_at') or '',
        'last_freed': raw.get('last_freed') if isinstance(raw.get('last_freed'), dict) else {},
    }


def save_cleanup_policy(data: Dict[str, Any]) -> Dict[str, Any]:
    cur = get_cleanup_policy()
    if 'auto_cleanup_enabled' in data:
        cur['auto_cleanup_enabled'] = bool(data['auto_cleanup_enabled'])
    for k, lo, hi in [
        ('log_retention_days', 1, 365),
        ('otp_retention_days', 1, 30),
        ('campaign_retention_days', 7, 365),
        ('audit_retention_days', 7, 730),
    ]:
        if k in data:
            try:
                cur[k] = max(lo, min(hi, int(data[k])))
            except (TypeError, ValueError):
                pass
    HomepageSection.objects.update_or_create(
        section_key='email_cleanup_policy_v1',
        defaults={'content': cur},
    )
    return cur


def get_db_storage_stats(policy: Dict[str, Any] | None = None) -> Dict[str, Any]:
    pol = policy or get_cleanup_policy()
    now = timezone.now()
    log_cut = now - timedelta(days=pol['log_retention_days'])
    otp_cut = now - timedelta(days=pol['otp_retention_days'])
    camp_cut = now - timedelta(days=pol['campaign_retention_days'])
    audit_cut = now - timedelta(days=pol['audit_retention_days'])
    return {
        'counts': {
            'email_send_logs': EmailSendLog.objects.count(),
            'broadcast_recipients': EmailBroadcastRecipient.objects.count(),
            'broadcast_campaigns': EmailBroadcastCampaign.objects.count(),
            'email_otps': EmailOTP.objects.count(),
            'audit_logs': AuditLog.objects.count(),
        },
        'stale': {
            'email_send_logs': EmailSendLog.objects.filter(created_at__lt=log_cut).count(),
            'broadcast_recipients': EmailBroadcastRecipient.objects.filter(
                campaign__status__in=('completed', 'cancelled', 'failed'),
                created_at__lt=log_cut,
            ).count(),
            'broadcast_campaigns': EmailBroadcastCampaign.objects.filter(
                status__in=('completed', 'cancelled'),
                created_at__lt=camp_cut,
            ).count(),
            'email_otps': EmailOTP.objects.filter(created_at__lt=otp_cut).count(),
            'audit_logs': AuditLog.objects.filter(created_at__lt=audit_cut).count(),
        },
    }


def run_email_db_cleanup(days_override: int | None = None) -> Dict[str, int]:
    pol = get_cleanup_policy()
    if days_override is not None:
        pol['log_retention_days'] = max(1, int(days_override))
    now = timezone.now()
    log_cut = now - timedelta(days=pol['log_retention_days'])
    otp_cut = now - timedelta(days=pol['otp_retention_days'])
    camp_cut = now - timedelta(days=pol['campaign_retention_days'])
    audit_cut = now - timedelta(days=pol['audit_retention_days'])

    with transaction.atomic():
        d_logs, _ = EmailSendLog.objects.filter(created_at__lt=log_cut).delete()
        d_recs, _ = EmailBroadcastRecipient.objects.filter(
            campaign__status__in=('completed', 'cancelled', 'failed'),
            created_at__lt=log_cut,
        ).delete()
        d_camps, _ = EmailBroadcastCampaign.objects.filter(
            status__in=('completed', 'cancelled'),
            created_at__lt=camp_cut,
        ).delete()
        d_otps, _ = EmailOTP.objects.filter(created_at__lt=otp_cut).delete()
        d_audit, _ = AuditLog.objects.filter(created_at__lt=audit_cut).delete()

    freed = {
        'email_send_logs': int(d_logs),
        'broadcast_recipients': int(d_recs),
        'broadcast_campaigns': int(d_camps),
        'email_otps': int(d_otps),
        'audit_logs': int(d_audit),
        'total_deleted': int(d_logs + d_recs + d_camps + d_otps + d_audit),
    }
    pol['last_cleanup_at'] = now.isoformat()
    pol['last_freed'] = freed
    HomepageSection.objects.update_or_create(
        section_key='email_cleanup_policy_v1',
        defaults={'content': pol},
    )
    return freed


class EmailDnsHealthView(APIView):
    permission_classes = [IsSuperAdminOrStaff]

    def get(self, request):
        cfg = _provider_config()
        default_domain = 'admissionquest.com'
        if '@' in cfg['sender_email']:
            dom = cfg['sender_email'].split('@')[-1].strip().lower()
            if dom and dom not in ('gmail.com', 'googlemail.com'):
                default_domain = dom
        domain = re.sub(r'[^a-zA-Z0-9.-]', '', (request.query_params.get('domain') or default_domain).lower()) or default_domain

        mx_records = _query_dns('MX', domain)
        txt_records = _query_dns('TXT', domain)
        dmarc_records = _query_dns('TXT', f'_dmarc.{domain}')
        spf_records = [r for r in txt_records if 'v=spf1' in r.lower()]

        dkim_found = []
        for sel in ('google', 'mail', 'default', 'dkim', 's1', 's2'):
            fqdn = f'{sel}._domainkey.{domain}'
            res_txt = _query_dns('TXT', fqdn)
            res_cn = _query_dns('CNAME', fqdn)
            if res_txt or res_cn:
                dkim_found.append({'selector': sel, 'records': res_txt or res_cn})

        return Response({
            'domain': domain,
            'provider_status': get_email_provider_status(),
            'checks': {
                'mx': {'ok': len(mx_records) > 0, 'records': mx_records},
                'spf': {'ok': len(spf_records) > 0, 'records': spf_records},
                'dmarc': {'ok': len(dmarc_records) > 0, 'records': dmarc_records},
                'dkim': {'ok': len(dkim_found) > 0, 'selectors': dkim_found},
            },
            'zero_cost_blueprint': {
                'incoming': f'Registrar Free Email Forwarding (e.g. Namecheap Redirect Email, ₹0): forward info@{domain} -> your primary @gmail.com (zero Hostinger connection, zero VPS storage).',
                'outgoing_website': f'Dedicated Free Gmail SMTP (smtp.gmail.com:587 + 16-char Google App Password + pop.gmail.com:995, ₹0). Offloads website alerts/OTPs/broadcasts from your personal Gmail inbox.',
                'outgoing_gmail_reply': f'Gmail -> Settings -> Accounts and Import -> Send mail as info@{domain} (via smtp.gmail.com:587 + App Password) -> Set "Reply from the same address the message was sent to".',
                'dns_records': [
                    {'type': 'MX', 'host': '@', 'value': 'Set automatically by your domain registrar Email Forwarding (e.g. eforward1..5.registrar-servers.com)', 'note': 'Handles incoming info@ forwarding free without Hostinger'},
                    {'type': 'TXT', 'host': '@', 'value': 'v=spf1 include:_spf.google.com include:spf.efwd.registrar-servers.com ~all', 'note': 'Authorizes Gmail SMTP + Registrar Email Forwarding'},
                    {'type': 'TXT', 'host': '_dmarc', 'value': f'v=DMARC1; p=none; rua=mailto:info@{domain}; adkim=r; aspf=r', 'note': 'Start with p=none for monitoring, then p=quarantine'},
                ],
            },
        })


class EmailDirectSendView(APIView):
    permission_classes = [IsSuperAdminOrStaff]

    def post(self, request):
        to_email = (request.data.get('to_email') or '').strip()
        subject = (request.data.get('subject') or '').strip()
        message = (request.data.get('message') or '').strip()
        reply_to = (request.data.get('reply_to') or '').strip()
        channel = (request.data.get('channel') or '').strip().lower()
        if not to_email or '@' not in to_email:
            return Response({'error': 'Valid recipient email is required.'}, status=status.HTTP_400_BAD_REQUEST)
        if not subject or not message:
            return Response({'error': 'Subject and message are required.'}, status=status.HTTP_400_BAD_REQUEST)

        escaped = html_lib.escape(message).replace('\n\n', '</p><p style="margin:0 0 12px;line-height:1.6;">').replace('\n', '<br/>')
        inner_html = f'<div style="color:#0f172a;font-size:14px;line-height:1.6;"><p style="margin:0 0 12px;">{escaped}</p></div>'
        full_html = wrap_email_layout(inner_html, width='600px')
        send_kwargs: Dict[str, Any] = {
            'to_email': to_email,
            'subject': subject,
            'html_content': full_html,
            'plain_text': message,
            'reply_to': reply_to,
        }
        if channel:
            send_kwargs['channel'] = channel
        res = send_email(**send_kwargs)
        eff_cfg = _provider_config(channel=channel)
        EmailSendLog.objects.create(
            template_key=f'direct_admin_reply:{channel}' if channel else 'direct_admin_reply',
            template_name=f"Super Admin Direct ({eff_cfg.get('channel_label')})" if channel else 'Super Admin Direct / Reply',
            to_email=to_email,
            subject=subject[:255],
            status='sent' if res.get('sent') else (res.get('mode') or 'failed'),
            provider_mode=str(res.get('provider') or res.get('mode') or 'none'),
            error=str(res.get('error') or '')[:500],
            is_test=False,
            context_preview={'channel': channel or 'global', 'reply_to': reply_to[:120], 'preview': message[:140]},
            sent_by=request.user,
        )
        if not res.get('sent'):
            return Response({'sent': False, 'error': res.get('error') or 'Delivery failed'}, status=status.HTTP_502_BAD_GATEWAY)
        return Response({'sent': True, 'provider': res.get('provider'), 'sender_email': eff_cfg['sender_email'], 'channel': channel or 'global'})


class EmailInboxPreviewView(APIView):
    permission_classes = [IsSuperAdminOrStaff]

    def get(self, request):
        channel = (request.query_params.get('channel') or '').strip().lower()
        cfg = _provider_config(channel=channel)
        host = (cfg.get('pop3_host') or '').strip()
        port = int(cfg.get('pop3_port') or 995)
        user = (cfg.get('smtp_user') or '').strip()
        pw = cfg.get('smtp_pass') or ''
        if not (host and user and pw):
            return Response({
                'configured': False,
                'messages': [],
                'hint': 'Configure POP3 (pop.gmail.com:995 + Gmail App Password) under Domain Email / SMTP, and enable POP in your Gmail Forwarding and POP/IMAP settings.',
            })

        try:
            limit = max(1, min(30, int(request.query_params.get('limit') or 15)))
            offset = max(0, int(request.query_params.get('offset') or 0))
        except (TypeError, ValueError):
            limit, offset = 15, 0

        pop_user = f'recent:{user}' if ('gmail' in host.lower() and not user.lower().startswith('recent:')) else user
        pop = None
        try:
            pop = poplib.POP3_SSL(host, port, timeout=12)
            pop.user(pop_user)
            pop.pass_(pw)
            num_msgs = len(pop.list()[1])
            items = []
            end_idx = max(0, num_msgs - offset)
            start_idx = max(1, end_idx - limit + 1)
            for idx in range(end_idx, start_idx - 1, -1):
                try:
                    _, raw_lines, _ = pop.top(idx, 12)
                    raw_bytes = b'\r\n'.join(raw_lines)
                    msg = email.message_from_bytes(raw_bytes)
                    from_hdr = _decode_mime_header(msg.get('From', ''))
                    subj_hdr = _decode_mime_header(msg.get('Subject', '(No Subject)'))
                    date_hdr = msg.get('Date', '')
                    m_addr = re.search(r'<([^>]+)>', from_hdr)
                    from_email = m_addr.group(1).strip() if m_addr else from_hdr.strip()
                    items.append({
                        'id': idx,
                        'from': from_hdr,
                        'from_email': from_email,
                        'subject': subj_hdr,
                        'date': date_hdr,
                        'to': _decode_mime_header(msg.get('To', '')),
                    })
                except Exception:
                    continue
            return Response({
                'configured': True,
                'total_in_mailbox': num_msgs,
                'offset': offset,
                'limit': limit,
                'messages': items,
            })
        except Exception as exc:
            return Response({
                'configured': True,
                'messages': [],
                'error': str(exc),
                'hint': 'Enable POP in Gmail settings (See all settings -> Forwarding and POP/IMAP -> Enable POP) and verify your 16-char Google App Password.',
            })
        finally:
            if pop is not None:
                try:
                    pop.quit()
                except Exception:
                    pass


class EmailDbCleanupView(APIView):
    permission_classes = [IsSuperAdminOrStaff]

    def get(self, request):
        pol = get_cleanup_policy()
        stats = get_db_storage_stats(pol)
        return Response({'policy': pol, **stats})

    def post(self, request):
        data = request.data if isinstance(request.data, dict) else {}
        pol = save_cleanup_policy(data)
        freed = None
        if data.get('clean_now'):
            freed = run_email_db_cleanup()
            pol = get_cleanup_policy()
            AuditLog.objects.create(
                actor=request.user,
                action='email_db_cleanup',
                target_type='EmailCleanupPolicy',
                target_id='email_cleanup_policy_v1',
                details={'freed': freed},
            )
        stats = get_db_storage_stats(pol)
        return Response({'ok': True, 'policy': pol, 'freed': freed, **stats})


class EmailChannelsView(APIView):
    permission_classes = [IsSuperAdminOrStaff]

    def get(self, request):
        return Response({
            'channels': public_mail_channels_list(),
            'global_provider': get_email_provider_status(),
        })

    def post(self, request):
        data = request.data if isinstance(request.data, dict) else {}
        save_mail_channels(data)
        AuditLog.objects.create(
            actor=request.user,
            action='update_email_channels',
            target_type='MailChannels',
            target_id='mail_channels_v1',
            details={'keys': [c['key'] for c in get_mail_channels()]},
        )
        return Response({
            'ok': True,
            'channels': public_mail_channels_list(),
            'global_provider': get_email_provider_status(),
        })


class EmailChannelTestView(APIView):
    permission_classes = [IsSuperAdminOrStaff]

    def post(self, request):
        channel = (request.data.get('channel') or '').strip().lower()
        to_email = (request.data.get('to_email') or '').strip()
        if not to_email or '@' not in to_email:
            return Response({'error': 'Valid recipient email is required.'}, status=status.HTTP_400_BAD_REQUEST)
        cfg = _provider_config(channel=channel)
        subj = f"[{cfg.get('channel_label') or 'AdmissionQuest'}] Mailbox Channel Test"
        html_body = wrap_email_layout(
            f"<h3 style='margin:0 0 10px;'>Channel Test: {html_lib.escape(cfg.get('channel_label') or 'Global')}</h3>"
            f"<p><strong>From:</strong> {html_lib.escape(cfg['sender_name'])} &lt;{html_lib.escape(cfg['sender_email'])}&gt;</p>"
            f"<p><strong>SMTP Host:</strong> {html_lib.escape(cfg['smtp_host'] or 'not set')}:{cfg['smtp_port']}</p>"
            f"<p><strong>Counsellor Desk Inboxes:</strong> {html_lib.escape(', '.join(cfg.get('counsellor_emails') or []) or 'Global Super Admin only')}</p>",
            width='600px',
        )
        send_kwargs: Dict[str, Any] = {
            'to_email': to_email,
            'subject': subj,
            'html_content': html_body,
            'plain_text': f"Channel test from {cfg['sender_email']} via {cfg['smtp_host']}",
            'reply_to': cfg.get('reply_to_email') or '',
        }
        if channel:
            send_kwargs['channel'] = channel
        res = send_email(**send_kwargs)
        EmailSendLog.objects.create(
            template_key=f'channel_test:{channel}' if channel else 'channel_test',
            template_name=f"Channel Test ({cfg.get('channel_label') or 'Global'})",
            to_email=to_email,
            subject=subj[:255],
            status='sent' if res.get('sent') else (res.get('mode') or 'failed'),
            provider_mode=str(res.get('provider') or res.get('mode') or 'none'),
            error=str(res.get('error') or '')[:500],
            is_test=True,
            context_preview={'channel': channel or 'global', 'sender_email': cfg['sender_email']},
            sent_by=request.user,
        )
        return Response({'ok': bool(res.get('sent')), 'result': res, 'sender_email': cfg['sender_email'], 'channel': channel or 'global'})
