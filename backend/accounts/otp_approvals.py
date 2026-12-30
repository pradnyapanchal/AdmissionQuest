"""
OTP-verified Owner Change Approval workflow & Super Admin Notification Controls for AdmissionQuest.

Workflow:
  Owner edits -> PENDING_OTP (6-digit OTP emailed, 5-min expiry, max 5 attempts)
  -> Owner verifies OTP -> PENDING_APPROVAL (item locked until decision, Super Admin notified)
  -> Super Admin decides -> APPROVED (applied live + owner emailed) / REJECTED (discarded + owner emailed with reason)
  -> If OTP expires or exceeds attempts -> EXPIRED (owner notified, optional Super Admin alert, owner can resend)
"""
from __future__ import annotations

import hashlib
import secrets
from datetime import timedelta

from django.contrib.auth.models import User
from django.db import transaction
from django.db.models import Q
from django.utils import timezone
from rest_framework import status, views
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response

from .email_service import send_email
from .models import (
    AuditLog,
    EmailSendLog,
    InstitutionOwner,
    InstitutionRegistration,
    NotificationSetting,
    OwnerChangeApprovalRequest,
    UserNotification,
)
from .permissions import IsOwnerOrAdmin, IsSuperUserOnly


OTP_EXPIRY_MINUTES = 5
OTP_MAX_ATTEMPTS = 5

DEFAULT_EVENT_PREFS: dict[str, dict[str, bool]] = {
    'new_approval_request': {'in_app': True, 'email': True},
    'request_approved': {'in_app': True, 'email': True},
    'request_rejected': {'in_app': True, 'email': True},
    'otp_failed_or_expired': {'in_app': True, 'email': False},
    'new_owner_registration': {'in_app': True, 'email': True},
    'profile_change': {'in_app': True, 'email': True},
    'other_events': {'in_app': True, 'email': False},
}

ALLOWED_CHANGE_FIELDS = {
    'name', 'popular_name', 'city', 'district', 'state', 'locality', 'address', 'pincode',
    'website', 'phone', 'email', 'institution_type', 'ownership', 'established_year',
    'affiliation', 'accreditation', 'short_description', 'overview', 'about',
    'admission_process', 'eligibility', 'hostel_details', 'campus_size', 'boarding_type',
    'gender_type', 'medium_of_instruction', 'grades_offered', 'annual_fee_min_inr',
    'annual_fee_max_inr', 'tuition_fee_inr', 'admissions_open', 'academic_session',
    'highest_package_lpa', 'average_package_lpa', 'student_teacher_ratio',
}


def _hash_otp(code: str) -> str:
    return hashlib.sha256(code.strip().encode('utf-8')).hexdigest()


def _generate_otp() -> str:
    return f'{secrets.randbelow(900000) + 100000}'


def get_notification_settings(user: User) -> NotificationSetting:
    obj, _ = NotificationSetting.objects.get_or_create(
        user=user,
        defaults={
            'master_enabled': True,
            'in_app_enabled': True,
            'email_enabled': True,
            'event_preferences': dict(DEFAULT_EVENT_PREFS),
            'email_digest': 'instant',
            'quiet_hours_enabled': False,
            'quiet_start': '22:00',
            'quiet_end': '07:00',
        },
    )
    merged = dict(DEFAULT_EVENT_PREFS)
    if isinstance(obj.event_preferences, dict):
        for k, v in obj.event_preferences.items():
            if isinstance(v, dict):
                merged[k] = {
                    'in_app': bool(v.get('in_app', True)),
                    'email': bool(v.get('email', True)),
                }
    obj.event_preferences = merged
    return obj


def _in_quiet_hours(setting: NotificationSetting) -> bool:
    if not setting.quiet_hours_enabled:
        return False
    try:
        now_hm = timezone.localtime(timezone.now()).strftime('%H:%M')
        start = (setting.quiet_start or '22:00')[:5]
        end = (setting.quiet_end or '07:00')[:5]
        if start <= end:
            return start <= now_hm <= end
        return now_hm >= start or now_hm <= end
    except Exception:
        return False


