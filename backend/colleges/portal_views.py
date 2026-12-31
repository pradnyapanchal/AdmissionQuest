import uuid
from datetime import timedelta
from django.db import transaction
from django.db.models import Q
from django.utils import timezone
from django.utils.text import slugify
from rest_framework import status, views, viewsets
from rest_framework.decorators import action
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response

from django.contrib.auth.models import User
from accounts.models import AuditLog, InstitutionOwner, InstitutionRegistration, TeamMember, UserNotification
from accounts.permissions import HasSectionPermission, IsOwnerOrAdmin, IsSuperUserOnly, user_has_section
from .models import (
    College, BoardingSchool,
    CounsellingLead, BDMLead, LeadEvent, LeadStageConfig, LeadTemplate,
    SavedInstitution, CampusVisit, InstitutionApplication, InstitutionReview,
    SubscriptionPlan, InstitutionSubscription, OwnerLeadAccess, PlanAlertLog, PaymentRecord, InvoiceRecord, RefundRecord,
)
from .export_utils import export_rows_response
from .portal_serializers import (
    EnhancedLeadSerializer, BDMLeadSerializer, LeadStageConfigSerializer, LeadTemplateSerializer,
    SavedInstitutionSerializer, CampusVisitSerializer, InstitutionApplicationSerializer,
    InstitutionReviewSerializer, SubscriptionPlanSerializer,
    InstitutionSubscriptionSerializer, PaymentRecordSerializer,
    InvoiceRecordSerializer, RefundRecordSerializer,
)
from .views import StandardPagination


class SavedInstitutionViewSet(viewsets.ModelViewSet):
    serializer_class = SavedInstitutionSerializer
    permission_classes = [IsAuthenticated]
    pagination_class = StandardPagination

    def get_queryset(self):
        return SavedInstitution.objects.filter(user=self.request.user).select_related('college', 'boarding_school')

    def perform_create(self, serializer):
        col = serializer.validated_data.get('college')
        sch = serializer.validated_data.get('boarding_school')
        if col and SavedInstitution.objects.filter(user=self.request.user, college=col).exists():
            return
        if sch and SavedInstitution.objects.filter(user=self.request.user, boarding_school=sch).exists():
            return
        serializer.save(user=self.request.user)

    @action(detail=False, methods=['post'], url_path='toggle')
    def toggle(self, request):
        college_id = request.data.get('college')
        school_id = request.data.get('boarding_school')
        in_compare = bool(request.data.get('in_compare', False))
        qs = SavedInstitution.objects.filter(user=request.user)
        if college_id:
            existing = qs.filter(college_id=college_id).first()
            if existing:
                if 'in_compare' in request.data:
                    existing.in_compare = in_compare
                    existing.save(update_fields=['in_compare'])
                    return Response({'saved': True, 'in_compare': existing.in_compare})
                existing.delete()
                return Response({'saved': False})
            obj = SavedInstitution.objects.create(user=request.user, college_id=college_id, in_compare=in_compare)
            return Response({'saved': True, 'id': obj.id, 'in_compare': obj.in_compare}, status=status.HTTP_201_CREATED)
        if school_id:
            existing = qs.filter(boarding_school_id=school_id).first()
            if existing:
                if 'in_compare' in request.data:
                    existing.in_compare = in_compare
                    existing.save(update_fields=['in_compare'])
                    return Response({'saved': True, 'in_compare': existing.in_compare})
                existing.delete()
                return Response({'saved': False})
            obj = SavedInstitution.objects.create(user=request.user, boarding_school_id=school_id, in_compare=in_compare)
            return Response({'saved': True, 'id': obj.id, 'in_compare': obj.in_compare}, status=status.HTTP_201_CREATED)
        return Response({'error': 'Provide college or boarding_school id.'}, status=status.HTTP_400_BAD_REQUEST)



import re as _re

_AQ_EMAIL_RE = _re.compile(r'[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}')
_AQ_PHONE_RE = _re.compile(r'(?<!\d)(?:\+?\d{1,3}[\s.-]?)?(?:\(?\d{3,5}\)?[\s.-]?)?\d{3,5}[\s.-]?\d{4,5}(?!\d)')


def mask_phone(phone) -> str:
    """Return masked placeholder like XXXXXX1234 without exposing full phone number."""
    digits = _re.sub(r'\D', '', str(phone or ''))
    if len(digits) >= 6:
        return f'XXXXXX{digits[-4:]}'
    return 'XXXXXXXXXX'


def mask_email(email) -> str:
    """Return masked placeholder like p******@gmail.com without exposing full email."""
    raw = str(email or '').strip()
    if not raw or '@' not in raw:
        return 'u******@***.com'
    local, domain = raw.split('@', 1)
    first = local[0].lower() if local else 'u'
    domain = domain.strip().lower() or 'email.com'
    return f'{first}******@{domain}'


def scrub_pii_text(text) -> str:
    """Preserve counselling/form details while masking any embedded phone or email."""
    raw = str(text or '')
    if not raw:
        return ''
    cleaned = _AQ_EMAIL_RE.sub(lambda m: mask_email(m.group(0)), raw)
    def _mask_match(m):
        digits = _re.sub(r'\D', '', m.group(0))
        if len(digits) >= 7:
            return mask_phone(digits)
        return m.group(0)
    return _AQ_PHONE_RE.sub(_mask_match, cleaned)


def resolve_owner_for_user(u):
    if not u or not getattr(u, 'is_authenticated', False):
        return None
    owner = getattr(u, 'owner_account', None)
    if owner:
        return owner
    from accounts.models import TeamMember
    tm = TeamMember.objects.select_related('owner').filter(user=u, scope='owner', is_active=True).first()
    return tm.owner if tm else None


def build_unique_lead_key(lead: CounsellingLead) -> str:
    """Normalize a student lead identity so duplicate submissions from the same student count once."""
    digits = _re.sub(r'\D', '', str(getattr(lead, 'phone', '') or ''))
    if len(digits) >= 7:
        return f'p:{digits[-10:]}'
    email = str(getattr(lead, 'email', '') or '').strip().lower()
    if email:
        return f'e:{email}'
    return f'id:{lead.id}'


def _assert_owner_verified_for_user(request):
    u = request.user
    if u.is_superuser or u.is_staff:
        return None
    owner = resolve_owner_for_user(u)
    if owner and (owner.status != 'approved' or not owner.is_verified):
        return _no_store_resp(
            {
                'error': 'Your owner account is pending Super Admin verification. Complete your profile and wait for verification to access platform leads.',
                'verification_required': True,
                'owner_status': owner.status,
                'rejection_reason': owner.rejection_reason or '',
            },
            status.HTTP_403_FORBIDDEN,
        )
    return None


def send_dedup_plan_alert(owner, subscription, alert_key: str, title: str, body: str, email_subject: str, email_html: str):
    """Send a bell + email alert once per (owner, subscription, alert_key)."""
    if not owner:
        return False
    try:
        _, created = PlanAlertLog.objects.get_or_create(
            owner=owner,
            subscription=subscription,
            alert_key=alert_key,
        )
        if not created:
            return False
        if owner.user:
            UserNotification.objects.create(
                user=owner.user,
                title=title,
                body=body,
                link='/owner/billing',
            )
            if owner.user.email:
                from accounts.email_service import send_email
                from accounts.models import EmailSendLog
                res = send_email(
                    to_email=owner.user.email,
                    subject=email_subject,
                    html_content=email_html,
                    plain_text=body,
                )
                EmailSendLog.objects.create(
                    template_key=f'plan_alert_{alert_key}',
                    template_name=f'Plan Alert ({alert_key})',
                    to_email=owner.user.email,
                    subject=email_subject[:255],
                    status='sent' if res.get('sent') else (res.get('mode') or 'failed'),
                    provider_mode=str(res.get('provider') or res.get('mode') or 'smtp'),
                    error=str(res.get('error') or '')[:500],
                    is_test=False,
                )
        return True
    except Exception:
        return False


def check_owner_usage_alerts(owner, subscription, used: int, limit: int):
    if not owner or not limit or limit <= 0:
        return
    if used >= limit:
        send_dedup_plan_alert(
            owner, subscription, 'usage_100',
            'Lead Limit Reached (100%)',
            f'You have used {used} of {limit} leads on your plan. New leads will have contact details masked until you upgrade.',
            f'Action Required: Lead Limit Reached ({used}/{limit}) — AdmissionQuest',
            f'<p>Hello {owner.organization_name},</p><p>You have used <strong>{used} of {limit}</strong> leads on your current plan. New incoming leads are saved with masked contact details until you upgrade.</p>',
        )
    elif used * 100 >= limit * 80:
        send_dedup_plan_alert(
            owner, subscription, 'usage_80',
            '80% of Lead Allowance Used',
            f'You have used {used} of {limit} leads (80%). Upgrade soon to avoid masked leads.',
            f'Heads Up: 80% of Lead Allowance Used ({used}/{limit}) — AdmissionQuest',
            f'<p>Hello {owner.organization_name},</p><p>You have used <strong>{used} of {limit}</strong> leads (80% of your plan quota).</p>',
        )


def check_owner_expiry_alerts(owner, subscription):
    if not owner or not subscription or not subscription.expires_at:
        return
    delta = subscription.expires_at - timezone.now()
    days_left = delta.total_seconds() / 86400.0
    if 0 < days_left <= 1.0:
        send_dedup_plan_alert(
            owner, subscription, 'expiry_1d',
            'Plan Expires Tomorrow (1 Day Left)',
            f'Your {subscription.plan.name} plan expires within 24 hours. Renew now to keep leads unlocked.',
            f'Urgent: Your {subscription.plan.name} Plan Expires in 1 Day — AdmissionQuest',
            f'<p>Hello {owner.organization_name},</p><p>Your <strong>{subscription.plan.name}</strong> plan expires in less than 1 day. Renew now to avoid interruption.</p>',
        )
    elif 1.0 < days_left <= 7.0:
        send_dedup_plan_alert(
            owner, subscription, 'expiry_7d',
            'Plan Expiring in 7 Days',
            f'Your {subscription.plan.name} plan expires on {subscription.expires_at.strftime("%d %b %Y")}. Renew early to keep uninterrupted access.',
            f'Reminder: Your {subscription.plan.name} Plan Expires in {int(days_left) + 1} Days — AdmissionQuest',
            f'<p>Hello {owner.organization_name},</p><p>Your <strong>{subscription.plan.name}</strong> plan expires on {subscription.expires_at.strftime("%d %b %Y")}.</p>',
        )


def get_owner_plan_access(u) -> dict:
    """Strict dynamic server-side check of active, unexpired subscription and lead allowance."""
    empty = {
        'is_owner': False, 'is_free': False, 'is_paid': False, 'plan_tier': 'guest',
        'plan_name': '', 'plan_started_at': None, 'plan_expires_at': None, 'subscription': None,
        'lead_limit': None, 'leads_used': 0, 'leads_remaining': None, 'unlimited': False,
        'over_limit': False, 'upgrade_required': False, 'export_allowed': False,
        'max_staff_accounts': 1, 'is_trial': False, 'owner_verified': True, 'owner_status': 'approved',
        'rejection_reason': '',
    }
    if not u or not getattr(u, 'is_authenticated', False):
        return empty
    if u.is_superuser or u.is_staff:
        return {
            **empty,
            'is_paid': True, 'plan_tier': 'admin', 'plan_name': 'Super Admin',
            'lead_limit': -1, 'unlimited': True, 'export_allowed': True, 'max_staff_accounts': 999,
        }
    owner = resolve_owner_for_user(u)
    if not owner:
        return {**empty, 'plan_tier': 'student'}
    owner_verified = (owner.status == 'approved' and bool(owner.is_verified))
    now = timezone.now()
    InstitutionSubscription.objects.filter(
        owner=owner,
        status='active',
        expires_at__isnull=False,
        expires_at__lte=now,
    ).update(status='expired')

    active_paid = (
        InstitutionSubscription.objects.filter(
            owner=owner,
            status='active',
            plan__price_inr__gt=0,
        )
        .filter(Q(expires_at__isnull=True) | Q(expires_at__gt=now))
        .select_related('plan')
        .order_by('-expires_at', '-id')
        .first()
    )

    if active_paid and active_paid.plan:
        check_owner_expiry_alerts(owner, active_paid)
        raw_limit = int(active_paid.custom_max_leads if active_paid.custom_max_leads is not None else active_paid.plan.max_leads)
        unlimited = raw_limit < 0
        used = OwnerLeadAccess.objects.filter(owner=owner, subscription=active_paid).count()
        remaining = None if unlimited else max(0, raw_limit - used)
        over_limit = False if unlimited else (used >= raw_limit)
        return {
            'is_owner': True,
            'is_free': False,
            'is_paid': True,
            'plan_tier': 'paid',
            'plan_name': active_paid.plan.name,
            'plan_started_at': active_paid.started_at.isoformat() if active_paid.started_at else None,
            'plan_expires_at': active_paid.expires_at.isoformat() if active_paid.expires_at else None,
            'subscription': active_paid,
            'lead_limit': None if unlimited else raw_limit,
            'leads_used': used,
            'leads_remaining': remaining,
            'unlimited': unlimited,
            'over_limit': over_limit,
            'upgrade_required': over_limit,
            'export_allowed': bool(getattr(active_paid.plan, 'export_allowed', True)),
            'max_staff_accounts': int(getattr(active_paid.plan, 'max_staff_accounts', 3) or 3),
            'is_trial': bool(getattr(active_paid, 'is_trial', False)),
            'owner_verified': owner_verified,
            'owner_status': owner.status,
            'rejection_reason': owner.rejection_reason or '',
        }

    # Free tier: honor configured Free plan max_leads if an active Free plan exists (default 0)
    free_plan = SubscriptionPlan.objects.filter(is_active=True, price_inr__lte=0).order_by('order', 'id').first()
    free_limit = max(0, int(free_plan.max_leads)) if (free_plan and free_plan.max_leads is not None and int(free_plan.max_leads) >= 0) else 0
    free_used = OwnerLeadAccess.objects.filter(owner=owner, subscription__isnull=True).count()
    free_remaining = max(0, free_limit - free_used)
    return {
        'is_owner': True,
        'is_free': True,
        'is_paid': False,
        'plan_tier': 'free',
        'plan_name': free_plan.name if free_plan else 'Free Plan',
        'plan_started_at': None,
        'plan_expires_at': None,
        'subscription': None,
        'lead_limit': free_limit,
        'leads_used': free_used,
        'leads_remaining': free_remaining,
        'unlimited': False,
        'over_limit': free_used >= free_limit,
        'upgrade_required': free_used >= free_limit,
        'export_allowed': False,
        'max_staff_accounts': int(getattr(free_plan, 'max_staff_accounts', 1) or 1) if free_plan else 1,
        'is_trial': bool(free_plan and getattr(free_plan, 'trial_days', 0) > 0),
        'owner_verified': owner_verified,
        'owner_status': owner.status,
        'rejection_reason': owner.rejection_reason or '',
    }


def unlock_lead_for_owner(owner: InstitutionOwner, lead: CounsellingLead, actor=None) -> dict:
    """Atomically unlock a unique student lead within the owner's configured plan allowance."""
    if not owner:
        return {'unlocked': False, 'error': 'Owner account required.'}
    lead_key = build_unique_lead_key(lead)
    now = timezone.now()

    with transaction.atomic():
        # Lock owner row to serialize concurrent unlock attempts and prevent limit bypass
        locked_owner = InstitutionOwner.objects.select_for_update().get(pk=owner.pk)
        InstitutionSubscription.objects.filter(
            owner=locked_owner,
            status='active',
            expires_at__isnull=False,
            expires_at__lte=now,
        ).update(status='expired')

        active_paid = (
            InstitutionSubscription.objects.select_for_update()
            .filter(owner=locked_owner, status='active', plan__price_inr__gt=0)
            .filter(Q(expires_at__isnull=True) | Q(expires_at__gt=now))
            .select_related('plan')
            .order_by('-expires_at', '-id')
            .first()
        )
        if active_paid and active_paid.plan:
            raw_limit = int(active_paid.custom_max_leads if active_paid.custom_max_leads is not None else active_paid.plan.max_leads)
            unlimited = raw_limit < 0
            existing = OwnerLeadAccess.objects.filter(
                owner=locked_owner, subscription=active_paid, unique_lead_key=lead_key
            ).first()
            if existing:
                used = OwnerLeadAccess.objects.filter(owner=locked_owner, subscription=active_paid).count()
                return {
                    'unlocked': True, 'already_unlocked': True,
                    'lead_limit': None if unlimited else raw_limit,
                    'leads_used': used,
                    'leads_remaining': None if unlimited else max(0, raw_limit - used),
                    'unlimited': unlimited,
                }
            used = OwnerLeadAccess.objects.filter(owner=locked_owner, subscription=active_paid).count()
            if not unlimited and used >= raw_limit:
                check_owner_usage_alerts(locked_owner, active_paid, used, raw_limit)
                return {
                    'unlocked': False,
                    'limit_reached': True,
                    'lead_limit': raw_limit,
                    'leads_used': used,
                    'leads_remaining': 0,
                    'error': f'Lead allowance reached ({used}/{raw_limit} leads used on {active_paid.plan.name}). Upgrade your plan to unlock more student contacts.',
                }
            OwnerLeadAccess.objects.create(
                owner=locked_owner,
                subscription=active_paid,
                lead=lead,
                unique_lead_key=lead_key,
                accessed_by=actor,
            )
            new_used = used + 1
            if not unlimited:
                check_owner_usage_alerts(locked_owner, active_paid, new_used, raw_limit)
            return {
                'unlocked': True, 'already_unlocked': False,
                'lead_limit': None if unlimited else raw_limit,
                'leads_used': new_used,
                'leads_remaining': None if unlimited else max(0, raw_limit - new_used),
                'unlimited': unlimited,
            }

        # Free plan enforcement
        free_plan = SubscriptionPlan.objects.filter(is_active=True, price_inr__lte=0).order_by('order', 'id').first()
        free_limit = max(0, int(free_plan.max_leads)) if (free_plan and free_plan.max_leads is not None and int(free_plan.max_leads) >= 0) else 0
        existing = OwnerLeadAccess.objects.filter(
            owner=locked_owner, subscription__isnull=True, unique_lead_key=lead_key
        ).first()
        if existing:
            used = OwnerLeadAccess.objects.filter(owner=locked_owner, subscription__isnull=True).count()
            return {
                'unlocked': True, 'already_unlocked': True,
                'lead_limit': free_limit, 'leads_used': used,
                'leads_remaining': max(0, free_limit - used), 'unlimited': False,
            }
        used = OwnerLeadAccess.objects.filter(owner=locked_owner, subscription__isnull=True).count()
        if used >= free_limit:
            check_owner_usage_alerts(locked_owner, None, used, free_limit)
            return {
                'unlocked': False,
                'limit_reached': True,
                'lead_limit': free_limit,
                'leads_used': used,
                'leads_remaining': 0,
                'error': 'Your Free Plan lead limit has been reached. Upgrade your plan to unlock full student contact details.',
            }
        OwnerLeadAccess.objects.create(
            owner=locked_owner,
            subscription=None,
            lead=lead,
            unique_lead_key=lead_key,
            accessed_by=actor,
        )
        new_used = used + 1
        check_owner_usage_alerts(locked_owner, None, new_used, free_limit)
        return {
            'unlocked': True, 'already_unlocked': False,
            'lead_limit': free_limit, 'leads_used': new_used,
            'leads_remaining': max(0, free_limit - new_used), 'unlimited': False,
        }


