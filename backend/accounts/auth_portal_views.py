from django.contrib.auth.models import User
from django.db import transaction
from django.db.models import Q
from rest_framework import status, views, viewsets
from rest_framework.decorators import action
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework_simplejwt.tokens import RefreshToken
from rest_framework_simplejwt.views import TokenObtainPairView

from .models import (
    UserProfile, InstitutionOwner, InstitutionRegistration,
    SupportTicket, BroadcastMessage, UserNotification, AuditLog,
    EmailOTP,
)
from .email_service import send_brevo_email
from .security_team_views import verify_captcha_challenge
from .permissions import IsOwnerOrAdmin, IsSuperUserOnly
from .serializers import (
    PortalTokenObtainPairSerializer, UserProfileSerializer,
    InstitutionOwnerSerializer, InstitutionRegistrationSerializer,
    SupportTicketSerializer, BroadcastMessageSerializer,
    UserNotificationSerializer, AuditLogSerializer, _serialize_user_bundle,
)


def _issue_tokens_for(user):
    refresh = RefreshToken.for_user(user)
    return {
        'refresh': str(refresh),
        'access': str(refresh.access_token),
        'user': _serialize_user_bundle(user),
    }


class PortalLoginView(TokenObtainPairView):
    """Unified login supporting Student/Parent, Institution Owner, and Super Admin via email or username."""
    serializer_class = PortalTokenObtainPairSerializer
    permission_classes = [AllowAny]

    def post(self, request, *args, **kwargs):
        data = dict(request.data)
        for k, v in list(data.items()):
            if isinstance(v, list) and len(v) == 1:
                data[k] = v[0]
        ident = (data.get('username') or data.get('email') or '').strip()
        if '@' in ident and not User.objects.filter(username=ident).exists():
            u = User.objects.filter(email__iexact=ident).first()
            data['username'] = u.username if u else ident
        elif ident and not data.get('username'):
            data['username'] = ident
        serializer = self.get_serializer(data=data)
        serializer.is_valid(raise_exception=True)
        return Response(serializer.validated_data, status=status.HTTP_200_OK)


class RegisterView(views.APIView):
    """Student/Parent or Institution Owner registration."""
    permission_classes = [AllowAny]

    @transaction.atomic
    def post(self, request):
        email = (request.data.get('email') or '').strip().lower()
        password = request.data.get('password') or ''
        full_name = (request.data.get('name') or request.data.get('first_name') or '').strip()
        phone = (request.data.get('phone') or '').strip()
        city = (request.data.get('city') or '').strip()
        state = (request.data.get('state') or '').strip()
        role = (request.data.get('role') or 'student').strip().lower()
        target_category = (request.data.get('target_category') or 'engineering').strip().lower()
        if target_category not in ('engineering', 'management', 'boarding_school'):
            target_category = 'engineering'
        if role not in ('student', 'owner'):
            role = 'student'

        if not email or len(password) < 6:
            return Response({'error': 'Valid email and password (min 6 chars) are required.'}, status=status.HTTP_400_BAD_REQUEST)
        captcha_token = request.data.get('captcha_token') or ''
        captcha_code = request.data.get('captcha_code') or ''
        if captcha_token and not verify_captcha_challenge(captcha_token, captcha_code):
            return Response({'error': 'Invalid or expired image security code.'}, status=status.HTTP_400_BAD_REQUEST)
        otp_code = (request.data.get('otp_code') or '').strip()
        if otp_code:
            from django.utils import timezone
            otp = EmailOTP.objects.filter(
                email=email, code=otp_code, purpose='register', is_used=False, expires_at__gt=timezone.now()
            ).first()
            if not otp:
                return Response({'error': 'Invalid or expired email OTP code.'}, status=status.HTTP_400_BAD_REQUEST)
            otp.is_used = True
            otp.save(update_fields=['is_used'])
        if User.objects.filter(Q(email__iexact=email) | Q(username__iexact=email)).exists():
            return Response({'error': 'An account with this email already exists.'}, status=status.HTTP_400_BAD_REQUEST)

        parts = full_name.split(' ', 1)
        user = User.objects.create_user(
            username=email,
            email=email,
            password=password,
            first_name=parts[0] if parts else '',
            last_name=parts[1] if len(parts) > 1 else '',
        )
        UserProfile.objects.create(
            user=user, role=role, phone=phone, city=city, state=state, target_category=target_category
        )
        if role == 'owner':
            org_name = (request.data.get('organization_name') or full_name or email.split('@')[0]).strip()
            owner = InstitutionOwner.objects.create(
                user=user,
                organization_name=org_name,
                phone=phone,
                designation=(request.data.get('designation') or 'Admissions Director').strip(),
                status='approved',
            )
            inst_name = (request.data.get('institution_name') or '').strip()
            if inst_name:
                kind = 'boarding_school' if target_category == 'boarding_school' else 'college'
                InstitutionRegistration.objects.create(
                    owner=owner,
                    kind=kind,
                    section=target_category,
                    institution_name=inst_name,
                    city=city,
                    state=state,
                    website=(request.data.get('website') or '').strip(),
                    contact_email=email,
                    contact_phone=phone,
                    notes=(request.data.get('notes') or '').strip(),
                    status='pending',
                )
        UserNotification.objects.create(
            user=user,
            title='Welcome to AdmissionQuest',
            body='Your account is active. Explore Engineering, Management Colleges & Boarding Schools.',
            link='/owner/dashboard' if role == 'owner' else '/account',
        )
        send_brevo_email(
            to_email=email,
            subject='Welcome to AdmissionQuest',
            html_content=f'<p>Hi {full_name or email},</p><p>Your AdmissionQuest {role} account is now active.</p>',
            to_name=full_name,
        )
        return Response(_issue_tokens_for(user), status=status.HTTP_201_CREATED)