def dispatch_notification(
    user: User | None,
    event_type: str,
    title: str,
    message: str,
    link: str = '',
    email_subject: str = '',
    email_html: str = '',
    *,
    force_email: bool = False,
    respect_admin_settings: bool = False,
) -> dict:
    """Central notification dispatcher checking NotificationSetting for Super Admins while never silencing owner OTP emails."""
    sent = {'in_app': False, 'email': False}
    if not user or not getattr(user, 'id', None):
        return sent

    allow_in_app = True
    allow_email = True

    if respect_admin_settings:
        cfg = get_notification_settings(user)
        if not cfg.master_enabled:
            allow_in_app = False
            allow_email = False
        else:
            ev = (cfg.event_preferences or {}).get(event_type) or DEFAULT_EVENT_PREFS.get(event_type) or {'in_app': True, 'email': False}
            allow_in_app = bool(cfg.in_app_enabled and ev.get('in_app', True))
            allow_email = bool(cfg.email_enabled and ev.get('email', True))
            if _in_quiet_hours(cfg):
                allow_email = False

    if force_email:
        allow_email = True

    if allow_in_app:
        try:
            UserNotification.objects.create(
                user=user,
                title=title[:255],
                body=message,
                link=link[:500],
                meta={'event_type': event_type},
            )
            sent['in_app'] = True
        except Exception:
            pass

    if allow_email and email_subject and getattr(user, 'email', ''):
        try:
            res = send_email(
                to_email=user.email,
                subject=email_subject,
                html_content=email_html or f'<p>{message}</p>',
            )
            EmailSendLog.objects.create(
                template_key=event_type[:80],
                template_name=f'Approval Event ({event_type})',
                to_email=user.email,
                subject=email_subject[:255],
                status='sent' if res.get('sent') else (res.get('mode') or 'failed'),
                provider_mode=str(res.get('provider') or res.get('mode') or 'smtp'),
                error=str(res.get('error') or '')[:500],
                is_test=False,
            )
            sent['email'] = bool(res.get('sent'))
        except Exception:
            pass

    return sent


def dispatch_to_super_admins(
    event_type: str,
    title: str,
    message: str,
    link: str,
    email_subject: str = '',
    email_html: str = '',
) -> int:
    admins = list(User.objects.filter(Q(is_superuser=True) | Q(is_staff=True), is_active=True))
    count = 0
    for adm in admins:
        res = dispatch_notification(
            adm,
            event_type,
            title,
            message,
            link,
            email_subject=email_subject,
            email_html=email_html,
            respect_admin_settings=True,
        )
        if res['in_app'] or res['email']:
            count += 1
    return count


def _serialize_request(req: OwnerChangeApprovalRequest) -> dict:
    now = timezone.now()
    if req.status == 'PENDING_OTP' and req.otp_expires_at and now > req.otp_expires_at:
        req.status = 'EXPIRED'
        req.save(update_fields=['status', 'updated_at'])
    owner_email = req.otp_sent_to or getattr(getattr(req.owner, 'user', None), 'email', '') or ''
    return {
        'id': req.id,
        'institution_kind': req.institution_kind,
        'college_id': req.college_id,
        'boarding_school_id': req.boarding_school_id,
        'institution_name': req.institution_name,
        'owner_id': req.owner_id,
        'owner_name': req.owner.organization_name if req.owner else '',
        'owner_email': owner_email,
        'old_values': req.old_values or {},
        'new_values': req.new_values or {},
        'changed_fields': req.changed_fields or [],
        'status': req.status,
        'otp_expires_at': req.otp_expires_at.isoformat() if req.otp_expires_at else None,
        'otp_attempts': req.otp_attempts,
        'otp_max_attempts': req.otp_max_attempts,
        'attempts_remaining': max(0, req.otp_max_attempts - req.otp_attempts),
        'otp_sent_to': owner_email,
        'otp_verified_at': req.otp_verified_at.isoformat() if req.otp_verified_at else None,
        'reviewed_by': req.reviewed_by.email if req.reviewed_by else None,
        'reviewed_at': req.reviewed_at.isoformat() if req.reviewed_at else None,
        'rejection_reason': req.rejection_reason or '',
        'created_at': req.created_at.isoformat() if req.created_at else None,
        'updated_at': req.updated_at.isoformat() if req.updated_at else None,
    }