def mask_contact_row(item: dict) -> dict:
    """Mask phone/email as XXXXXX1234 and p******@gmail.com and scrub PII from notes/events."""
    row = dict(item)
    for k in ('phone', 'parent_phone', 'student_phone', 'mobile'):
        if k in row:
            row[k] = mask_phone(row.get(k))
    for k in ('email', 'parent_email', 'student_email'):
        if k in row:
            row[k] = mask_email(row.get(k))
    for k in ('message', 'notes', 'counselling_notes', 'statement_of_purpose'):
        if k in row and isinstance(row.get(k), str):
            row[k] = scrub_pii_text(row.get(k))
    if isinstance(row.get('events'), list):
        safe_events = []
        for ev in row['events']:
            ev_d = dict(ev) if isinstance(ev, dict) else ev
            if isinstance(ev_d, dict) and isinstance(ev_d.get('message'), str):
                ev_d['message'] = scrub_pii_text(ev_d['message'])
            safe_events.append(ev_d)
        row['events'] = safe_events
    row['contact_locked'] = True
    row['is_masked'] = True
    row['plan_tier'] = 'free'
    row['upgrade_required'] = True
    return row


def _no_store_resp(data, status_code=status.HTTP_200_OK):
    resp = Response(data, status=status_code)
    resp['Cache-Control'] = 'no-store, no-cache, must-revalidate, max-age=0'
    return resp


class CampusVisitViewSet(viewsets.ModelViewSet):
    serializer_class = CampusVisitSerializer
    permission_classes = [IsAuthenticated]
    pagination_class = StandardPagination

    def get_queryset(self):
        u = self.request.user
        qs = CampusVisit.objects.select_related('college', 'boarding_school')
        if u.is_superuser or u.is_staff:
            return qs
        owner = resolve_owner_for_user(u)
        if owner:
            owned_col_ids = list(owner.registrations.filter(status='approved', college__isnull=False).values_list('college_id', flat=True))
            owned_sch_ids = list(owner.registrations.filter(status='approved', boarding_school__isnull=False).values_list('boarding_school_id', flat=True))
            return qs.filter(Q(user=u) | Q(college_id__in=owned_col_ids) | Q(boarding_school_id__in=owned_sch_ids))
        return qs.filter(user=u)

    def list(self, request, *args, **kwargs):
        blocked = _assert_owner_verified_for_user(request)
        if blocked:
            return blocked
        access = get_owner_plan_access(request.user)
        queryset = self.filter_queryset(self.get_queryset())
        page = self.paginate_queryset(queryset)
        items = page if page is not None else queryset
        data = self.get_serializer(items, many=True).data
        if access['is_free']:
            data = [mask_contact_row(r) if r.get('user') != request.user.id else r for r in data]
        if page is not None:
            resp = self.get_paginated_response(data)
            resp['Cache-Control'] = 'no-store, no-cache, must-revalidate, max-age=0'
            return resp
        return _no_store_resp(data)

    def retrieve(self, request, *args, **kwargs):
        blocked = _assert_owner_verified_for_user(request)
        if blocked:
            return blocked
        instance = self.get_object()
        data = self.get_serializer(instance).data
        access = get_owner_plan_access(request.user)
        if access['is_free'] and instance.user_id != request.user.id:
            data = mask_contact_row(data)
        return _no_store_resp(data)

    def update(self, request, *args, **kwargs):
        resp = super().update(request, *args, **kwargs)
        access = get_owner_plan_access(request.user)
        if access['is_free'] and isinstance(resp.data, dict) and resp.data.get('user') != request.user.id:
            resp.data = mask_contact_row(resp.data)
        resp['Cache-Control'] = 'no-store, no-cache, must-revalidate, max-age=0'
        return resp

    def perform_create(self, serializer):
        serializer.save(user=self.request.user)


class InstitutionApplicationViewSet(viewsets.ModelViewSet):
    serializer_class = InstitutionApplicationSerializer
    permission_classes = [IsAuthenticated]
    pagination_class = StandardPagination

    def get_queryset(self):
        u = self.request.user
        qs = InstitutionApplication.objects.select_related('college', 'boarding_school')
        if u.is_superuser or u.is_staff:
            return qs
        owner = resolve_owner_for_user(u)
        if owner:
            owned_col_ids = list(owner.registrations.filter(status='approved', college__isnull=False).values_list('college_id', flat=True))
            owned_sch_ids = list(owner.registrations.filter(status='approved', boarding_school__isnull=False).values_list('boarding_school_id', flat=True))
            return qs.filter(Q(user=u) | Q(college_id__in=owned_col_ids) | Q(boarding_school_id__in=owned_sch_ids))
        return qs.filter(user=u)

    def list(self, request, *args, **kwargs):
        blocked = _assert_owner_verified_for_user(request)
        if blocked:
            return blocked
        access = get_owner_plan_access(request.user)
        queryset = self.filter_queryset(self.get_queryset())
        page = self.paginate_queryset(queryset)
        items = page if page is not None else queryset
        data = self.get_serializer(items, many=True).data
        if access['is_free']:
            data = [mask_contact_row(r) if r.get('user') != request.user.id else r for r in data]
        if page is not None:
            resp = self.get_paginated_response(data)
            if isinstance(resp.data, dict):
                resp.data['plan_tier'] = access['plan_tier']
                resp.data['upgrade_required'] = access['is_free']
            resp['Cache-Control'] = 'no-store, no-cache, must-revalidate, max-age=0'
            return resp
        return _no_store_resp(data)

    def retrieve(self, request, *args, **kwargs):
        blocked = _assert_owner_verified_for_user(request)
        if blocked:
            return blocked
        instance = self.get_object()
        data = self.get_serializer(instance).data
        access = get_owner_plan_access(request.user)
        if access['is_free'] and instance.user_id != request.user.id:
            data = mask_contact_row(data)
        return _no_store_resp(data)

    def update(self, request, *args, **kwargs):
        resp = super().update(request, *args, **kwargs)
        access = get_owner_plan_access(request.user)
        if access['is_free'] and isinstance(resp.data, dict) and resp.data.get('user') != request.user.id:
            resp.data = mask_contact_row(resp.data)
        resp['Cache-Control'] = 'no-store, no-cache, must-revalidate, max-age=0'
        return resp

    def perform_create(self, serializer):
        app = serializer.save(user=self.request.user)
        UserNotification.objects.create(
            user=self.request.user,
            title='Application Submitted',
            body=f'Your application for {app.target_programme} has been submitted.',
            link='/account/applications',
        )


class InstitutionReviewViewSet(viewsets.ModelViewSet):
    serializer_class = InstitutionReviewSerializer
    pagination_class = StandardPagination

    def get_permissions(self):
        if self.action in ('list', 'retrieve', 'helpful'):
            return [AllowAny()]
        if self.action in ('approve', 'reject', 'update', 'partial_update'):
            return [IsSuperUserOnly()]
        return [IsAuthenticated()]

    def destroy(self, request, *args, **kwargs):
        obj = self.get_object()
        u = request.user
        if not (u.is_superuser or u.is_staff or obj.user_id == u.id):
            return Response({'error': 'You can only delete your own reviews.'}, status=status.HTTP_403_FORBIDDEN)
        return super().destroy(request, *args, **kwargs)

    def get_queryset(self):
        qs = InstitutionReview.objects.select_related('college', 'boarding_school', 'user')
        college_id = self.request.query_params.get('college')
        school_id = self.request.query_params.get('boarding_school')
        if college_id:
            qs = qs.filter(college_id=college_id)
        if school_id:
            qs = qs.filter(boarding_school_id=school_id)
        u = self.request.user
        if u.is_authenticated and (u.is_superuser or u.is_staff):
            return qs
        if u.is_authenticated:
            owner = resolve_owner_for_user(u)
            if owner:
                return qs.filter(
                    Q(status='approved')
                    | Q(user=u)
                    | Q(college__in=owner.colleges.all())
                    | Q(boarding_school__in=owner.boarding_schools.all())
                ).distinct()
            return qs.filter(Q(status='approved') | Q(user=u))
        return qs.filter(status='approved')

    def _sync_actual_reviews_and_notify(self, rv, action_name: str, before=None):
        from django.core.cache import cache
        from accounts.change_history_views import record_change_and_notify
        from django.db.models import Avg, Count
        from .serializers import clear_aq_request_display_cache
        if rv.boarding_school_id:
            agg = InstitutionReview.objects.filter(boarding_school_id=rv.boarding_school_id, status='approved').aggregate(c=Count('id'), avg=Avg('rating'))
            cnt = int(agg.get('c') or 0)
            avg_r = round(float(agg.get('avg') or 0.0), 1) if cnt > 0 else 0.0
            BoardingSchool.objects.filter(id=rv.boarding_school_id).update(reviews_count=cnt, rating=avg_r)
        if rv.college_id:
            agg = InstitutionReview.objects.filter(college_id=rv.college_id, status='approved').aggregate(c=Count('id'), avg=Avg('rating'))
            cnt = int(agg.get('c') or 0)
            avg_r = round(float(agg.get('avg') or 0.0), 1) if cnt > 0 else 0.0
            College.objects.filter(id=rv.college_id).update(rating=avg_r)
        clear_aq_request_display_cache()
        cache.clear()
        inst = rv.college or rv.boarding_school
        inst_name = inst.name if inst else f'Institution #{rv.college_id or rv.boarding_school_id}'
        owner_ids = []
        if rv.college_id:
            owner_ids = list(InstitutionOwner.objects.filter(colleges__id=rv.college_id, user__isnull=False).values_list('user_id', flat=True))
        elif rv.boarding_school_id:
            owner_ids = list(InstitutionOwner.objects.filter(boarding_schools__id=rv.boarding_school_id, user__isnull=False).values_list('user_id', flat=True))
        after = {
            'college_id': rv.college_id,
            'boarding_school_id': rv.boarding_school_id,
            'reviewer_name': rv.reviewer_name,
            'reviewer_role': rv.reviewer_role,
            'rating': rv.rating,
            'title': rv.title,
            'comment': rv.comment,
            'pros': rv.pros,
            'cons': rv.cons,
            'status': rv.status,
            'owner_reply': rv.owner_reply,
        }
        try:
            record_change_and_notify(
                self.request.user,
                'review',
                rv.id,
                f'Review for {inst_name} ({rv.status})',
                action_name,
                before_data=before,
                after_data=None if action_name == 'delete' else after,
                notify_owners=True,
                notify_admins=True,
                owner_user_ids=owner_ids or None,
                admin_link='/super-admin?tab=reviews',
            )
        except Exception:
            pass

    def perform_create(self, serializer):
        u = self.request.user
        fallback_name = (
            (self.request.data.get('reviewer_name') or '').strip()
            or f'{getattr(u, "first_name", "")} {getattr(u, "last_name", "")}'.strip()
            or getattr(u, 'username', '')
            or getattr(u, 'email', '')
            or 'Verified User'
        )
        if u.is_superuser or u.is_staff:
            st = (self.request.data.get('status') or 'approved').strip()
            rv = serializer.save(user=u, reviewer_name=fallback_name, status=st, is_verified_student=True)
        else:
            rv = serializer.save(user=u, reviewer_name=fallback_name, status='pending', is_verified_student=True)
        self._sync_actual_reviews_and_notify(
            rv,
            'create',
            before={'college_id': rv.college_id, 'boarding_school_id': rv.boarding_school_id},
        )
        try:
            inst = rv.college or rv.boarding_school
            iname = inst.name if inst else 'Institution'
            UserNotification.objects.create(
                user=u,
                title=f'Review Submitted: {iname}',
                body=f'Thank you! Your {rv.rating}/5 review for {iname} was submitted ({rv.status}).',
                link='/account/reviews',
            )
        except Exception:
            pass

    def perform_update(self, serializer):
        inst = serializer.instance
        before = {
            'college_id': inst.college_id, 'boarding_school_id': inst.boarding_school_id,
            'reviewer_name': inst.reviewer_name, 'reviewer_role': inst.reviewer_role,
            'rating': inst.rating, 'title': inst.title, 'comment': inst.comment,
            'pros': inst.pros, 'cons': inst.cons, 'status': inst.status, 'owner_reply': inst.owner_reply,
        }
        rv = serializer.save()
        self._sync_actual_reviews_and_notify(rv, 'update', before=before)

    def perform_destroy(self, instance):
        before = {
            'college_id': instance.college_id, 'boarding_school_id': instance.boarding_school_id,
            'reviewer_name': instance.reviewer_name, 'reviewer_role': instance.reviewer_role,
            'rating': instance.rating, 'title': instance.title, 'comment': instance.comment,
            'pros': instance.pros, 'cons': instance.cons, 'status': instance.status, 'owner_reply': instance.owner_reply,
        }
        col_id = instance.college_id
        bs_id = instance.boarding_school_id
        rid = instance.id
        inst_obj = instance.college or instance.boarding_school
        inst_name = inst_obj.name if inst_obj else f'Institution #{col_id or bs_id}'
        instance.delete()
        from django.db.models import Avg, Count
        from .serializers import clear_aq_request_display_cache
        if bs_id:
            agg = InstitutionReview.objects.filter(boarding_school_id=bs_id, status='approved').aggregate(c=Count('id'), avg=Avg('rating'))
            cnt = int(agg.get('c') or 0)
            avg_r = round(float(agg.get('avg') or 0.0), 1) if cnt > 0 else 0.0
            BoardingSchool.objects.filter(id=bs_id).update(reviews_count=cnt, rating=avg_r)
        if col_id:
            agg = InstitutionReview.objects.filter(college_id=col_id, status='approved').aggregate(c=Count('id'), avg=Avg('rating'))
            cnt = int(agg.get('c') or 0)
            avg_r = round(float(agg.get('avg') or 0.0), 1) if cnt > 0 else 0.0
            College.objects.filter(id=col_id).update(rating=avg_r)
        clear_aq_request_display_cache()
        from django.core.cache import cache
        from accounts.change_history_views import record_change_and_notify
        cache.delete('aq_homepage_aggregate_v1')
        try:
            record_change_and_notify(
                self.request.user,
                'review',
                rid,
                f'Deleted Review for {inst_name}',
                'delete',
                before_data=before,
                after_data=None,
                notify_owners=True,
                notify_admins=True,
                admin_link='/super-admin?tab=reviews',
            )
        except Exception:
            pass

    @action(detail=True, methods=['post'], url_path='helpful')
    def helpful(self, request, pk=None):
        rv = self.get_object()
        rv.helpful_count = (rv.helpful_count or 0) + 1
        rv.save(update_fields=['helpful_count'])
        return Response({'helpful_count': rv.helpful_count})

    @action(detail=True, methods=['post'], url_path='approve')
    def approve(self, request, pk=None):
        rv = self.get_object()
        before = {'college_id': rv.college_id, 'boarding_school_id': rv.boarding_school_id, 'status': rv.status}
        rv.status = 'approved'
        rv.save(update_fields=['status'])
        self._sync_actual_reviews_and_notify(rv, 'update', before=before)
        return Response({'status': 'approved'})

    @action(detail=True, methods=['post'], url_path='reject')
    def reject(self, request, pk=None):
        rv = self.get_object()
        before = {'college_id': rv.college_id, 'boarding_school_id': rv.boarding_school_id, 'status': rv.status}
        rv.status = 'rejected'
        rv.save(update_fields=['status'])
        self._sync_actual_reviews_and_notify(rv, 'update', before=before)
        return Response({'status': 'rejected'})

    @action(detail=True, methods=['post'], url_path='reply', permission_classes=[IsOwnerOrAdmin])
    def reply(self, request, pk=None):
        rv = self.get_object()
        rv.owner_reply = str(request.data.get('reply') or '').strip()
        rv.save(update_fields=['owner_reply'])
        return Response({'owner_reply': rv.owner_reply})


class LeadStageConfigViewSet(viewsets.ModelViewSet):
    queryset = LeadStageConfig.objects.all()
    serializer_class = LeadStageConfigSerializer

    def get_permissions(self):
        if self.action in ('list', 'retrieve'):
            return [AllowAny()]
        return [IsSuperUserOnly()]


class LeadTemplateViewSet(viewsets.ModelViewSet):
    queryset = LeadTemplate.objects.all()
    serializer_class = LeadTemplateSerializer
    permission_classes = [IsOwnerOrAdmin]


