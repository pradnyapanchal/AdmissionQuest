import base64
import random
import string
import uuid
from datetime import timedelta

from django.conf import settings
from django.contrib.auth.models import User
from django.db import transaction
from django.utils import timezone
from rest_framework import status, views, viewsets
from rest_framework.decorators import action
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response

from .email_service import send_brevo_email
from .models import (
    AuditLog,
    EmailOTP,
    ImageCaptchaChallenge,
    InstitutionOwner,
    OwnerChangeRequest,
    PermissionRequest,
    TeamMember,
    UserNotification,
    UserProfile,
)
from .permissions import IsOwnerOrAdmin, IsSuperUserOnly
from .serializers import (
    OwnerChangeRequestSerializer,
    PermissionRequestSerializer,
    TeamMemberSerializer,
)


def _render_svg_captcha(code: str) -> str:
    chars_svg = []
    colors = ['#38bdf8', '#facc15', '#34d399', '#f472b6', '#a78bfa']
    for idx, ch in enumerate(code):
        x = 18 + idx * 28
        y = random.randint(28, 36)
        rot = random.randint(-14, 14)
        col = colors[idx % len(colors)]
        chars_svg.append(
            f'<text x="{x}" y="{y}" fill="{col}" font-family="monospace" font-size="22" '
            f'font-weight="bold" transform="rotate({rot} {x} {y})">{ch}</text>'
        )
    svg = (
        f'<svg xmlns="http://www.w3.org/2000/svg" width="160" height="48" viewBox="0 0 160 48">'
        f'<rect width="160" height="48" rx="8" fill="#081636"/>'
        f'<path d="M5 14 Q 50 38, 100 12 T 155 30" stroke="#1e3a8a" stroke-width="2" fill="none"/>'
        f'<path d="M8 36 Q 60 8, 115 34 T 152 16" stroke="#1d4ed8" stroke-width="1.5" fill="none"/>'
        f'{"".join(chars_svg)}'
        f'</svg>'
    )
    b64 = base64.b64encode(svg.encode('utf-8')).decode('ascii')
    return f'data:image/svg+xml;base64,{b64}'


def verify_captcha_challenge(token: str, code: str) -> bool:
    if not token or not code:
        return False
    ch = ImageCaptchaChallenge.objects.filter(
        token=token.strip(),
        is_used=False,
        expires_at__gt=timezone.now(),
    ).first()
    if not ch:
        return False
    if ch.code.upper() != code.strip().upper():
        return False
    ch.is_used = True
    ch.save(update_fields=['is_used'])
    return True


class ImageCaptchaView(views.APIView):
    permission_classes = [AllowAny]

    def get(self, request):
        alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
        code = ''.join(random.choices(alphabet, k=5))
        token = uuid.uuid4().hex
        ImageCaptchaChallenge.objects.create(
            token=token,
            code=code,
            expires_at=timezone.now() + timedelta(minutes=10),
        )
        return Response({
            'token': token,
            'image': _render_svg_captcha(code),
        })