def _resolve_owner_institution(owner: InstitutionOwner, kind: str | None, inst_id):
    from colleges.models import BoardingSchool, College

    if inst_id:
        if kind == 'boarding_school':
            obj = BoardingSchool.objects.filter(id=inst_id).first()
            if obj:
                return 'boarding_school', obj
        else:
            obj = College.objects.filter(id=inst_id).first()
            if obj:
                return 'college', obj
    reg = InstitutionRegistration.objects.filter(owner=owner, status='approved').first()
    if reg:
        if reg.college:
            return 'college', reg.college
        if reg.boarding_school:
            return 'boarding_school', reg.boarding_school
    return None, None


def _send_otp_to_owner(req: OwnerChangeApprovalRequest, owner_user: User, code: str):
    target_email = getattr(owner_user, 'email', '') or req.otp_sent_to
    html = (
        f'<div style="font-family:Inter,Arial,sans-serif;max-width:520px;margin:0 auto;padding:24px;border:1px solid #e2e8f0;border-radius:12px;">'
        f'<h2 style="margin:0 0 12px;color:#0f172a;">Verify Your Profile Change Request</h2>'
        f'<p style="color:#475569;font-size:14px;">You submitted changes for <strong>{req.institution_name}</strong> ({len(req.changed_fields or [])} field(s)). '
        f'Enter this 6-digit verification code in your Owner Panel to send the request for Super Admin approval:</p>'
        f'<div style="font-size:32px;font-weight:800;letter-spacing:8px;text-align:center;background:#eff6ff;color:#1d4ed8;padding:16px;border-radius:10px;margin:16px 0;">{code}</div>'
        f'<p style="color:#64748b;font-size:12px;">This code expires in <strong>{OTP_EXPIRY_MINUTES} minutes</strong> (maximum {OTP_MAX_ATTEMPTS} attempts). '
        f'If you did not request this change, ignore this email.</p>'
        f'</div>'
    )
    dispatch_notification(
        owner_user,
        'otp_sent',
        f'OTP Sent for {req.institution_name} Changes',
        f'A 6-digit verification code has been emailed to {target_email}. It expires in {OTP_EXPIRY_MINUTES} minutes.',
        link=f'/owner/approvals?request={req.id}',
        email_subject=f'Your Verification Code ({code}) — {req.institution_name} Change Request',
        email_html=html,
        force_email=True,  # OTP email to owner can NEVER be turned off
    )