class CRMLeadViewSet(viewsets.ModelViewSet):
    serializer_class = EnhancedLeadSerializer
    pagination_class = StandardPagination

    def perform_content_negotiation(self, request, force=False):
        if self.action == 'export_leads' or request.query_params.get('export') or request.query_params.get('format') in ('csv', 'xlsx', 'excel', 'pdf', 'json'):
            renderers = self.get_renderers()
            return (renderers[0], renderers[0].media_type)
        return super().perform_content_negotiation(request, force=force)

    def perform_authentication(self, request):
        if self.action == 'create':
            try:
                super().perform_authentication(request)
            except Exception:
                # Never reject a public counselling lead if a stale/expired JWT is in localStorage
                return
            return
        super().perform_authentication(request)

    def get_permissions(self):
        if self.action == 'create':
            return [AllowAny()]
        return [IsAuthenticated()]

    def get_queryset(self):
        u = self.request.user
        params = self.request.query_params
        trashed = params.get('trashed') in ('1', 'true')
        qs = CounsellingLead.objects.filter(is_merged=False).select_related('college', 'boarding_school', 'assigned_staff', 'assigned_owner').prefetch_related('events')
        qs = qs.filter(deleted_at__isnull=False) if trashed else qs.filter(deleted_at__isnull=True)
        if u.is_superuser or u.is_staff:
            if not u.is_superuser and not (
                user_has_section(u, 'enquiries')
                or user_has_section(u, 'leads')
                or user_has_section(u, 'counsellor-leads')
            ):
                return qs.none()
            bucket = (params.get('followup_bucket') or '').strip().lower()
            if bucket and bucket != 'all':
                today = timezone.localdate()
                if bucket == 'today':
                    qs = qs.filter(next_followup_at__date=today)
                elif bucket == 'previous':
                    qs = qs.filter(next_followup_at__date__lt=today)
                elif bucket == 'next':
                    qs = qs.filter(next_followup_at__date=today + timedelta(days=1))
                elif bucket == 'future':
                    qs = qs.filter(next_followup_at__date__gt=today + timedelta(days=1))
            if params.get('unassigned') in ('1', 'true'):
                qs = qs.filter(assigned_staff__isnull=True)
            if params.get('assigned_staff'):
                qs = qs.filter(assigned_staff_id=params.get('assigned_staff'))
            if params.get('stage'):
                qs = qs.filter(stage=params.get('stage'))
            if params.get('billing_type'):
                qs = qs.filter(billing_type=params.get('billing_type'))
            if params.get('priority'):
                qs = qs.filter(priority=params.get('priority'))
            if params.get('profile_only') in ('1', 'true'):
                qs = qs.filter(Q(is_profile_counselling=True) | Q(college__isnull=False) | Q(boarding_school__isnull=False))
            if params.get('paid_status') in ('paid', 'unpaid'):
                now = timezone.now()
                paid_owner_ids = list(
                    InstitutionSubscription.objects.filter(status='active', plan__price_inr__gt=0)
                    .filter(Q(expires_at__isnull=True) | Q(expires_at__gt=now))
                    .values_list('owner_id', flat=True)
                )
                paid_q = (
                    Q(assigned_owner_id__in=paid_owner_ids)
                    | Q(college__owner_claims__owner_id__in=paid_owner_ids, college__owner_claims__status='approved')
                    | Q(boarding_school__owner_claims__owner_id__in=paid_owner_ids, boarding_school__owner_claims__status='approved')
                )
                qs = qs.filter(paid_q) if params.get('paid_status') == 'paid' else qs.exclude(paid_q)
            if params.get('search'):
                s = params.get('search').strip()
                qs = qs.filter(Q(name__icontains=s) | Q(phone__icontains=s) | Q(email__icontains=s) | Q(city_preference__icontains=s))
            return qs
        owner = self._resolve_owner(u)
        if owner:
            if owner.status != 'approved' or not owner.is_verified:
                return qs.none()
            owned_col_ids = list(owner.registrations.filter(status='approved', college__isnull=False).values_list('college_id', flat=True))
            owned_sch_ids = list(owner.registrations.filter(status='approved', boarding_school__isnull=False).values_list('boarding_school_id', flat=True))
            all_col_ids = set(owned_col_ids)
            all_sch_ids = set(owned_sch_ids)
            owner_qs = qs.filter(Q(assigned_owner=owner) | Q(college_id__in=all_col_ids) | Q(boarding_school_id__in=all_sch_ids))
            if params.get('stage'):
                owner_qs = owner_qs.filter(stage=params.get('stage'))
            if params.get('billing_type'):
                owner_qs = owner_qs.filter(billing_type=params.get('billing_type'))
            if params.get('priority'):
                owner_qs = owner_qs.filter(priority=params.get('priority'))
            s = (params.get('search') or '').strip()
            if s:
                if self._is_free_owner(u):
                    owner_qs = owner_qs.filter(
                        Q(name__icontains=s)
                        | Q(stream_interest__icontains=s)
                        | Q(city_preference__icontains=s)
                    )
                else:
                    owner_qs = owner_qs.filter(
                        Q(name__icontains=s)
                        | Q(phone__icontains=s)
                        | Q(email__icontains=s)
                        | Q(city_preference__icontains=s)
                    )
            return owner_qs
        return qs.filter(user=u)

    def _assert_owner_verified(self, request):
        u = request.user
        if u.is_superuser or u.is_staff:
            return None
        owner = self._resolve_owner(u)
        if owner and (owner.status != 'approved' or not owner.is_verified):
            return _no_store_resp(
                {
                    'error': 'Your owner account is pending Super Admin verification. Complete your profile and wait for verification to access platform leads.',
                    'verification_required': True,
                    'owner_status': owner.status,
                    'rejection_reason': owner.rejection_reason or '',
                },
                status.HTTP_403_FORBIDDEN,
            )
        return None

    def _resolve_owner(self, u):
        return resolve_owner_for_user(u)

    def _is_free_owner(self, u):
        return get_owner_plan_access(u)['is_free']

    def _mask_lead(self, item):
        return mask_contact_row(item)

    def _unlocked_keys_for_owner(self, owner, access: dict) -> set[str]:
        if not owner or access.get('unlimited'):
            return set()
        sub = access.get('subscription')
        qs = OwnerLeadAccess.objects.filter(owner=owner)
        qs = qs.filter(subscription=sub) if sub else qs.filter(subscription__isnull=True)
        return set(qs.values_list('unique_lead_key', flat=True))

    def _apply_entitlement_mask(self, instance: CounsellingLead, row: dict, access: dict, unlocked_keys: set[str]) -> dict:
        if not access.get('is_owner') or access.get('unlimited'):
            out = dict(row)
            out['contact_locked'] = False
            out['is_masked'] = False
            out['plan_tier'] = access['plan_tier']
            out['upgrade_required'] = False
            return out
        lkey = build_unique_lead_key(instance)
        if lkey in unlocked_keys:
            out = dict(row)
            out['contact_locked'] = False
            out['is_masked'] = False
            out['plan_tier'] = access['plan_tier']
            out['upgrade_required'] = False
            return out
        masked = self._mask_lead(row)
        masked['plan_tier'] = access['plan_tier']
        masked['can_unlock'] = (access.get('leads_remaining') or 0) > 0
        masked['upgrade_required'] = not masked['can_unlock']
        return masked

    def retrieve(self, request, *args, **kwargs):
        blocked = _assert_owner_verified_for_user(request)
        if blocked:
            return blocked
        instance = self.get_object()
        data = self.get_serializer(instance).data
        access = get_owner_plan_access(request.user)
        owner = self._resolve_owner(request.user)
        unlocked_keys = self._unlocked_keys_for_owner(owner, access)
        data = self._apply_entitlement_mask(instance, data, access, unlocked_keys)
        return _no_store_resp(data)

    @action(detail=True, methods=['post'], url_path='unlock')
    def unlock(self, request, pk=None):
        """Explicitly unlock a student's contact details if within the owner's configured plan lead allowance."""
        blocked = self._assert_owner_verified(request)
        if blocked:
            return blocked
        lead = self.get_object()
        u = request.user
        if u.is_superuser or u.is_staff:
            data = dict(self.get_serializer(lead).data)
            data['contact_locked'] = False
            data['is_masked'] = False
            return _no_store_resp({'unlocked': True, 'lead': data})
        owner = self._resolve_owner(u)
        if not owner:
            return _no_store_resp({'error': 'Institution owner account required.'}, status.HTTP_403_FORBIDDEN)
        res = unlock_lead_for_owner(owner, lead, actor=u)
        if not res.get('unlocked'):
            return _no_store_resp(
                {
                    'unlocked': False,
                    'limit_reached': True,
                    'upgrade_required': True,
                    'error': res.get('error') or 'Lead allowance reached. Please upgrade your subscription plan.',
                    'lead_limit': res.get('lead_limit'),
                    'leads_used': res.get('leads_used'),
                    'leads_remaining': res.get('leads_remaining', 0),
                },
                status.HTTP_403_FORBIDDEN,
            )
        data = dict(self.get_serializer(lead).data)
        data['contact_locked'] = False
        data['is_masked'] = False
        data['upgrade_required'] = False
        return _no_store_resp({
            'unlocked': True,
            'already_unlocked': res.get('already_unlocked', False),
            'lead_limit': res.get('lead_limit'),
            'leads_used': res.get('leads_used'),
            'leads_remaining': res.get('leads_remaining'),
            'unlimited': res.get('unlimited', False),
            'lead': data,
        })

    def update(self, request, *args, **kwargs):
        blocked = self._assert_owner_verified(request)
        if blocked:
            return blocked
        instance = self.get_object()
        u = request.user
        is_privileged = bool(u.is_superuser or u.is_staff or self._resolve_owner(u))
        if not is_privileged:
            return _no_store_resp({'error': 'Only institution owners or administrators can update enquiry status.'}, status.HTTP_403_FORBIDDEN)
        prev_stage = instance.stage
        prev_notes = instance.notes or ''
        resp = super().update(request, *args, **kwargs)
        instance.refresh_from_db()
        if instance.stage != prev_stage or ((instance.notes or '') != prev_notes and instance.notes):
            if instance.stage in ('converted', 'admitted') and instance.billing_type == 'commission' and instance.commission_status in ('none', ''):
                instance.commission_status = 'pending'
                instance.save(update_fields=['commission_status', 'updated_at'])
            elif prev_stage in ('converted', 'admitted') and instance.stage not in ('converted', 'admitted') and instance.commission_status in ('pending', 'paid'):
                instance.commission_status = 'reversed'
                if not instance.commission_reversal_reason:
                    instance.commission_reversal_reason = f'Stage reverted from {prev_stage} to {instance.stage}'
                instance.save(update_fields=['commission_status', 'commission_reversal_reason', 'updated_at'])
            AuditLog.objects.create(
                actor=u,
                action='lead_update',
                target_type='CounsellingLead',
                target_id=str(instance.id),
                details={'prev_stage': prev_stage, 'new_stage': instance.stage, 'commission_status': instance.commission_status},
            )
            inst_name = (
                instance.college.name if instance.college else
                (instance.boarding_school.name if instance.boarding_school else (instance.stream_interest or 'AdmissionQuest'))
            )
            stage_pretty = str(instance.stage or 'updated').replace('_', ' ').title()
            try:
                LeadEvent.objects.create(
                    lead=instance,
                    actor=u,
                    event_type='stage_change' if instance.stage != prev_stage else 'note',
                    message=instance.notes if (instance.notes and instance.notes != prev_notes) else f'Status updated to {stage_pretty}',
                )
                target_student = instance.user or (User.objects.filter(email__iexact=instance.email).first() if instance.email else None)
                if target_student:
                    UserNotification.objects.create(
                        user=target_student,
                        title=f'Enquiry Update ({inst_name}): {stage_pretty}',
                        body=(instance.notes or f'Your enquiry status is now {stage_pretty}.')[:300],
                        link='/account/enquiries',
                    )
                if instance.email:
                    from accounts.email_templates_service import send_templated_email
                    send_templated_email(
                        key='enquiry_status_update',
                        to_email=instance.email,
                        to_name=instance.name,
                        context={
                            'student_name': instance.name,
                            'college_name': inst_name,
                            'school_name': inst_name,
                            'status': stage_pretty,
                            'response_note': instance.notes or f'Status updated to {stage_pretty}',
                            'profile_url': 'https://www.admissionquest.com/account/enquiries',
                        },
                    )
            except Exception as _upd_err:
                print(f'[CRMLeadViewSet update notify/email note]: {_upd_err}')
        access = get_owner_plan_access(request.user)
        if access.get('is_owner') and isinstance(resp.data, dict):
            unlocked_keys = self._unlocked_keys_for_owner(self._resolve_owner(request.user), access)
            resp.data = self._apply_entitlement_mask(instance, resp.data, access, unlocked_keys)
        resp['Cache-Control'] = 'no-store, no-cache, must-revalidate, max-age=0'
        return resp

    def destroy(self, request, *args, **kwargs):
        blocked = self._assert_owner_verified(request)
        if blocked:
            return blocked
        instance = self.get_object()
        u = request.user
        is_admin = bool(u.is_superuser or u.is_staff)
        permanent = request.query_params.get('permanent') in ('1', 'true')
        if permanent:
            if not is_admin:
                return _no_store_resp({'error': 'Only Super Admin can permanently delete leads.'}, status.HTTP_403_FORBIDDEN)
            lid = instance.id
            lname = instance.name
            instance.delete()
            AuditLog.objects.create(
                actor=u, action='lead_delete_forever', target_type='CounsellingLead',
                target_id=str(lid), details={'name': lname, 'deleted_by': u.email or u.username},
            )
            return Response(status=status.HTTP_204_NO_CONTENT)
        instance.deleted_at = timezone.now()
        instance.deleted_by = u
        instance.save(update_fields=['deleted_at', 'deleted_by', 'updated_at'])
        LeadEvent.objects.create(lead=instance, actor=u, event_type='trashed', message='Lead moved to Trash')
        AuditLog.objects.create(
            actor=u, action='lead_trash', target_type='CounsellingLead',
            target_id=str(instance.id), details={'name': instance.name},
        )
        return Response({'id': instance.id, 'trashed': True})

    @action(detail=True, methods=['post'], url_path='restore')
    def restore(self, request, pk=None):
        blocked = self._assert_owner_verified(request)
        if blocked:
            return blocked
        u = request.user
        instance = CounsellingLead.objects.filter(pk=pk, deleted_at__isnull=False).first()
        if not instance:
            return _no_store_resp({'error': 'Trashed lead not found.'}, status.HTTP_404_NOT_FOUND)
        if not (u.is_superuser or u.is_staff):
            owner = self._resolve_owner(u)
            if not owner:
                return _no_store_resp({'error': 'Permission denied.'}, status.HTTP_403_FORBIDDEN)
            owned_col_ids = set(owner.registrations.filter(status='approved', college__isnull=False).values_list('college_id', flat=True))
            owned_sch_ids = set(owner.registrations.filter(status='approved', boarding_school__isnull=False).values_list('boarding_school_id', flat=True))
            if instance.assigned_owner_id != owner.id and instance.college_id not in owned_col_ids and instance.boarding_school_id not in owned_sch_ids:
                return _no_store_resp({'error': 'Permission denied.'}, status.HTTP_403_FORBIDDEN)
        instance.deleted_at = None
        instance.deleted_by = None
        instance.save(update_fields=['deleted_at', 'deleted_by', 'updated_at'])
        LeadEvent.objects.create(lead=instance, actor=u, event_type='restored', message='Lead restored from Trash')
        AuditLog.objects.create(
            actor=u, action='lead_restore', target_type='CounsellingLead',
            target_id=str(instance.id), details={'name': instance.name},
        )
        return Response({'id': instance.id, 'restored': True})

    @action(detail=True, methods=['post'], url_path='revert-admission')
    def revert_admission(self, request, pk=None):
        blocked = self._assert_owner_verified(request)
        if blocked:
            return blocked
        lead = self.get_object()
        u = request.user
        reason = str(request.data.get('reason') or 'Admission reverted').strip()
        revert_to = str(request.data.get('revert_to') or 'follow_up').strip()
        prev_stage = lead.stage
        lead.stage = revert_to
        if lead.commission_status in ('pending', 'paid'):
            lead.commission_status = 'reversed'
            lead.commission_reversal_reason = reason
        lead.save(update_fields=['stage', 'commission_status', 'commission_reversal_reason', 'updated_at'])
        LeadEvent.objects.create(
            lead=lead, actor=u, event_type='admission_reverted',
            message=f'Admission reverted ({prev_stage} -> {revert_to}): {reason}',
        )
        AuditLog.objects.create(
            actor=u, action='revert_admission', target_type='CounsellingLead',
            target_id=str(lead.id), details={'prev_stage': prev_stage, 'revert_to': revert_to, 'reason': reason, 'commission_status': lead.commission_status},
        )
        return Response({'id': lead.id, 'stage': lead.stage, 'commission_status': lead.commission_status, 'reason': reason})

    @action(detail=False, methods=['get'], url_path='export')
    def export_leads(self, request):
        return self._handle_export(request)

    def _handle_export(self, request):
        blocked = self._assert_owner_verified(request)
        if blocked:
            return blocked
        u = request.user
        access = get_owner_plan_access(u)
        owner = self._resolve_owner(u)
        is_owner = access.get('is_owner', False)
        if is_owner and (access['is_free'] or not access.get('export_allowed', True)):
            return _no_store_resp(
                {'error': 'Lead export is restricted by your current plan. Upgrade your plan to export unlocked leads.'},
                status.HTTP_403_FORBIDDEN,
            )
        queryset = self.filter_queryset(self.get_queryset())
        items = list(queryset[:2000])
        unlocked_keys = self._unlocked_keys_for_owner(owner, access) if is_owner else set()
        if is_owner and not access.get('unlimited'):
            items = [inst for inst in items if build_unique_lead_key(inst) in unlocked_keys]
        serialized = self.get_serializer(items, many=True).data
        headers = ['ID', 'Name', 'Phone', 'Email', 'Institution', 'Billing Type', 'Priority', 'Source', 'Stage', 'Paid/Unpaid', 'Created At']
        row_tuples = []
        for row in serialized:
            inst = row.get('college_name') or row.get('boarding_school_name') or row.get('stream_interest') or ''
            row_tuples.append([
                str(row.get('id', '')),
                str(row.get('name', '')),
                str(row.get('phone', '')),
                str(row.get('email', '')),
                str(inst),
                str(row.get('billing_type', '')),
                str(row.get('priority', '')),
                str(row.get('source', '')),
                str(row.get('stage', '')),
                'Paid' if row.get('owner_is_paid') else 'Unpaid',
                str(row.get('created_at', ''))[:19],
            ])
        fmt = request.query_params.get('export_format') or request.query_params.get('format') or 'csv'
        AuditLog.objects.create(
            actor=u, action='lead_export', target_type='CounsellingLead',
            target_id='bulk', details={'format': fmt, 'count': len(row_tuples)},
        )
        return export_rows_response(fmt, 'admissionquest_leads', 'AdmissionQuest Leads Export', headers, row_tuples, list(serialized))

    def list(self, request, *args, **kwargs):
        blocked = self._assert_owner_verified(request)
        if blocked:
            return blocked
        if request.query_params.get('export') or request.query_params.get('format') in ('csv', 'xlsx', 'excel', 'pdf', 'json'):
            return self._handle_export(request)
        access = get_owner_plan_access(request.user)
        owner = self._resolve_owner(request.user)
        is_owner = access.get('is_owner', False)

        queryset = self.filter_queryset(self.get_queryset())
        total_received = queryset.count()
        unlocked_keys = self._unlocked_keys_for_owner(owner, access) if is_owner else set()

        entitlement_payload = {
            'plan_tier': access['plan_tier'],
            'plan_name': access['plan_name'],
            'plan_started_at': access.get('plan_started_at'),
            'plan_expires_at': access.get('plan_expires_at'),
            'lead_limit': access.get('lead_limit'),
            'leads_used': access.get('leads_used', 0),
            'leads_remaining': access.get('leads_remaining'),
            'leads_received': total_received,
            'unlimited': access.get('unlimited', False),
            'over_limit': access.get('over_limit', False),
            'upgrade_required': access.get('upgrade_required', False),
            'export_allowed': access.get('export_allowed', False),
            'max_staff_accounts': access.get('max_staff_accounts', 1),
            'is_trial': access.get('is_trial', False),
            'owner_verified': access.get('owner_verified', True),
            'owner_status': access.get('owner_status', 'approved'),
        }

        page = self.paginate_queryset(queryset)
        items = list(page) if page is not None else list(queryset[:200])
        serialized = self.get_serializer(items, many=True).data
        rows = [
            self._apply_entitlement_mask(inst, row, access, unlocked_keys)
            for inst, row in zip(items, serialized)
        ]

        if page is not None:
            resp = self.get_paginated_response(rows)
            if isinstance(resp.data, dict):
                resp.data.update(entitlement_payload)
                resp.data['entitlement'] = entitlement_payload
            resp['Cache-Control'] = 'no-store, no-cache, must-revalidate, max-age=0'
            return resp
        return _no_store_resp({
            'count': total_received,
            **entitlement_payload,
            'entitlement': entitlement_payload,
            'results': rows,
        })

    def perform_create(self, serializer):
        u = self.request.user if self.request.user.is_authenticated else None
        is_profile = bool(
            serializer.validated_data.get('college')
            or serializer.validated_data.get('boarding_school')
            or 'profile' in str(serializer.validated_data.get('source') or '').lower()
        )
        auto_owner = serializer.validated_data.get('assigned_owner')
        col = serializer.validated_data.get('college')
        sch = serializer.validated_data.get('boarding_school')
        if not auto_owner and col:
            reg = InstitutionRegistration.objects.filter(college=col, status='approved').select_related('owner').first()
            auto_owner = reg.owner if reg else None
        if not auto_owner and sch:
            reg = InstitutionRegistration.objects.filter(boarding_school=sch, status='approved').select_related('owner').first()
            auto_owner = reg.owner if reg else None
        lead = serializer.save(user=u, is_profile_counselling=is_profile, assigned_owner=auto_owner)
        inst_name = (
            lead.college.name if lead.college else
            (lead.boarding_school.name if lead.boarding_school else (lead.stream_interest or 'AdmissionQuest'))
        )
        # Duplicate check (same phone/email + institution in last 30 days)
        dup_note = ''
        if lead.phone or lead.email:
            dup_q = Q()
            if lead.phone:
                dup_q |= Q(phone=lead.phone)
            if lead.email:
                dup_q |= Q(email__iexact=lead.email)
            existing_dup = CounsellingLead.objects.filter(
                dup_q, deleted_at__isnull=True, is_merged=False,
                college_id=lead.college_id, boarding_school_id=lead.boarding_school_id,
            ).exclude(id=lead.id).order_by('-created_at').first()
            if existing_dup:
                dup_note = f' (Duplicate of Lead #{existing_dup.id})'
        # 1. Lead timeline event & in-app notifications (isolated so errors never block email delivery)
        try:
            LeadEvent.objects.create(lead=lead, actor=u, event_type='created', message=f'Lead created via {lead.source}{dup_note}')
            AuditLog.objects.create(
                actor=u, action='lead_create', target_type='CounsellingLead',
                target_id=str(lead.id), details={'institution': inst_name, 'profile_counselling': is_profile, 'billing_type': lead.billing_type},
            )
            if u and not (u.is_superuser or u.is_staff):
                UserNotification.objects.create(
                    user=u,
                    title=f'Enquiry Submitted: {inst_name}',
                    body=f'Your enquiry for {inst_name} has been received. Track status updates in My Enquiries.',
                    link='/account/enquiries',
                )
            try:
                from accounts.field_approvals import notify_super_admins
                notify_super_admins(
                    title=f'New Counselling Lead: {lead.name}',
                    body=f'{lead.name} ({lead.phone or "No phone"}) enquired for {inst_name} ({lead.stream_interest or lead.city_preference or "General"}).',
                    link='/super-admin?tab=leads',
                    dedup_key=f'lead_superadmin:{lead.id}',
                    event_key='new_enquiry',
                    send_email_alert=True,
                    email_subject=f'New Student Enquiry for {inst_name} — {lead.name}',
                    email_reply_to=(lead.email or '').strip(),
                )
            except Exception as exc:
                print(f'[CRMLeadViewSet super_admin alert error] lead_id={lead.id}: {exc}')

            owner_users = set()
            if lead.assigned_owner and lead.assigned_owner.user:
                owner_users.add(lead.assigned_owner.user)
            if lead.college_id:
                for reg in InstitutionRegistration.objects.filter(college_id=lead.college_id, status='approved').select_related('owner__user'):
                    if reg.owner and reg.owner.user:
                        owner_users.add(reg.owner.user)
            if lead.boarding_school_id:
                for reg in InstitutionRegistration.objects.filter(boarding_school_id=lead.boarding_school_id, status='approved').select_related('owner__user'):
                    if reg.owner and reg.owner.user:
                        owner_users.add(reg.owner.user)
            from accounts.email_service import (
                get_channel_counsellor_emails,
                resolve_aq_counselling_channel,
                send_email,
            )
            from accounts.models import EmailSendLog
            chan_key = resolve_aq_counselling_channel(
                college=getattr(lead, 'college', None),
                boarding_school=getattr(lead, 'boarding_school', None),
                stream=getattr(lead, 'stream_interest', '') or '',
                source_page=getattr(lead, 'source', '') or '',
                is_profile=bool(is_profile),
            )
            notified_emails = set()
            for ou in owner_users:
                UserNotification.objects.create(
                    user=ou,
                    title=f'New Student Lead: {lead.name}',
                    body=f'New counselling enquiry for {inst_name}. View in Leads CRM.',
                    link='/owner/leads',
                )
                if getattr(ou, 'email', ''):
                    try:
                        o_subj = f'New Admission Enquiry for {inst_name} — {lead.name}'
                        o_html = (
                            f'<h3>New Student Enquiry Received</h3>'
                            f'<p><strong>Institution:</strong> {inst_name}</p>'
                            f'<p><strong>Student / Parent:</strong> {lead.name}</p>'
                            f'<p><strong>Interest / City:</strong> {lead.stream_interest or lead.city_preference or "General"}</p>'
                            f'<p><a href="https://www.admissionquest.com/owner/leads">Open Leads CRM</a></p>'
                        )
                        ores = send_email(
                            to_email=ou.email,
                            subject=o_subj,
                            html_content=o_html,
                            to_name=ou.first_name or ou.username,
                            reply_to=(lead.email or '').strip(),
                            channel=chan_key,
                        )
                        notified_emails.add(ou.email.strip().lower())
                        EmailSendLog.objects.create(
                            template_key='owner_new_lead',
                            template_name='Owner New Enquiry Alert',
                            to_email=ou.email,
                            subject=o_subj[:255],
                            status='sent' if ores.get('sent') else (ores.get('mode') or 'failed'),
                            provider_mode=str(ores.get('provider') or ores.get('mode') or 'smtp'),
                            error=str(ores.get('error') or '')[:500],
                            is_test=False,
                        )
                    except Exception:
                        pass
            lead_email_low = (getattr(lead, 'email', '') or '').strip().lower()
            for c_email in get_channel_counsellor_emails(chan_key):
                if c_email.lower() in notified_emails or c_email.lower() == lead_email_low:
                    continue
                try:
                    c_subj = f'[{chan_key.replace("_", " ").title()} Desk] New Lead for {inst_name} — {lead.name}'
                    c_html = (
                        f'<h3>Dedicated Stream Lead Alert ({chan_key})</h3>'
                        f'<p><strong>Institution:</strong> {inst_name}</p>'
                        f'<p><strong>Student / Parent:</strong> {lead.name}</p>'
                        f'<p><strong>Phone / Email:</strong> {lead.phone or "N/A"} | {lead.email or "N/A"}</p>'
                        f'<p><strong>Stream / City:</strong> {lead.stream_interest or "General"} — {lead.city_preference or "India"}</p>'
                        f'<p><a href="https://www.admissionquest.com/super-admin?tab=leads">Open Super Admin Leads</a></p>'
                    )
                    cres = send_email(
                        to_email=c_email,
                        subject=c_subj,
                        html_content=c_html,
                        to_name='Counselling Desk',
                        reply_to=(lead.email or '').strip(),
                        channel=chan_key,
                    )
                    notified_emails.add(c_email.lower())
                    EmailSendLog.objects.create(
                        template_key=f'counsellor_lead_alert:{chan_key}',
                        template_name=f'Counsellor Alert ({chan_key})',
                        to_email=c_email,
                        subject=c_subj[:255],
                        status='sent' if cres.get('sent') else (cres.get('mode') or 'failed'),
                        provider_mode=str(cres.get('provider') or cres.get('mode') or 'smtp'),
                        error=str(cres.get('error') or '')[:500],
                        is_test=False,
                    )
                except Exception:
                    pass
        except Exception as exc:
            print(f'[CRMLeadViewSet notify error] lead_id={lead.id}: {exc}')

        # 2. Transactional confirmation email (always runs independently of notifications)
        if getattr(lead, 'email', ''):
            try:
                from django.utils import timezone as dj_tz
                from accounts.email_service import resolve_aq_counselling_channel
                from accounts.email_templates_service import send_templated_email
                tpl_key = (
                    'counseling_booked'
                    if (getattr(lead, 'college_id', None) or getattr(lead, 'boarding_school_id', None))
                    else 'homepage_counseling_success'
                )
                chan_key = resolve_aq_counselling_channel(
                    college=getattr(lead, 'college', None),
                    boarding_school=getattr(lead, 'boarding_school', None),
                    stream=getattr(lead, 'stream_interest', '') or '',
                    source_page=getattr(lead, 'source', '') or '',
                    is_profile=bool(is_profile),
                )
                send_templated_email(
                    key=tpl_key,
                    to_email=lead.email,
                    to_name=lead.name,
                    channel=chan_key,
                    context={
                        'student_name': lead.name,
                        'college_name': inst_name,
                        'counselor_name': 'AdmissionQuest Counseling Team',
                        'session_date': dj_tz.localdate().strftime('%d %b %Y'),
                        'session_time': 'Within 24 hours',
                        'meeting_link': 'https://www.admissionquest.com/counselling',
                        'profile_url': 'https://www.admissionquest.com',
                    },
                )
            except Exception as exc:
                print(f'[CRMLeadViewSet email error] lead_id={lead.id}: {exc}')

    @action(detail=True, methods=['post'], url_path='add-event')
    def add_event(self, request, pk=None):
        lead = self.get_object()
        ev = LeadEvent.objects.create(
            lead=lead,
            actor=request.user,
            event_type=str(request.data.get('event_type') or 'note'),
            message=str(request.data.get('message') or ''),
        )
        if 'stage' in request.data:
            lead.stage = str(request.data['stage'])
            lead.save(update_fields=['stage', 'updated_at'])
        return Response({'id': ev.id, 'stage': lead.stage})

    @action(detail=True, methods=['post'], url_path='follow-up')
    def student_follow_up(self, request, pk=None):
        """Allow the student/parent who submitted a lead to post a follow-up question to the school/counsellor."""
        lead = self.get_object()
        u = request.user
        is_owner_of_lead = (lead.user_id == u.id) or (u.email and lead.email and lead.email.lower() == u.email.lower())
        if not (is_owner_of_lead or u.is_superuser or u.is_staff):
            return _no_store_resp({'error': 'You can only follow up on your own enquiry.'}, status.HTTP_403_FORBIDDEN)
        text = str(request.data.get('message') or '').strip()
        if not text:
            return _no_store_resp({'error': 'Follow-up message is required.'}, status.HTTP_400_BAD_REQUEST)
        ev = LeadEvent.objects.create(
            lead=lead,
            actor=u,
            event_type='student_followup',
            message=f'Student Follow-Up: {text[:1000]}',
        )
        inst_name = (
            lead.college.name if lead.college else
            (lead.boarding_school.name if lead.boarding_school else (lead.stream_interest or 'Enquiry'))
        )
        owner = lead.assigned_owner
        if not owner and lead.college:
            reg = InstitutionRegistration.objects.filter(college=lead.college, status='approved').select_related('owner__user').first()
            owner = reg.owner if reg else None
        if not owner and lead.boarding_school:
            reg = InstitutionRegistration.objects.filter(boarding_school=lead.boarding_school, status='approved').select_related('owner__user').first()
            owner = reg.owner if reg else None
        if owner and owner.user:
            UserNotification.objects.create(
                user=owner.user,
                title=f'Student Follow-Up ({inst_name}): {lead.name}',
                body=text[:240],
                link='/owner/leads',
            )
        return _no_store_resp({'id': ev.id, 'message': ev.message, 'created_at': ev.created_at}, status.HTTP_201_CREATED)

    @action(detail=False, methods=['get'], url_path='followup-counts')
    def followup_counts(self, request):
        qs = self.get_queryset()
        today = timezone.localdate()
        return Response({
            'all': qs.count(),
            'today': qs.filter(next_followup_at__date=today).count(),
            'previous': qs.filter(next_followup_at__date__lt=today).count(),
            'next': qs.filter(next_followup_at__date=today + timedelta(days=1)).count(),
            'future': qs.filter(next_followup_at__date__gt=today + timedelta(days=1)).count(),
            'unassigned': qs.filter(assigned_staff__isnull=True).count(),
        })

    @action(detail=False, methods=['post'], url_path='bulk-assign')
    def bulk_assign(self, request):
        if not (user_has_section(request.user, 'enquiries') or user_has_section(request.user, 'counsellor-leads')):
            return Response({'error': 'Forbidden'}, status=status.HTTP_403_FORBIDDEN)
        ids = request.data.get('ids') or []
        staff_id = request.data.get('staff_id')
        staff = TeamMember.objects.filter(id=staff_id, scope='admin').first() if staff_id else None
        updated = CounsellingLead.objects.filter(id__in=ids).update(
            assigned_staff=staff,
            assigned_to=staff.name if staff else '',
        )
        return Response({'updated': updated, 'staff_name': staff.name if staff else ''})

    @action(detail=False, methods=['post'], url_path='bulk-unassign')
    def bulk_unassign(self, request):
        if not (user_has_section(request.user, 'enquiries') or user_has_section(request.user, 'counsellor-leads')):
            return Response({'error': 'Forbidden'}, status=status.HTTP_403_FORBIDDEN)
        ids = request.data.get('ids') or []
        updated = CounsellingLead.objects.filter(id__in=ids).update(assigned_staff=None, assigned_to='')
        return Response({'updated': updated})

    @action(detail=False, methods=['post'], url_path='bulk-delete')
    def bulk_delete(self, request):
        if not (user_has_section(request.user, 'enquiries') or user_has_section(request.user, 'counsellor-leads')):
            return Response({'error': 'Forbidden'}, status=status.HTTP_403_FORBIDDEN)
        ids = request.data.get('ids') or []
        deleted, _ = CounsellingLead.objects.filter(id__in=ids).delete()
        return Response({'deleted': deleted})


