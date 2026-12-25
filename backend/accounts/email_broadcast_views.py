import base64
from datetime import timedelta
from django.db.models import F
from django.http import HttpResponse, HttpResponseRedirect
from django.utils import timezone
from django.utils.dateparse import parse_datetime
from rest_framework import permissions, serializers, status, viewsets
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.views import APIView

from .email_broadcast_service import (
    enqueue_campaign_recipients,
    filter_owner_recipients,
    get_broadcast_settings,
    get_daily_sent_count,
    render_broadcast_email,
)
from .email_service import get_email_provider_status, send_email
from .models import (
    AuditLog,
    EmailBroadcastCampaign,
    EmailBroadcastRecipient,
    EmailBroadcastSettings,
    EmailUnsubscribe,
)

TRANSPARENT_GIF = base64.b64decode('R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7')


class IsSuperAdminOrStaff(permissions.BasePermission):
    def has_permission(self, request, view):
        u = request.user
        return bool(u and u.is_authenticated and (u.is_superuser or u.is_staff))


class EmailBroadcastCampaignSerializer(serializers.ModelSerializer):
    created_by_email = serializers.CharField(source='created_by.email', read_only=True, default='')
    pending_count = serializers.SerializerMethodField()

    def get_pending_count(self, obj):
        return max(0, (obj.total_recipients or 0) - (obj.sent_count or 0) - (obj.failed_count or 0) - (obj.skipped_count or 0) - (obj.bounce_count or 0))

    class Meta:
        model = EmailBroadcastCampaign
        fields = [
            'id', 'title', 'subject', 'body_html', 'body_text', 'banner_url', 'attachment_url',
            'template_key', 'audience_filters', 'status', 'scheduled_at',
            'batch_size', 'batch_delay_minutes',
            'total_recipients', 'sent_count', 'failed_count', 'skipped_count', 'pending_count',
            'open_count', 'click_count', 'bounce_count',
            'next_run_at', 'started_at', 'completed_at', 'created_by_email', 'created_at', 'updated_at',
        ]
        read_only_fields = [
            'id', 'total_recipients', 'sent_count', 'failed_count', 'skipped_count', 'pending_count',
            'open_count', 'click_count', 'bounce_count', 'next_run_at', 'started_at', 'completed_at',
            'created_by_email', 'created_at', 'updated_at',
        ]


class EmailBroadcastRecipientSerializer(serializers.ModelSerializer):
    class Meta:
        model = EmailBroadcastRecipient
        fields = [
            'id', 'email', 'owner_name', 'school_name', 'city', 'category', 'plan_name',
            'status', 'attempts', 'last_error', 'opened_at', 'clicked_at', 'sent_at', 'next_retry_at',
        ]


class EmailBroadcastSettingsView(APIView):
    permission_classes = [IsSuperAdminOrStaff]

    def get(self, request):
        cfg = get_broadcast_settings()
        daily_sent = get_daily_sent_count()
        return Response({
            'batch_size': cfg.batch_size,
            'batch_delay_minutes': cfg.batch_delay_minutes,
            'daily_limit': cfg.daily_limit,
            'max_retries': cfg.max_retries,
            'daily_sent': daily_sent,
            'daily_remaining': max(0, cfg.daily_limit - daily_sent),
            'provider': get_email_provider_status(),
        })

    def patch(self, request):
        cfg = get_broadcast_settings()
        for field, min_v, max_v in [
            ('batch_size', 1, 200),
            ('batch_delay_minutes', 1, 120),
            ('daily_limit', 10, 50000),
            ('max_retries', 1, 10),
        ]:
            if field in request.data:
                try:
                    val = int(request.data[field])
                    setattr(cfg, field, max(min_v, min(max_v, val)))
                except (TypeError, ValueError):
                    pass
        cfg.save()
        if any(
            k in request.data
            for k in (
                'provider_mode', 'smtp_host', 'smtp_port', 'smtp_user', 'smtp_pass',
                'brevo_api_key', 'pop3_host', 'pop3_port', 'sender_email', 'reply_to_email', 'sender_name',
            )
        ):
            from .email_service import save_smtp_settings
            save_smtp_settings(request.data)
        return self.get(request)


