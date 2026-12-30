"""Field-level change approval engine and deduplicated notifications for AdmissionQuest."""
from __future__ import annotations

import uuid
from decimal import Decimal
from typing import Any

from django.contrib.auth.models import User
from django.core.cache import cache
from django.db import transaction
from django.db.models import Count, Max, Q
from django.utils import timezone
from rest_framework import status, views
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response

from .models import (
    AuditLog,
    FieldApprovalRecord,
    InstitutionOwner,
    InstitutionRegistration,
    OwnerChangeRequest,
    TeamMember,
    UserNotification,
)
from .permissions import IsOwnerOrAdmin, IsSuperUserOnly


# ---------------------------------------------------------------------------
# Deduplicated Notification Helpers
# ---------------------------------------------------------------------------

def is_notification_channel_enabled(event_key: str = 'other_events', channel: str = 'in_app') -> bool:
    """Check NotificationSetting master, channel, and per-event toggles."""
    try:
        from .models import NotificationSetting
        ns = NotificationSetting.objects.filter(user__is_superuser=True).first() or NotificationSetting.objects.first()
        if not ns:
            return True
        if not ns.master_enabled:
            return False
        if channel == 'in_app' and not ns.in_app_enabled:
            return False
        if channel == 'email' and not ns.email_enabled:
            return False
        prefs = ns.event_preferences if isinstance(ns.event_preferences, dict) else {}
        ev = prefs.get(event_key)
        if isinstance(ev, dict) and channel in ev:
            return bool(ev[channel])
        return True
    except Exception:
        return True


def create_dedup_notification(
    user: User,
    title: str,
    body: str = '',
    link: str = '',
    dedup_key: str = '',
    meta: dict | None = None,
) -> UserNotification | None:
    """Create a persistent notification once per (user, dedup_key) to prevent duplicates."""
    if not user or not getattr(user, 'id', None):
        return None
    dk = (dedup_key or '').strip()[:180]
    if dk and UserNotification.objects.filter(user=user, dedup_key=dk).exists():
        return None
    return UserNotification.objects.create(
        user=user,
        title=(title or '')[:255],
        body=body or '',
        link=(link or '')[:500],
        dedup_key=dk,
        meta=meta if isinstance(meta, dict) else {},
    )


def notify_super_admins(
    title: str,
    body: str = '',
    link: str = '',
    dedup_key: str = '',
    meta: dict | None = None,
    event_key: str = 'other_events',
    send_email_alert: bool = False,
    email_subject: str = '',
    email_html: str = '',
    email_reply_to: str = '',
) -> int:
    """Broadcast a deduplicated notification (and optional email) to all active Super Admins / Admin Staff."""
    admins = list(User.objects.filter(Q(is_superuser=True) | Q(is_staff=True), is_active=True).only('id', 'email', 'first_name'))
    created = 0
    if is_notification_channel_enabled(event_key, 'in_app'):
        for admin_u in admins:
            if create_dedup_notification(
                user=admin_u,
                title=title,
                body=body,
                link=link,
                dedup_key=dedup_key,
                meta=meta,
            ):
                created += 1

    if send_email_alert and is_notification_channel_enabled(event_key, 'email'):
        try:
            from .email_service import send_email
            from .email_templates_service import wrap_email_layout
            from .models import EmailSendLog
            subj = (email_subject or title or 'AdmissionQuest Admin Alert')[:255]
            inner = email_html or (
                f'<h2 style="margin:0 0 12px;color:#0b1e4d;">{title}</h2>'
                f'<p style="color:#334155;line-height:1.6;">{body}</p>'
                + (
                    f'<p style="margin:20px 0;"><a href="https://www.admissionquest.com{link}" '
                    f'style="display:inline-block;background:#1d4ed8;color:#ffffff;text-decoration:none;padding:11px 20px;border-radius:8px;font-weight:700;">Open Super Admin Panel</a></p>'
                    if link and link.startswith('/')
                    else ''
                )
            )
            full_html = wrap_email_layout(inner, width='600px')
            from .email_templates_service import _resolve_super_admin_emails, get_email_controls
            seen_emails = set()
            target_recipients: list[tuple[str, str]] = [
                ((admin_u.email or '').strip(), admin_u.first_name or 'Super Admin')
                for admin_u in admins
                if (admin_u.email or '').strip()
            ]
            for extra_em in _resolve_super_admin_emails(get_email_controls()):
                if extra_em and extra_em.strip():
                    target_recipients.append((extra_em.strip(), 'Super Admin'))
            for em, disp_name in target_recipients:
                if not em or em.lower() in seen_emails:
                    continue
                seen_emails.add(em.lower())
                res = send_email(
                    to_email=em,
                    subject=subj,
                    html_content=full_html,
                    to_name=disp_name,
                    plain_text=body,
                    reply_to=email_reply_to,
                )
                EmailSendLog.objects.create(
                    template_key=event_key[:80],
                    template_name=f'Admin Alert ({event_key})',
                    to_email=em,
                    subject=subj,
                    status='sent' if res.get('sent') else (res.get('mode') or 'failed'),
                    provider_mode=str(res.get('provider') or res.get('mode') or 'none'),
                    error=str(res.get('error') or ''),
                    is_test=False,
                )
        except Exception:
            pass
    return created