class SubscriptionPlanViewSet(viewsets.ModelViewSet):
    """
    Full Subscription Plan CRUD + Deactivate/Reactivate + Safe Delete.
    Public can view active plans; Super Admin can create, edit, deactivate/reactivate, and delete plans.
    """
    queryset = SubscriptionPlan.objects.all()
    serializer_class = SubscriptionPlanSerializer

    def get_permissions(self):
        if self.action in ('list', 'retrieve'):
            return [AllowAny()]
        return [IsSuperUserOnly()]

    def get_queryset(self):
        qs = super().get_queryset()
        u = self.request.user
        if u.is_authenticated and (u.is_superuser or u.is_staff):
            return qs
        return qs.filter(is_active=True)

    def perform_create(self, serializer):
        slug = serializer.validated_data.get('slug') or slugify(serializer.validated_data.get('name', 'plan'))
        obj = serializer.save(slug=slug)
        AuditLog.objects.create(
            actor=self.request.user, action='create_plan',
            target_type='SubscriptionPlan', target_id=str(obj.id), details={'name': obj.name},
        )

    @action(detail=True, methods=['post'], url_path='toggle-active')
    def toggle_active(self, request, pk=None):
        plan = self.get_object()
        plan.is_active = not plan.is_active
        plan.save(update_fields=['is_active', 'updated_at'])
        AuditLog.objects.create(
            actor=request.user,
            action='deactivate_plan' if not plan.is_active else 'activate_plan',
            target_type='SubscriptionPlan', target_id=str(plan.id),
            details={'name': plan.name, 'is_active': plan.is_active},
        )
        return Response({'id': plan.id, 'is_active': plan.is_active})

    def destroy(self, request, *args, **kwargs):
        plan = self.get_object()
        if plan.subscriptions.filter(status='active').exists():
            return Response(
                {'error': 'Cannot delete a plan with active subscribers. Deactivate it instead so existing subscribers keep their access.'},
                status=status.HTTP_400_BAD_REQUEST,
            )
        name = plan.name
        pid = plan.id
        plan.delete()
        AuditLog.objects.create(
            actor=request.user, action='delete_plan',
            target_type='SubscriptionPlan', target_id=str(pid), details={'name': name},
        )
        return Response(status=status.HTTP_204_NO_CONTENT)