class EmailBroadcastAudiencePreviewView(APIView):
    permission_classes = [IsSuperAdminOrStaff]

    def post(self, request):
        filters = request.data.get('filters') or request.data or {}
        res = filter_owner_recipients(filters)
        cfg = get_broadcast_settings()
        count = res['count']
        batch_size = max(1, int(request.data.get('batch_size') or cfg.batch_size or 15))
        delay_mins = max(1, int(request.data.get('batch_delay_minutes') or cfg.batch_delay_minutes or 5))
        batches = max(1, (count + batch_size - 1) // batch_size) if count > 0 else 0
        est_minutes = max(0, (batches - 1) * delay_mins) if batches > 1 else 0
        daily_sent = get_daily_sent_count()
        exceeds_daily_limit = (daily_sent + count) > cfg.daily_limit

        return Response({
            'count': count,
            'unsubscribed_excluded': res['unsubscribed_excluded'],
            'invalid_excluded': res['invalid_excluded'],
            'batches': batches,
            'estimated_minutes': est_minutes,
            'daily_sent': daily_sent,
            'daily_limit': cfg.daily_limit,
            'exceeds_daily_limit': exceeds_daily_limit,
            'sample_recipients': res['recipients'][:15],
        })


class EmailBroadcastCampaignViewSet(viewsets.ModelViewSet):
    serializer_class = EmailBroadcastCampaignSerializer
    permission_classes = [IsSuperAdminOrStaff]
    queryset = EmailBroadcastCampaign.objects.all().order_by('-created_at', '-id')

    def perform_create(self, serializer):
        cfg = get_broadcast_settings()
        scheduled_raw = self.request.data.get('scheduled_at')
        scheduled_dt = parse_datetime(scheduled_raw) if isinstance(scheduled_raw, str) and scheduled_raw.strip() else None
        if scheduled_dt and timezone.is_naive(scheduled_dt):
            scheduled_dt = timezone.make_aware(scheduled_dt)

        send_mode = (self.request.data.get('send_mode') or 'draft').strip().lower()
        init_status = 'draft'
        if send_mode == 'now':
            init_status = 'running'
        elif send_mode == 'schedule' and scheduled_dt:
            init_status = 'scheduled'

        campaign = serializer.save(
            created_by=self.request.user,
            status=init_status,
            scheduled_at=scheduled_dt,
            batch_size=int(self.request.data.get('batch_size') or cfg.batch_size or 15),
            batch_delay_minutes=int(self.request.data.get('batch_delay_minutes') or cfg.batch_delay_minutes or 5),
            next_run_at=timezone.now() if init_status == 'running' else scheduled_dt,
            started_at=timezone.now() if init_status == 'running' else None,
        )

        if send_mode in ('now', 'schedule'):
            aud = filter_owner_recipients(campaign.audience_filters)
            enqueue_campaign_recipients(campaign, aud['recipients'])

        AuditLog.objects.create(
            actor=self.request.user,
            action='create_email_broadcast',
            target_type='EmailBroadcastCampaign',
            target_id=str(campaign.id),
            details={'title': campaign.title, 'status': campaign.status, 'recipients': campaign.total_recipients},
        )

    @action(detail=True, methods=['post'], url_path='send-test')
    def send_test(self, request, pk=None):
        campaign = self.get_object()
        to_email = (request.data.get('to_email') or request.user.email or '').strip()
        if not to_email:
            return Response({'error': 'No test recipient email provided.'}, status=status.HTTP_400_BAD_REQUEST)
        backend_base = request.build_absolute_uri('/').rstrip('/')
        rendered = render_broadcast_email(campaign, None, backend_base_url=backend_base)
        res = send_email(
            to_email=to_email,
            subject=f'[TEST] {rendered["subject"]}',
            html_content=rendered['html'],
            to_name=request.user.get_full_name() or 'Super Admin',
            plain_text=rendered['text'],
        )
        if not res.get('sent'):
            return Response({'sent': False, 'error': res.get('error') or 'Failed to send test email'}, status=status.HTTP_502_BAD_GATEWAY)
        return Response({'sent': True, 'to_email': to_email, 'provider': res.get('provider')})

    @action(detail=True, methods=['post'])
    def start(self, request, pk=None):
        import threading
        campaign = self.get_object()
        if campaign.total_recipients == 0:
            aud = filter_owner_recipients(campaign.audience_filters)
            enqueue_campaign_recipients(campaign, aud['recipients'])
        campaign.status = 'running'
        campaign.started_at = campaign.started_at or timezone.now()
        campaign.next_run_at = timezone.now()
        campaign.save(update_fields=['status', 'started_at', 'next_run_at', 'updated_at'])
        threading.Thread(target=run_broadcast_tick, kwargs={'limit_campaigns': 3}, daemon=True).start()
        return Response(self.get_serializer(campaign).data)

    @action(detail=True, methods=['post'])
    def pause(self, request, pk=None):
        campaign = self.get_object()
        if campaign.status in ('running', 'scheduled'):
            campaign.status = 'paused'
            campaign.save(update_fields=['status', 'updated_at'])
        return Response(self.get_serializer(campaign).data)

    @action(detail=True, methods=['post'])
    def resume(self, request, pk=None):
        import threading
        campaign = self.get_object()
        if campaign.status == 'paused':
            campaign.status = 'running'
            campaign.next_run_at = timezone.now()
            campaign.save(update_fields=['status', 'next_run_at', 'updated_at'])
            threading.Thread(target=run_broadcast_tick, kwargs={'limit_campaigns': 3}, daemon=True).start()
        return Response(self.get_serializer(campaign).data)

    @action(detail=True, methods=['post'])
    def cancel(self, request, pk=None):
        campaign = self.get_object()
        if campaign.status not in ('completed', 'cancelled'):
            campaign.status = 'cancelled'
            campaign.next_run_at = None
            campaign.save(update_fields=['status', 'next_run_at', 'updated_at'])
        return Response(self.get_serializer(campaign).data)

    @action(detail=True, methods=['post'], url_path='resend-failed')
    def resend_failed(self, request, pk=None):
        campaign = self.get_object()
        updated = campaign.recipients.filter(status='failed').update(
            status='pending',
            attempts=0,
            next_retry_at=None,
            last_error='',
        )
        if updated > 0:
            campaign.failed_count = max(0, (campaign.failed_count or 0) - updated)
            campaign.status = 'running'
            campaign.next_run_at = timezone.now()
            campaign.save(update_fields=['failed_count', 'status', 'next_run_at', 'updated_at'])
        return Response({'requeued': updated, 'campaign': self.get_serializer(campaign).data})

    @action(detail=True, methods=['get'])
    def recipients(self, request, pk=None):
        campaign = self.get_object()
        status_f = (request.query_params.get('status') or '').strip()
        qs = campaign.recipients.all().order_by('id')
        if status_f and status_f != 'all':
            qs = qs.filter(status=status_f)
        return Response(EmailBroadcastRecipientSerializer(qs[:500], many=True).data)


class EmailUnsubscribeManageView(APIView):
    permission_classes = [IsSuperAdminOrStaff]

    def get(self, request):
        rows = list(EmailUnsubscribe.objects.values('id', 'email', 'reason', 'source_campaign_id', 'created_at')[:300])
        return Response(rows)

    def delete(self, request):
        email = (request.query_params.get('email') or '').strip().lower()
        if not email:
            return Response({'error': 'email required'}, status=400)
        deleted, _ = EmailUnsubscribe.objects.filter(email__iexact=email).delete()
        return Response({'deleted': deleted})


class TrackBroadcastOpenView(APIView):
    permission_classes = [permissions.AllowAny]
    authentication_classes = []

    def get(self, request, token: str):
        rec = EmailBroadcastRecipient.objects.select_related('campaign').filter(tracking_token=token).first()
        if rec and not rec.opened_at:
            rec.opened_at = timezone.now()
            rec.save(update_fields=['opened_at'])
            EmailBroadcastCampaign.objects.filter(id=rec.campaign_id).update(open_count=F('open_count') + 1)
        return HttpResponse(TRANSPARENT_GIF, content_type='image/gif')


class TrackBroadcastClickView(APIView):
    permission_classes = [permissions.AllowAny]
    authentication_classes = []

    def get(self, request, token: str):
        target = (request.query_params.get('url') or 'https://admission-quest.vercel.app/').strip()
        if not (target.startswith('http://') or target.startswith('https://')):
            target = 'https://admission-quest.vercel.app/'
        rec = EmailBroadcastRecipient.objects.select_related('campaign').filter(tracking_token=token).first()
        if rec:
            if not rec.clicked_at:
                rec.clicked_at = timezone.now()
                rec.save(update_fields=['clicked_at'])
                EmailBroadcastCampaign.objects.filter(id=rec.campaign_id).update(click_count=F('click_count') + 1)
        return HttpResponseRedirect(target)


class BroadcastUnsubscribeView(APIView):
    permission_classes = [permissions.AllowAny]
    authentication_classes = []

    def get(self, request, token: str):
        rec = EmailBroadcastRecipient.objects.select_related('campaign').filter(tracking_token=token).first()
        if rec:
            EmailUnsubscribe.objects.get_or_create(
                email=rec.email.lower(),
                defaults={'reason': 'recipient_clicked_unsubscribe', 'source_campaign_id': rec.campaign_id},
            )
            if rec.status != 'unsubscribed':
                rec.status = 'unsubscribed'
                rec.save(update_fields=['status'])
            email_display = rec.email
        else:
            email_display = 'your email address'

        html_page = (
            '<!doctype html><html><body style="font-family:system-ui,sans-serif;background:#f4f8ff;padding:40px;text-align:center;color:#0e2140;">'
            '<div style="max-width:480px;margin:0 auto;background:#fff;padding:32px;border-radius:14px;border:1px solid #cbd5e1;">'
            '<h2 style="margin-top:0;color:#0b1e4d;">Unsubscribed Successfully</h2>'
            f'<p style="color:#475569;font-size:14px;"><strong>{email_display}</strong> has been removed from future AdmissionQuest partner broadcast emails.</p>'
            '<p style="margin-top:24px;"><a href="https://admission-quest.vercel.app/" style="color:#1d4ed8;font-weight:600;">Return to AdmissionQuest</a></p>'
            '</div></body></html>'
        )
        return HttpResponse(html_page, content_type='text/html')