class OwnerChangeApprovalListCreateView(views.APIView):
    permission_classes = [IsOwnerOrAdmin]

    def get(self, request):
        u = request.user
        is_admin = bool(u.is_superuser or u.is_staff)
        status_filter = (request.query_params.get('status') or '').strip().upper()
        qs = OwnerChangeApprovalRequest.objects.select_related('owner', 'owner__user', 'reviewed_by', 'college', 'boarding_school')
        if not is_admin:
            owner = getattr(u, 'owner_account', None)
            if not owner:
                return Response({'results': [], 'has_pending_approval': False})
            qs = qs.filter(owner=owner)
        if status_filter in ('PENDING_OTP', 'PENDING_APPROVAL', 'APPROVED', 'REJECTED', 'EXPIRED'):
            qs = qs.filter(status=status_filter)
        rows = [_serialize_request(r) for r in qs[:100]]
        locked = any(r['status'] == 'PENDING_APPROVAL' for r in rows)
        return Response({
            'results': rows,
            'has_pending_approval': locked,
            'counts': {
                'PENDING_OTP': qs.filter(status='PENDING_OTP').count(),
                'PENDING_APPROVAL': qs.filter(status='PENDING_APPROVAL').count(),
                'APPROVED': qs.filter(status='APPROVED').count(),
                'REJECTED': qs.filter(status='REJECTED').count(),
                'EXPIRED': qs.filter(status='EXPIRED').count(),
            },
        })

    def post(self, request):
        u = request.user
        owner = getattr(u, 'owner_account', None)
        if not owner:
            owner = InstitutionOwner.objects.create(user=u, organization_name=u.get_full_name() or u.username)

        kind = (request.data.get('institution_kind') or '').strip()
        inst_id = request.data.get('institution_id') or request.data.get('college_id') or request.data.get('boarding_school_id')
        changes = request.data.get('changes')
        if not isinstance(changes, dict) or not changes:
            return Response({'error': 'Provide a non-empty changes object.'}, status=status.HTTP_400_BAD_REQUEST)

        resolved_kind, inst = _resolve_owner_institution(owner, kind, inst_id)
        if not inst or not resolved_kind:
            return Response({'error': 'No approved institution found for your owner account.'}, status=status.HTTP_404_NOT_FOUND)

        # Lock check: Owner cannot edit the same item while a request is WAITING FOR APPROVAL
        lock_q = Q(owner=owner, status='PENDING_APPROVAL')
        if resolved_kind == 'boarding_school':
            lock_q &= Q(boarding_school=inst)
        else:
            lock_q &= Q(college=inst)
        if OwnerChangeApprovalRequest.objects.filter(lock_q).exists():
            return Response(
                {
                    'error': 'This institution already has a change request waiting for Super Admin approval. You cannot edit it until a decision is made.',
                    'status': 'PENDING_APPROVAL',
                    'locked': True,
                },
                status=status.HTTP_409_CONFLICT,
            )

        old_vals = {}
        new_vals = {}
        changed_fields = []
        for field, new_v in changes.items():
            if field not in ALLOWED_CHANGE_FIELDS or not hasattr(inst, field):
                continue
            cur_v = getattr(inst, field, None)
            if str(cur_v if cur_v is not None else '').strip() == str(new_v if new_v is not None else '').strip():
                continue
            old_vals[field] = cur_v
            new_vals[field] = new_v
            changed_fields.append(field)

        if not changed_fields:
            return Response({'error': 'No actual changes detected compared to your live profile.'}, status=status.HTTP_400_BAD_REQUEST)

        code = _generate_otp()
        req = OwnerChangeApprovalRequest.objects.create(
            owner=owner,
            submitted_by=u,
            institution_kind=resolved_kind,
            college=inst if resolved_kind == 'college' else None,
            boarding_school=inst if resolved_kind == 'boarding_school' else None,
            institution_name=inst.name,
            old_values=old_vals,
            new_values=new_vals,
            changed_fields=changed_fields,
            status='PENDING_OTP',
            otp_code_hash=_hash_otp(code),
            otp_expires_at=timezone.now() + timedelta(minutes=OTP_EXPIRY_MINUTES),
            otp_attempts=0,
            otp_max_attempts=OTP_MAX_ATTEMPTS,
            otp_sent_to=u.email or '',
        )
        _send_otp_to_owner(req, u, code)
        return Response(
            {
                'request': _serialize_request(req),
                'message': f'6-digit OTP sent to {u.email}. Enter it within {OTP_EXPIRY_MINUTES} minutes to submit for approval.',
            },
            status=status.HTTP_201_CREATED,
        )