# ---------------------------------------------------------------------------
# Field Definitions, Labels & Normalization
# ---------------------------------------------------------------------------

COLLEGE_FIELD_LABELS: dict[str, str] = {
    'name': 'Institution Name',
    'popular_name': 'Popular Name',
    'city': 'City',
    'district': 'District',
    'state': 'State',
    'locality': 'Locality / Area',
    'address': 'Complete Address',
    'pincode': 'Pincode',
    'website': 'Website URL',
    'phone': 'Contact Number',
    'email': 'Official Email',
    'institution_type': 'Institution Type',
    'ownership': 'Ownership Type',
    'established_year': 'Established Year',
    'affiliation': 'Affiliation',
    'accreditation': 'Accreditation',
    'streams': 'Streams',
    'specialties': 'Specialties',
    'description': 'About Institution',
    'campus_description': 'Campus Description',
    'logo_url': 'Logo URL',
    'cover_image_url': 'Cover Image URL',
    'highest_package_lpa': 'Highest Package (LPA)',
    'average_package_lpa': 'Average Package (LPA)',
    'median_package_lpa': 'Median Package (LPA)',
    'placement_percent': 'Placement Percentage',
    'seo_title': 'SEO Title',
    'seo_description': 'SEO Description',
    'custom_tabs': 'Custom Tabs',
    'fee_breakdown_override': 'Fee Breakdown',
}

SCHOOL_FIELD_LABELS: dict[str, str] = {
    'name': 'School Name',
    'city': 'City',
    'district': 'District',
    'state': 'State',
    'locality': 'Locality / Area',
    'address': 'Complete Address',
    'pincode': 'Pincode',
    'website': 'Website URL',
    'phone': 'Contact Number',
    'email': 'Official Email',
    'boards': 'Boards',
    'boarding_type': 'Boarding Type',
    'gender_type': 'Gender Type',
    'grades_offered': 'Grades Offered',
    'min_grade': 'Minimum Grade',
    'max_grade': 'Maximum Grade',
    'medium_of_instruction': 'Medium of Instruction',
    'ownership': 'Ownership Type',
    'established_year': 'Established Year',
    'campus_area_acres': 'Campus Area (Acres)',
    'student_teacher_ratio': 'Student-Teacher Ratio',
    'total_students': 'Total Students',
    'student_count': 'Student Count',
    'teacher_count': 'Teacher Count',
    'annual_fee_min_inr': 'Annual Fees (Min)',
    'annual_fee_max_inr': 'Annual Fees (Max)',
    'admission_fee_inr': 'Admission Fee',
    'application_fee': 'Application Fee',
    'fees_note': 'Fee & Admission Note',
    'deadline_date': 'Admission Deadline',
    'admissions_open': 'Admissions Open',
    'description': 'School Description',
    'about': 'About School',
    'highlights': 'Key Highlights',
    'awards': 'Awards & Achievements',
    'admission_steps': 'Admission Information / Steps',
    'documents_required': 'Required Documents',
    'documents_optional': 'Optional Documents',
    'school_timing': 'School Timing',
    'academic_session': 'Academic Session',
    'affiliation_no': 'Affiliation Number',
    'branch_name': 'Branch Name',
    'hostel': 'Hostel Facility',
    'international': 'International Curriculum',
    'languages': 'Languages Offered',
    'categories': 'Categories',
    'logo_url': 'Logo URL',
    'cover_image_url': 'Cover Image URL',
    'facilities': 'Facilities',
    'courses': 'Courses',
    'fees': 'Fee Structure',
    'gallery': 'Gallery Images',
    'faqs': 'FAQs',
    'results': 'Academic Results',
    'alumni': 'Notable Alumni',
    'videos': 'Campus Videos',
}

