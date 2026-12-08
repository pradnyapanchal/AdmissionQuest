from django.contrib.auth.models import User
from django.db import transaction
from django.db.models import Q
from django.utils import timezone
from datetime import datetime, timedelta
from zoneinfo import ZoneInfo
import uuid
from rest_framework import status, views, viewsets
from rest_framework.decorators import action
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework_simplejwt.tokens import RefreshToken
from rest_framework_simplejwt.views import TokenObtainPairView

from .models import (
    UserProfile, InstitutionOwner, InstitutionRegistration,
    SupportTicket, BroadcastMessage, UserNotification, AuditLog,
    EmailOTP, UserSession, OwnerChangeRequest,
)
from .email_service import send_brevo_email
from .security_team_views import verify_captcha_challenge
from .permissions import HasSectionPermission, IsOwnerOrAdmin, IsSuperUserOnly, user_has_section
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
        candidate_user = None
        if '@' in ident:
            candidate_user = User.objects.filter(Q(username=ident) | Q(email__iexact=ident)).first()
            if candidate_user:
                data['username'] = candidate_user.username
        elif ident:
            candidate_user = User.objects.filter(username=ident).first()
            if not data.get('username'):
                data['username'] = ident
        # Check unapproved Institution Owner BEFORE SimpleJWT active-user check so they see a clear approval message
        if candidate_user and not candidate_user.is_superuser and not candidate_user.is_staff:
            owner = getattr(candidate_user, 'owner_account', None)
            if owner:
                is_owner_approved = (owner.status == 'approved' and bool(owner.is_verified)) or owner.registrations.filter(status='approved').exists()
                if not is_owner_approved and candidate_user.check_password(data.get('password') or ''):
                    return Response(
                        {'error': 'You are not approved yet. Please wait for Super Admin approval — you will receive an email once approved.'},
                        status=status.HTTP_403_FORBIDDEN,
                    )
        serializer = self.get_serializer(data=data)
        serializer.is_valid(raise_exception=True)
        user = serializer.user
        # Block unapproved Institution Owners from logging in until Super Admin approves
        owner = getattr(user, 'owner_account', None)
        if owner and not user.is_superuser and not user.is_staff:
            is_owner_approved = (owner.status == 'approved' and bool(owner.is_verified)) or owner.registrations.filter(status='approved').exists()
            if not is_owner_approved:
                return Response(
                    {'error': 'You are not approved yet. Please wait for Super Admin approval — you will receive an email once approved.'},
                    status=status.HTTP_403_FORBIDDEN,
                )
        try:
            ua = (request.META.get('HTTP_USER_AGENT') or '')[:400]
            ip = (request.META.get('HTTP_X_FORWARDED_FOR') or request.META.get('REMOTE_ADDR') or '').split(',')[0].strip()
            sess = UserSession.objects.create(
                user=user,
                session_key=uuid.uuid4().hex,
                user_agent=ua,
                ip_address=ip,
                is_active=True,
            )
            AuditLog.objects.create(
                actor=user,
                action='Admin Login' if (user.is_superuser or user.is_staff) else 'Portal Login',
                target_type='SuperAdminLogin' if (user.is_superuser or user.is_staff) else 'PortalLogin',
                target_id=user.email or user.username,
                details={'ip': ip, 'ua': ua[:120], 'session_id': sess.id},
            )
            prof = getattr(user, 'profile', None)
            if prof and prof.login_alert_email and user.email:
                send_brevo_email(
                    user.email,
                    'AdmissionQuest Sign-In Alert',
                    f'<p>A new sign-in was detected on your AdmissionQuest account from IP <b>{ip or "unknown"}</b>.</p>',
                )
        except Exception:
            pass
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
            from colleges.models import College, BoardingSchool
            org_name = (request.data.get('organization_name') or full_name or email.split('@')[0]).strip()
            owner = InstitutionOwner.objects.create(
                user=user,
                organization_name=org_name,
                phone=phone,
                designation=(request.data.get('designation') or 'Admissions Director').strip(),
                status='pending',
                is_verified=False,
            )
            inst_name = (request.data.get('institution_name') or '').strip()
            claimed_slug = (request.data.get('claimed_slug') or '').strip()
            if inst_name or claimed_slug:
                kind = 'boarding_school' if target_category == 'boarding_school' else 'college'
                linked_col = College.objects.filter(slug=claimed_slug).first() if (claimed_slug and kind == 'college') else None
                linked_sch = BoardingSchool.objects.filter(slug=claimed_slug).first() if (claimed_slug and kind == 'boarding_school') else None
                InstitutionRegistration.objects.create(
                    owner=owner,
                    kind=kind,
                    section=target_category,
                    institution_name=inst_name or (linked_col.name if linked_col else (linked_sch.name if linked_sch else org_name)),
                    college=linked_col,
                    boarding_school=linked_sch,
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
                title='Registration Pending Super Admin Approval',
                body='Your institution registration has been received. You will receive an email once verified and approved.',
                link='/owner/login',
            )
            for admin_u in User.objects.filter(Q(is_superuser=True) | Q(is_staff=True), is_active=True):
                UserNotification.objects.create(
                    user=admin_u,
                    title=f'New Institution Approval: {inst_name or org_name}',
                    body=f'{full_name or email} registered {inst_name or org_name} ({city}, {state}). Review in Approval Inbox.',
                    link='/super-admin?tab=approvals',
                )
            send_brevo_email(
                to_email=email,
                subject='AdmissionQuest Partner Registration Received (Pending Approval)',
                html_content=(
                    f'<p>Hi {full_name or email},</p>'
                    f'<p>Thank you for registering <strong>{inst_name or org_name}</strong> on AdmissionQuest.</p>'
                    f'<p>Our Super Admin team is verifying your details. Once approved, you will receive a confirmation email and can log in to your Owner Portal.</p>'
                ),
                to_name=full_name,
            )
            return Response({
                'pending_approval': True,
                'message': 'Registration submitted! Your institution owner account is pending Super Admin approval. You will receive an email once approved.',
            }, status=status.HTTP_201_CREATED)
        UserNotification.objects.create(
            user=user,
            title='Welcome to AdmissionQuest',
            body='Your account is active. Explore Engineering, Management Colleges & Boarding Schools.',
            link='/account',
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
    permission_classes = [HasSectionPermission('users')]


class InstitutionOwnerViewSet(viewsets.ModelViewSet):
    queryset = InstitutionOwner.objects.all().select_related('user').order_by('-created_at')
    serializer_class = InstitutionOwnerSerializer
    permission_classes = [HasSectionPermission('owners')]

    @action(detail=True, methods=['post'], url_path='approve')
    def approve(self, request, pk=None):
        owner = self.get_object()
        owner.status = 'approved'
        owner.is_verified = True
        owner.save(update_fields=['status', 'is_verified', 'updated_at'])
        if owner.user and not owner.user.is_active:
            owner.user.is_active = True
            owner.user.save(update_fields=['is_active'])
        if owner.user:
            UserNotification.objects.create(
                user=owner.user,
                title=f'Partner Account Approved: {owner.organization_name}',
                body='Your institution owner account is approved! You can now sign in to your Owner Panel.',
                link='/owner/dashboard',
            )
        target_email = (owner.user.email if owner.user else '').strip()
        if target_email:
            send_brevo_email(
                to_email=target_email,
                subject=f'Congratulations! AdmissionQuest Partner Approved: {owner.organization_name}',
                html_content=(
                    f'<h2>Congratulations!</h2>'
                    f'<p>Your partner account for <strong>{owner.organization_name}</strong> has been approved by Super Admin.</p>'
                    f'<p>You can now sign in to your Owner Panel to manage your profile, media, and student leads.</p>'
                ),
            )
        return Response({'status': 'approved', 'email_notified': bool(target_email)})


class InstitutionRegistrationViewSet(viewsets.ModelViewSet):
    queryset = InstitutionRegistration.objects.all().select_related('owner', 'owner__user', 'college', 'boarding_school')
    serializer_class = InstitutionRegistrationSerializer

    def get_permissions(self):
        if self.action in ('list', 'create', 'retrieve', 'destroy'):
            return [IsOwnerOrAdmin()]
        return [HasSectionPermission('approvals')()]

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
        reg = serializer.save(owner=owner, status='pending')
        for admin_u in User.objects.filter(Q(is_superuser=True) | Q(is_staff=True), is_active=True):
            UserNotification.objects.create(
                user=admin_u,
                title=f'New Institution Submission: {reg.institution_name}',
                body=f'{owner.organization_name} submitted {reg.institution_name} ({reg.city}, {reg.state}) for approval.',
                link='/super-admin?tab=approvals',
            )

    @action(detail=True, methods=['post'], url_path='approve')
    def approve(self, request, pk=None):
        reg = self.get_object()
        reg.status = 'approved'
        reg.reviewed_by = request.user
        reg.save(update_fields=['status', 'reviewed_by', 'updated_at'])
        target_email = (getattr(reg, 'contact_email', '') or '').strip()
        if reg.owner:
            reg.owner.is_verified = True
            reg.owner.status = 'approved'
            reg.owner.save(update_fields=['is_verified', 'status', 'updated_at'])
            owner_user = getattr(reg.owner, 'user', None)
            if owner_user:
                if not owner_user.is_active:
                    owner_user.is_active = True
                    owner_user.save(update_fields=['is_active'])
                if not target_email:
                    target_email = (owner_user.email or '').strip()
                else:
                    target_email = (owner_user.email or target_email).strip()
                try:
                    UserNotification.objects.create(
                        user=owner_user,
                        title=f'Institution Approved: {reg.institution_name}',
                        body='Your institution ownership is verified. You can now sign in, add branches/schools, and subscribe to unlock student leads.',
                        link='/owner/dashboard',
                    )
                except Exception:
                    pass
        email_res = {}
        if target_email:
            try:
                from django.utils import timezone as dj_tz
                from .email_templates_service import send_templated_email
                owner_name = (
                    (getattr(reg.owner, 'organization_name', '') if reg.owner else '')
                    or getattr(getattr(reg.owner, 'user', None), 'first_name', '')
                    or 'Partner'
                )
                email_res = send_templated_email(
                    key='college_verified',
                    to_email=target_email,
                    context={
                        'owner_name': owner_name,
                        'college_name': reg.institution_name,
                        'verified_on': dj_tz.localdate().strftime('%d %b %Y'),
                        'profile_url': 'https://admissionquest.vercel.app/owner/dashboard',
                    },
                    sent_by=request.user,
                )
            except Exception as exc:
                email_res = {'ok': False, 'error': str(exc)}
        try:
            AuditLog.objects.create(
                actor=request.user, action='approve_institution_registration',
                target_type='InstitutionRegistration', target_id=str(reg.id),
                details={'institution': reg.institution_name, 'email': target_email, 'email_res': str(email_res)[:300]},
            )
        except Exception:
            pass
        return Response({'status': 'approved', 'email_notified': bool(target_email and (email_res.get('sent') or email_res.get('ok'))), 'email_result': email_res})

    @action(detail=True, methods=['post'], url_path='reject')
    def reject(self, request, pk=None):
        reg = self.get_object()
        reason = (request.data.get('reason') or request.data.get('rejection_reason') or '').strip()
        reg.status = 'rejected'
        reg.rejection_reason = reason or 'Rejected by Super Admin'
        reg.reviewed_by = request.user
        reg.save(update_fields=['status', 'rejection_reason', 'reviewed_by', 'updated_at'])
        if reg.owner and reg.owner.user:
            UserNotification.objects.create(
                user=reg.owner.user,
                title=f'Institution Submission Rejected: {reg.institution_name}',
                body=f'Reason: {reg.rejection_reason}',
                link='/owner/approvals',
            )
        target_email = (getattr(reg.owner.user, 'email', '') or getattr(reg, 'contact_email', '') or '').strip()
        email_res = {}
        if target_email:
            try:
                from .email_templates_service import send_templated_email
                owner_name = (
                    (getattr(reg.owner, 'organization_name', '') if reg.owner else '')
                    or getattr(getattr(reg.owner, 'user', None), 'first_name', '')
                    or 'Partner'
                )
                email_res = send_templated_email(
                    key='college_needs_changes',
                    to_email=target_email,
                    context={
                        'owner_name': owner_name,
                        'college_name': reg.institution_name,
                        'reason': reg.rejection_reason,
                        'profile_url': 'https://admissionquest.vercel.app/owner/approvals',
                    },
                    sent_by=request.user,
                )
            except Exception as exc:
                email_res = {'ok': False, 'error': str(exc)}
        return Response({'status': 'rejected', 'rejection_reason': reg.rejection_reason, 'email_result': email_res})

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
        ticket = serializer.save(user=u, role=role)
        for admin_u in User.objects.filter(Q(is_superuser=True) | Q(is_staff=True), is_active=True):
            UserNotification.objects.create(
                user=admin_u,
                title=f'New Enquiry Ticket: {ticket.subject}',
                body=f'{u.get_full_name() or u.username} ({role}) submitted: {ticket.message[:140]}',
                link='/super-admin?tab=approvals',
            )

    @action(detail=True, methods=['post'], url_path='approve', permission_classes=[IsSuperUserOnly])
    def approve(self, request, pk=None):
        t = self.get_object()
        reply = (request.data.get('admin_reply') or request.data.get('reply') or 'Approved & resolved by Super Admin.').strip()
        t.status = 'resolved'
        t.admin_reply = reply
        t.save(update_fields=['status', 'admin_reply', 'updated_at'])
        UserNotification.objects.create(
            user=t.user,
            title=f'Enquiry Ticket Approved: {t.subject}',
            body=reply,
            link='/owner/support' if t.role == 'owner' else '/account/support',
        )
        if t.user.email:
            send_brevo_email(
                t.user.email,
                f'AdmissionQuest Enquiry Approved: {t.subject}',
                f'<p>Your enquiry ticket <strong>{t.subject}</strong> has been approved/resolved:</p><p>{reply}</p>',
            )
        return Response({'status': t.status, 'admin_reply': t.admin_reply})

    @action(detail=True, methods=['post'], url_path='reject', permission_classes=[IsSuperUserOnly])
    def reject(self, request, pk=None):
        t = self.get_object()
        reason = (request.data.get('reason') or request.data.get('admin_reply') or 'Rejected by Super Admin.').strip()
        t.status = 'resolved'
        t.admin_reply = f'Rejected: {reason}'
        t.save(update_fields=['status', 'admin_reply', 'updated_at'])
        UserNotification.objects.create(
            user=t.user,
            title=f'Enquiry Ticket Rejected: {t.subject}',
            body=f'Reason: {reason}',
            link='/owner/support' if t.role == 'owner' else '/account/support',
        )
        if t.user.email:
            send_brevo_email(
                t.user.email,
                f'AdmissionQuest Enquiry Rejected: {t.subject}',
                f'<p>Your enquiry ticket <strong>{t.subject}</strong> was rejected.</p><p><strong>Reason:</strong> {reason}</p>',
            )
        return Response({'status': t.status, 'admin_reply': t.admin_reply})

    @action(detail=True, methods=['post'], url_path='undo')
    def undo(self, request, pk=None):
        t = self.get_object()
        u = request.user
        if not (u.is_superuser or u.is_staff or t.user_id == u.id):
            return Response({'error': 'Permission denied.'}, status=status.HTTP_403_FORBIDDEN)
        t.status = 'open'
        t.admin_reply = ''
        t.save(update_fields=['status', 'admin_reply', 'updated_at'])
        if u.is_superuser or u.is_staff:
            UserNotification.objects.create(
                user=t.user,
                title=f'Enquiry Ticket Reopened (Undo): {t.subject}',
                body='Super Admin reopened this ticket to Open.',
                link='/owner/support' if t.role == 'owner' else '/account/support',
            )
        else:
            for admin_u in User.objects.filter(Q(is_superuser=True) | Q(is_staff=True), is_active=True):
                UserNotification.objects.create(
                    user=admin_u,
                    title=f'Enquiry Ticket Reopened (Undo): {t.subject}',
                    body=f'{u.username} undid/reopened the enquiry ticket.',
                    link='/super-admin?tab=approvals',
                )
        return Response({'status': 'open'})


class BroadcastMessageViewSet(viewsets.ModelViewSet):
    queryset = BroadcastMessage.objects.all()
    serializer_class = BroadcastMessageSerializer

    def get_permissions(self):
        if self.action in ('list', 'retrieve'):
            return [IsAuthenticated()]
        return [HasSectionPermission('broadcasts')]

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
        u = self.request.user
        if u.is_superuser or u.is_staff:
            try:
                from colleges.models import CounsellingLead
                existing_titles = set(
                    UserNotification.objects.filter(user=u).values_list('title', flat=True)
                )
                for reg in InstitutionRegistration.objects.filter(status='pending').order_by('-created_at')[:20]:
                    t = f'New Institution Approval: {reg.institution_name}'
                    t_alt = f'New Institution Submission: {reg.institution_name}'
                    if t not in existing_titles and t_alt not in existing_titles:
                        UserNotification.objects.create(
                            user=u,
                            title=t,
                            body=f'{reg.institution_name} ({reg.city}, {reg.state}) is waiting for Super Admin approval.',
                            link='/super-admin?tab=approvals',
                        )
                        existing_titles.add(t)
                for cr in OwnerChangeRequest.objects.filter(status='pending').select_related('owner').order_by('-created_at')[:20]:
                    t = f'Owner Change Approval: {cr.title}'
                    if t not in existing_titles:
                        UserNotification.objects.create(
                            user=u,
                            title=t,
                            body=f'{cr.owner.organization_name if cr.owner else "Owner"} submitted a {cr.target_type} change for approval.',
                            link='/super-admin?tab=approvals',
                        )
                        existing_titles.add(t)
            except Exception:
                pass
        return super().get_queryset().filter(user=u)

    @action(detail=False, methods=['post'], url_path='mark-all-read')
    def mark_all_read(self, request):
        UserNotification.objects.filter(user=request.user, is_read=False).update(is_read=True)
        return Response({'status': 'ok'})


class AuditLogViewSet(viewsets.ModelViewSet):
    queryset = AuditLog.objects.all().select_related('actor')
    serializer_class = AuditLogSerializer

    def get_permissions(self):
        if self.action in ('list', 'retrieve'):
            return [IsOwnerOrAdmin()]
        return [HasSectionPermission('security')]

    def get_queryset(self):
        qs = super().get_queryset()
        u = self.request.user
        if u.is_superuser or u.is_staff:
            return qs
        owner = getattr(u, 'owner_account', None)
        if not owner:
            tm = TeamMember.objects.select_related('owner').filter(user=u, scope='owner', is_active=True).first()
            owner = tm.owner if tm else None
        if not owner:
            return qs.filter(actor=u)
        cr_ids = [str(i) for i in OwnerChangeRequest.objects.filter(owner=owner).values_list('id', flat=True)]
        reg_ids = [str(i) for i in InstitutionRegistration.objects.filter(owner=owner).values_list('id', flat=True)]
        return qs.filter(
            Q(actor=u)
            | Q(actor=owner.user)
            | (Q(target_id__in=cr_ids) & Q(action__icontains='owner_change'))
            | (Q(target_id__in=reg_ids) & Q(action__icontains='registration'))
        )

    @action(detail=False, methods=['post'], url_path='clear-all')
    def clear_all(self, request):
        AuditLog.objects.all().delete()
        return Response({'status': 'cleared'})


class CommandCenterStatsView(views.APIView):
    """Date-wise IST Command Center telemetry, 7-day trajectory, breakdowns & audit logs."""
    permission_classes = [IsSuperUserOnly]

    def get(self, request):
        from colleges.models import CounsellingLead
        ist = ZoneInfo('Asia/Kolkata')
        date_str = (request.query_params.get('date') or '').strip()
        if date_str:
            try:
                target_date = datetime.strptime(date_str, '%Y-%m-%d').date()
            except ValueError:
                target_date = timezone.now().astimezone(ist).date()
        else:
            target_date = timezone.now().astimezone(ist).date()

        start_ist = datetime.combine(target_date, datetime.min.time(), tzinfo=ist)
        end_ist = start_ist + timedelta(days=1)

        new_users_qs = User.objects.filter(date_joined__gte=start_ist, date_joined__lt=end_ist)
        students_day = new_users_qs.filter(profile__role='student').count()
        owners_day = new_users_qs.filter(Q(profile__role='owner') | Q(owner_account__isnull=False)).count()
        regs_day = InstitutionRegistration.objects.filter(created_at__gte=start_ist, created_at__lt=end_ist).count()
        approvals_day = (
            InstitutionRegistration.objects.filter(status='approved', updated_at__gte=start_ist, updated_at__lt=end_ist).count()
            + OwnerChangeRequest.objects.filter(status='approved', updated_at__gte=start_ist, updated_at__lt=end_ist).count()
        )
        rejections_day = (
            InstitutionRegistration.objects.filter(status='rejected', updated_at__gte=start_ist, updated_at__lt=end_ist).count()
            + OwnerChangeRequest.objects.filter(status='rejected', updated_at__gte=start_ist, updated_at__lt=end_ist).count()
        )
        enquiries_day = CounsellingLead.objects.filter(created_at__gte=start_ist, created_at__lt=end_ist).count()
        audit_qs = AuditLog.objects.filter(created_at__gte=start_ist, created_at__lt=end_ist).select_related('actor')

        trajectory = []
        for offset in range(6, -1, -1):
            d = target_date - timedelta(days=offset)
            s = datetime.combine(d, datetime.min.time(), tzinfo=ist)
            e = s + timedelta(days=1)
            trajectory.append({
                'date': d.strftime('%Y-%m-%d'),
                'label': d.strftime('%d %b'),
                'users': User.objects.filter(date_joined__gte=s, date_joined__lt=e).count(),
                'registrations': InstitutionRegistration.objects.filter(created_at__gte=s, created_at__lt=e).count(),
                'enquiries': CounsellingLead.objects.filter(created_at__gte=s, created_at__lt=e).count(),
            })

        total_users = User.objects.count() or 1
        students_total = User.objects.filter(profile__role='student').count()
        owners_total = User.objects.filter(Q(profile__role='owner') | Q(owner_account__isnull=False)).count()
        admins_total = User.objects.filter(Q(is_superuser=True) | Q(is_staff=True)).count()

        pending_total = (
            InstitutionRegistration.objects.filter(status='pending').count()
            + OwnerChangeRequest.objects.filter(status='pending').count()
        )

        return Response({
            'date': target_date.strftime('%Y-%m-%d'),
            'date_label': target_date.strftime('%A, %d %B %Y'),
            'is_today': target_date == timezone.now().astimezone(ist).date(),
            'kpis': {
                'new_users': new_users_qs.count(),
                'students': students_day,
                'owners': owners_day,
                'registrations': regs_day,
                'approvals': approvals_day,
                'rejections': rejections_day,
                'enquiries': enquiries_day,
                'audit_events': audit_qs.count(),
            },
            'trajectory': trajectory,
            'user_breakdown': {
                'students': students_total,
                'owners': owners_total,
                'admins': admins_total,
                'total': total_users,
            },
            'approval_decisions': {
                'approved': approvals_day,
                'pending': pending_total,
                'rejected': rejections_day,
            },
            'audit_logs': AuditLogSerializer(audit_qs[:50], many=True).data,
        })


class SecurityAccountView(views.APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        prof, _ = UserProfile.objects.get_or_create(user=request.user)
        sessions = UserSession.objects.filter(user=request.user, is_active=True)[:15]
        return Response({
            'email': request.user.email,
            'username': request.user.username,
            'require_captcha_login': prof.require_captcha_login,
            'require_email_otp_login': prof.require_email_otp_login,
            'login_alert_email': prof.login_alert_email,
            'sessions': [
                {
                    'id': s.id,
                    'user_agent': s.user_agent,
                    'ip_address': s.ip_address,
                    'created_at': s.created_at,
                    'last_active': s.last_active,
                }
                for s in sessions
            ],
        })

    def patch(self, request):
        prof, _ = UserProfile.objects.get_or_create(user=request.user)
        for field in ('require_captcha_login', 'require_email_otp_login', 'login_alert_email'):
            if field in request.data:
                setattr(prof, field, bool(request.data[field]))
        prof.save()
        AuditLog.objects.create(
            actor=request.user,
            action='security_settings_updated',
            target_type='Security',
            target_id=str(request.user.id),
            details={
                'require_captcha_login': prof.require_captcha_login,
                'require_email_otp_login': prof.require_email_otp_login,
                'login_alert_email': prof.login_alert_email,
            },
        )
        return Response({
            'require_captcha_login': prof.require_captcha_login,
            'require_email_otp_login': prof.require_email_otp_login,
            'login_alert_email': prof.login_alert_email,
        })


class ChangePasswordView(views.APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        current_pw = request.data.get('current_password') or ''
        new_pw = request.data.get('new_password') or ''
        captcha_token = request.data.get('captcha_token') or ''
        captcha_code = request.data.get('captcha_code') or ''
        if captcha_token and not verify_captcha_challenge(captcha_token, captcha_code):
            return Response({'error': 'Invalid or expired security image code.'}, status=status.HTTP_400_BAD_REQUEST)
        if not request.user.check_password(current_pw):
            return Response({'error': 'Current password is incorrect.'}, status=status.HTTP_400_BAD_REQUEST)
        if len(new_pw) < 8:
            return Response({'error': 'New password must be at least 8 characters.'}, status=status.HTTP_400_BAD_REQUEST)
        request.user.set_password(new_pw)
        request.user.save()
        UserSession.objects.filter(user=request.user).update(is_active=False)
        AuditLog.objects.create(actor=request.user, action='password_changed', target_type='Security', target_id=str(request.user.id))
        return Response({'message': 'Password updated successfully.'})


class ChangeEmailView(views.APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        new_email = (request.data.get('new_email') or '').strip().lower()
        current_pw = request.data.get('password') or ''
        if not new_email or '@' not in new_email:
            return Response({'error': 'Valid new email is required.'}, status=status.HTTP_400_BAD_REQUEST)
        if current_pw and not request.user.check_password(current_pw):
            return Response({'error': 'Password is incorrect.'}, status=status.HTTP_400_BAD_REQUEST)
        request.user.email = new_email
        request.user.save(update_fields=['email'])
        AuditLog.objects.create(actor=request.user, action='email_changed', target_type='Security', target_id=new_email)
        return Response({'email': new_email, 'message': 'Email updated.'})


class SignOutEverywhereView(views.APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        UserSession.objects.filter(user=request.user).update(is_active=False)
        AuditLog.objects.create(actor=request.user, action='sign_out_everywhere', target_type='Security', target_id=str(request.user.id))
        return Response({'message': 'All active sessions signed out.'})


class ImpersonateUserView(views.APIView):
    """
    Silent Super Admin impersonation: issues a scoped JWT for an Owner or Student
    WITHOUT creating a UserSession, WITHOUT updating last_login, and WITHOUT sending Brevo alerts.
    """
    permission_classes = [IsSuperUserOnly]

    def post(self, request):
        from .models import TeamMember
        # Restricted staff members cannot impersonate; only superusers or unrestricted full admins
        if not request.user.is_superuser:
            tm = TeamMember.objects.filter(user=request.user, scope='admin').first()
            if tm:
                return Response({'error': 'Only full Super Admins can impersonate users.'}, status=status.HTTP_403_FORBIDDEN)

        user_id = request.data.get('user_id')
        owner_id = request.data.get('owner_id')
        target_user = None
        if owner_id:
            owner = InstitutionOwner.objects.select_related('user').filter(id=owner_id).first()
            if owner:
                target_user = owner.user
        elif user_id:
            target_user = User.objects.filter(id=user_id).first()

        if not target_user:
            return Response({'error': 'Target user or owner not found.'}, status=status.HTTP_404_NOT_FOUND)
        if target_user.is_superuser:
            return Response({'error': 'Cannot impersonate a superuser.'}, status=status.HTTP_400_BAD_REQUEST)

        refresh = RefreshToken.for_user(target_user)
        refresh['impersonated_by'] = request.user.id
        access = refresh.access_token
        access['impersonated_by'] = request.user.id
        AuditLog.objects.create(
            actor=request.user,
            action='silent_impersonate',
            target_type='User',
            target_id=str(target_user.id),
            details={'target_email': target_user.email},
        )
        return Response({
            'refresh': str(refresh),
            'access': str(access),
            'user': _serialize_user_bundle(target_user),
            'impersonated': True,
        })