class OwnerChangeApprovalVerifyOTPView(views.APIView):
    permission_classes = [IsOwnerOrAdmin]

    def post(self, request, pk):
        u = request.user
        req = OwnerChangeApprovalRequest.objects.select_related('owner', 'owner__user').filter(pk=pk).first()
        if not req:
            return Response({'error': 'Change request not found.'}, status=status.HTTP_404_NOT_FOUND)
        if not (u.is_superuser or u.is_staff) and req.owner.user_id != u.id:
            return Response({'error': 'Forbidden'}, status=status.HTTP_403_FORBIDDEN)

        if req.status != 'PENDING_OTP':
            return Response({'error': f'Request is currently {req.status}, not awaiting OTP.', 'request': _serialize_request(req)}, status=status.HTTP_400_BAD_REQUEST)

        now = timezone.now()
        if req.otp_expires_at and now > req.otp_expires_at:
            req.status = 'EXPIRED'
            req.save(update_fields=['status', 'updated_at'])
            dispatch_notification(
                req.owner.user,
                'otp_failed_or_expired',
                f'OTP Expired — {req.institution_name}',
                'Your verification code expired before being verified. Click Resend OTP to get a fresh code.',
                link=f'/owner/approvals?request={req.id}',
                email_subject=f'OTP Expired for {req.institution_name} Change Request',
                email_html=f'<p>Your 6-digit verification code for <strong>{req.institution_name}</strong> expired. You can resend a new code from your Owner Panel.</p>',
            )
            dispatch_to_super_admins(
                'otp_failed_or_expired',
                f'Owner OTP Expired: {req.institution_name}',
                f'{req.owner.organization_name} had an expired OTP attempt for {req.institution_name}.',
                link=f'/super-admin?tab=approvals&request={req.id}',
                email_subject=f'OTP Expired — {req.institution_name}',
            )
            return Response({'error': 'OTP expired. Please resend a new code.', 'status': 'EXPIRED', 'can_resend': True, 'request': _serialize_request(req)}, status=status.HTTP_400_BAD_REQUEST)

        code = str(request.data.get('otp') or request.data.get('code') or '').strip()
        if not code or _hash_otp(code) != req.otp_code_hash:
            req.otp_attempts += 1
            remaining = max(0, req.otp_max_attempts - req.otp_attempts)
            if req.otp_attempts >= req.otp_max_attempts:
                req.status = 'EXPIRED'
                req.save(update_fields=['otp_attempts', 'status', 'updated_at'])
                dispatch_notification(
                    req.owner.user,
                    'otp_failed_or_expired',
                    f'Too Many Wrong OTP Attempts — {req.institution_name}',
                    'Your verification code was locked after too many wrong attempts. Click Resend OTP to receive a new code.',
                    link=f'/owner/approvals?request={req.id}',
                    email_subject=f'Verification Code Locked — {req.institution_name}',
                    email_html=f'<p>Your verification code for <strong>{req.institution_name}</strong> was cancelled after {req.otp_max_attempts} wrong attempts. You may resend a new OTP from your Owner Panel.</p>',
                )
                dispatch_to_super_admins(
                    'otp_failed_or_expired',
                    f'Owner OTP Failed (Max Attempts): {req.institution_name}',
                    f'{req.owner.organization_name} exceeded max OTP attempts for {req.institution_name}.',
                    link=f'/super-admin?tab=approvals&request={req.id}',
                    email_subject=f'Owner OTP Failed — {req.institution_name}',
                )
                return Response({'error': 'Too many wrong attempts. Please resend a new OTP.', 'status': 'EXPIRED', 'attempts_remaining': 0, 'can_resend': True, 'request': _serialize_request(req)}, status=status.HTTP_400_BAD_REQUEST)
            req.save(update_fields=['otp_attempts', 'updated_at'])
            return Response({'error': f'Invalid OTP. {remaining} attempt(s) remaining.', 'attempts_remaining': remaining, 'request': _serialize_request(req)}, status=status.HTTP_400_BAD_REQUEST)

        # OTP verified -> Waiting for Approval!
        req.status = 'PENDING_APPROVAL'
        req.otp_verified_at = now
        req.save(update_fields=['status', 'otp_verified_at', 'updated_at'])

        fields_summary = ', '.join(req.changed_fields or [])
        diff_rows = ''.join(
            f'<tr><td style="padding:6px 10px;border:1px solid #e2e8f0;"><strong>{f}</strong></td>'
            f'<td style="padding:6px 10px;border:1px solid #e2e8f0;color:#b91c1c;">{req.old_values.get(f, "—")}</td>'
            f'<td style="padding:6px 10px;border:1px solid #e2e8f0;color:#15803d;">{req.new_values.get(f, "—")}</td></tr>'
            for f in (req.changed_fields or [])
        )
        diff_table = f'<table style="border-collapse:collapse;width:100%;font-size:13px;"><thead><tr><th style="padding:6px 10px;border:1px solid #e2e8f0;text-align:left;">Field</th><th style="padding:6px 10px;border:1px solid #e2e8f0;text-align:left;">Old Value</th><th style="padding:6px 10px;border:1px solid #e2e8f0;text-align:left;">New Value</th></tr></thead><tbody>{diff_rows}</tbody></table>'

        # Notify Owner
        dispatch_notification(
            req.owner.user,
            'new_approval_request',
            f'Waiting for Approval: {req.institution_name}',
            f'OTP verified! Your changes ({fields_summary}) are now waiting for Super Admin approval. Editing is locked until reviewed.',
            link=f'/owner/approvals?request={req.id}',
            email_subject=f'Change Request Submitted for Approval — {req.institution_name}',
            email_html=f'<p>Your OTP was verified and your changes for <strong>{req.institution_name}</strong> are now <strong>Waiting for Approval</strong>.</p>{diff_table}',
        )

        # Notify Super Admins (respecting each Super Admin's NotificationSetting)
        dispatch_to_super_admins(
            'new_approval_request',
            f'New Approval Request: {req.institution_name}',
            f'{req.owner.organization_name} verified OTP and submitted changes ({fields_summary}) for {req.institution_name}.',
            link=f'/super-admin?tab=approvals&request={req.id}',
            email_subject=f'New Owner Change Request Waiting for Approval — {req.institution_name}',
            email_html=f'<p><strong>{req.owner.organization_name}</strong> verified their OTP and submitted profile changes for <strong>{req.institution_name}</strong>:</p>{diff_table}',
        )

        return Response({'status': 'PENDING_APPROVAL', 'request': _serialize_request(req), 'message': 'OTP verified! Request is now Waiting for Approval.'})