class InstitutionSubscriptionViewSet(viewsets.ModelViewSet):
    serializer_class = InstitutionSubscriptionSerializer
    permission_classes = [IsOwnerOrAdmin]

    def get_queryset(self):
        u = self.request.user
        qs = InstitutionSubscription.objects.select_related('plan', 'owner', 'college', 'boarding_school')
        if u.is_superuser or u.is_staff:
            return qs
        owner = resolve_owner_for_user(u)
        return qs.filter(owner=owner) if owner else qs.none()

    @action(detail=False, methods=['post'], url_path='razorpay-create-order')
    def razorpay_create_order(self, request):
        import os, json, base64, urllib.request, urllib.error, time
        from .models import PaymentGatewayConfig
        plan_id = request.data.get('plan_id')
        plan = SubscriptionPlan.objects.filter(id=plan_id, is_active=True).first()
        if not plan:
            return Response({'error': 'Selected plan is unavailable or deactivated.'}, status=status.HTTP_400_BAD_REQUEST)
        if float(plan.price_inr or 0) <= 0:
            return Response({'free_plan': True, 'plan_id': plan.id})

        owner = getattr(request.user, 'owner_account', None)
        if not owner:
            owner = InstitutionOwner.objects.create(
                user=request.user,
                organization_name=request.user.get_full_name() or request.user.username,
            )

        gw = (
            PaymentGatewayConfig.objects.filter(gateway='razorpay', is_active=True, owner=owner).order_by('-id').first()
            or PaymentGatewayConfig.objects.filter(gateway='razorpay', is_active=True, owner__isnull=True).order_by('-id').first()
        )
        key_id = (gw.key_id if gw else '') or os.environ.get('RAZORPAY_KEY_ID', '').strip()
        key_secret = (gw.key_secret if gw else '') or os.environ.get('RAZORPAY_KEY_SECRET', '').strip()
        if not key_id or not key_secret:
            return Response(
                {'error': 'Razorpay keys are not configured. Set RAZORPAY_KEY_ID & RAZORPAY_KEY_SECRET in .env or Super Admin Payment Gateways.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        final_inr = float(plan.price_inr)
        coupon_code = str(request.data.get('coupon_code') or '').strip().upper()
        if coupon_code:
            from django.utils import timezone
            from .models import SubscriptionCoupon
            cp = SubscriptionCoupon.objects.filter(code=coupon_code, is_active=True).first()
            if cp and (not cp.valid_until or cp.valid_until >= timezone.now()) and (not cp.max_uses or cp.used_count < cp.max_uses):
                if cp.discount_percent:
                    final_inr = max(1.0, final_inr * (1.0 - (float(cp.discount_percent) / 100.0)))
                elif cp.discount_amount_inr:
                    final_inr = max(1.0, final_inr - float(cp.discount_amount_inr))
        amount_paise = int(round(final_inr * 100))
        receipt = f'aq_sub_{owner.id}_{plan.id}_{int(time.time())}'[:40]
        auth_b64 = base64.b64encode(f'{key_id}:{key_secret}'.encode()).decode()
        req_body = json.dumps({'amount': amount_paise, 'currency': 'INR', 'receipt': receipt}).encode()
        req = urllib.request.Request(
            'https://api.razorpay.com/v1/orders',
            data=req_body,
            headers={'Authorization': f'Basic {auth_b64}', 'Content-Type': 'application/json'},
            method='POST',
        )
        try:
            with urllib.request.urlopen(req, timeout=15) as resp:
                order_data = json.loads(resp.read().decode())
        except urllib.error.HTTPError as he:
            err_body = he.read().decode(errors='ignore')
            return Response({'error': f'Razorpay order creation failed: {err_body}'}, status=status.HTTP_502_BAD_GATEWAY)
        except Exception as exc:
            return Response({'error': f'Razorpay connection error: {str(exc)}'}, status=status.HTTP_502_BAD_GATEWAY)

        order_id = order_data.get('id')
        PaymentRecord.objects.create(
            owner=owner,
            plan=plan,
            amount_inr=round(amount_paise / 100.0, 2),
            payment_method='razorpay',
            transaction_id=order_id,
            status='pending',
        )
        return Response({
            'order_id': order_id,
            'amount': amount_paise,
            'currency': 'INR',
            'key_id': key_id,
            'plan_id': plan.id,
            'plan_name': plan.name,
            'prefill': {
                'name': owner.organization_name or request.user.get_full_name() or request.user.username,
                'email': request.user.email or '',
                'contact': '',
            },
        })

    @action(detail=False, methods=['post'], url_path='razorpay-verify')
    @transaction.atomic
    def razorpay_verify(self, request):
        import os, hmac, hashlib
        from .models import PaymentGatewayConfig
        order_id = str(request.data.get('razorpay_order_id') or '').strip()
        payment_id = str(request.data.get('razorpay_payment_id') or '').strip()
        signature = str(request.data.get('razorpay_signature') or '').strip()
        plan_id = request.data.get('plan_id')
        if not order_id or not payment_id or not signature:
            return Response({'error': 'Missing Razorpay verification fields.'}, status=status.HTTP_400_BAD_REQUEST)

        owner = getattr(request.user, 'owner_account', None)
        if not owner:
            return Response({'error': 'Owner account not found.'}, status=status.HTTP_404_NOT_FOUND)

        gw = (
            PaymentGatewayConfig.objects.filter(gateway='razorpay', is_active=True, owner=owner).order_by('-id').first()
            or PaymentGatewayConfig.objects.filter(gateway='razorpay', is_active=True, owner__isnull=True).order_by('-id').first()
        )
        key_secret = (gw.key_secret if gw else '') or os.environ.get('RAZORPAY_KEY_SECRET', '').strip()
        if not key_secret:
            return Response({'error': 'Razorpay secret key is not configured.'}, status=status.HTTP_400_BAD_REQUEST)

        expected = hmac.new(key_secret.encode(), f'{order_id}|{payment_id}'.encode(), hashlib.sha256).hexdigest()
        if not hmac.compare_digest(expected, signature):
            PaymentRecord.objects.filter(owner=owner, transaction_id=order_id).update(status='failed')
            try:
                if owner.user:
                    UserNotification.objects.create(
                        user=owner.user,
                        title='Payment Failed',
                        body=f'Your Razorpay payment for order {order_id} could not be verified. Your plan was not changed.',
                        link='/owner/billing',
                    )
                    if owner.user.email:
                        from accounts.email_service import send_email
                        from accounts.models import EmailSendLog
                        fres = send_email(
                            to_email=owner.user.email,
                            subject='Payment Failed — AdmissionQuest',
                            html_content=f'<p>Hello {owner.organization_name},</p><p>Your payment attempt for order <strong>{order_id}</strong> failed verification. No plan changes were made.</p>',
                            plain_text=f'Payment attempt for order {order_id} failed verification.',
                        )
                        EmailSendLog.objects.create(
                            template_key='payment_failed',
                            template_name='Payment Verification Failed',
                            to_email=owner.user.email,
                            subject='Payment Failed — AdmissionQuest',
                            status='sent' if fres.get('sent') else (fres.get('mode') or 'failed'),
                            provider_mode=str(fres.get('provider') or fres.get('mode') or 'smtp'),
                            error=str(fres.get('error') or '')[:500],
                            is_test=False,
                            sent_by=request.user,
                        )
            except Exception:
                pass
            return Response({'error': 'Razorpay payment signature verification failed.'}, status=status.HTTP_400_BAD_REQUEST)

        pay = PaymentRecord.objects.filter(owner=owner, transaction_id=order_id).order_by('-id').first()
        plan = (pay.plan if pay else None) or SubscriptionPlan.objects.filter(id=plan_id, is_active=True).first()
        if not plan:
            return Response({'error': 'Subscription plan not found.'}, status=status.HTTP_400_BAD_REQUEST)

        InstitutionSubscription.objects.filter(owner=owner, status='active').update(status='expired')
        days = 30 if plan.billing_cycle == 'monthly' else (90 if plan.billing_cycle == 'quarterly' else 365)
        sub = InstitutionSubscription.objects.create(
            owner=owner,
            plan=plan,
            college_id=request.data.get('college') or None,
            boarding_school_id=request.data.get('boarding_school') or None,
            status='active',
            expires_at=timezone.now() + timedelta(days=days),
        )
        if pay:
            pay.subscription = sub
            pay.transaction_id = payment_id
            pay.status = 'paid'
            pay.save(update_fields=['subscription', 'transaction_id', 'status'])
        else:
            pay = PaymentRecord.objects.create(
                owner=owner,
                subscription=sub,
                plan=plan,
                amount_inr=plan.price_inr,
                payment_method='razorpay',
                transaction_id=payment_id,
                status='paid',
            )
        inv = InvoiceRecord.objects.create(
            payment=pay,
            owner=owner,
            invoice_number=f"INV-{timezone.now().strftime('%Y%m')}-{pay.id:05d}",
            amount_inr=plan.price_inr,
        )
        # Auto-feature institution on paid subscription
        try:
            from sections.models import FeaturedInstitution
            from accounts.models import InstitutionRegistration
            target_college = sub.college
            target_school = sub.boarding_school
            if not target_college and not target_school:
                reg = InstitutionRegistration.objects.filter(owner=owner, status='approved').first()
                if reg:
                    target_college = reg.college
                    target_school = reg.boarding_school
            if target_college:
                College.objects.filter(id=target_college.id).update(is_featured=True)
                if not FeaturedInstitution.objects.filter(college=target_college).exists():
                    sec = (target_college.sections or ['engineering'])[0]
                    FeaturedInstitution.objects.create(
                        college=target_college,
                        section=sec if sec in ('engineering', 'management', 'boarding_school') else 'engineering',
                        badge=f'{plan.name} Partner',
                        is_active=True,
                    )
            elif target_school:
                BoardingSchool.objects.filter(id=target_school.id).update(is_featured=True)
                if not FeaturedInstitution.objects.filter(boarding_school=target_school).exists():
                    FeaturedInstitution.objects.create(
                        boarding_school=target_school,
                        section='boarding_school',
                        badge=f'{plan.name} Partner',
                        is_active=True,
                    )
            from django.core.cache import cache
            cache.delete('aq_homepage_aggregate_v1')
        except Exception:
            pass
        UserNotification.objects.create(
            user=request.user,
            title=f'Plan Activated: {plan.name}',
            body=f'Razorpay payment {payment_id} (₹{plan.price_inr}) verified. Invoice {inv.invoice_number} is ready.',
            link='/owner/billing',
        )
        return Response({
            'status': 'active',
            'subscription_id': sub.id,
            'transaction_id': payment_id,
            'invoice_number': inv.invoice_number,
            'plan': plan.name,
        }, status=status.HTTP_201_CREATED)

    @action(detail=False, methods=['post'], url_path='admin-adjust')
    @transaction.atomic
    def admin_adjust(self, request):
        """Super Admin: change owner plan (upgrade/downgrade), override lead limit, or extend trial/expiry."""
        if not (request.user.is_superuser or request.user.is_staff):
            return Response({'error': 'Super Admin access required.'}, status=status.HTTP_403_FORBIDDEN)
        owner_id = request.data.get('owner_id')
        owner = InstitutionOwner.objects.filter(pk=owner_id).select_related('user').first()
        if not owner:
            return Response({'error': 'Owner not found.'}, status=status.HTTP_404_NOT_FOUND)
        plan_id = request.data.get('plan_id')
        custom_max_leads = request.data.get('custom_max_leads')
        extend_days = request.data.get('extend_days')
        is_trial = request.data.get('is_trial')

        sub = (
            InstitutionSubscription.objects.filter(owner=owner, status='active')
            .select_related('plan')
            .order_by('-expires_at', '-id')
            .first()
        )
        if plan_id:
            plan = SubscriptionPlan.objects.filter(pk=plan_id).first()
            if not plan:
                return Response({'error': 'Plan not found.'}, status=status.HTTP_404_NOT_FOUND)
            InstitutionSubscription.objects.filter(owner=owner, status='active').update(status='expired')
            days = int(extend_days) if extend_days is not None else (30 if plan.billing_cycle == 'monthly' else (90 if plan.billing_cycle == 'quarterly' else 365))
            sub = InstitutionSubscription.objects.create(
                owner=owner,
                plan=plan,
                status='active',
                expires_at=timezone.now() + timedelta(days=max(1, days)),
                custom_max_leads=int(custom_max_leads) if custom_max_leads not in (None, '') else None,
                is_trial=bool(is_trial) if is_trial is not None else (plan.trial_days > 0),
            )
        elif sub:
            fields = []
            if custom_max_leads not in (None, ''):
                sub.custom_max_leads = int(custom_max_leads)
                fields.append('custom_max_leads')
            if extend_days not in (None, ''):
                base = sub.expires_at if (sub.expires_at and sub.expires_at > timezone.now()) else timezone.now()
                sub.expires_at = base + timedelta(days=int(extend_days))
                fields.append('expires_at')
            if is_trial is not None:
                sub.is_trial = bool(is_trial)
                fields.append('is_trial')
            if fields:
                sub.save(update_fields=fields)
        else:
            return Response({'error': 'Provide plan_id to assign a plan to this owner.'}, status=status.HTTP_400_BAD_REQUEST)

        AuditLog.objects.create(
            actor=request.user,
            action='admin_plan_adjust',
            target_type='InstitutionOwner',
            target_id=str(owner.id),
            details={
                'plan': sub.plan.name if sub.plan else '',
                'custom_max_leads': sub.custom_max_leads,
                'expires_at': sub.expires_at.isoformat() if sub.expires_at else None,
                'is_trial': sub.is_trial,
            },
        )
        if owner.user:
            UserNotification.objects.create(
                user=owner.user,
                title=f'Subscription Updated by Admin: {sub.plan.name}',
                body=f'Your plan ({sub.plan.name}) was updated. Valid until {sub.expires_at.strftime("%d %b %Y") if sub.expires_at else "Unlimited"}.',
                link='/owner/billing',
            )
        return Response({
            'status': 'updated',
            'subscription_id': sub.id,
            'plan': sub.plan.name,
            'custom_max_leads': sub.custom_max_leads,
            'expires_at': sub.expires_at.isoformat() if sub.expires_at else None,
        })

    @action(detail=False, methods=['post'], url_path='test-checkout')
    @transaction.atomic
    def test_checkout(self, request):
        """
        Activate a subscription plan ONLY when free, requested by Super Admin, or backed by a verified paid PaymentRecord.
        Prevents unverified frontend paid-plan bypasses.
        """
        plan_id = request.data.get('plan_id')
        plan = SubscriptionPlan.objects.filter(id=plan_id, is_active=True).first()
        if not plan:
            return Response({'error': 'Selected plan is unavailable or deactivated.'}, status=status.HTTP_400_BAD_REQUEST)

        owner = getattr(request.user, 'owner_account', None)
        if not owner:
            owner = InstitutionOwner.objects.create(
                user=request.user,
                organization_name=request.user.get_full_name() or request.user.username,
            )

        is_admin = bool(request.user.is_superuser or request.user.is_staff)
        if float(plan.price_inr or 0) > 0 and not is_admin:
            verified_txn = str(request.data.get('transaction_id') or '').strip()
            has_verified_payment = bool(
                verified_txn
                and PaymentRecord.objects.filter(
                    owner=owner,
                    plan=plan,
                    transaction_id=verified_txn,
                    status='paid',
                ).exists()
            )
            if not has_verified_payment:
                return Response(
                    {
                        'error': 'Verified payment is required to activate a paid subscription plan. Complete checkout via the payment gateway or contact Super Admin.',
                        'payment_required': True,
                    },
                    status=status.HTTP_402_PAYMENT_REQUIRED,
                )

        # Expire previous active subscriptions for this owner
        InstitutionSubscription.objects.filter(owner=owner, status='active').update(status='expired')

        days = 30 if plan.billing_cycle == 'monthly' else (90 if plan.billing_cycle == 'quarterly' else 365)
        sub = InstitutionSubscription.objects.create(
            owner=owner,
            plan=plan,
            college_id=request.data.get('college') or None,
            boarding_school_id=request.data.get('boarding_school') or None,
            status='active',
            expires_at=timezone.now() + timedelta(days=days),
        )
        is_free_tier = float(plan.price_inr or 0) <= 0
        txn_id = f"{'FREE' if is_free_tier else 'ADM'}-{uuid.uuid4().hex[:10].upper()}"
        pay = PaymentRecord.objects.create(
            owner=owner,
            subscription=sub,
            plan=plan,
            amount_inr=plan.price_inr,
            payment_method='free_activation' if is_free_tier else ('admin_assigned' if is_admin else 'verified'),
            transaction_id=txn_id,
            status='paid',
            is_sandbox=False,
        )
        inv = InvoiceRecord.objects.create(
            payment=pay,
            owner=owner,
            invoice_number=f"INV-{timezone.now().strftime('%Y%m')}-{pay.id:05d}",
            amount_inr=plan.price_inr,
        )
        # Auto-add to Featured when a paid subscription is activated (Super Admin can still add/remove anytime)
        if float(plan.price_inr or 0) > 0:
            try:
                from sections.models import FeaturedInstitution
                from accounts.models import InstitutionRegistration
                target_college = sub.college
                target_school = sub.boarding_school
                if not target_college and not target_school:
                    reg = InstitutionRegistration.objects.filter(owner=owner, status='approved').first()
                    if reg:
                        target_college = reg.college
                        target_school = reg.boarding_school
                if target_college:
                    College.objects.filter(id=target_college.id).update(is_featured=True)
                    if not FeaturedInstitution.objects.filter(college=target_college).exists():
                        sec = (target_college.sections or ['engineering'])[0]
                        FeaturedInstitution.objects.create(
                            college=target_college,
                            section=sec if sec in ('engineering', 'management', 'boarding_school') else 'engineering',
                            badge=f'{plan.name} Partner',
                            is_active=True,
                        )
                elif target_school:
                    BoardingSchool.objects.filter(id=target_school.id).update(is_featured=True)
                    if not FeaturedInstitution.objects.filter(boarding_school=target_school).exists():
                        FeaturedInstitution.objects.create(
                            boarding_school=target_school,
                            section='boarding_school',
                            badge=f'{plan.name} Partner',
                            is_active=True,
                        )
            except Exception:
                pass
        UserNotification.objects.create(
            user=request.user,
            title=f'Plan Activated: {plan.name}',
            body=f'Payment {txn_id} (₹{plan.price_inr}) succeeded. Invoice {inv.invoice_number} is ready. Valid until {sub.expires_at.strftime("%d %b %Y")}.',
            link='/owner/billing',
        )
        try:
            from accounts.email_templates_service import send_templated_email
            from django.contrib.auth.models import User as AuthUser
            if request.user.email:
                send_templated_email(
                    key='payment_receipt',
                    to_email=request.user.email,
                    context={
                        'owner_name': owner.organization_name or request.user.get_full_name() or request.user.email,
                        'plan_name': plan.name,
                        'amount': f'₹{plan.price_inr}',
                        'transaction_id': str(txn_id),
                        'invoice_number': str(inv.invoice_number),
                        'valid_until': sub.expires_at.strftime('%d %b %Y'),
                        'profile_url': 'https://www.admissionquest.com/owner/billing',
                    },
                    sent_by=request.user,
                )
            for admin_u in AuthUser.objects.filter(Q(is_superuser=True) | Q(is_staff=True), is_active=True):
                UserNotification.objects.create(
                    user=admin_u,
                    title=f'Plan Payment: {owner.organization_name} ({plan.name})',
                    body=f'₹{plan.price_inr} · Invoice {inv.invoice_number} · Txn {txn_id}',
                    link='/super-admin?tab=billing',
                )
        except Exception:
            pass
        return Response({
            'status': 'active',
            'subscription_id': sub.id,
            'transaction_id': txn_id,
            'invoice_number': inv.invoice_number,
            'plan': plan.name,
        }, status=status.HTTP_201_CREATED)

    @action(detail=False, methods=['post'], url_path='deactivate', permission_classes=[IsAuthenticated])
    def deactivate_plan(self, request):
        """Allow an institution owner (or active owner team member) to deactivate/cancel their active subscription plan."""
        from accounts.models import InstitutionRegistration, TeamMember
        owner = getattr(request.user, 'owner_account', None)
        if not owner:
            tm = TeamMember.objects.select_related('owner').filter(user=request.user, scope='owner', is_active=True).first()
            owner = tm.owner if tm else None
        if not owner:
            return Response({'error': 'Owner portal access required.'}, status=status.HTTP_403_FORBIDDEN)
        active_subs = list(InstitutionSubscription.objects.filter(owner=owner, status='active'))
        if not active_subs:
            return Response({'message': 'No active subscription to deactivate.', 'deactivated': 0})
        from sections.models import FeaturedInstitution
        for s in active_subs:
            s.status = 'cancelled'
            s.save(update_fields=['status'])
            if s.college_id:
                College.objects.filter(id=s.college_id).update(is_featured=False)
                FeaturedInstitution.objects.filter(college_id=s.college_id).delete()
            if s.boarding_school_id:
                BoardingSchool.objects.filter(id=s.boarding_school_id).update(is_featured=False)
                FeaturedInstitution.objects.filter(boarding_school_id=s.boarding_school_id).delete()
        reg = InstitutionRegistration.objects.filter(owner=owner, status='approved').first()
        if reg:
            if reg.college_id:
                College.objects.filter(id=reg.college_id).update(is_featured=False)
                FeaturedInstitution.objects.filter(college_id=reg.college_id).delete()
            if reg.boarding_school_id:
                BoardingSchool.objects.filter(id=reg.boarding_school_id).update(is_featured=False)
                FeaturedInstitution.objects.filter(boarding_school_id=reg.boarding_school_id).delete()
        UserNotification.objects.create(
            user=request.user,
            title='Subscription Plan Deactivated',
            body='Your active subscription plan has been deactivated. Your account is now on the Free tier.',
            link='/owner/subscription',
        )
        return Response({'deactivated': len(active_subs), 'status': 'cancelled'})


class PaymentRecordViewSet(viewsets.ReadOnlyModelViewSet):
    serializer_class = PaymentRecordSerializer
    permission_classes = [IsOwnerOrAdmin]

    def get_queryset(self):
        u = self.request.user
        qs = PaymentRecord.objects.select_related('plan', 'owner')
        if u.is_superuser or u.is_staff:
            return qs
        owner = resolve_owner_for_user(u)
        return qs.filter(owner=owner) if owner else qs.none()

    @action(detail=True, methods=['post'], url_path='refund', permission_classes=[IsSuperUserOnly])
    @transaction.atomic
    def refund(self, request, pk=None):
        pay = self.get_object()
        if pay.status == 'refunded':
            return Response({'error': 'Already refunded.'}, status=status.HTTP_400_BAD_REQUEST)
        pay.status = 'refunded'
        pay.save(update_fields=['status'])
        if pay.subscription:
            pay.subscription.status = 'cancelled'
            pay.subscription.save(update_fields=['status'])
        ref = RefundRecord.objects.create(
            payment=pay,
            amount_inr=pay.amount_inr,
            reason=str(request.data.get('reason') or 'Super Admin refund'),
            status='processed',
        )
        return Response({'status': 'refunded', 'refund_id': ref.id})


class InvoiceRecordViewSet(viewsets.ReadOnlyModelViewSet):
    serializer_class = InvoiceRecordSerializer
    permission_classes = [IsOwnerOrAdmin]

    def get_queryset(self):
        u = self.request.user
        qs = InvoiceRecord.objects.select_related('owner', 'payment', 'payment__plan')
        if u.is_superuser or u.is_staff:
            return qs
        owner = resolve_owner_for_user(u)
        return qs.filter(owner=owner) if owner else qs.none()


class RefundRecordViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = RefundRecord.objects.select_related('payment').all()
    serializer_class = RefundRecordSerializer
    permission_classes = [IsSuperUserOnly]


class ClaimInfoAPIView(views.APIView):
    """Public authoritative institution lookup for Claim School form auto-prefill & field locking."""
    permission_classes = [AllowAny]

    def get(self, request):
        kind = (request.query_params.get('kind') or '').strip().lower()
        inst_id = (request.query_params.get('id') or '').strip()
        slug = (request.query_params.get('slug') or '').strip()

        inst = None
        resolved_kind = kind
        if kind == 'boarding_school' or not kind:
            if inst_id.isdigit():
                inst = BoardingSchool.objects.filter(id=int(inst_id)).first()
            elif slug:
                inst = BoardingSchool.objects.filter(slug=slug).first()
            if inst:
                resolved_kind = 'boarding_school'
        if not inst and (kind == 'college' or not kind):
            if inst_id.isdigit():
                inst = College.objects.filter(id=int(inst_id)).first()
            elif slug:
                inst = College.objects.filter(slug=slug).first()
            if inst:
                resolved_kind = 'college'

        if not inst:
            return Response({'error': 'Institution not found.'}, status=status.HTTP_404_NOT_FOUND)

        reg_qs = (
            InstitutionRegistration.objects.filter(boarding_school=inst)
            if resolved_kind == 'boarding_school'
            else InstitutionRegistration.objects.filter(college=inst)
        )
        already_claimed = reg_qs.filter(status='approved').exists()
        has_pending = reg_qs.filter(status='pending').exists()
        image = getattr(inst, 'cover_image_url', '') or getattr(inst, 'logo_url', '') or ''
        section = (
            'boarding_school'
            if resolved_kind == 'boarding_school'
            else ((getattr(inst, 'sections', None) or ['engineering'])[0])
        )
        return _no_store_resp({
            'id': inst.id,
            'slug': inst.slug,
            'kind': resolved_kind,
            'section': section,
            'name': inst.name or '',
            'state': inst.state or '',
            'district': getattr(inst, 'district', '') or '',
            'city': inst.city or '',
            'locality': inst.locality or '',
            'address': inst.address or '',
            'pincode': inst.pincode or '',
            'website': inst.website or '',
            'image': image,
            'already_claimed': already_claimed,
            'has_pending_claim': has_pending,
            'claim_eligible': not already_claimed,
        })


class OwnerOverviewAPIView(views.APIView):
    """Fast single-pass aggregated owner overview to ensure instant first-login load."""
    permission_classes = [IsOwnerOrAdmin]

    def get(self, request):
        from django.db.models import Avg, Count
        from django.db.models.functions import TruncDate

        owner = resolve_owner_for_user(request.user)
        if not owner:
            return _no_store_resp({
                'institutions': [], 'leads_count': 0, 'applications_count': 0,
                'visits_count': 0, 'reviews_count': 0, 'active_subscription': None,
            })

        reg_rows = list(
            owner.registrations.values('id', 'status', 'college_id', 'boarding_school_id')
        )
        col_ids = [r['college_id'] for r in reg_rows if r['status'] == 'approved' and r['college_id']]
        sch_ids = [r['boarding_school_id'] for r in reg_rows if r['status'] == 'approved' and r['boarding_school_id']]
        has_approved_reg = any(r['status'] == 'approved' for r in reg_rows)
        has_pending_reg = any(r['status'] == 'pending' for r in reg_rows)
        is_fully_approved = (owner.status == 'approved' and bool(owner.is_verified)) or has_approved_reg
        if is_fully_approved:
            effective_status = 'approved'
        elif owner.status in ('rejected', 'suspended') or (reg_rows and not has_pending_reg and not has_approved_reg):
            effective_status = 'rejected'
        else:
            effective_status = 'pending'

        access = get_owner_plan_access(request.user)
        active_sub = access['subscription']

        lead_filter = Q(assigned_owner=owner)
        if col_ids:
            lead_filter |= Q(college_id__in=col_ids)
        if sch_ids:
            lead_filter |= Q(boarding_school_id__in=sch_ids)
        leads_qs = CounsellingLead.objects.filter(is_merged=False).filter(lead_filter)

        inst_filter = Q(pk__in=[])
        if col_ids:
            inst_filter |= Q(college_id__in=col_ids)
        if sch_ids:
            inst_filter |= Q(boarding_school_id__in=sch_ids)

        apps_qs = InstitutionApplication.objects.filter(inst_filter)
        visits_qs = CampusVisit.objects.filter(inst_filter)
        reviews_qs = InstitutionReview.objects.filter(inst_filter)

        # Single-pass stage aggregation instead of 6 separate COUNT queries
        stage_counts_raw = dict(leads_qs.values('stage').annotate(c=Count('id')).values_list('stage', 'c'))
        stages = ['new', 'contacted', 'counselled', 'applied', 'enrolled', 'lost']
        stage_breakdown = {st: int(stage_counts_raw.get(st, 0)) for st in stages}
        leads_count = sum(int(v) for v in stage_counts_raw.values())

        apps_count = apps_qs.count() if (col_ids or sch_ids) else 0
        visits_count = visits_qs.count() if (col_ids or sch_ids) else 0
        rev_agg = reviews_qs.aggregate(c=Count('id'), avg=Avg('rating')) if (col_ids or sch_ids) else {'c': 0, 'avg': 0.0}
        reviews_count = int(rev_agg['c'] or 0)
        avg_rating = round(float(rev_agg['avg'] or 0.0), 1)

        converted = stage_breakdown.get('applied', 0) + stage_breakdown.get('enrolled', 0) + apps_count
        conversion_rate = f'{min(100.0, (converted / leads_count) * 100):.1f}%' if leads_count > 0 else '0.0%'

        # Single grouped 7-day trend query per table (3 queries instead of 21 sequential queries)
        today = timezone.localdate()
        start_dt = timezone.now() - timedelta(days=7)
        leads_by_day = {
            str(r['d']): r['c']
            for r in leads_qs.filter(created_at__gte=start_dt).annotate(d=TruncDate('created_at')).values('d').annotate(c=Count('id'))
        }
        apps_by_day = {
            str(r['d']): r['c']
            for r in apps_qs.filter(created_at__gte=start_dt).annotate(d=TruncDate('created_at')).values('d').annotate(c=Count('id'))
        } if (col_ids or sch_ids) else {}
        visits_by_day = {
            str(r['d']): r['c']
            for r in visits_qs.filter(created_at__gte=start_dt).annotate(d=TruncDate('created_at')).values('d').annotate(c=Count('id'))
        } if (col_ids or sch_ids) else {}

        trends_7d = []
        for offset in range(6, -1, -1):
            d = today - timedelta(days=offset)
            ds = d.strftime('%Y-%m-%d')
            trends_7d.append({
                'date': ds,
                'label': d.strftime('%d %b'),
                'leads': int(leads_by_day.get(ds, 0)),
                'applications': int(apps_by_day.get(ds, 0)),
                'visits': int(visits_by_day.get(ds, 0)),
            })

        return _no_store_resp({
            'owner': {
                'id': owner.id,
                'organization_name': owner.organization_name,
                'status': effective_status,
                'is_verified': bool(owner.is_verified or has_approved_reg),
            },
            'registrations_count': len(reg_rows),
            'approved_count': len(col_ids) + len(sch_ids),
            'leads_count': leads_count,
            'total_leads': leads_count,
            'new_leads_count': stage_breakdown['new'],
            'applications_count': apps_count,
            'total_applications': apps_count,
            'visits_count': visits_count,
            'reviews_count': reviews_count,
            'avg_rating': avg_rating,
            'conversion_rate': conversion_rate,
            'stage_breakdown': stage_breakdown,
            'trends_7d': trends_7d,
            'is_paid_plan': access['is_paid'],
            'is_free_plan': access['is_free'],
            'plan_tier': access['plan_tier'],
            'plan_name': access['plan_name'],
            'plan_started_at': access.get('plan_started_at'),
            'plan_expires_at': access['plan_expires_at'],
            'lead_entitlement': {
                'plan_name': access['plan_name'],
                'plan_tier': access['plan_tier'],
                'lead_limit': access.get('lead_limit'),
                'leads_used': access.get('leads_used', 0),
                'leads_remaining': access.get('leads_remaining'),
                'leads_received': leads_count,
                'unlimited': access.get('unlimited', False),
                'over_limit': access.get('over_limit', False),
                'started_at': access.get('plan_started_at'),
                'expires_at': access.get('plan_expires_at'),
            },
            'generated_at': timezone.now().isoformat(),
            'active_subscription': InstitutionSubscriptionSerializer(active_sub).data if active_sub else None,
        })


class BDMLeadViewSet(viewsets.ModelViewSet):
    queryset = BDMLead.objects.select_related('assigned_staff').all()
    serializer_class = BDMLeadSerializer
    permission_classes = [HasSectionPermission('bdm-leads')]
    pagination_class = StandardPagination

    def get_queryset(self):
        qs = super().get_queryset()
        params = self.request.query_params
        bucket = (params.get('followup_bucket') or '').strip().lower()
        if bucket and bucket != 'all':
            today = timezone.localdate()
            if bucket == 'today':
                qs = qs.filter(next_followup_at__date=today)
            elif bucket == 'previous':
                qs = qs.filter(next_followup_at__date__lt=today)
            elif bucket == 'next':
                qs = qs.filter(next_followup_at__date=today + timedelta(days=1))
            elif bucket == 'future':
                qs = qs.filter(next_followup_at__date__gt=today + timedelta(days=1))
        if params.get('status') and params.get('status') != 'all':
            qs = qs.filter(status=params.get('status'))
        if params.get('unassigned') in ('1', 'true'):
            qs = qs.filter(assigned_staff__isnull=True)
        if params.get('assigned_staff'):
            qs = qs.filter(assigned_staff_id=params.get('assigned_staff'))
        if params.get('search'):
            s = params.get('search').strip()
            qs = qs.filter(
                Q(institution_name__icontains=s)
                | Q(contact_person__icontains=s)
                | Q(email__icontains=s)
                | Q(phone__icontains=s)
                | Q(city__icontains=s)
            )
        return qs

    @action(detail=False, methods=['get'], url_path='summary')
    def summary(self, request):
        qs = BDMLead.objects.all()
        today = timezone.localdate()
        status_counts = {key: qs.filter(status=key).count() for key, _ in BDMLead.STATUS_CHOICES}
        return Response({
            'all': qs.count(),
            'unassigned': qs.filter(assigned_staff__isnull=True).count(),
            'today': qs.filter(next_followup_at__date=today).count(),
            'previous': qs.filter(next_followup_at__date__lt=today).count(),
            'next': qs.filter(next_followup_at__date=today + timedelta(days=1)).count(),
            'future': qs.filter(next_followup_at__date__gt=today + timedelta(days=1)).count(),
            'status_counts': status_counts,
        })

    @action(detail=False, methods=['post'], url_path='bulk-assign')
    def bulk_assign(self, request):
        ids = request.data.get('ids') or []
        staff_id = request.data.get('staff_id')
        staff = TeamMember.objects.filter(id=staff_id, scope='admin').first() if staff_id else None
        updated = BDMLead.objects.filter(id__in=ids).update(assigned_staff=staff)
        return Response({'updated': updated, 'staff_name': staff.name if staff else ''})

    @action(detail=False, methods=['post'], url_path='bulk-unassign')
    def bulk_unassign(self, request):
        ids = request.data.get('ids') or []
        updated = BDMLead.objects.filter(id__in=ids).update(assigned_staff=None)
        return Response({'updated': updated})

    @action(detail=False, methods=['post'], url_path='bulk-delete')
    def bulk_delete(self, request):
        ids = request.data.get('ids') or []
        deleted, _ = BDMLead.objects.filter(id__in=ids).delete()
        return Response({'deleted': deleted})

    @action(detail=False, methods=['post'], url_path='bulk-status')
    def bulk_status(self, request):
        ids = request.data.get('ids') or []
        new_status = request.data.get('status')
        updated = BDMLead.objects.filter(id__in=ids).update(status=new_status)
        return Response({'updated': updated})


class SalesReportView(views.APIView):
    """Super Admin Sales Report across all subscription payments & plan activations."""
    permission_classes = [HasSectionPermission('plans')]

    def get(self, request):
        search = (request.query_params.get('search') or '').strip().lower()
        status_f = (request.query_params.get('status') or '').strip().lower()
        date_from = (request.query_params.get('date_from') or '').strip()
        date_to = (request.query_params.get('date_to') or '').strip()

        include_sandbox = str(request.query_params.get('include_sandbox') or '').lower() in ('1', 'true', 'yes')
        qs = PaymentRecord.objects.select_related(
            'owner', 'owner__user', 'plan', 'subscription', 'subscription__college', 'subscription__boarding_school'
        ).order_by('-created_at')
        if not include_sandbox:
            qs = qs.filter(is_sandbox=False)

        if date_from:
            qs = qs.filter(created_at__date__gte=date_from)
        if date_to:
            qs = qs.filter(created_at__date__lte=date_to)
        if status_f and status_f != 'all':
            qs = qs.filter(status=status_f)

        rows = []
        total_revenue = 0
        for pay in qs:
            sub = pay.subscription
            inst_name = ''
            if sub and sub.college:
                inst_name = sub.college.name
            elif sub and sub.boarding_school:
                inst_name = sub.boarding_school.name
            elif pay.owner:
                inst_name = pay.owner.organization_name or (pay.owner.user.email if pay.owner.user else '')
            elif pay.payer_name or pay.payer_email:
                inst_name = f'{pay.payer_name or "Direct Payer"}{f" ({pay.payer_email})" if pay.payer_email else ""}'

            plan_name = pay.plan.name if pay.plan else 'Custom Plan'
            if search and search not in inst_name.lower() and search not in plan_name.lower() and search not in (pay.transaction_id or '').lower():
                continue

            is_current = bool(sub and sub.status == 'active' and (not sub.expires_at or sub.expires_at > timezone.now()))
            if pay.status == 'paid':
                total_revenue += int(pay.amount_inr or 0)

            rows.append({
                'id': pay.id,
                'transaction_id': pay.transaction_id,
                'institution_name': inst_name or '—',
                'owner_id': pay.owner_id,
                'owner_name': (pay.owner.user.get_full_name() if pay.owner and pay.owner.user else '') or pay.payer_name,
                'owner_email': (pay.owner.user.email if pay.owner and pay.owner.user else '') or pay.payer_email,
                'plan_name': plan_name,
                'payment_mode': pay.gateway_provider or pay.payment_method,
                'utr_number': pay.utr_number,
                'is_sandbox': pay.is_sandbox,
                'activated_at': sub.started_at if sub else pay.created_at,
                'expires_at': sub.expires_at if sub else None,
                'duration': pay.plan.billing_cycle if pay.plan else 'yearly',
                'amount_inr': int(pay.amount_inr or 0),
                'grand_total_inr': int(pay.amount_inr or 0),
                'is_current_plan': is_current,
                'status': pay.status,
            })

        return Response({
            'count': len(rows),
            'total_revenue_inr': total_revenue,
            'active_subscriptions': InstitutionSubscription.objects.filter(status='active').count(),
            'expired_subscriptions': InstitutionSubscription.objects.filter(Q(status='expired') | Q(expires_at__lt=timezone.now())).count(),
            'results': rows,
        })


class InstitutionPlanLifecycleView(views.APIView):
    """Super Admin Institution User Plan Lifecycle: All Users, Assign/Edit Plan, Plan Expired."""
    permission_classes = [HasSectionPermission('plans')]

    def get(self, request):
        from django.db.models import Count

        filter_mode = (request.query_params.get('filter') or 'all').strip().lower()
        search = (request.query_params.get('search') or '').strip().lower()
        owners = list(
            InstitutionOwner.objects.select_related('user')
            .prefetch_related('subscriptions', 'subscriptions__plan')
            .order_by('-created_at')
        )
        now = timezone.now()
        sub_used_map = dict(
            OwnerLeadAccess.objects.filter(subscription__isnull=False)
            .values('subscription_id')
            .annotate(c=Count('id'))
            .values_list('subscription_id', 'c')
        )
        free_used_map = dict(
            OwnerLeadAccess.objects.filter(subscription__isnull=True)
            .values('owner_id')
            .annotate(c=Count('id'))
            .values_list('owner_id', 'c')
        )
        free_plan = SubscriptionPlan.objects.filter(is_active=True, price_inr__lte=0).order_by('order', 'id').first()
        free_limit = max(0, int(free_plan.max_leads)) if (free_plan and free_plan.max_leads is not None and int(free_plan.max_leads) >= 0) else 0

        results = []
        for owner in owners:
            subs = sorted(owner.subscriptions.all(), key=lambda s: s.started_at or now, reverse=True)
            latest_sub = subs[0] if subs else None
            is_expired = bool(latest_sub and (latest_sub.status == 'expired' or (latest_sub.expires_at and latest_sub.expires_at < now)))
            is_active_paid = bool(latest_sub and latest_sub.status == 'active' and not is_expired and latest_sub.plan and latest_sub.plan.price_inr > 0)
            if filter_mode == 'expired' and not is_expired:
                continue
            if filter_mode == 'active' and not is_active_paid:
                continue
            if filter_mode == 'free' and (is_active_paid or is_expired):
                continue

            email = owner.user.email if owner.user else ''
            org = owner.organization_name or ''
            if search and search not in org.lower() and search not in email.lower():
                continue

            if is_active_paid and latest_sub and latest_sub.plan:
                raw_lim = int(latest_sub.plan.max_leads)
                unlimited = raw_lim < 0
                lead_limit = None if unlimited else raw_lim
                leads_used = int(sub_used_map.get(latest_sub.id, 0))
            else:
                unlimited = False
                lead_limit = free_limit
                leads_used = int(free_used_map.get(owner.id, 0))
            leads_remaining = None if unlimited else max(0, int(lead_limit or 0) - leads_used)
            over_limit = False if unlimited else (leads_used >= int(lead_limit or 0) and int(lead_limit or 0) > 0)

            results.append({
                'owner_id': owner.id,
                'user_id': owner.user_id,
                'organization_name': org or email,
                'owner_name': owner.user.get_full_name() if owner.user else '',
                'email': email,
                'phone': owner.phone,
                'owner_status': owner.status,
                'subscription_id': latest_sub.id if latest_sub else None,
                'plan_id': latest_sub.plan_id if latest_sub else None,
                'plan_name': latest_sub.plan.name if latest_sub and latest_sub.plan else 'Free / No Plan',
                'plan_status': 'expired' if is_expired else (latest_sub.status if latest_sub else 'none'),
                'started_at': latest_sub.started_at if latest_sub else None,
                'expires_at': latest_sub.expires_at if latest_sub else None,
                'lead_limit': lead_limit,
                'leads_used': leads_used,
                'leads_remaining': leads_remaining,
                'unlimited': unlimited,
                'over_limit': over_limit,
            })
        return Response({'count': len(results), 'results': results})

    @transaction.atomic
    def post(self, request):
        owner_id = request.data.get('owner_id')
        plan_id = request.data.get('plan_id')
        duration_days = int(request.data.get('duration_days') or 365)
        payment_mode = (request.data.get('payment_mode') or 'super_admin_assigned').strip()
        amount_override = request.data.get('amount_inr')

        owner = InstitutionOwner.objects.filter(id=owner_id).first()
        plan = SubscriptionPlan.objects.filter(id=plan_id).first()
        if not owner or not plan:
            return Response({'error': 'Valid owner_id and plan_id are required.'}, status=status.HTTP_400_BAD_REQUEST)

        InstitutionSubscription.objects.filter(owner=owner, status='active').update(status='cancelled')
        expires = timezone.now() + timedelta(days=duration_days)
        sub = InstitutionSubscription.objects.create(
            owner=owner,
            plan=plan,
            status='active',
            expires_at=expires,
            auto_renew=False,
        )
        amt = int(amount_override) if amount_override not in (None, '') else int(plan.price_inr or 0)
        pay = PaymentRecord.objects.create(
            owner=owner,
            subscription=sub,
            plan=plan,
            amount_inr=amt,
            payment_method=payment_mode,
            transaction_id=f"AQ-ADM-{uuid.uuid4().hex[:10].upper()}",
            status='paid',
        )
        InvoiceRecord.objects.create(
            payment=pay,
            owner=owner,
            invoice_number=f"INV-{timezone.now().strftime('%Y%m')}-{pay.id:05d}",
            amount_inr=amt,
        )
        # Auto-feature linked approved institutions if plan has featured_boost
        if plan.featured_boost:
            from sections.models import FeaturedInstitution
            for reg in owner.registrations.filter(status='approved'):
                if reg.college_id:
                    FeaturedInstitution.objects.get_or_create(
                        college_id=reg.college_id,
                        defaults={'section': (reg.college.sections or ['engineering'])[0], 'badge': 'Featured', 'is_active': True},
                    )
                if reg.boarding_school_id:
                    FeaturedInstitution.objects.get_or_create(
                        boarding_school_id=reg.boarding_school_id,
                        defaults={'section': 'boarding_school', 'badge': 'Featured', 'is_active': True},
                    )
        return Response({
            'status': 'assigned',
            'subscription_id': sub.id,
            'plan_name': plan.name,
            'expires_at': sub.expires_at,
        })


class DisplayCountsView(views.APIView):
    permission_classes = [IsSuperUserOnly]

    def _get_featured_sets(self):
        from sections.models import FeaturedInstitution
        feat_cols = set(FeaturedInstitution.objects.filter(is_active=True, college__isnull=False).values_list('college_id', flat=True))
        feat_cols.update(College.objects.filter(is_featured=True).values_list('id', flat=True))
        feat_schs = set(FeaturedInstitution.objects.filter(is_active=True, boarding_school__isnull=False).values_list('boarding_school_id', flat=True))
        feat_schs.update(BoardingSchool.objects.filter(is_featured=True).values_list('id', flat=True))
        return feat_cols, feat_schs

    def get(self, request):
        from django.db.models import Count
        from sections.models import HomepageSection
        sec = HomepageSection.objects.filter(section_key='display_counts').first()
        overrides = sec.content if sec and isinstance(sec.content, dict) else {}
        feat_cols, feat_schs = self._get_featured_sets()

        col_approved = dict(
            InstitutionReview.objects.filter(college__isnull=False, status='approved')
            .values('college_id').annotate(c=Count('id')).values_list('college_id', 'c')
        )
        col_total = dict(
            InstitutionReview.objects.filter(college__isnull=False)
            .values('college_id').annotate(c=Count('id')).values_list('college_id', 'c')
        )
        sch_approved = dict(
            InstitutionReview.objects.filter(boarding_school__isnull=False, status='approved')
            .values('boarding_school_id').annotate(c=Count('id')).values_list('boarding_school_id', 'c')
        )
        sch_total = dict(
            InstitutionReview.objects.filter(boarding_school__isnull=False)
            .values('boarding_school_id').annotate(c=Count('id')).values_list('boarding_school_id', 'c')
        )

        raw_colleges = list(
            College.objects.order_by('-is_featured', 'name')
            .values('id', 'slug', 'name', 'city', 'state', 'rating', 'view_count', 'is_featured')
        )
        fc_sec = HomepageSection.objects.filter(section_key='featured_schools_config').first()
        featured_cfg = fc_sec.content if (fc_sec and isinstance(fc_sec.content, dict)) else {}
        fc_items = featured_cfg.get('items') if isinstance(featured_cfg.get('items'), dict) else {}

        colleges = []
        for c in raw_colleges:
            cid = c['id']
            is_feat = bool(c.get('is_featured') or (cid in feat_cols))
            ov = overrides.get(f'college:{cid}') if isinstance(overrides.get(f'college:{cid}'), dict) else {}
            actual_views = int(c.get('view_count') or 0)
            actual_reviews = int(col_approved.get(cid, 0))
            mv = ov.get('views')
            mr = ov.get('reviews_count')
            raw_vm = str(ov.get('views_mode') or ('manual' if mv is not None else 'dynamic'))
            raw_rm = str(ov.get('reviews_mode') or ('manual' if mr is not None else 'dynamic'))
            vm = 'manual' if (is_feat and raw_vm == 'manual' and mv is not None) else 'dynamic'
            rm = 'manual' if (is_feat and raw_rm == 'manual' and mr is not None) else 'dynamic'
            fcfg = fc_items.get(f'college:{cid}') if isinstance(fc_items.get(f'college:{cid}'), dict) else {}
            colleges.append({
                **c,
                'is_featured': is_feat,
                'reviews_count': actual_reviews,
                'actual_views': actual_views,
                'actual_reviews': actual_reviews,
                'total_review_records': int(col_total.get(cid, 0)),
                'views_mode': vm,
                'reviews_mode': rm,
                'manual_views': int(mv) if mv is not None else None,
                'manual_reviews': int(mr) if mr is not None else None,
                'displayed_views': int(mv) if vm == 'manual' else actual_views,
                'displayed_reviews': int(mr) if rm == 'manual' else actual_reviews,
                'featured_priority': int(fcfg.get('priority', 100)) if str(fcfg.get('priority', '')).lstrip('-').isdigit() else 100,
                'show_on_homepage': bool(fcfg.get('show_on_homepage', True)),
                'show_badge': bool(fcfg.get('show_badge', True)),
                'badge_label': str(fcfg.get('badge_label') or 'Featured'),
            })

        raw_schools = list(
            BoardingSchool.objects.order_by('-is_featured', 'name')
            .values('id', 'slug', 'name', 'city', 'state', 'rating', 'view_count', 'reviews_count', 'is_featured')
        )
        schools = []
        for s in raw_schools:
            sid = s['id']
            is_feat = bool(s.get('is_featured') or (sid in feat_schs))
            ov = overrides.get(f'boarding_school:{sid}') if isinstance(overrides.get(f'boarding_school:{sid}'), dict) else {}
            actual_views = int(s.get('view_count') or 0)
            actual_reviews = int(sch_approved.get(sid, 0))
            mv = ov.get('views')
            mr = ov.get('reviews_count')
            raw_vm = str(ov.get('views_mode') or ('manual' if mv is not None else 'dynamic'))
            raw_rm = str(ov.get('reviews_mode') or ('manual' if mr is not None else 'dynamic'))
            vm = 'manual' if (is_feat and raw_vm == 'manual' and mv is not None) else 'dynamic'
            rm = 'manual' if (is_feat and raw_rm == 'manual' and mr is not None) else 'dynamic'
            fcfg = fc_items.get(f'boarding_school:{sid}') if isinstance(fc_items.get(f'boarding_school:{sid}'), dict) else {}
            schools.append({
                **s,
                'is_featured': is_feat,
                'reviews_count': actual_reviews,
                'actual_views': actual_views,
                'actual_reviews': actual_reviews,
                'total_review_records': int(sch_total.get(sid, 0)),
                'views_mode': vm,
                'reviews_mode': rm,
                'manual_views': int(mv) if mv is not None else None,
                'manual_reviews': int(mr) if mr is not None else None,
                'displayed_views': int(mv) if vm == 'manual' else actual_views,
                'displayed_reviews': int(mr) if rm == 'manual' else actual_reviews,
                'featured_priority': int(fcfg.get('priority', 100)) if str(fcfg.get('priority', '')).lstrip('-').isdigit() else 100,
                'show_on_homepage': bool(fcfg.get('show_on_homepage', True)),
                'show_badge': bool(fcfg.get('show_badge', True)),
                'badge_label': str(fcfg.get('badge_label') or 'Featured'),
            })

        colleges.sort(key=lambda x: (0 if x['is_featured'] else 1, x.get('featured_priority', 100), (x.get('name') or '').lower()))
        schools.sort(key=lambda x: (0 if x['is_featured'] else 1, x.get('featured_priority', 100), (x.get('name') or '').lower()))

        resp = Response({
            'overrides': overrides,
            'featured_config': {'items': fc_items},
            'featured_college_ids': sorted(feat_cols),
            'featured_school_ids': sorted(feat_schs),
            'colleges': colleges,
            'schools': schools,
            'total_colleges': len(colleges),
            'total_schools': len(schools),
        })
        resp['Cache-Control'] = 'no-store, no-cache, must-revalidate, max-age=0'
        return resp

    def post(self, request):
        """Toggle Featured status OR update single-institution manual/dynamic counts with strict Featured-only enforcement."""
        from django.core.cache import cache
        from sections.models import FeaturedInstitution, HomepageSection
        from accounts.change_history_views import record_change_and_notify

        action_name = str(request.data.get('action') or 'toggle_featured').strip()

        if action_name == 'save_featured_config':
            fc_sec, _ = HomepageSection.objects.get_or_create(
                section_key='featured_schools_config',
                defaults={'title': 'Featured Schools Ordering & Display Settings', 'content': {'items': {}}},
            )
            before_cfg = dict(fc_sec.content) if isinstance(fc_sec.content, dict) else {'items': {}}
            cur_items = dict(before_cfg.get('items') or {}) if isinstance(before_cfg.get('items'), dict) else {}

            incoming_items = request.data.get('items')
            if isinstance(incoming_items, dict):
                for k, v in incoming_items.items():
                    if not isinstance(v, dict):
                        continue
                    try:
                        prio = max(1, min(9999, int(v.get('priority', 100))))
                    except Exception:
                        prio = 100
                    badge = str(v.get('badge_label') or v.get('badge') or 'Featured').strip()[:40] or 'Featured'
                    show_hp = bool(v.get('show_on_homepage', True))
                    show_bd = bool(v.get('show_badge', True))
                    cur_items[str(k)] = {
                        'priority': prio,
                        'show_on_homepage': show_hp,
                        'show_badge': show_bd,
                        'badge_label': badge,
                    }
                    # Sync FeaturedInstitution order/badge/visibility if present
                    parts = str(k).split(':')
                    if len(parts) == 2 and parts[1].isdigit():
                        k_kind, k_id = parts[0], int(parts[1])
                        if k_kind == 'boarding_school':
                            FeaturedInstitution.objects.filter(boarding_school_id=k_id).update(
                                order=prio, badge=badge if show_bd else '', is_active=show_hp
                            )
                        else:
                            FeaturedInstitution.objects.filter(college_id=k_id).update(
                                order=prio, badge=badge if show_bd else '', is_active=show_hp
                            )

            after_cfg = {'items': cur_items}
            fc_sec.content = after_cfg
            fc_sec.save()
            cache.delete('aq_display_counts')
            cache.delete('aq_homepage_aggregate_v1')
            record_change_and_notify(
                request.user,
                'featured_config',
                'featured_schools_config',
                f'Featured Ordering & Visibility Updated ({len(cur_items)} configured)',
                'update',
                before_cfg,
                after_cfg,
                notify_owners=False,
                notify_admins=True,
                admin_link='/super-admin?tab=featured-schools',
            )
            resp = Response({'ok': True, 'featured_config': after_cfg})
            resp['Cache-Control'] = 'no-store, no-cache, must-revalidate, max-age=0'
            return resp

        if action_name == 'bulk_toggle_featured':
            featured = bool(request.data.get('is_featured'))
            items_in = request.data.get('items') or []
            col_ids = []
            sch_ids = []
            for entry in items_in:
                if not isinstance(entry, dict):
                    continue
                ek = str(entry.get('kind') or 'college').strip()
                try:
                    eid = int(entry.get('id'))
                except Exception:
                    continue
                if ek == 'boarding_school':
                    sch_ids.append(eid)
                else:
                    col_ids.append(eid)

            if not col_ids and not sch_ids:
                return Response({'error': 'No valid items provided.'}, status=status.HTTP_400_BAD_REQUEST)

            if col_ids:
                College.objects.filter(id__in=col_ids).update(is_featured=featured)
                if featured:
                    existing_c = set(
                        FeaturedInstitution.objects.filter(college_id__in=col_ids).values_list('college_id', flat=True)
                    )
                    to_create_c = []
                    for c_obj in College.objects.filter(id__in=col_ids).exclude(id__in=existing_c):
                        sec_name = (c_obj.sections or ['engineering'])[0]
                        if sec_name not in ('engineering', 'management', 'boarding_school'):
                            sec_name = 'engineering'
                        to_create_c.append(
                            FeaturedInstitution(college=c_obj, section=sec_name, badge='Featured', is_active=True)
                        )
                    if to_create_c:
                        FeaturedInstitution.objects.bulk_create(to_create_c, ignore_conflicts=True)
                else:
                    FeaturedInstitution.objects.filter(college_id__in=col_ids).delete()

            if sch_ids:
                BoardingSchool.objects.filter(id__in=sch_ids).update(is_featured=featured)
                if featured:
                    existing_s = set(
                        FeaturedInstitution.objects.filter(boarding_school_id__in=sch_ids).values_list('boarding_school_id', flat=True)
                    )
                    to_create_s = [
                        FeaturedInstitution(boarding_school_id=sid, section='boarding_school', badge='Featured', is_active=True)
                        for sid in sch_ids
                        if sid not in existing_s
                    ]
                    if to_create_s:
                        FeaturedInstitution.objects.bulk_create(to_create_s, ignore_conflicts=True)
                else:
                    FeaturedInstitution.objects.filter(boarding_school_id__in=sch_ids).delete()

            if not featured:
                sec, _ = HomepageSection.objects.get_or_create(
                    section_key='display_counts',
                    defaults={'title': 'Display Counts', 'content': {}},
                )
                overrides = dict(sec.content) if isinstance(sec.content, dict) else {}
                changed_ov = False
                for cid in col_ids:
                    ok_key = f'college:{cid}'
                    if isinstance(overrides.get(ok_key), dict):
                        ent = dict(overrides[ok_key])
                        ent['views_mode'] = 'dynamic'
                        ent['reviews_mode'] = 'dynamic'
                        overrides[ok_key] = ent
                        changed_ov = True
                for sid in sch_ids:
                    ok_key = f'boarding_school:{sid}'
                    if isinstance(overrides.get(ok_key), dict):
                        ent = dict(overrides[ok_key])
                        ent['views_mode'] = 'dynamic'
                        ent['reviews_mode'] = 'dynamic'
                        overrides[ok_key] = ent
                        changed_ov = True
                if changed_ov:
                    sec.content = overrides
                    sec.save()

            from .serializers import clear_aq_request_display_cache
            cache.delete('aq_display_counts')
            cache.delete('aq_featured_keys')
            cache.delete('aq_homepage_aggregate_v1')
            clear_aq_request_display_cache()

            total_updated = len(col_ids) + len(sch_ids)
            record_change_and_notify(
                request.user,
                'featured_institution',
                'bulk',
                f'Bulk {"Featured" if featured else "Unfeatured"} {total_updated} institutions',
                'update',
                None,
                {'count': total_updated, 'is_featured': featured},
                notify_owners=False,
                notify_admins=True,
                admin_link='/super-admin?tab=featured-schools',
            )
            from django.core.cache import cache
            cache.delete('aq_homepage_aggregate_v1')
            resp = Response({'ok': True, 'updated': total_updated, 'is_featured': featured})
            resp['Cache-Control'] = 'no-store, no-cache, must-revalidate, max-age=0'
            return resp

        kind = str(request.data.get('kind') or 'college').strip()
        inst_id = request.data.get('id')
        if not inst_id:
            return Response({'error': 'id is required'}, status=status.HTTP_400_BAD_REQUEST)

        obj = (
            BoardingSchool.objects.filter(id=inst_id).first()
            if kind == 'boarding_school'
            else College.objects.filter(id=inst_id).first()
        )
        if not obj:
            return Response({'error': f'{kind} not found'}, status=status.HTTP_404_NOT_FOUND)

        sec, _ = HomepageSection.objects.get_or_create(
            section_key='display_counts',
            defaults={'title': 'Display Counts', 'content': {}},
        )
        overrides = dict(sec.content) if isinstance(sec.content, dict) else {}
        ov_key = f'{kind}:{obj.id}'

        if action_name == 'update_institution_counts':
            feat_cols, feat_schs = self._get_featured_sets()
            is_feat = (obj.id in feat_schs) if kind == 'boarding_school' else (obj.id in feat_cols)
            req_vm = str(request.data.get('views_mode') or 'dynamic').strip().lower()
            req_rm = str(request.data.get('reviews_mode') or 'dynamic').strip().lower()
            if req_vm not in ('dynamic', 'manual') or req_rm not in ('dynamic', 'manual'):
                return Response({'error': 'views_mode and reviews_mode must be dynamic or manual'}, status=status.HTTP_400_BAD_REQUEST)
            if not is_feat and (req_vm == 'manual' or req_rm == 'manual'):
                return Response(
                    {'error': 'Manual count controls are exclusively available for Featured institutions.'},
                    status=status.HTTP_403_FORBIDDEN,
                )
            entry = dict(overrides.get(ov_key)) if isinstance(overrides.get(ov_key), dict) else {}
            if request.data.get('views') is not None and str(request.data.get('views')).strip() != '':
                entry['views'] = max(0, int(request.data['views']))
            if request.data.get('reviews_count') is not None and str(request.data.get('reviews_count')).strip() != '':
                entry['reviews_count'] = max(0, int(request.data['reviews_count']))
            if req_vm == 'manual' and entry.get('views') is None:
                entry['views'] = int(getattr(obj, 'view_count', 0) or 0)
            if req_rm == 'manual' and entry.get('reviews_count') is None:
                entry['reviews_count'] = int(getattr(obj, 'reviews_count', 0) or 0)
            entry['views_mode'] = req_vm if is_feat else 'dynamic'
            entry['reviews_mode'] = req_rm if is_feat else 'dynamic'
            before_ov = dict(overrides)
            overrides[ov_key] = entry
            sec.content = overrides
            sec.save()
            cache.delete('aq_display_counts')
            cache.delete('aq_homepage_aggregate_v1')
            record_change_and_notify(
                request.user,
                'display_counts',
                ov_key,
                f'Display Counts: {obj.name} (Views: {entry["views_mode"]}, Reviews: {entry["reviews_mode"]})',
                'update',
                before_ov,
                overrides,
                notify_owners=True,
                notify_admins=True,
                admin_link='/super-admin?tab=views-reviews',
            )
            resp = Response({'ok': True, 'key': ov_key, 'entry': entry, 'overrides': overrides})
            resp['Cache-Control'] = 'no-store, no-cache, must-revalidate, max-age=0'
            return resp

        featured = bool(request.data.get('is_featured'))
        before_snap = {
            'kind': kind,
            'id': obj.id,
            'is_featured': bool(obj.is_featured),
            'override': dict(overrides[ov_key]) if isinstance(overrides.get(ov_key), dict) else None,
        }
        obj.is_featured = featured
        obj.save(update_fields=['is_featured'])
        if kind == 'boarding_school':
            if featured:
                FeaturedInstitution.objects.get_or_create(
                    boarding_school=obj,
                    defaults={'section': 'boarding_school', 'badge': 'Featured', 'is_active': True},
                )
            else:
                FeaturedInstitution.objects.filter(boarding_school=obj).delete()
        else:
            if featured:
                sec_name = (obj.sections or ['engineering'])[0]
                FeaturedInstitution.objects.get_or_create(
                    college=obj,
                    defaults={'section': sec_name if sec_name in ('engineering', 'management', 'boarding_school') else 'engineering', 'badge': 'Featured', 'is_active': True},
                )
            else:
                FeaturedInstitution.objects.filter(college=obj).delete()

        # When an institution loses Featured status, immediately restore dynamic counting
        if not featured and ov_key in overrides and isinstance(overrides[ov_key], dict):
            entry = dict(overrides[ov_key])
            entry['views_mode'] = 'dynamic'
            entry['reviews_mode'] = 'dynamic'
            overrides[ov_key] = entry
            sec.content = overrides
            sec.save()

        from .serializers import clear_aq_request_display_cache
        from .models import InstitutionReview
        cache.delete('aq_display_counts')
        cache.delete('aq_featured_keys')
        cache.delete('aq_homepage_aggregate_v1')
        clear_aq_request_display_cache()

        after_snap = {
            'kind': kind,
            'id': obj.id,
            'is_featured': featured,
            'override': overrides.get(ov_key),
        }
        record_change_and_notify(
            request.user,
            'featured_institution',
            ov_key,
            f'{obj.name} ({"Featured" if featured else "Unfeatured"})',
            'update',
            before_snap,
            after_snap,
            notify_owners=True,
            notify_admins=True,
            admin_link='/super-admin?tab=views-reviews',
        )
        if kind == 'boarding_school':
            app_rev = InstitutionReview.objects.filter(boarding_school_id=obj.id, status='approved').count()
        else:
            app_rev = InstitutionReview.objects.filter(college_id=obj.id, status='approved').count()
        actual_v = int(getattr(obj, 'view_count', 0) or 0)
        actual_r = int(app_rev)
        cur_ov = overrides.get(ov_key) if isinstance(overrides.get(ov_key), dict) else {}
        eff_vm = 'manual' if (featured and cur_ov.get('views_mode') == 'manual' and cur_ov.get('views') is not None) else 'dynamic'
        eff_rm = 'manual' if (featured and cur_ov.get('reviews_mode') == 'manual' and cur_ov.get('reviews_count') is not None) else 'dynamic'
        resp = Response({
            'ok': True,
            'kind': kind,
            'id': obj.id,
            'is_featured': featured,
            'overrides': overrides,
            'item': {
                'kind': kind,
                'id': obj.id,
                'is_featured': featured,
                'actual_views': actual_v,
                'actual_reviews': actual_r,
                'views_mode': eff_vm,
                'reviews_mode': eff_rm,
                'displayed_views': int(cur_ov['views']) if eff_vm == 'manual' else actual_v,
                'displayed_reviews': int(cur_ov['reviews_count']) if eff_rm == 'manual' else actual_r,
            },
        })
        resp['Cache-Control'] = 'no-store, no-cache, must-revalidate, max-age=0'
        return resp

    def put(self, request):
        from django.core.cache import cache
        from sections.models import HomepageSection
        from accounts.change_history_views import record_change_and_notify

        ov = request.data.get('overrides')
        if not isinstance(ov, dict):
            return Response({'error': 'overrides object required'}, status=status.HTTP_400_BAD_REQUEST)
        strict_mode = bool(request.data.get('strict', False))
        feat_cols, feat_schs = self._get_featured_sets()
        feat_keys = {f'college:{i}' for i in feat_cols} | {f'boarding_school:{i}' for i in feat_schs}

        cleaned = {}
        for k, v in ov.items():
            if isinstance(v, dict):
                is_feat = str(k) in feat_keys
                entry = {}
                if v.get('views') is not None and str(v.get('views')).strip() != '':
                    entry['views'] = max(0, int(v['views']))
                if v.get('reviews_count') is not None and str(v.get('reviews_count')).strip() != '':
                    entry['reviews_count'] = max(0, int(v['reviews_count']))
                vm = str(v.get('views_mode') or ('manual' if 'views' in entry else 'dynamic'))
                rm = str(v.get('reviews_mode') or ('manual' if 'reviews_count' in entry else 'dynamic'))
                if strict_mode and not is_feat and (vm == 'manual' or rm == 'manual'):
                    return Response(
                        {'error': f'Institution {k} is not Featured; manual counts are only allowed for Featured institutions.'},
                        status=status.HTTP_403_FORBIDDEN,
                    )
                entry['views_mode'] = 'manual' if (vm == 'manual' and is_feat and 'views' in entry) else 'dynamic'
                entry['reviews_mode'] = 'manual' if (rm == 'manual' and is_feat and 'reviews_count' in entry) else 'dynamic'
                if 'views' in entry or 'reviews_count' in entry:
                    cleaned[str(k)] = entry

        sec, _ = HomepageSection.objects.get_or_create(
            section_key='display_counts',
            defaults={'title': 'Display Counts', 'content': {}},
        )
        before_ov = dict(sec.content) if isinstance(sec.content, dict) else {}
        sec.content = cleaned
        sec.save()
        cache.delete('aq_display_counts')
        cache.delete('aq_featured_keys')
        cache.delete('aq_homepage_aggregate_v1')
        record_change_and_notify(
            request.user,
            'display_counts',
            'display_counts',
            'Views & Reviews Display Counts',
            'update',
            before_ov,
            cleaned,
            notify_owners=True,
            notify_admins=True,
            admin_link='/super-admin?tab=views-reviews',
        )
        resp = Response({'overrides': cleaned})
        resp['Cache-Control'] = 'no-store, no-cache, must-revalidate, max-age=0'
        return resp


class AllImportantDatesAPIView(views.APIView):
    """Segregated important dates & deadlines across ALL colleges & boarding schools (plus student's saved/visit dates)."""
    permission_classes = [AllowAny]

    def get(self, request):
        from .models import CollegeImportantDate, CollegeEntranceExam, BoardingSchoolFee

        user = request.user if getattr(request.user, 'is_authenticated', False) else None
        saved_col_ids = set()
        saved_sch_ids = set()
        if user:
            saved_col_ids = set(SavedInstitution.objects.filter(user=user, college__isnull=False).values_list('college_id', flat=True))
            saved_sch_ids = set(SavedInstitution.objects.filter(user=user, boarding_school__isnull=False).values_list('boarding_school_id', flat=True))

        def _classify_cat(text: str):
            t = (text or '').lower()
            if any(k in t for k in ('deadline', 'last date', 'closing', 'apply by', 'registration end', 'form')):
                return ('application_deadline', 'Application Deadline')
            if any(k in t for k in ('exam', 'test', 'jee', 'cat', 'xat', 'cmat', 'gate', 'aptitude', 'interaction', 'interview')):
                return ('entrance_exam', 'Entrance Exam & Interaction')
            if any(k in t for k in ('counselling', 'counseling', 'seat allotment', 'choice filling')):
                return ('counselling', 'Counselling & Allotment')
            if any(k in t for k in ('result', 'merit', 'cutoff', 'cut-off', 'rank')):
                return ('result', 'Result & Merit List')
            if any(k in t for k in ('scholarship', 'fee', 'financial aid')):
                return ('scholarship', 'Scholarship & Fee Date')
            return ('admissions_open', 'Admissions & Schedule')

        dates = []
        seen = set()
        inst_options = {}
        cities_set = set()

        def _add(item):
            key = (item['institution_name'].lower(), item['category'], item['title'].lower(), item['date_text'].lower())
            if key in seen:
                return
            seen.add(key)
            dates.append(item)
            inst_key = f"{item['institution_type']}:{item['institution_id'] or item['institution_name']}"
            if inst_key not in inst_options:
                inst_options[inst_key] = {
                    'key': inst_key,
                    'id': item['institution_id'],
                    'name': item['institution_name'],
                    'slug': item['institution_slug'],
                    'type': item['institution_type'],
                    'section': item['section'],
                    'city': item['city'],
                    'is_saved': item['is_saved'],
                }
            if item['city']:
                cities_set.add(item['city'])

        # 1. CollegeImportantDate records (real DB dates)
        for row in CollegeImportantDate.objects.select_related('college').filter(college__status='published')[:400]:
            c = row.college
            if not c:
                continue
            ev_label = (row.event or '').strip()
            cat_key, cat_label = _classify_cat(ev_label)
            st_raw = (row.status or 'upcoming').lower()
            st = 'past' if 'past' in st_raw or 'closed' in st_raw else ('urgent' if 'urgent' in st_raw or 'closing' in st_raw or 'ongoing' in st_raw else 'upcoming')
            streams_txt = ' '.join(str(x) for x in (c.streams or []))
            sec = 'management' if 'manage' in streams_txt.lower() or 'mba' in streams_txt.lower() or 'management' in (c.sections or []) else 'engineering'
            _add({
                'id': f'cid-{row.id}',
                'institution_id': c.id,
                'institution_name': c.name,
                'institution_slug': c.slug or str(c.id),
                'institution_type': 'college',
                'section': sec,
                'city': c.city or '',
                'state': c.state or '',
                'category': cat_key,
                'category_label': cat_label,
                'title': ev_label or 'Important Admission Date',
                'date_text': row.date_text or 'Check schedule',
                'status': st,
                'description': f'{c.name} ({c.city or "India"}) — {ev_label or "Admissions Schedule"}',
                'is_saved': c.id in saved_col_ids,
                'is_personal': False,
            })

        # 2. CollegeEntranceExam records
        for ex in CollegeEntranceExam.objects.select_related('college').filter(college__status='published')[:200]:
            c = ex.college
            if not c or not ex.exam:
                continue
            streams_txt = ' '.join(str(x) for x in (c.streams or []))
            sec = 'management' if 'manage' in streams_txt.lower() or 'mba' in streams_txt.lower() or 'management' in (c.sections or []) else 'engineering'
            _add({
                'id': f'cex-{ex.id}',
                'institution_id': c.id,
                'institution_name': c.name,
                'institution_slug': c.slug or str(c.id),
                'institution_type': 'college',
                'section': sec,
                'city': c.city or '',
                'state': c.state or '',
                'category': 'entrance_exam',
                'category_label': 'Entrance Exam & Interaction',
                'title': f'{ex.exam} Entrance Exam',
                'date_text': ex.date_text or 'Session 2026-27 Cycle',
                'status': 'upcoming',
                'description': f'Accepted entrance exam for admission at {c.name}.',
                'is_saved': c.id in saved_col_ids,
                'is_personal': False,
            })

        # 3. BoardingSchool deadlines, urgent_dates, and fee apply_by dates
        for bs in BoardingSchool.objects.filter(status='published').prefetch_related('fees')[:250]:
            is_saved = bs.id in saved_sch_ids
            boards_lbl = ', '.join(str(b) for b in (bs.boards or [])[:3]) or 'Boarding School'
            if bs.deadline_date:
                _add({
                    'id': f'bs-dl-{bs.id}',
                    'institution_id': bs.id,
                    'institution_name': bs.name,
                    'institution_slug': bs.slug or str(bs.id),
                    'institution_type': 'boarding_school',
                    'section': 'boarding_school',
                    'city': bs.city or '',
                    'state': bs.state or '',
                    'category': 'application_deadline',
                    'category_label': 'Application Deadline',
                    'title': 'Admission Application Deadline',
                    'date_text': bs.deadline_date,
                    'status': 'urgent',
                    'description': f'Official admission deadline for {bs.name} ({boards_lbl}).',
                    'is_saved': is_saved,
                    'is_personal': False,
                })
            for idx, uitem in enumerate(bs.urgent_dates or []):
                if isinstance(uitem, dict):
                    t_label = uitem.get('title') or uitem.get('event') or 'Important School Date'
                    d_label = uitem.get('date') or uitem.get('date_text') or 'Upcoming'
                else:
                    t_label = str(uitem)
                    d_label = 'Upcoming'
                cat_key, cat_label = _classify_cat(t_label)
                _add({
                    'id': f'bs-urg-{bs.id}-{idx}',
                    'institution_id': bs.id,
                    'institution_name': bs.name,
                    'institution_slug': bs.slug or str(bs.id),
                    'institution_type': 'boarding_school',
                    'section': 'boarding_school',
                    'city': bs.city or '',
                    'state': bs.state or '',
                    'category': cat_key,
                    'category_label': cat_label,
                    'title': t_label,
                    'date_text': d_label,
                    'status': 'urgent',
                    'description': f'{bs.name} ({bs.city or "India"})',
                    'is_saved': is_saved,
                    'is_personal': False,
                })
            for bf in bs.fees.all():
                if bf.apply_by and bf.apply_by.strip():
                    cls_lbl = bf.grade_group or 'All Grades'
                    _add({
                        'id': f'bs-fee-{bf.id}',
                        'institution_id': bs.id,
                        'institution_name': bs.name,
                        'institution_slug': bs.slug or str(bs.id),
                        'institution_type': 'boarding_school',
                        'section': 'boarding_school',
                        'city': bs.city or '',
                        'state': bs.state or '',
                        'category': 'application_deadline',
                        'category_label': 'Application Deadline',
                        'title': f'Apply By ({cls_lbl})',
                        'date_text': bf.apply_by.strip(),
                        'status': 'upcoming',
                        'description': f'Admission window for {cls_lbl} at {bs.name}.',
                        'is_saved': is_saved,
                        'is_personal': False,
                    })
            if bs.admissions_open:
                _add({
                    'id': f'bs-open-{bs.id}',
                    'institution_id': bs.id,
                    'institution_name': bs.name,
                    'institution_slug': bs.slug or str(bs.id),
                    'institution_type': 'boarding_school',
                    'section': 'boarding_school',
                    'city': bs.city or '',
                    'state': bs.state or '',
                    'category': 'admissions_open',
                    'category_label': 'Admissions & Schedule',
                    'title': 'Admissions Open — Session 2026-27',
                    'date_text': 'Open Now',
                    'status': 'open',
                    'description': f'Accepting enquiries and applications for {bs.grades_offered or "all grades"} ({boards_lbl}).',
                    'is_saved': is_saved,
                    'is_personal': False,
                })

        # 4. Authenticated student's own campus visits
        if user:
            for v in CampusVisit.objects.filter(user=user).select_related('college', 'boarding_school'):
                inst = v.college or v.boarding_school
                if not inst:
                    continue
                is_col = bool(v.college_id)
                _add({
                    'id': f'visit-{v.id}',
                    'institution_id': inst.id,
                    'institution_name': inst.name,
                    'institution_slug': inst.slug or str(inst.id),
                    'institution_type': 'college' if is_col else 'boarding_school',
                    'section': 'boarding_school' if not is_col else 'engineering',
                    'city': inst.city or '',
                    'state': inst.state or '',
                    'category': 'campus_visit',
                    'category_label': 'My Campus Visits',
                    'title': f'Scheduled Campus Visit ({v.status.title()})',
                    'date_text': v.visit_date.strftime('%d %b %Y') if v.visit_date else 'Scheduled',
                    'status': 'urgent',
                    'description': v.notes or f'Campus visit at {inst.name}',
                    'is_saved': (inst.id in saved_col_ids) if is_col else (inst.id in saved_sch_ids),
                    'is_personal': True,
                })

        cat_counts = {}
        for d in dates:
            cat_counts[d['category']] = cat_counts.get(d['category'], 0) + 1

        rank_map = {'urgent': 0, 'upcoming': 1, 'open': 2, 'past': 3}
        dates.sort(key=lambda d: (0 if d['is_personal'] else 1, 0 if d['is_saved'] else 1, rank_map.get(d['status'], 2), d['institution_name'].lower()))

        return _no_store_resp({
            'total': len(dates),
            'dates': dates[:350],
            'categories': [
                {'key': 'application_deadline', 'label': 'Application Deadlines', 'count': cat_counts.get('application_deadline', 0)},
                {'key': 'entrance_exam', 'label': 'Entrance Exams & Tests', 'count': cat_counts.get('entrance_exam', 0)},
                {'key': 'counselling', 'label': 'Counselling & Allotment', 'count': cat_counts.get('counselling', 0)},
                {'key': 'result', 'label': 'Results & Merit Lists', 'count': cat_counts.get('result', 0)},
                {'key': 'admissions_open', 'label': 'Admissions Open', 'count': cat_counts.get('admissions_open', 0)},
                {'key': 'campus_visit', 'label': 'My Campus Visits', 'count': cat_counts.get('campus_visit', 0)},
            ],
            'institutions': sorted(inst_options.values(), key=lambda x: x['name'].lower())[:250],
            'cities': sorted(cities_set),
        })