IGNORED_PAYLOAD_KEYS = {
    'id', 'pk', 'slug', 'canonical_key', 'created_at', 'updated_at',
    'kind', 'target_id', 'target_type', 'institution_id', 'college_id',
    'boarding_school_id', 'school_id', 'owner', 'owner_id', 'status',
    'is_verified', 'is_featured', 'view_count', 'reviews_count', 'rating',
    'manual_rank', 'data_warnings', 'source_urls', 'scraped_at',
    '_institution_id', '_kind', 'csrfmiddlewaretoken',
}

INT_FIELDS = {
    'established_year', 'total_students', 'student_count', 'teacher_count',
    'annual_fee_min_inr', 'annual_fee_max_inr', 'admission_fee_inr', 'application_fee',
}
DECIMAL_FIELDS = {
    'campus_area_acres', 'highest_package_lpa', 'average_package_lpa',
    'median_package_lpa', 'placement_percent',
}
BOOL_FIELDS = {'admissions_open', 'hostel', 'international', 'show_results', 'is_main_campus'}
LIST_FIELDS = {
    'boards', 'streams', 'specialties', 'accreditation', 'highlights', 'awards',
    'admission_steps', 'documents_required', 'documents_optional', 'languages',
    'categories', 'custom_tabs', 'videos', 'results', 'alumni', 'facilities',
}


def get_field_label(field_name: str, kind: str = 'boarding_school') -> str:
    table = COLLEGE_FIELD_LABELS if kind == 'college' else SCHOOL_FIELD_LABELS
    if field_name in table:
        return table[field_name]
    return field_name.replace('_', ' ').strip().title()


def _to_json_safe(val: Any) -> Any:
    if isinstance(val, Decimal):
        return float(val)
    if isinstance(val, (list, tuple)):
        return [_to_json_safe(v) for v in val]
    if isinstance(val, dict):
        return {str(k): _to_json_safe(v) for k, v in val.items()}
    return val


def normalize_compare_value(val: Any) -> Any:
    """Normalize values so '150000' == 150000 and '' == None don't generate false diffs."""
    if val is None:
        return ''
    if isinstance(val, bool):
        return val
    if isinstance(val, Decimal):
        return float(val)
    if isinstance(val, (int, float)):
        return float(val)
    if isinstance(val, str):
        s = val.strip()
        if not s:
            return ''
        # Collapse numeric strings for numeric comparison
        try:
            if s.replace('.', '', 1).lstrip('-').isdigit():
                return float(s)
        except Exception:
            pass
        return s
    if isinstance(val, list):
        cleaned = [normalize_compare_value(v) for v in val if v not in (None, '')]
        return cleaned
    if isinstance(val, dict):
        return {str(k): normalize_compare_value(v) for k, v in sorted(val.items()) if v not in (None, '')}
    return str(val).strip()


def coerce_for_model(field_name: str, val: Any) -> Any:
    """Coerce submitted JSON value into the concrete Django model field type."""
    if val in ('', None):
        if field_name in INT_FIELDS or field_name in DECIMAL_FIELDS:
            return None
        if field_name in LIST_FIELDS:
            return []
        if field_name in BOOL_FIELDS:
            return False
        return ''
    if field_name in BOOL_FIELDS:
        if isinstance(val, bool):
            return val
        return str(val).strip().lower() in ('1', 'true', 'yes', 'on')
    if field_name in INT_FIELDS:
        try:
            return int(float(str(val).replace(',', '').strip()))
        except Exception:
            return None
    if field_name in DECIMAL_FIELDS:
        try:
            return Decimal(str(val).replace(',', '').strip())
        except Exception:
            return None
    if field_name in LIST_FIELDS:
        if isinstance(val, list):
            return [v.strip() if isinstance(v, str) else v for v in val if v not in (None, '')]
        if isinstance(val, str):
            return [s.strip() for s in val.split(',') if s.strip()]
        return [val]
    return val