class OwnerChangeApprovalResendOTPView(views.APIView):
    permission_classes = [IsOwnerOrAdmin]

    def post(self, request, pk):
        u = request.user
        req = OwnerChangeApprovalRequest.objects.select_related('owner', 'owner__user').filter(pk=pk).first()
        if not req:
            return Response({'error': 'Change request not found.'}, status=status.HTTP_404_NOT_FOUND)
        if not (u.is_superuser or u.is_staff) and req.owner.user_id != u.id:
            return Response({'error': 'Forbidden'}, status=status.HTTP_403_FORBIDDEN)
        if req.status not in ('PENDING_OTP', 'EXPIRED'):
            return Response({'error': f'Cannot resend OTP when status is {req.status}.'}, status=status.HTTP_400_BAD_REQUEST)

        code = _generate_otp()
        req.status = 'PENDING_OTP'
        req.otp_code_hash = _hash_otp(code)
        req.otp_expires_at = timezone.now() + timedelta(minutes=OTP_EXPIRY_MINUTES)
        req.otp_attempts = 0
        req.save(update_fields=['status', 'otp_code_hash', 'otp_expires_at', 'otp_attempts', 'updated_at'])

        _send_otp_to_owner(req, req.owner.user, code)
        return Response({'request': _serialize_request(req), 'message': f'New 6-digit OTP emailed to {req.otp_sent_to}.'})


class SuperAdminChangeApprovalDecideView(views.APIView):
    permission_classes = [IsSuperUserOnly]

    @transaction.atomic
    def post(self, request, pk):
        req = OwnerChangeApprovalRequest.objects.select_related('owner', 'owner__user', 'college', 'boarding_school').filter(pk=pk).first()
        if not req:
            return Response({'error': 'Change request not found.'}, status=status.HTTP_404_NOT_FOUND)
        if req.status != 'PENDING_APPROVAL':
            return Response({'error': f'Only PENDING_APPROVAL requests can be decided (current: {req.status}).'}, status=status.HTTP_400_BAD_REQUEST)

        action = str(request.data.get('action') or '').strip().lower()
        reason = str(request.data.get('reason') or '').strip()
        if action not in ('approve', 'reject'):
            return Response({'error': 'action must be "approve" or "reject".'}, status=status.HTTP_400_BAD_REQUEST)
        if action == 'reject' and not reason:
            return Response({'error': 'Please provide a rejection reason.'}, status=status.HTTP_400_BAD_REQUEST)

        target = req.boarding_school if req.institution_kind == 'boarding_school' else req.college
        now = timezone.now()

        if action == 'approve':
            if target:
                updated_fields = []
                for f, val in (req.new_values or {}).items():
                    if f in ALLOWED_CHANGE_FIELDS and hasattr(target, f):
                        setattr(target, f, val)
                        updated_fields.append(f)
                if updated_fields:
                    target.save(update_fields=updated_fields)
            req.status = 'APPROVED'
            req.reviewed_by = request.user
            req.reviewed_at = now
            req.save(update_fields=['status', 'reviewed_by', 'reviewed_at', 'updated_at'])

            AuditLog.objects.create(
                actor=request.user,
                action='otp_change_approved',
                target_type=req.institution_kind,
                target_id=str(target.id if target else req.id),
                details={'request_id': req.id, 'fields': req.changed_fields},
            )
            dispatch_notification(
                req.owner.user,
                'request_approved',
                f'Changes Approved: {req.institution_name}',
                f'Super Admin approved your changes ({", ".join(req.changed_fields or [])}) for {req.institution_name}. They are now live!',
                link=f'/owner/approvals?request={req.id}',
                email_subject=f'Approved: Your Changes for {req.institution_name} Are Live',
                email_html=f'<p>Good news! Your profile changes for <strong>{req.institution_name}</strong> ({", ".join(req.changed_fields or [])}) have been <strong>approved</strong> and applied live.</p>',
            )
            dispatch_to_super_admins(
                'request_approved',
                f'Approved Owner Request: {req.institution_name}',
                f'{request.user.email} approved changes for {req.institution_name}.',
                link=f'/super-admin?tab=approvals&request={req.id}',
                email_subject=f'Change Request Approved — {req.institution_name}',
            )
            return Response({'status': 'APPROVED', 'request': _serialize_request(req), 'message': 'Changes approved and applied live!'})

        # Reject
        req.status = 'REJECTED'
        req.reviewed_by = request.user
        req.reviewed_at = now
        req.rejection_reason = reason
        req.save(update_fields=['status', 'reviewed_by', 'reviewed_at', 'rejection_reason', 'updated_at'])

        AuditLog.objects.create(
            actor=request.user,
            action='otp_change_rejected',
            target_type=req.institution_kind,
            target_id=str(target.id if target else req.id),
            details={'request_id': req.id, 'reason': reason},
        )
        dispatch_notification(
            req.owner.user,
            'request_rejected',
            f'Changes Rejected: {req.institution_name}',
            f'Super Admin rejected your change request for {req.institution_name}. Reason: {reason}',
            link=f'/owner/approvals?request={req.id}',
            email_subject=f'Rejected: Your Change Request for {req.institution_name}',
            email_html=f'<p>Your profile change request for <strong>{req.institution_name}</strong> was <strong>rejected</strong>.</p><p><strong>Reason:</strong> {reason}</p><p>You may now edit and resubmit from your Owner Panel.</p>',
        )
        dispatch_to_super_admins(
            'request_rejected',
            f'Rejected Owner Request: {req.institution_name}',
            f'{request.user.email} rejected changes for {req.institution_name}. Reason: {reason}',
            link=f'/super-admin?tab=approvals&request={req.id}',
            email_subject=f'Change Request Rejected — {req.institution_name}',
        )
        return Response({'status': 'REJECTED', 'request': _serialize_request(req), 'message': 'Change request rejected and owner notified.'})