class ForgotPasswordView(views.APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        email = (request.data.get('email') or '').strip().lower()
        new_password = request.data.get('new_password') or ''
        user = User.objects.filter(Q(email__iexact=email) | Q(username__iexact=email)).first()
        if not user:
            return Response({'message': 'If an account matches this email, reset instructions are ready.'})
        if new_password:
            if len(new_password) < 6:
                return Response({'error': 'Password must be at least 6 characters.'}, status=status.HTTP_400_BAD_REQUEST)
            user.set_password(new_password)
            user.save(update_fields=['password'])
            return Response({'message': 'Password updated successfully. You can now sign in.'})
        return Response({'message': 'Email verified. Enter a new password to complete reset.', 'verified': True})


class PortalProfileUpdateView(views.APIView):
    permission_classes = [IsAuthenticated]

    def patch(self, request):
        u = request.user
        prof, _ = UserProfile.objects.get_or_create(user=u)
        if 'first_name' in request.data:
            u.first_name = str(request.data['first_name']).strip()
        if 'last_name' in request.data:
            u.last_name = str(request.data['last_name']).strip()
        u.save(update_fields=['first_name', 'last_name'])
        for fld in ('phone', 'city', 'state', 'target_category'):
            if fld in request.data:
                setattr(prof, fld, str(request.data[fld]).strip())
        prof.save()
        return Response(_serialize_user_bundle(u))


class UserManagementViewSet(viewsets.ModelViewSet):
    queryset = User.objects.all().select_related('profile', 'owner_account').order_by('-date_joined')
    serializer_class = UserProfileSerializer
    permission_classes = [IsSuperUserOnly]


class InstitutionOwnerViewSet(viewsets.ModelViewSet):
    queryset = InstitutionOwner.objects.all().select_related('user').order_by('-created_at')
    serializer_class = InstitutionOwnerSerializer
    permission_classes = [IsSuperUserOnly]


class InstitutionRegistrationViewSet(viewsets.ModelViewSet):
    queryset = InstitutionRegistration.objects.all().select_related('owner', 'owner__user', 'college', 'boarding_school')
    serializer_class = InstitutionRegistrationSerializer

    def get_permissions(self):
        if self.action in ('list', 'create', 'retrieve', 'destroy'):
            return [IsOwnerOrAdmin()]
        return [IsSuperUserOnly()]

    def get_queryset(self):
        qs = super().get_queryset()
        u = self.request.user
        if u.is_superuser or u.is_staff:
            return qs
        owner = getattr(u, 'owner_account', None)
        return qs.filter(owner=owner) if owner else qs.none()

    def perform_create(self, serializer):
        owner = getattr(self.request.user, 'owner_account', None)
        if not owner:
            owner = InstitutionOwner.objects.create(
                user=self.request.user,
                organization_name=self.request.user.get_full_name() or self.request.user.username,
            )
        serializer.save(owner=owner, status='pending')

    @action(detail=True, methods=['post'], url_path='approve')
    def approve(self, request, pk=None):
        reg = self.get_object()
        reg.status = 'approved'
        reg.reviewed_by = request.user
        reg.save(update_fields=['status', 'reviewed_by', 'updated_at'])
        reg.owner.is_verified = True
        reg.owner.status = 'approved'
        reg.owner.save(update_fields=['is_verified', 'status', 'updated_at'])
        AuditLog.objects.create(
            actor=request.user, action='approve_institution_registration',
            target_type='InstitutionRegistration', target_id=str(reg.id),
            details={'institution': reg.institution_name},
        )
        return Response({'status': 'approved'})

    @action(detail=True, methods=['post'], url_path='reject')
    def reject(self, request, pk=None):
        reg = self.get_object()
        reason = (request.data.get('reason') or request.data.get('rejection_reason') or 'Rejected by Super Admin').strip()
        reg.status = 'rejected'
        reg.rejection_reason = reason
        reg.reviewed_by = request.user
        reg.save(update_fields=['status', 'rejection_reason', 'reviewed_by', 'updated_at'])
        UserNotification.objects.create(
            user=reg.owner.user,
            title=f'Institution Submission Rejected: {reg.institution_name}',
            body=f'Reason: {reason}',
            link='/owner/approvals',
        )
        send_brevo_email(
            to_email=reg.owner.user.email,
            subject=f'AdmissionQuest Submission Rejected: {reg.institution_name}',
            html_content=f'<p>Your submission for <strong>{reg.institution_name}</strong> was rejected.</p><p><strong>Reason:</strong> {reason}</p>',
        )
        return Response({'status': 'rejected', 'rejection_reason': reason})

    @action(detail=True, methods=['post'], url_path='revert')
    def revert(self, request, pk=None):
        reg = self.get_object()
        prev_status = reg.status
        reg.status = 'pending'
        reg.rejection_reason = ''
        reg.reviewed_by = request.user
        reg.save(update_fields=['status', 'rejection_reason', 'reviewed_by', 'updated_at'])
        AuditLog.objects.create(
            actor=request.user,
            action='institution_registration_reverted',
            target_type='InstitutionRegistration',
            target_id=str(reg.id),
            details={'institution_name': reg.institution_name, 'previous_status': prev_status},
        )
        UserNotification.objects.create(
            user=reg.owner.user,
            title=f'Submission Reverted to Pending: {reg.institution_name}',
            body=f'Your submission status was reverted from {prev_status} to pending for re-review.',
            link='/owner/approvals',
        )
        return Response({'status': 'pending', 'previous_status': prev_status})


class SupportTicketViewSet(viewsets.ModelViewSet):
    queryset = SupportTicket.objects.all().select_related('user')
    serializer_class = SupportTicketSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        u = self.request.user
        if u.is_superuser or u.is_staff:
            return super().get_queryset()
        return super().get_queryset().filter(user=u)

    def perform_create(self, serializer):
        u = self.request.user
        prof = getattr(u, 'profile', None)
        role = 'owner' if (prof and prof.role == 'owner') or hasattr(u, 'owner_account') else 'student'
        serializer.save(user=u, role=role)


class BroadcastMessageViewSet(viewsets.ModelViewSet):
    queryset = BroadcastMessage.objects.all()
    serializer_class = BroadcastMessageSerializer

    def get_permissions(self):
        if self.action in ('list', 'retrieve'):
            return [IsAuthenticated()]
        return [IsSuperUserOnly()]

    def perform_create(self, serializer):
        obj = serializer.save(created_by=self.request.user)
        # Deliver notifications to matching users in bulk
        users_qs = User.objects.filter(is_active=True)
        if obj.audience == 'students':
            users_qs = users_qs.filter(profile__role='student')
        elif obj.audience == 'owners':
            users_qs = users_qs.filter(Q(profile__role='owner') | Q(owner_account__isnull=False))
        UserNotification.objects.bulk_create(
            [UserNotification(user=u, title=obj.title, body=obj.message) for u in users_qs[:2000]],
            batch_size=500,
        )


class UserNotificationViewSet(viewsets.ModelViewSet):
    queryset = UserNotification.objects.all()
    serializer_class = UserNotificationSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return super().get_queryset().filter(user=self.request.user)

    @action(detail=False, methods=['post'], url_path='mark-all-read')
    def mark_all_read(self, request):
        UserNotification.objects.filter(user=request.user, is_read=False).update(is_read=True)
        return Response({'status': 'ok'})


class AuditLogViewSet(viewsets.ModelViewSet):
    queryset = AuditLog.objects.all().select_related('actor')
    serializer_class = AuditLogSerializer
    permission_classes = [IsSuperUserOnly]

    @action(detail=False, methods=['post'], url_path='clear-all')
    def clear_all(self, request):
        AuditLog.objects.all().delete()
        return Response({'status': 'cleared'})