def get_current_field_value(inst, field_name: str, kind: str) -> Any:
    """Read the currently approved DB value for an institution field."""
    if field_name == 'facilities' and hasattr(inst, 'facilities'):
        return list(inst.facilities.values_list('facility', flat=True))
    if field_name == 'faqs' and hasattr(inst, 'faqs'):
        return list(inst.faqs.values('question', 'answer'))
    if hasattr(inst, field_name):
        return _to_json_safe(getattr(inst, field_name))
    return None


def diff_institution_fields(inst, submitted_payload: dict, kind: str = 'boarding_school') -> list[dict]:
    """Compare submitted fields against currently approved DB values and return ONLY changed fields."""
    if not isinstance(submitted_payload, dict):
        return []
    allowed_fields = set(COLLEGE_FIELD_LABELS.keys()) if kind == 'college' else set(SCHOOL_FIELD_LABELS.keys())
    diffs: list[dict] = []
    for key, new_val in submitted_payload.items():
        if key in IGNORED_PAYLOAD_KEYS or key.startswith('_'):
            continue
        if key not in allowed_fields and not hasattr(inst, key):
            continue
        prev_val = get_current_field_value(inst, key, kind)
        if normalize_compare_value(prev_val) == normalize_compare_value(new_val):
            continue
        diffs.append({
            'field_name': key,
            'field_label': get_field_label(key, kind),
            'previous_value': _to_json_safe(prev_val),
            'submitted_value': _to_json_safe(new_val),
        })
    return diffs


def create_field_approvals_for_submission(
    owner: InstitutionOwner,
    inst,
    kind: str,
    submitted_payload: dict,
    change_request: OwnerChangeRequest | None = None,
) -> list[FieldApprovalRecord]:
    """Create one FieldApprovalRecord per changed field and notify Super Admins."""
    diffs = diff_institution_fields(inst, submitted_payload, kind=kind)
    if not diffs:
        return []

    batch_id = uuid.uuid4().hex[:16]
    inst_name = getattr(inst, 'name', '') or owner.organization_name
    inst_city = getattr(inst, 'city', '') or ''
    college_obj = inst if kind == 'college' else None
    school_obj = inst if kind == 'boarding_school' else None

    created_records: list[FieldApprovalRecord] = []
    with transaction.atomic():
        for d in diffs:
            fname = d['field_name']
            # Mark any older pending/revision_requested record for the same field superseded
            # while preserving permanent audit history via revision_number increment
            existing_qs = FieldApprovalRecord.objects.filter(
                owner=owner,
                institution_kind=kind,
                college=college_obj,
                boarding_school=school_obj,
                field_name=fname,
            )
            max_rev = existing_qs.aggregate(m=Max('revision_number'))['m'] or 0
            rec = FieldApprovalRecord.objects.create(
                owner=owner,
                college=college_obj,
                boarding_school=school_obj,
                change_request=change_request,
                institution_kind=kind,
                institution_name=inst_name,
                city=inst_city,
                batch_id=batch_id,
                field_name=fname,
                field_label=d['field_label'],
                previous_value=d['previous_value'],
                submitted_value=d['submitted_value'],
                revision_number=int(max_rev) + 1,
                status='pending',
            )
            created_records.append(rec)

    field_names_preview = ', '.join(r.field_label for r in created_records[:4])
    if len(created_records) > 4:
        field_names_preview += f' (+{len(created_records) - 4} more)'

    notify_super_admins(
        title=f'Profile Update Approval: {inst_name} ({len(created_records)} field{"s" if len(created_records) != 1 else ""})',
        body=f'{owner.organization_name or inst_name} submitted {len(created_records)} changed field(s): {field_names_preview}.',
        link=f'/super-admin?tab=approvals&sub=changes&institutionId={inst.id}&kind={kind}&batch={batch_id}',
        dedup_key=f'field_approval_batch:{batch_id}',
        meta={
            'type': 'field_approval_submitted',
            'institution_id': inst.id,
            'institution_kind': kind,
            'institution_name': inst_name,
            'owner_name': owner.organization_name,
            'changed_count': len(created_records),
            'batch_id': batch_id,
            'status': 'pending',
        },
    )
    return created_records