class SuperAdminNotificationSettingsView(views.APIView):
    permission_classes = [IsSuperUserOnly]

    def get(self, request):
        cfg = get_notification_settings(request.user)
        return Response({
            'master_enabled': cfg.master_enabled,
            'in_app_enabled': cfg.in_app_enabled,
            'email_enabled': cfg.email_enabled,
            'event_preferences': cfg.event_preferences,
            'email_digest': cfg.email_digest,
            'quiet_hours_enabled': cfg.quiet_hours_enabled,
            'quiet_start': cfg.quiet_start,
            'quiet_end': cfg.quiet_end,
            'updated_at': cfg.updated_at.isoformat() if cfg.updated_at else None,
        })

    def put(self, request):
        cfg = get_notification_settings(request.user)
        d = request.data or {}
        if 'master_enabled' in d:
            cfg.master_enabled = bool(d['master_enabled'])
        if 'in_app_enabled' in d:
            cfg.in_app_enabled = bool(d['in_app_enabled'])
        if 'email_enabled' in d:
            cfg.email_enabled = bool(d['email_enabled'])
        if isinstance(d.get('event_preferences'), dict):
            merged = dict(DEFAULT_EVENT_PREFS)
            for k, v in d['event_preferences'].items():
                if isinstance(v, dict):
                    merged[k] = {'in_app': bool(v.get('in_app', True)), 'email': bool(v.get('email', True))}
            cfg.event_preferences = merged
        if d.get('email_digest') in ('instant', 'daily', 'weekly'):
            cfg.email_digest = d['email_digest']
        if 'quiet_hours_enabled' in d:
            cfg.quiet_hours_enabled = bool(d['quiet_hours_enabled'])
        if isinstance(d.get('quiet_start'), str) and len(d['quiet_start']) == 5:
            cfg.quiet_start = d['quiet_start']
        if isinstance(d.get('quiet_end'), str) and len(d['quiet_end']) == 5:
            cfg.quiet_end = d['quiet_end']
        cfg.save()
        return Response({
            'saved': True,
            'master_enabled': cfg.master_enabled,
            'in_app_enabled': cfg.in_app_enabled,
            'email_enabled': cfg.email_enabled,
            'event_preferences': cfg.event_preferences,
            'email_digest': cfg.email_digest,
            'quiet_hours_enabled': cfg.quiet_hours_enabled,
            'quiet_start': cfg.quiet_start,
            'quiet_end': cfg.quiet_end,
        })