class SendOTPView(views.APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        email = (request.data.get('email') or '').strip().lower()
        purpose = (request.data.get('purpose') or 'register').strip().lower()
        captcha_token = request.data.get('captcha_token') or ''
        captcha_code = request.data.get('captcha_code') or ''

        if not email or '@' not in email:
            return Response({'error': 'Valid email is required.'}, status=status.HTTP_400_BAD_REQUEST)
        if captcha_token and not verify_captcha_challenge(captcha_token, captcha_code):
            return Response({'error': 'Invalid or expired image security code.'}, status=status.HTTP_400_BAD_REQUEST)

        code = ''.join(random.choices(string.digits, k=6))
        EmailOTP.objects.create(
            email=email,
            code=code,
            purpose=purpose,
            expires_at=timezone.now() + timedelta(minutes=10),
        )
        res = send_brevo_email(
            to_email=email,
            subject=f'AdmissionQuest Verification Code: {code}',
            html_content=(
                f'<div style="font-family:Arial,sans-serif;padding:20px;">'
                f'<h2>AdmissionQuest Verification</h2>'
                f'<p>Your 6-digit verification code is:</p>'
                f'<div style="font-size:26px;font-weight:bold;letter-spacing:6px;color:#1d4ed8;">{code}</div>'
                f'<p>This code expires in 10 minutes.</p></div>'
            ),
        )
        payload = {'sent': True, 'mode': res.get('mode', 'dev_fallback')}
        if settings.DEBUG and res.get('mode') != 'brevo':
            payload['dev_otp'] = code
        return Response(payload)


class VerifyOTPView(views.APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        email = (request.data.get('email') or '').strip().lower()
        code = (request.data.get('otp_code') or request.data.get('code') or '').strip()
        purpose = (request.data.get('purpose') or 'register').strip().lower()
        otp = EmailOTP.objects.filter(
            email=email,
            code=code,
            purpose=purpose,
            is_used=False,
            expires_at__gt=timezone.now(),
        ).first()
        if not otp:
            return Response({'valid': False, 'error': 'Invalid or expired OTP.'}, status=status.HTTP_400_BAD_REQUEST)
        return Response({'valid': True})


class TeamMemberViewSet(viewsets.ModelViewSet):
    queryset = TeamMember.objects.all().select_related('owner', 'user')
    serializer_class = TeamMemberSerializer
    permission_classes = [IsOwnerOrAdmin]

    def get_queryset(self):
        qs = super().get_queryset()
        u = self.request.user
        scope = self.request.query_params.get('scope')
        if u.is_superuser or u.is_staff:
            return qs.filter(scope=scope) if scope else qs
        owner = getattr(u, 'owner_account', None)
        return qs.filter(scope='owner', owner=owner) if owner else qs.none()

    @transaction.atomic
    def perform_create(self, serializer):
        u = self.request.user
        scope = (self.request.data.get('scope') or ('admin' if (u.is_superuser or u.is_staff) else 'owner')).strip()
        if not (u.is_superuser or u.is_staff):
            scope = 'owner'
        owner = None if scope == 'admin' else getattr(u, 'owner_account', None)
        email = (self.request.data.get('email') or '').strip().lower()
        name = (self.request.data.get('name') or '').strip()
        password = (self.request.data.get('password') or '').strip() or 'TeamPass123!'

        member_user = User.objects.filter(email__iexact=email).first()
        if not member_user and email:
            parts = name.split(' ', 1)
            member_user = User.objects.create_user(
                username=email,
                email=email,
                password=password,
                first_name=parts[0] if parts else '',
                last_name=parts[1] if len(parts) > 1 else '',
                is_staff=(scope == 'admin'),
            )
            UserProfile.objects.create(
                user=member_user,
                role='admin' if scope == 'admin' else 'owner',
            )
        serializer.save(scope=scope, owner=owner, user=member_user)


class PermissionRequestViewSet(viewsets.ModelViewSet):
    queryset = PermissionRequest.objects.all().select_related('team_member', 'team_member__owner')
    serializer_class = PermissionRequestSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        qs = super().get_queryset()
        u = self.request.user
        if u.is_superuser or u.is_staff:
            return qs
        owner = getattr(u, 'owner_account', None)
        if owner:
            return qs.filter(team_member__owner=owner)
        return qs.filter(team_member__user=u)

    def perform_create(self, serializer):
        u = self.request.user
        tm = TeamMember.objects.filter(user=u, is_active=True).first()
        if not tm and self.request.data.get('team_member'):
            tm = TeamMember.objects.filter(id=self.request.data.get('team_member')).first()
        serializer.save(team_member=tm, status='pending')

    @action(detail=True, methods=['post'], url_path='approve')
    def approve(self, request, pk=None):
        req_obj = self.get_object()
        req_obj.status = 'approved'
        req_obj.reviewed_by = request.user
        req_obj.review_note = request.data.get('review_note') or 'Approved'
        req_obj.save(update_fields=['status', 'reviewed_by', 'review_note'])
        tm = req_obj.team_member
        perms = list(tm.permissions or [])
        if req_obj.requested_permission not in perms:
            perms.append(req_obj.requested_permission)
            tm.permissions = perms
            tm.save(update_fields=['permissions'])
        return Response({'status': 'approved', 'permissions': tm.permissions})

    @action(detail=True, methods=['post'], url_path='reject')
    def reject(self, request, pk=None):
        req_obj = self.get_object()
        req_obj.status = 'rejected'
        req_obj.reviewed_by = request.user
        req_obj.review_note = request.data.get('review_note') or 'Rejected'
        req_obj.save(update_fields=['status', 'reviewed_by', 'review_note'])
        return Response({'status': 'rejected'})


class OwnerChangeRequestViewSet(viewsets.ModelViewSet):
    queryset = OwnerChangeRequest.objects.all().select_related('owner', 'owner__user')
    serializer_class = OwnerChangeRequestSerializer

    def get_permissions(self):
        if self.action in ('approve', 'reject', 'revert'):
            return [IsSuperUserOnly()]
        return [IsOwnerOrAdmin()]

    def get_queryset(self):
        qs = super().get_queryset()
        u = self.request.user
        if u.is_superuser or u.is_staff:
            return qs
        owner = getattr(u, 'owner_account', None)
        if not owner:
            tm = TeamMember.objects.filter(user=u, scope='owner', is_active=True).first()
            owner = tm.owner if tm else None
        return qs.filter(owner=owner) if owner else qs.none()

    def perform_create(self, serializer):
        u = self.request.user
        owner = getattr(u, 'owner_account', None)
        if not owner:
            tm = TeamMember.objects.filter(user=u, scope='owner', is_active=True).first()
            owner = tm.owner if tm else None
        if not owner:
            owner = InstitutionOwner.objects.create(user=u, organization_name=u.get_full_name() or u.username)
        obj = serializer.save(owner=owner, status='pending')
        AuditLog.objects.create(
            actor=u,
            action='owner_change_submitted',
            target_type=obj.target_type,
            target_id=str(obj.id),
            details={'title': obj.title},
        )

    @action(detail=True, methods=['post'], url_path='approve')
    def approve(self, request, pk=None):
        cr = self.get_object()
        cr.status = 'approved'
        cr.reviewed_by = request.user
        cr.rejection_reason = ''
        cr.save(update_fields=['status', 'reviewed_by', 'rejection_reason', 'updated_at'])
        AuditLog.objects.create(
            actor=request.user,
            action='owner_change_approved',
            target_type=cr.target_type,
            target_id=str(cr.id),
            details={'title': cr.title, 'owner': cr.owner.organization_name},
        )
        UserNotification.objects.create(
            user=cr.owner.user,
            title=f'Change Approved: {cr.title}',
            body='Your submitted change has been approved by Super Admin.',
        )
        send_brevo_email(
            to_email=cr.owner.user.email,
            subject=f'AdmissionQuest Change Approved: {cr.title}',
            html_content=f'<p>Your change request <strong>{cr.title}</strong> has been approved.</p>',
        )
        return Response({'status': 'approved'})

    @action(detail=True, methods=['post'], url_path='reject')
    def reject(self, request, pk=None):
        reason = (request.data.get('reason') or request.data.get('rejection_reason') or '').strip()
        if not reason:
            return Response({'error': 'Rejection reason is required.'}, status=status.HTTP_400_BAD_REQUEST)
        cr = self.get_object()
        cr.status = 'rejected'
        cr.rejection_reason = reason
        cr.reviewed_by = request.user
        cr.save(update_fields=['status', 'rejection_reason', 'reviewed_by', 'updated_at'])
        AuditLog.objects.create(
            actor=request.user,
            action='owner_change_rejected',
            target_type=cr.target_type,
            target_id=str(cr.id),
            details={'title': cr.title, 'reason': reason},
        )
        UserNotification.objects.create(
            user=cr.owner.user,
            title=f'Change Rejected: {cr.title}',
            body=f'Reason: {reason}',
        )
        send_brevo_email(
            to_email=cr.owner.user.email,
            subject=f'AdmissionQuest Change Rejected: {cr.title}',
            html_content=f'<p>Your change request <strong>{cr.title}</strong> was rejected.</p><p><strong>Reason:</strong> {reason}</p>',
        )
        return Response({'status': 'rejected', 'rejection_reason': reason})

    @action(detail=True, methods=['post'], url_path='revert')
    def revert(self, request, pk=None):
        cr = self.get_object()
        prev_status = cr.status
        note = (request.data.get('reason') or request.data.get('note') or 'Reverted by Super Admin').strip()
        cr.status = 'pending'
        cr.rejection_reason = ''
        cr.reviewed_by = request.user
        cr.save(update_fields=['status', 'rejection_reason', 'reviewed_by', 'updated_at'])
        AuditLog.objects.create(
            actor=request.user,
            action='owner_change_reverted',
            target_type=cr.target_type,
            target_id=str(cr.id),
            details={'title': cr.title, 'previous_status': prev_status, 'note': note},
        )
        UserNotification.objects.create(
            user=cr.owner.user,
            title=f'Change Reverted to Pending: {cr.title}',
            body=f'Previous status "{prev_status}" was reverted. Note: {note}',
        )
        return Response({'status': 'pending', 'previous_status': prev_status})