def _apply_approved_field_to_institution(inst, kind: str, field_name: str, submitted_value: Any) -> bool:
    """Write a single approved field onto the live College or BoardingSchool instance."""
    from colleges.models import BoardingSchoolFacility, BoardingSchoolFAQ, CollegeFacility

    if field_name == 'facilities':
        items = coerce_for_model('facilities', submitted_value)
        if kind == 'boarding_school':
            BoardingSchoolFacility.objects.filter(school=inst).delete()
            for item in items:
                txt = item.get('facility') if isinstance(item, dict) else str(item)
                if txt and txt.strip():
                    BoardingSchoolFacility.objects.create(school=inst, facility=txt.strip())
            return True
        if kind == 'college':
            CollegeFacility.objects.filter(college=inst).delete()
            for item in items:
                txt = item.get('facility') if isinstance(item, dict) else str(item)
                if txt and txt.strip():
                    CollegeFacility.objects.create(college=inst, facility=txt.strip())
            return True
        return False

    if field_name == 'faqs' and kind == 'boarding_school' and isinstance(submitted_value, list):
        BoardingSchoolFAQ.objects.filter(school=inst).delete()
        for item in submitted_value:
            if isinstance(item, dict) and item.get('question') and item.get('answer'):
                BoardingSchoolFAQ.objects.create(
                    school=inst,
                    question=str(item['question']).strip(),
                    answer=str(item['answer']).strip(),
                )
        return True

    if not hasattr(inst, field_name):
        return False
    coerced = coerce_for_model(field_name, submitted_value)
    setattr(inst, field_name, coerced)
    return True


def serialize_field_approval(rec: FieldApprovalRecord) -> dict:
    reviewer_name = ''
    if rec.reviewed_by:
        reviewer_name = rec.reviewed_by.get_full_name() or rec.reviewed_by.username or rec.reviewed_by.email
    owner_user = rec.owner.user if rec.owner_id and rec.owner else None
    owner_name = (
        rec.owner.organization_name
        or (owner_user.get_full_name() if owner_user else '')
        or (owner_user.email if owner_user else '')
    ) if rec.owner_id else ''
    return {
        'id': rec.id,
        'owner_id': rec.owner_id,
        'owner_name': owner_name,
        'owner_email': owner_user.email if owner_user else '',
        'institution_kind': rec.institution_kind,
        'institution_id': rec.college_id if rec.institution_kind == 'college' else rec.boarding_school_id,
        'college_id': rec.college_id,
        'boarding_school_id': rec.boarding_school_id,
        'institution_name': rec.institution_name,
        'city': rec.city,
        'batch_id': rec.batch_id,
        'change_request_id': rec.change_request_id,
        'field_name': rec.field_name,
        'field_label': rec.field_label,
        'previous_value': rec.previous_value,
        'submitted_value': rec.submitted_value,
        'revision_number': rec.revision_number,
        'status': rec.status,
        'admin_remarks': rec.admin_remarks,
        'reviewed_by': rec.reviewed_by_id,
        'reviewed_by_name': reviewer_name,
        'submitted_at': rec.submitted_at.isoformat() if rec.submitted_at else None,
        'reviewed_at': rec.reviewed_at.isoformat() if rec.reviewed_at else None,
    }


def _resolve_owner(user) -> InstitutionOwner | None:
    if not user or not user.is_authenticated:
        return None
    owner = getattr(user, 'owner_account', None)
    if owner:
        return owner
    tm = TeamMember.objects.select_related('owner').filter(user=user, scope='owner', is_active=True).first()
    return tm.owner if tm else None


def _notify_owner_field_decisions(owner: InstitutionOwner, inst_name: str, decision: str, labels: list[str], remarks: str = ''):
    if not owner or not owner.user_id:
        return
    pretty = {
        'approved': 'Approved',
        'rejected': 'Rejected',
        'revision_requested': 'Revision Requested',
    }.get(decision, decision.title())
    preview = ', '.join(labels[:4]) + (f' (+{len(labels) - 4} more)' if len(labels) > 4 else '')
    body = f'{len(labels)} field(s) for {inst_name} ({preview}) were marked {pretty}.'
    if remarks:
        body += f' Remarks: {remarks}'
    create_dedup_notification(
        user=owner.user,
        title=f'Field Approval {pretty}: {inst_name}',
        body=body,
        link='/owner/approvals',
        dedup_key=f'field_decision:{owner.id}:{decision}:{timezone.now().strftime("%Y%m%d%H%M%S")}:{len(labels)}',
        meta={
            'type': f'field_approval_{decision}',
            'institution_name': inst_name,
            'status': decision,
            'fields': labels[:10],
            'remarks': remarks,
        },
    )


# ---------------------------------------------------------------------------
# DRF API Views
# ---------------------------------------------------------------------------

class FieldApprovalListView(views.APIView):
    """List field-level approval records with tab counts, filtering, and school grouping."""

    permission_classes = [IsAuthenticated]

    def get(self, request):
        u = request.user
        is_admin = bool(u.is_superuser or u.is_staff)
        qs = FieldApprovalRecord.objects.select_related(
            'owner', 'owner__user', 'college', 'boarding_school', 'reviewed_by'
        )
        if not is_admin:
            owner = _resolve_owner(u)
            if not owner:
                return Response({'results': [], 'counts': {}, 'total': 0})
            qs = qs.filter(owner=owner)

        # Compute summary counts BEFORE tab status filter
        counts_raw = dict(qs.values('status').annotate(c=Count('id')).values_list('status', 'c'))
        counts = {
            'pending': int(counts_raw.get('pending', 0)),
            'approved': int(counts_raw.get('approved', 0)),
            'rejected': int(counts_raw.get('rejected', 0)),
            'revision_requested': int(counts_raw.get('revision_requested', 0)),
            'all': sum(int(v) for v in counts_raw.values()),
        }

        status_filter = (request.query_params.get('status') or '').strip().lower()
        if status_filter and status_filter not in ('all', 'history'):
            qs = qs.filter(status=status_filter)

        kind_filter = (request.query_params.get('kind') or '').strip().lower()
        if kind_filter in ('college', 'boarding_school'):
            qs = qs.filter(institution_kind=kind_filter)

        inst_id = (request.query_params.get('institution_id') or '').strip()
        if inst_id.isdigit():
            iid = int(inst_id)
            qs = qs.filter(Q(college_id=iid) | Q(boarding_school_id=iid))

        field_filter = (request.query_params.get('field_name') or '').strip()
        if field_filter:
            qs = qs.filter(field_name=field_filter)

        search = (request.query_params.get('search') or '').strip()
        if search:
            qs = qs.filter(
                Q(institution_name__icontains=search)
                | Q(city__icontains=search)
                | Q(field_label__icontains=search)
                | Q(field_name__icontains=search)
                | Q(owner__organization_name__icontains=search)
                | Q(owner__user__email__icontains=search)
            )

        date_from = (request.query_params.get('date_from') or '').strip()
        if date_from:
            qs = qs.filter(submitted_at__date__gte=date_from)
        date_to = (request.query_params.get('date_to') or '').strip()
        if date_to:
            qs = qs.filter(submitted_at__date__lte=date_to)

        records = list(qs.order_by('-submitted_at', '-id')[:400])
        serialized = [serialize_field_approval(r) for r in records]

        resp = Response({
            'counts': counts,
            'total': len(serialized),
            'results': serialized,
        })
        resp['Cache-Control'] = 'no-store, no-cache, must-revalidate, max-age=0'
        return resp


class FieldApprovalDecideView(views.APIView):
    """Atomically Approve, Reject, or Request Revision on one or multiple field approval records."""

    permission_classes = [IsSuperUserOnly]

    def post(self, request):
        from colleges.models import BoardingSchool, College
        from colleges.serializers import clear_aq_request_display_cache

        ids = request.data.get('ids')
        if not ids and request.data.get('id'):
            ids = [request.data.get('id')]
        if not isinstance(ids, list) or not ids:
            return Response({'error': 'Provide one or more field approval ids.'}, status=status.HTTP_400_BAD_REQUEST)

        decision = str(request.data.get('decision') or '').strip().lower()
        if decision not in ('approved', 'rejected', 'revision_requested'):
            return Response(
                {'error': 'decision must be one of: approved, rejected, revision_requested.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        remarks = str(request.data.get('remarks') or request.data.get('admin_remarks') or '').strip()
        if decision in ('rejected', 'revision_requested') and not remarks:
            return Response(
                {'error': 'Admin remarks are required when rejecting or requesting a revision.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        clean_ids = [int(i) for i in ids if str(i).isdigit()]
        if not clean_ids:
            return Response({'error': 'No valid integer ids provided.'}, status=status.HTTP_400_BAD_REQUEST)

        now = timezone.now()
        updated_records: list[FieldApprovalRecord] = []
        grouped_notify: dict[tuple[int, str], list[str]] = {}
        owners_by_id: dict[int, InstitutionOwner] = {}
        touched_cr_ids: set[int] = set()

        with transaction.atomic():
            recs = list(
                FieldApprovalRecord.objects.select_for_update()
                .select_related('owner', 'owner__user')
                .filter(id__in=clean_ids)
                .order_by('id')
            )
            if not recs:
                return Response({'error': 'No matching field approval records found.'}, status=status.HTTP_404_NOT_FOUND)

            # Group live DB updates by (kind, inst_id) so each institution row is locked & saved once atomically
            inst_updates: dict[tuple[str, int], list[FieldApprovalRecord]] = {}
            for rec in recs:
                if decision == 'approved':
                    iid = rec.college_id if rec.institution_kind == 'college' else rec.boarding_school_id
                    if iid:
                        inst_updates.setdefault((rec.institution_kind, iid), []).append(rec)

            for (kind, iid), field_recs in inst_updates.items():
                if kind == 'college':
                    inst = College.objects.select_for_update().filter(id=iid).first()
                else:
                    inst = BoardingSchool.objects.select_for_update().filter(id=iid).first()
                if not inst:
                    continue
                direct_update_fields: list[str] = []
                for frec in field_recs:
                    applied = _apply_approved_field_to_institution(inst, kind, frec.field_name, frec.submitted_value)
                    if applied and hasattr(inst, frec.field_name) and frec.field_name not in ('facilities', 'faqs'):
                        direct_update_fields.append(frec.field_name)
                if direct_update_fields:
                    if hasattr(inst, 'updated_at'):
                        direct_update_fields.append('updated_at')
                    inst.save(update_fields=list(dict.fromkeys(direct_update_fields)))

            for rec in recs:
                rec.status = decision
                rec.admin_remarks = remarks
                rec.reviewed_by = request.user
                rec.reviewed_at = now
                rec.save(update_fields=['status', 'admin_remarks', 'reviewed_by', 'reviewed_at'])
                updated_records.append(rec)
                if rec.change_request_id:
                    touched_cr_ids.add(rec.change_request_id)
                if rec.owner_id:
                    owners_by_id[rec.owner_id] = rec.owner
                    grouped_notify.setdefault((rec.owner_id, rec.institution_name or 'Institution'), []).append(rec.field_label)

            # Sync parent OwnerChangeRequest status when all its field records are resolved
            for cr_id in touched_cr_ids:
                cr = OwnerChangeRequest.objects.filter(id=cr_id).first()
                if not cr:
                    continue
                statuses = set(FieldApprovalRecord.objects.filter(change_request_id=cr_id).values_list('status', flat=True))
                if 'pending' not in statuses and 'revision_requested' not in statuses:
                    cr.status = 'approved' if 'approved' in statuses else 'rejected'
                    cr.reviewed_by = request.user
                    if remarks and cr.status == 'rejected':
                        cr.rejection_reason = remarks
                    cr.save(update_fields=['status', 'reviewed_by', 'rejection_reason', 'updated_at'])

            AuditLog.objects.create(
                actor=request.user,
                action=f'field_approval_{decision}',
                target_type='FieldApprovalRecord',
                target_id=','.join(str(r.id) for r in updated_records[:20]),
                details={
                    'decision': decision,
                    'count': len(updated_records),
                    'remarks': remarks,
                    'fields': [f'{r.institution_name}:{r.field_name}' for r in updated_records[:25]],
                },
            )

        # Invalidate public caches so approved changes reflect permanently across reloads
        if decision == 'approved':
            try:
                clear_aq_request_display_cache()
                cache.clear()
            except Exception:
                pass

        for (oid, inst_name), labels in grouped_notify.items():
            owner_obj = owners_by_id.get(oid)
            if owner_obj:
                _notify_owner_field_decisions(owner_obj, inst_name, decision, labels, remarks)

        return Response({
            'ok': True,
            'decision': decision,
            'updated_count': len(updated_records),
            'results': [serialize_field_approval(r) for r in updated_records],
        })


class FieldApprovalResubmitView(views.APIView):
    """Allow an owner to resubmit a rejected or revision-requested field, creating a new revision record."""

    permission_classes = [IsOwnerOrAdmin]

    def post(self, request, pk: int):
        owner = _resolve_owner(request.user)
        qs = FieldApprovalRecord.objects.select_related('college', 'boarding_school', 'owner')
        if not (request.user.is_superuser or request.user.is_staff):
            if not owner:
                return Response({'error': 'Owner account not found.'}, status=status.HTTP_403_FORBIDDEN)
            qs = qs.filter(owner=owner)

        prev_rec = qs.filter(id=pk).first()
        if not prev_rec:
            return Response({'error': 'Field approval record not found.'}, status=status.HTTP_404_NOT_FOUND)
        if prev_rec.status not in ('rejected', 'revision_requested'):
            return Response(
                {'error': 'Only rejected or revision-requested fields can be resubmitted.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        if 'submitted_value' not in request.data:
            return Response({'error': 'submitted_value is required.'}, status=status.HTTP_400_BAD_REQUEST)
        new_val = request.data.get('submitted_value')
        inst = prev_rec.college if prev_rec.institution_kind == 'college' else prev_rec.boarding_school
        live_val = get_current_field_value(inst, prev_rec.field_name, prev_rec.institution_kind) if inst else prev_rec.previous_value
        if normalize_compare_value(live_val) == normalize_compare_value(new_val):
            return Response(
                {'error': 'Submitted value matches the currently approved value. Please enter a changed value.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        with transaction.atomic():
            max_rev = FieldApprovalRecord.objects.filter(
                owner=prev_rec.owner,
                institution_kind=prev_rec.institution_kind,
                college=prev_rec.college,
                boarding_school=prev_rec.boarding_school,
                field_name=prev_rec.field_name,
            ).aggregate(m=Max('revision_number'))['m'] or prev_rec.revision_number

            new_rec = FieldApprovalRecord.objects.create(
                owner=prev_rec.owner,
                college=prev_rec.college,
                boarding_school=prev_rec.boarding_school,
                change_request=prev_rec.change_request,
                institution_kind=prev_rec.institution_kind,
                institution_name=prev_rec.institution_name,
                city=prev_rec.city,
                batch_id=uuid.uuid4().hex[:16],
                field_name=prev_rec.field_name,
                field_label=prev_rec.field_label,
                previous_value=_to_json_safe(live_val),
                submitted_value=_to_json_safe(new_val),
                revision_number=int(max_rev) + 1,
                status='pending',
            )

        notify_super_admins(
            title=f'Resubmitted Field Approval: {new_rec.institution_name} ({new_rec.field_label})',
            body=f'{new_rec.owner.organization_name or new_rec.institution_name} resubmitted "{new_rec.field_label}" (Rev #{new_rec.revision_number}).',
            link=f'/super-admin?tab=approvals&sub=changes&institutionId={new_rec.college_id or new_rec.boarding_school_id}&kind={new_rec.institution_kind}',
            dedup_key=f'field_resubmit:{new_rec.id}',
            meta={
                'type': 'field_approval_resubmitted',
                'institution_name': new_rec.institution_name,
                'field_label': new_rec.field_label,
                'revision_number': new_rec.revision_number,
                'status': 'pending',
            },
        )
        return Response(serialize_field_approval(new_rec), status=status.HTTP_201_CREATED)
