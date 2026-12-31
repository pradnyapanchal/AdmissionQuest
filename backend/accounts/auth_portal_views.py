from django.contrib.auth.models import User
from django.db import transaction
from django.db.models import Q
from django.utils import timezone
from datetime import datetime, timedelta
from zoneinfo import ZoneInfo
import random
import re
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
    EmailOTP, EmailSendLog, UserSession, OwnerChangeRequest, TeamMember, LoginAttempt,
)
from .email_service import send_email
from .email_templates_service import send_templated_email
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


def _client_ip(request):
    return (request.META.get('HTTP_X_FORWARDED_FOR') or request.META.get('REMOTE_ADDR') or '').split(',')[0].strip()


def _is_locked(email_or_ident: str, ip: str):
    """Per-account & per-IP brute-force lockout: >=5 failed attempts in 15 min locks for 15 min."""
    try:
        cutoff = timezone.now() - timedelta(minutes=15)
        q = Q()
        if email_or_ident:
            q |= Q(email__iexact=email_or_ident)
        if ip:
            q |= Q(ip_address=ip)
        if not q:
            return False, 0
        recent_fails = LoginAttempt.objects.filter(q, succeeded=False, created_at__gte=cutoff).order_by('-created_at')
        if recent_fails.count() >= 5:
            latest = recent_fails.first()
            secs_left = max(60, int((latest.created_at + timedelta(minutes=15) - timezone.now()).total_seconds()))
            return True, (secs_left + 59) // 60
    except Exception:
        return False, 0
    return False, 0


def strong_password_problem(password: str, email: str = '') -> str | None:
    """Enforce >=12 chars, upper/lower/digit/symbol, >=6 unique chars, and block email prefix."""
    if len(password) < 12:
        return 'Password must be at least 12 characters long.'
    if not re.search(r'[A-Z]', password):
        return 'Password must include at least one uppercase letter.'
    if not re.search(r'[a-z]', password):
        return 'Password must include at least one lowercase letter.'
    if not re.search(r'\d', password):
        return 'Password must include at least one digit.'
    if not re.search(r'[^A-Za-z0-9]', password):
        return 'Password must include at least one special symbol.'
    if len(set(password)) < 6:
        return 'Password must contain at least 6 unique characters.'
    local_part = (email or '').split('@')[0].strip().lower()
    if local_part and len(local_part) >= 3 and local_part in password.lower():
        return 'Password must not contain your email username.'
    return None


def _no_store(data, status_code=status.HTTP_200_OK):
    res = Response(data, status=status_code)
    res['Cache-Control'] = 'no-store'
    return res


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
        ip = _client_ip(request)
        locked, mins_left = _is_locked(ident, ip)
        if locked:
            return Response(
                {'error': f'Too many failed sign-in attempts. Locked for ~{mins_left} minute(s).'},
                status=status.HTTP_429_TOO_MANY_REQUESTS,
            )
        raw_pw = data.get('password') or ''
        portal_hint = (data.get('portal') or '').strip().lower()
        candidate_user = None
        password_verified = False
        if ident:
            candidates = list(
                User.objects.filter(Q(username__iexact=ident) | Q(email__iexact=ident))
                .select_related('profile', 'owner_account')
                .order_by('-is_active', 'id')
            )
            if portal_hint == 'admin':
                candidates.sort(key=lambda u: (not (u.is_superuser or u.is_staff), not u.is_active, u.id))
            elif portal_hint == 'owner':
                candidates.sort(key=lambda u: (not bool(getattr(u, 'owner_account', None)), not u.is_active, u.id))
            # Verify password at most ONCE per candidate (avoids triple PBKDF2 hashing on first login)
            for u in candidates:
                if raw_pw and u.check_password(raw_pw):
                    candidate_user = u
                    password_verified = True
                    break
            if candidate_user is None and candidates:
                candidate_user = candidates[0]
            if candidate_user:
                data['username'] = candidate_user.username
            elif not data.get('username'):
                data['username'] = ident
        # Block rejected or suspended Institution Owners BEFORE SimpleJWT active-user check; pending owners can sign in to fill profile
        if candidate_user and not candidate_user.is_superuser and not candidate_user.is_staff:
            owner = getattr(candidate_user, 'owner_account', None)
            if owner and owner.status in ('rejected', 'suspended') and password_verified:
                reason_txt = f' Reason: {owner.rejection_reason}' if getattr(owner, 'rejection_reason', '') else ''
                return Response(
                    {'error': f'Your institution owner account was {owner.status}.{reason_txt} Please contact support.'},
                    status=status.HTTP_403_FORBIDDEN,
                )
        serializer = self.get_serializer(data=data)
        try:
            serializer.is_valid(raise_exception=True)
        except Exception:
            try:
                LoginAttempt.objects.create(email=ident[:200], ip_address=ip[:64], succeeded=False, reason='invalid_credentials')
            except Exception:
                pass
            raise
        user = serializer.user
        # Optional Email 2FA 6-digit code for Super Admin / Staff
        prof = None
        try:
            prof, _ = UserProfile.objects.get_or_create(user=user)
        except Exception:
            prof = None
        if (user.is_superuser or user.is_staff) and prof and prof.require_email_otp_login:
            otp_code = (data.get('otp_code') or '').strip()
            if not otp_code:
                code = f"{random.randint(100000, 999999)}"
                EmailOTP.objects.create(
                    email=(user.email or user.username).lower(),
                    code=code,
                    purpose='login_2fa',
                    expires_at=timezone.now() + timedelta(minutes=10),
                )
                try:
                    from .email_templates_service import send_templated_email
                    from .email_service import send_email
                    res = send_templated_email(key='otp', to_email=user.email, context={'otp': code})
                    if res.get('mode') == 'missing_template':
                        res = send_email(
                            to_email=user.email,
                            subject=f'{code} is your AdmissionQuest Admin 2FA code',
                            html_content=f'<p>Your 6-digit Super Admin 2FA verification code is <strong>{code}</strong>. It expires in 10 minutes.</p>',
                        )
                    if not res.get('sent'):
                        return _no_store(
                            {'error': res.get('error') or 'Could not deliver 2FA verification email. Check server email settings.'},
                            status.HTTP_503_SERVICE_UNAVAILABLE,
                        )
                except Exception as exc:
                    return _no_store(
                        {'error': f'Could not deliver 2FA verification email: {exc}'},
                        status.HTTP_503_SERVICE_UNAVAILABLE,
                    )
                return _no_store({
                    'requires_2fa': True,
                    'email': user.email,
                    'message': f'6-digit verification code sent to {user.email}. Check your email inbox.',
                })
            otp_row = EmailOTP.objects.filter(
                email=(user.email or user.username).lower(),
                code=otp_code,
                purpose='login_2fa',
                is_used=False,
                expires_at__gt=timezone.now(),
            ).first()
            if not otp_row:
                LoginAttempt.objects.create(email=ident[:200], ip_address=ip[:64], succeeded=False, reason='invalid_2fa')
                return Response({'error': 'Invalid or expired 2FA code.'}, status=status.HTTP_400_BAD_REQUEST)
            otp_row.is_used = True
            otp_row.save(update_fields=['is_used'])
        # Enforce admin portal restriction when signing into Super Admin login
        if portal_hint == 'admin' and not (user.is_superuser or user.is_staff):
            return Response(
                {'error': 'Access restricted to Super Admin / authorized staff accounts only.'},
                status=status.HTTP_403_FORBIDDEN,
            )
        # Block rejected or suspended Institution Owners from logging in; pending owners may sign in to fill profile (leads stay locked with 403 until verified)
        owner = getattr(user, 'owner_account', None)
        if owner and not user.is_superuser and not user.is_staff:
            if owner.status in ('rejected', 'suspended'):
                reason_txt = f' Reason: {owner.rejection_reason}' if getattr(owner, 'rejection_reason', '') else ''
                return Response(
                    {'error': f'Your institution owner account was {owner.status}.{reason_txt} Please contact support.'},
                    status=status.HTTP_403_FORBIDDEN,
                )
        try:
            LoginAttempt.objects.create(email=(user.email or ident)[:200], ip_address=ip[:64], succeeded=True, reason='login_ok')
        except Exception:
            pass
        payload = dict(serializer.validated_data)
        try:
            ua = (request.META.get('HTTP_USER_AGENT') or '')[:400]
            sess = UserSession.objects.create(
                user=user,
                session_key=uuid.uuid4().hex,
                user_agent=ua,
                ip_address=ip,
                is_active=True,
            )
            payload['session_key'] = sess.session_key
            AuditLog.objects.create(
                actor=user,
                action='Admin Login' if (user.is_superuser or user.is_staff) else 'Portal Login',
                target_type='SuperAdminLogin' if (user.is_superuser or user.is_staff) else 'PortalLogin',
                target_id=user.email or user.username,
                details={'ip': ip, 'ua': ua[:120], 'session_id': sess.id},
            )
            if prof and prof.login_alert_email and user.email:
                send_templated_email(
                    key='login_alert',
                    to_email=user.email,
                    context={'user_email': user.email, 'ip_address': ip or 'unknown'},
                )
            from .field_approvals import notify_super_admins
            actor_label = (user.get_full_name() or user.email or user.username or 'User').strip()
            if user.is_superuser or user.is_staff:
                UserNotification.objects.create(
                    user=user,
                    title='New Super Admin Sign-In',
                    body=f'Signed in from IP {ip or "unknown"}.',
                    link='/super-admin?tab=audit',
                )
            else:
                role_label = 'Institution Owner' if owner else 'Student / Parent'
                notify_super_admins(
                    title=f'{role_label} Signed In: {actor_label}',
                    body=f'{user.email or user.username} signed into the {"Owner Panel" if owner else "Student Portal"} from IP {ip or "unknown"}.',
                    link='/super-admin?tab=owners' if owner else '/super-admin?tab=users',
                    event_key='portal_login',
                    send_email_alert=True,
                    email_subject=f'{role_label} Signed In — {actor_label}',
                    email_reply_to=(user.email or '').strip(),
                )
                UserNotification.objects.create(
                    user=user,
                    title='New Sign-In Detected',
                    body=f'You signed in from IP {ip or "unknown"}.',
                    link='/owner/dashboard' if owner else '/account',
                )
        except Exception:
            pass
        return _no_store(payload, status.HTTP_200_OK)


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
        is_admin_creator = bool(
            request.user and request.user.is_authenticated and (request.user.is_superuser or request.user.is_staff)
        )
        captcha_token = request.data.get('captcha_token') or ''
        captcha_code = request.data.get('captcha_code') or ''
        if captcha_token and not verify_captcha_challenge(captcha_token, captcha_code):
            return Response({'error': 'Invalid or expired image security code.'}, status=status.HTTP_400_BAD_REQUEST)
        otp_code = (request.data.get('otp_code') or '').strip()
        if not is_admin_creator:
            if not otp_code:
                return Response({'error': 'Email OTP verification code is required.'}, status=status.HTTP_400_BAD_REQUEST)
            from django.utils import timezone
            otp = EmailOTP.objects.filter(
                email=email, code=otp_code, purpose='register', is_used=False, expires_at__gt=timezone.now()
            ).first()
            if not otp:
                return Response({'error': 'Invalid or expired email OTP code.'}, status=status.HTTP_400_BAD_REQUEST)
            otp.is_used = True
            otp.save(update_fields=['is_used'])
        elif otp_code:
            from django.utils import timezone
            otp = EmailOTP.objects.filter(
                email=email, code=otp_code, purpose='register', is_used=False, expires_at__gt=timezone.now()
            ).first()
            if not otp:
                return Response({'error': 'Invalid or expired email OTP code.'}, status=status.HTTP_400_BAD_REQUEST)
            otp.is_used = True
            otp.save(update_fields=['is_used'])
        # Release legacy orphaned owner accounts (where InstitutionOwner was deleted before user cascade fix)
        for stale_u in list(
            User.objects.filter(Q(email__iexact=email) | Q(username__iexact=email))
            .filter(is_superuser=False, is_staff=False)
            .select_related('profile')
        ):
            prof = getattr(stale_u, 'profile', None)
            has_owner = InstitutionOwner.objects.filter(user=stale_u).exists()
            if (prof and prof.role == 'owner' and not has_owner) or (not stale_u.is_active and not has_owner):
                EmailOTP.objects.filter(email__iexact=stale_u.email).delete()
                UserSession.objects.filter(user=stale_u).delete()
                TeamMember.objects.filter(user=stale_u).delete()
                stale_u.delete()
        if phone:
            _p_dig = re.sub(r'\D', '', phone)
            if len(_p_dig) >= 7:
                _t10 = _p_dig[-10:]
                for stale_prof in list(UserProfile.objects.filter(role='owner').exclude(phone='').select_related('user')):
                    _sd = re.sub(r'\D', '', str(stale_prof.phone or ''))
                    if len(_sd) >= 7 and _sd[-10:] == _t10:
                        su = stale_prof.user
                        if su and not su.is_superuser and not su.is_staff and not InstitutionOwner.objects.filter(user=su).exists():
                            EmailOTP.objects.filter(email__iexact=su.email).delete()
                            UserSession.objects.filter(user=su).delete()
                            TeamMember.objects.filter(user=su).delete()
                            su.delete()

        if User.objects.filter(Q(email__iexact=email) | Q(username__iexact=email)).exists():
            return Response({'error': 'An account with this email already exists.'}, status=status.HTTP_400_BAD_REQUEST)
        phone_digits = re.sub(r'\D', '', phone)
        if len(phone_digits) >= 7:
            tail10 = phone_digits[-10:]
            for ex_phone in UserProfile.objects.exclude(phone='').values_list('phone', flat=True):
                ex_d = re.sub(r'\D', '', str(ex_phone or ''))
                if len(ex_d) >= 7 and ex_d[-10:] == tail10:
                    return Response(
                        {'error': 'An account with this mobile number already exists. Please sign in or reset your password.'},
                        status=status.HTTP_400_BAD_REQUEST,
                    )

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
            from .field_approvals import create_dedup_notification, notify_super_admins

            org_name = (request.data.get('organization_name') or full_name or email.split('@')[0]).strip()
            designation = (request.data.get('designation') or 'Admissions Director').strip()
            inst_name = (request.data.get('institution_name') or '').strip()
            claimed_slug = (request.data.get('claimed_slug') or '').strip()
            claimed_id_raw = str(request.data.get('claimed_id') or request.data.get('school_id') or '').strip()
            is_claim_flag = str(request.data.get('is_claim') or '').strip().lower() in ('1', 'true', 'yes') or bool(claimed_slug or claimed_id_raw)
            kind = (request.data.get('kind') or ('boarding_school' if target_category == 'boarding_school' else 'college')).strip().lower()
            if kind not in ('college', 'boarding_school'):
                kind = 'boarding_school' if target_category == 'boarding_school' else 'college'

            linked_col = None
            linked_sch = None
            target_inst = None
            if is_claim_flag:
                if kind == 'boarding_school':
                    if claimed_id_raw.isdigit():
                        linked_sch = BoardingSchool.objects.filter(id=int(claimed_id_raw)).first()
                    if not linked_sch and claimed_slug:
                        linked_sch = BoardingSchool.objects.filter(slug=claimed_slug).first()
                    target_inst = linked_sch
                else:
                    if claimed_id_raw.isdigit():
                        linked_col = College.objects.filter(id=int(claimed_id_raw)).first()
                    if not linked_col and claimed_slug:
                        linked_col = College.objects.filter(slug=claimed_slug).first()
                    target_inst = linked_col

                if not target_inst:
                    transaction.set_rollback(True)
                    return Response(
                        {'error': 'The selected school/institution could not be found for claiming.'},
                        status=status.HTTP_400_BAD_REQUEST,
                    )

                # Reject if already claimed by an approved owner
                already_q = InstitutionRegistration.objects.filter(status='approved')
                already_claimed = (
                    already_q.filter(boarding_school=linked_sch).exists()
                    if linked_sch else already_q.filter(college=linked_col).exists()
                )
                if already_claimed:
                    transaction.set_rollback(True)
                    return Response(
                        {'error': 'This school/institution has already been claimed by a verified owner.'},
                        status=status.HTTP_409_CONFLICT,
                    )

                # Reject duplicate pending claim by same email
                dup_q = InstitutionRegistration.objects.filter(status='pending', contact_email__iexact=email)
                has_dup = (
                    dup_q.filter(boarding_school=linked_sch).exists()
                    if linked_sch else dup_q.filter(college=linked_col).exists()
                )
                if has_dup:
                    transaction.set_rollback(True)
                    return Response(
                        {'error': 'A claim request for this school with your email is already pending review.'},
                        status=status.HTTP_409_CONFLICT,
                    )

                # Backend validation: reject tampered locked school fields when claiming an existing institution
                locked_checks = {
                    'institution_name': (target_inst.name or '').strip(),
                    'state': (target_inst.state or '').strip(),
                    'district': (getattr(target_inst, 'district', '') or '').strip(),
                    'city': (target_inst.city or '').strip(),
                    'locality': (target_inst.locality or '').strip(),
                    'address': (target_inst.address or '').strip(),
                    'pincode': (target_inst.pincode or '').strip(),
                }
                tampered = []
                for fkey, expected in locked_checks.items():
                    submitted_v = request.data.get(fkey)
                    if submitted_v is not None and str(submitted_v).strip() and expected:
                        if str(submitted_v).strip().lower() != expected.lower():
                            tampered.append(fkey)
                if tampered:
                    transaction.set_rollback(True)
                    return Response(
                        {'error': f'Existing school information cannot be modified during a claim request (tampered fields: {", ".join(tampered)}).'},
                        status=status.HTTP_400_BAD_REQUEST,
                    )

            owner = InstitutionOwner.objects.create(
                user=user,
                organization_name=org_name,
                phone=phone,
                designation=designation,
                status='pending',
                is_verified=False,
            )
            proof_docs = request.data.get('proof_documents')
            if not isinstance(proof_docs, list):
                proof_docs = []

            reg = None
            if inst_name or target_inst:
                # Always persist authoritative DB fields when claiming an existing school/college
                final_name = (target_inst.name if target_inst else inst_name) or org_name
                final_state = (target_inst.state if target_inst else state) or ''
                final_district = (getattr(target_inst, 'district', '') if target_inst else (request.data.get('district') or '')).strip()
                final_city = (target_inst.city if target_inst else city) or ''
                final_locality = (target_inst.locality if target_inst else (request.data.get('locality') or '')) or ''
                final_address = (target_inst.address if target_inst else (request.data.get('address') or '')) or ''
                final_pincode = (target_inst.pincode if target_inst else (request.data.get('pincode') or '')) or ''

                reg = InstitutionRegistration.objects.create(
                    owner=owner,
                    kind=kind,
                    section=target_category,
                    institution_name=final_name,
                    college=linked_col,
                    boarding_school=linked_sch,
                    city=final_city,
                    district=final_district,
                    state=final_state,
                    locality=final_locality,
                    address=final_address,
                    pincode=final_pincode,
                    website=(target_inst.website if (target_inst and target_inst.website) else (request.data.get('website') or '')).strip(),
                    contact_email=email,
                    contact_phone=phone,
                    designation=designation,
                    proof_documents=proof_docs,
                    is_claim=bool(target_inst),
                    notes=(request.data.get('notes') or '').strip(),
                    status='pending',
                )
            create_dedup_notification(
                user=user,
                title='Claim Request Pending Super Admin Approval' if target_inst else 'Registration Pending Super Admin Approval',
                body=f'Your {"claim request" if target_inst else "institution registration"} for {reg.institution_name if reg else org_name} has been received. You will be notified once reviewed.',
                link='/owner/login',
                dedup_key=f'owner_reg_pending:{reg.id if reg else owner.id}',
            )
            claim_link = f'/super-admin?tab=approvals&sub=registrations&claimId={reg.id}' if reg else '/super-admin?tab=approvals&sub=registrations'
            req_label = 'Claim School Request' if target_inst else 'New Institution Registration'
            notify_super_admins(
                title=f'{req_label} Waiting Approval: {reg.institution_name if reg else (inst_name or org_name)}',
                body=f'{full_name or email} ({designation}) registered an owner panel for {reg.institution_name if reg else (inst_name or org_name)} ({reg.city if reg else city}, {reg.state if reg else state}) and is waiting for your approval.',
                link=claim_link,
                dedup_key=f'claim_reg:{reg.id if reg else owner.id}',
                event_key='new_owner_registration',
                send_email_alert=True,
                email_subject=f'Action Required: New Owner Panel Waiting for Approval — {reg.institution_name if reg else (inst_name or org_name)}',
                meta={
                    'type': 'claim_school' if target_inst else 'institution_registration',
                    'registration_id': reg.id if reg else None,
                    'school_name': reg.institution_name if reg else (inst_name or org_name),
                    'owner_name': full_name or org_name or email,
                    'owner_email': email,
                    'status': 'pending',
                    'submitted_at': reg.created_at.isoformat() if reg else timezone.now().isoformat(),
                },
            )
            send_templated_email(
                key='owner_registration_received',
                to_email=email,
                to_name=full_name,
                context={
                    'owner_name': full_name or email,
                    'college_name': reg.institution_name if reg else (inst_name or org_name or 'Your Institution'),
                    'profile_url': 'https://www.admissionquest.com/owner/login',
                },
            )
            return Response({
                'pending_approval': True,
                'registration_id': reg.id if reg else None,
                'is_claim': bool(target_inst),
                'message': 'Claim request submitted! Your request is pending Super Admin verification. You will receive a notification once reviewed.' if target_inst else 'Registration submitted! Your institution owner account is pending Super Admin approval. You will receive an email once approved.',
            }, status=status.HTTP_201_CREATED)
        UserNotification.objects.create(
            user=user,
            title='Welcome to AdmissionQuest',
            body='Your account is active. Explore Engineering, Management Colleges & Boarding Schools.',
            link='/account',
        )
        try:
            from .field_approvals import notify_super_admins
            notify_super_admins(
                title=f'New Student Registered: {full_name or email}',
                body=f'{full_name or email} ({phone or "No phone"}) registered from {city or "India"}, {state or ""}.',
                link='/super-admin?tab=users',
                dedup_key=f'student_reg:{user.id}',
                event_key='new_student_registration',
                send_email_alert=True,
                email_subject=f'New Student Registered — {full_name or email}',
            )
        except Exception:
            pass
        send_templated_email(
            key='welcome_registration',
            to_email=email,
            to_name=full_name,
            context={
                'student_name': full_name or email,
                'role': role,
                'profile_url': 'https://www.admissionquest.com/account',
            },
        )
        return Response(_issue_tokens_for(user), status=status.HTTP_201_CREATED)


class ForgotPasswordView(views.APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        email = (request.data.get('email') or '').strip().lower()
        otp_code = (request.data.get('otp_code') or request.data.get('code') or '').strip()
        new_password = request.data.get('new_password') or request.data.get('newPassword') or ''
        if not email or '@' not in email:
            return Response({'error': 'Valid registered email is required.'}, status=status.HTTP_400_BAD_REQUEST)
        if not otp_code:
            return Response({'error': '6-digit email verification OTP is required.'}, status=status.HTTP_400_BAD_REQUEST)
        if not new_password or len(new_password) < 6:
            return Response({'error': 'Password must be at least 6 characters.'}, status=status.HTTP_400_BAD_REQUEST)

        otp_row = EmailOTP.objects.filter(
            email__iexact=email,
            code=otp_code,
            purpose__in=('reset', 'forgot_password'),
            is_used=False,
            expires_at__gt=timezone.now(),
        ).order_by('-created_at').first()
        if not otp_row:
            return Response({'error': 'Invalid or expired email verification OTP.'}, status=status.HTTP_400_BAD_REQUEST)

        user = User.objects.filter(Q(email__iexact=email) | Q(username__iexact=email)).first()
        if not user:
            return Response({'error': 'Invalid or expired email verification OTP.'}, status=status.HTTP_400_BAD_REQUEST)

        if (user.is_superuser or user.is_staff) and len(new_password) < 10:
            return Response({'error': 'Admin password must be at least 10 characters.'}, status=status.HTTP_400_BAD_REQUEST)

        otp_row.is_used = True
        otp_row.save(update_fields=['is_used'])
        user.set_password(new_password)
        user.save(update_fields=['password'])
        UserSession.objects.filter(user=user, is_active=True).update(is_active=False)
        AuditLog.objects.create(
            actor=user,
            action='password_reset_verified',
            target_type='Security',
            target_id=user.email or user.username,
        )
        return Response({'message': 'Password updated successfully. You can now sign in with your new password.'})


class PortalProfileUpdateView(views.APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        return _no_store(_serialize_user_bundle(request.user))

    def patch(self, request):
        u = request.user
        prof, _ = UserProfile.objects.get_or_create(user=u)
        if 'name' in request.data and 'first_name' not in request.data:
            parts = str(request.data.get('name') or '').strip().split(' ', 1)
            u.first_name = parts[0] if parts else ''
            u.last_name = parts[1] if len(parts) > 1 else ''
        if 'first_name' in request.data:
            u.first_name = str(request.data['first_name']).strip()
        if 'last_name' in request.data:
            u.last_name = str(request.data['last_name']).strip()
        u.save(update_fields=['first_name', 'last_name'])

        if 'phone' in request.data:
            new_phone = str(request.data['phone'] or '').strip()
            new_d = re.sub(r'\D', '', new_phone)
            if len(new_d) >= 7:
                tail10 = new_d[-10:]
                for other_p in UserProfile.objects.exclude(user=u).exclude(phone='').values_list('phone', flat=True):
                    ex_d = re.sub(r'\D', '', str(other_p or ''))
                    if len(ex_d) >= 7 and ex_d[-10:] == tail10:
                        return Response(
                            {'error': 'This mobile number is already linked to another account.'},
                            status=status.HTTP_400_BAD_REQUEST,
                        )
            prof.phone = new_phone
        for fld in ('city', 'state', 'target_category'):
            if fld in request.data:
                setattr(prof, fld, str(request.data[fld]).strip())

        # Persist extended student academic, preference & communication details in appearance_prefs
        ap = dict(prof.appearance_prefs or {})
        sp = dict(ap.get('student_profile') or {})
        for skey in (
            'current_school', 'current_class', 'current_board', 'academic_score',
            'preferred_class', 'preferred_board', 'preferred_location', 'admission_requirements',
        ):
            if skey in request.data:
                sp[skey] = str(request.data.get(skey) or '').strip()
        for bkey in ('comm_email', 'comm_sms', 'comm_whatsapp'):
            if bkey in request.data:
                sp[bkey] = bool(request.data.get(bkey))
        ap['student_profile'] = sp
        prof.appearance_prefs = ap
        prof.save()
        return _no_store(_serialize_user_bundle(u))


class UserManagementViewSet(viewsets.ModelViewSet):
    queryset = User.objects.all().select_related('profile', 'owner_account').order_by('-date_joined')
    serializer_class = UserProfileSerializer
    permission_classes = [HasSectionPermission('users')]

    def destroy(self, request, *args, **kwargs):
        target = self.get_object()
        if target.pk == request.user.pk:
            return Response({'error': 'You cannot delete your own active account.'}, status=status.HTTP_400_BAD_REQUEST)
        if target.is_superuser and User.objects.filter(is_superuser=True).count() <= 1:
            return Response({'error': 'Cannot delete the last Super Admin account.'}, status=status.HTTP_400_BAD_REQUEST)
        owner = getattr(target, 'owner_account', None)
        if owner is not None:
            owner.colleges.clear()
            owner.boarding_schools.clear()
            InstitutionRegistration.objects.filter(owner=owner).delete()
            owner.delete()
        if target.email:
            EmailOTP.objects.filter(email__iexact=target.email).delete()
        UserSession.objects.filter(user=target).delete()
        TeamMember.objects.filter(user=target).delete()
        target.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)

    @action(detail=True, methods=['post'], url_path='force-logout')
    def force_logout(self, request, pk=None):
        target = self.get_object()
        deleted, _ = UserSession.objects.filter(user=target).delete()
        return Response({'revoked_sessions': deleted, 'message': 'All active sessions revoked.'})


class InstitutionOwnerViewSet(viewsets.ModelViewSet):
    queryset = InstitutionOwner.objects.all().select_related('user').order_by('-created_at')
    serializer_class = InstitutionOwnerSerializer
    permission_classes = [HasSectionPermission('owners')]

    def destroy(self, request, *args, **kwargs):
        owner = self.get_object()
        linked_user = owner.user
        owner.colleges.clear()
        owner.boarding_schools.clear()
        InstitutionRegistration.objects.filter(owner=owner).delete()
        owner.delete()
        if linked_user and not linked_user.is_superuser and not linked_user.is_staff:
            if linked_user.email:
                EmailOTP.objects.filter(email__iexact=linked_user.email).delete()
            UserSession.objects.filter(user=linked_user).delete()
            TeamMember.objects.filter(user=linked_user).delete()
            linked_user.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)

    @action(detail=True, methods=['post'], url_path='approve')
    def approve(self, request, pk=None):
        owner = self.get_object()
        owner.status = 'approved'
        owner.is_verified = True
        owner.rejection_reason = ''
        owner.verified_at = timezone.now()
        owner.save(update_fields=['status', 'is_verified', 'rejection_reason', 'verified_at', 'updated_at'])
        if owner.user and not owner.user.is_active:
            owner.user.is_active = True
            owner.user.save(update_fields=['is_active'])
        AuditLog.objects.create(
            actor=request.user,
            action='verify_owner',
            target_type='InstitutionOwner',
            target_id=str(owner.id),
            details={'status': 'approved', 'organization': owner.organization_name},
        )
        if owner.user:
            UserNotification.objects.create(
                user=owner.user,
                title=f'Verified Partner Badge Granted: {owner.organization_name}',
                body='Your institution owner account is verified! You can now view and manage platform leads in your Owner Panel.',
                link='/owner/leads',
            )
        target_email = (owner.user.email if owner.user else '').strip()
        if target_email:
            send_templated_email(
                key='owner_approved',
                to_email=target_email,
                context={
                    'owner_name': (owner.user.get_full_name() or owner.user.username) if owner.user else owner.organization_name,
                    'college_name': owner.organization_name or 'Your Institution',
                    'profile_url': 'https://www.admissionquest.com/owner/dashboard',
                },
                sent_by=request.user,
            )
        return Response({'status': 'approved', 'is_verified': True, 'email_notified': bool(target_email)})

    @action(detail=True, methods=['post'], url_path='reject')
    def reject(self, request, pk=None):
        owner = self.get_object()
        reason = str(request.data.get('reason') or '').strip() or 'Verification details did not meet platform requirements.'
        owner.status = 'rejected'
        owner.is_verified = False
        owner.rejection_reason = reason
        owner.save(update_fields=['status', 'is_verified', 'rejection_reason', 'updated_at'])
        AuditLog.objects.create(
            actor=request.user,
            action='reject_owner',
            target_type='InstitutionOwner',
            target_id=str(owner.id),
            details={'status': 'rejected', 'reason': reason, 'organization': owner.organization_name},
        )
        if owner.user:
            UserNotification.objects.create(
                user=owner.user,
                title=f'Verification Rejected: {owner.organization_name}',
                body=f'Your owner verification was rejected: {reason}',
                link='/owner/profile',
            )
        target_email = (owner.user.email if owner.user else '').strip()
        if target_email:
            subj = f'Owner Verification Update — {owner.organization_name}'
            res = send_email(
                to_email=target_email,
                subject=subj,
                html_content=f'<p>Hello {owner.organization_name},</p><p>Your owner verification request was rejected for the following reason:</p><p><strong>{reason}</strong></p><p>Please update your profile details and contact support for re-verification.</p>',
                plain_text=f'Your owner verification request was rejected: {reason}',
            )
            EmailSendLog.objects.create(
                template_key='owner_rejected',
                template_name='Partner Verification Rejected',
                to_email=target_email,
                subject=subj[:255],
                status='sent' if res.get('sent') else (res.get('mode') or 'failed'),
                provider_mode=str(res.get('provider') or res.get('mode') or 'smtp'),
                error=str(res.get('error') or '')[:500],
                is_test=False,
                sent_by=request.user,
            )
        return Response({'status': 'rejected', 'is_verified': False, 'reason': reason, 'email_notified': bool(target_email)})

    @action(detail=True, methods=['post'], url_path='suspend')
    def suspend(self, request, pk=None):
        owner = self.get_object()
        reason = str(request.data.get('reason') or '').strip() or 'Account suspended by Super Admin.'
        owner.status = 'suspended'
        owner.is_verified = False
        owner.rejection_reason = reason
        owner.save(update_fields=['status', 'is_verified', 'rejection_reason', 'updated_at'])
        AuditLog.objects.create(
            actor=request.user,
            action='suspend_owner',
            target_type='InstitutionOwner',
            target_id=str(owner.id),
            details={'status': 'suspended', 'reason': reason, 'organization': owner.organization_name},
        )
        if owner.user:
            UserNotification.objects.create(
                user=owner.user,
                title=f'Account Suspended: {owner.organization_name}',
                body=f'Your owner account has been suspended: {reason}',
                link='/owner/support',
            )
        target_email = (owner.user.email if owner.user else '').strip()
        if target_email:
            subj = f'Owner Account Suspended — {owner.organization_name}'
            res = send_email(
                to_email=target_email,
                subject=subj,
                html_content=f'<p>Hello {owner.organization_name},</p><p>Your owner account has been suspended: <strong>{reason}</strong></p>',
                plain_text=f'Your owner account has been suspended: {reason}',
            )
            EmailSendLog.objects.create(
                template_key='owner_suspended',
                template_name='Partner Account Suspended',
                to_email=target_email,
                subject=subj[:255],
                status='sent' if res.get('sent') else (res.get('mode') or 'failed'),
                provider_mode=str(res.get('provider') or res.get('mode') or 'smtp'),
                error=str(res.get('error') or '')[:500],
                is_test=False,
                sent_by=request.user,
            )
        if owner.user and owner.user.is_active:
            owner.user.is_active = False
            owner.user.save(update_fields=['is_active'])
        UserSession.objects.filter(user=owner.user).delete()
        return Response({'status': 'suspended', 'is_verified': False, 'reason': reason, 'email_notified': bool(target_email)})

    @action(detail=True, methods=['post'], url_path='force-logout')
    def force_logout(self, request, pk=None):
        owner = self.get_object()
        deleted, _ = UserSession.objects.filter(user=owner.user).delete()
        return Response({'revoked_sessions': deleted, 'message': 'Owner active sessions revoked.'})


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

    def create(self, request, *args, **kwargs):
        from colleges.models import College, BoardingSchool
        from .field_approvals import notify_super_admins

        owner = getattr(request.user, 'owner_account', None)
        if not owner:
            owner = InstitutionOwner.objects.create(
                user=request.user,
                organization_name=request.user.get_full_name() or request.user.username,
            )

        data = dict(request.data)
        for k, v in list(data.items()):
            if isinstance(v, list) and len(v) == 1 and k != 'proof_documents':
                data[k] = v[0]

        kind = str(data.get('kind') or 'college').strip().lower()
        claimed_id = str(data.get('claimed_id') or data.get('school_id') or data.get('college') or data.get('boarding_school') or '').strip()
        claimed_slug = str(data.get('claimed_slug') or '').strip()
        is_claim = str(data.get('is_claim') or '').strip().lower() in ('1', 'true', 'yes') or bool(claimed_id or claimed_slug)

        linked_col = None
        linked_sch = None
        target_inst = None
        if is_claim:
            if kind == 'boarding_school':
                if claimed_id.isdigit():
                    linked_sch = BoardingSchool.objects.filter(id=int(claimed_id)).first()
                if not linked_sch and claimed_slug:
                    linked_sch = BoardingSchool.objects.filter(slug=claimed_slug).first()
                target_inst = linked_sch
            else:
                if claimed_id.isdigit():
                    linked_col = College.objects.filter(id=int(claimed_id)).first()
                if not linked_col and claimed_slug:
                    linked_col = College.objects.filter(slug=claimed_slug).first()
                target_inst = linked_col

            if not target_inst:
                return Response({'error': 'Selected school/institution was not found.'}, status=status.HTTP_400_BAD_REQUEST)

            already_q = InstitutionRegistration.objects.filter(status='approved')
            if (linked_sch and already_q.filter(boarding_school=linked_sch).exists()) or (
                linked_col and already_q.filter(college=linked_col).exists()
            ):
                return Response({'error': 'This school/institution is already claimed by a verified owner.'}, status=status.HTTP_409_CONFLICT)

            dup_q = InstitutionRegistration.objects.filter(owner=owner, status='pending')
            if (linked_sch and dup_q.filter(boarding_school=linked_sch).exists()) or (
                linked_col and dup_q.filter(college=linked_col).exists()
            ):
                return Response({'error': 'You already have a pending claim request for this school.'}, status=status.HTTP_409_CONFLICT)

            locked_checks = {
                'institution_name': (target_inst.name or '').strip(),
                'state': (target_inst.state or '').strip(),
                'district': (getattr(target_inst, 'district', '') or '').strip(),
                'city': (target_inst.city or '').strip(),
                'locality': (target_inst.locality or '').strip(),
                'address': (target_inst.address or '').strip(),
                'pincode': (target_inst.pincode or '').strip(),
            }
            tampered = [
                fk for fk, exp in locked_checks.items()
                if data.get(fk) is not None and str(data.get(fk)).strip() and exp and str(data.get(fk)).strip().lower() != exp.lower()
            ]
            if tampered:
                return Response(
                    {'error': f'Existing school information is locked and cannot be altered in a claim request ({", ".join(tampered)}).'},
                    status=status.HTTP_400_BAD_REQUEST,
                )

            data['institution_name'] = target_inst.name
            data['state'] = target_inst.state or ''
            data['district'] = getattr(target_inst, 'district', '') or ''
            data['city'] = target_inst.city or ''
            data['locality'] = target_inst.locality or ''
            data['address'] = target_inst.address or ''
            data['pincode'] = target_inst.pincode or ''
            data['college'] = linked_col.id if linked_col else None
            data['boarding_school'] = linked_sch.id if linked_sch else None
            data['is_claim'] = True

        extra_fields = {
            k: data.get(k)
            for k in (
                'official_email', 'official_phone', 'established_year', 'ownership', 'boards',
                'boarding_type', 'gender_type', 'grades_offered', 'annual_fee_min_inr',
                'annual_fee_max_inr', 'logo_url', 'cover_image_url', 'facilities', 'description',
            )
            if data.get(k) not in (None, '')
        }
        if extra_fields:
            docs = list(data.get('proof_documents')) if isinstance(data.get('proof_documents'), list) else []
            docs.append({'type': 'submission_meta', 'fields': extra_fields})
            data['proof_documents'] = docs
            if extra_fields.get('official_email') and not data.get('contact_email'):
                data['contact_email'] = str(extra_fields['official_email']).strip()
            if extra_fields.get('official_phone') and not data.get('contact_phone'):
                data['contact_phone'] = str(extra_fields['official_phone']).strip()

        serializer = self.get_serializer(data=data)
        serializer.is_valid(raise_exception=True)
        reg = serializer.save(owner=owner, status='pending', is_claim=bool(target_inst))

        owner_label = request.user.get_full_name() or owner.organization_name or request.user.email
        req_title = f'Claim School Request: {reg.institution_name}' if reg.is_claim else f'New Institution Submission: {reg.institution_name}'
        notify_super_admins(
            title=req_title,
            body=f'{owner_label} submitted a {"claim request" if reg.is_claim else "new listing"} for {reg.institution_name} ({reg.city}, {reg.state}).',
            link=f'/super-admin?tab=approvals&sub=registrations&claimId={reg.id}',
            dedup_key=f'claim_reg:{reg.id}',
            meta={
                'type': 'claim_school' if reg.is_claim else 'institution_registration',
                'registration_id': reg.id,
                'school_name': reg.institution_name,
                'owner_name': owner_label,
                'owner_email': reg.contact_email or request.user.email,
                'status': 'pending',
                'submitted_at': reg.created_at.isoformat() if reg.created_at else timezone.now().isoformat(),
            },
        )
        headers = self.get_success_headers(serializer.data)
        return Response(serializer.data, status=status.HTTP_201_CREATED, headers=headers)

    @action(detail=True, methods=['post'], url_path='approve')
    def approve(self, request, pk=None):
        from colleges.models import BoardingSchool, College
        from .field_approvals import create_dedup_notification

        with transaction.atomic():
            reg = InstitutionRegistration.objects.select_for_update().select_related(
                'owner', 'owner__user', 'college', 'boarding_school'
            ).filter(pk=pk).first()
            if not reg:
                return Response({'error': 'Registration not found.'}, status=status.HTTP_404_NOT_FOUND)

            # Prevent approving a claim if another approved owner already owns the same institution
            if reg.college_id:
                other = InstitutionRegistration.objects.filter(
                    college_id=reg.college_id, status='approved'
                ).exclude(id=reg.id).first()
                if other:
                    return Response(
                        {'error': 'This college is already approved for another owner.'},
                        status=status.HTTP_409_CONFLICT,
                    )
            if reg.boarding_school_id:
                other = InstitutionRegistration.objects.filter(
                    boarding_school_id=reg.boarding_school_id, status='approved'
                ).exclude(id=reg.id).first()
                if other:
                    return Response(
                        {'error': 'This boarding school is already approved for another owner.'},
                        status=status.HTTP_409_CONFLICT,
                    )

            reg.status = 'approved'
            reg.rejection_reason = ''
            reg.reviewed_by = request.user
            reg.save(update_fields=['status', 'rejection_reason', 'reviewed_by', 'updated_at'])

            # Link existing school/college without creating duplicates or overwriting official school fields
            if not reg.college_id and not reg.boarding_school_id and not reg.is_claim:
                meta_fields = {}
                for doc in (reg.proof_documents or []):
                    if isinstance(doc, dict) and doc.get('type') == 'submission_meta' and isinstance(doc.get('fields'), dict):
                        meta_fields.update(doc['fields'])
                from django.utils.text import slugify
                from colleges.slug_utils import build_city_state_slug
                name_val = (reg.institution_name or '').strip() or 'New Institution'
                city_val = (reg.city or '').strip()
                state_val = (reg.state or '').strip()
                if reg.kind == 'boarding_school' or reg.section == 'boarding_school':
                    raw_boards = str(meta_fields.get('boards') or 'CBSE')
                    boards_list = [b.strip() for b in raw_boards.split(',') if b.strip()] or ['CBSE']
                    created_bs = BoardingSchool.objects.create(
                        name=name_val,
                        city=city_val,
                        district=reg.district or '',
                        state=state_val,
                        locality=reg.locality or '',
                        address=reg.address or '',
                        pincode=reg.pincode or '',
                        website=reg.website or '',
                        phone=reg.contact_phone or str(meta_fields.get('official_phone') or ''),
                        email=reg.contact_email or str(meta_fields.get('official_email') or ''),
                        ownership=str(meta_fields.get('ownership') or 'Private'),
                        boarding_type=str(meta_fields.get('boarding_type') or 'Full Boarding'),
                        gender_type=str(meta_fields.get('gender_type') or 'Co-ed'),
                        grades_offered=str(meta_fields.get('grades_offered') or 'Class IV to XII'),
                        boards=boards_list,
                        established_year=int(meta_fields['established_year']) if str(meta_fields.get('established_year') or '').isdigit() else None,
                        annual_fee_min_inr=int(float(meta_fields['annual_fee_min_inr'])) if str(meta_fields.get('annual_fee_min_inr') or '').replace('.', '', 1).isdigit() else None,
                        annual_fee_max_inr=int(float(meta_fields['annual_fee_max_inr'])) if str(meta_fields.get('annual_fee_max_inr') or '').replace('.', '', 1).isdigit() else None,
                        logo_url=str(meta_fields.get('logo_url') or ''),
                        cover_image_url=str(meta_fields.get('cover_image_url') or ''),
                        about=str(meta_fields.get('description') or ''),
                        is_verified=True,
                        status='published',
                    )
                    reg.boarding_school = created_bs
                    reg.save(update_fields=['boarding_school'])
                else:
                    sec_val = reg.section if reg.section in ('engineering', 'management') else 'engineering'
                    base_slug = build_city_state_slug(name_val, city_val, state_val, fallback='college')
                    slug_cand = base_slug
                    idx = 1
                    while College.objects.filter(slug=slug_cand).exists():
                        slug_cand = f'{base_slug[:230]}-{idx}'
                        idx += 1
                    ckey = slugify(f'{name_val}-{city_val}-{state_val}') or slug_cand
                    if College.objects.filter(canonical_key=ckey).exists():
                        ckey = f'{ckey[:450]}-{reg.id}'
                    created_col = College.objects.create(
                        canonical_key=ckey,
                        slug=slug_cand,
                        name=name_val,
                        city=city_val or 'India',
                        district=reg.district or '',
                        state=state_val or 'India',
                        locality=reg.locality or '',
                        address=reg.address or '',
                        pincode=reg.pincode or '',
                        website=reg.website or '',
                        phone=reg.contact_phone or str(meta_fields.get('official_phone') or ''),
                        email=reg.contact_email or str(meta_fields.get('official_email') or ''),
                        sections=[sec_val],
                        ownership=str(meta_fields.get('ownership') or 'Private'),
                        established_year=int(meta_fields['established_year']) if str(meta_fields.get('established_year') or '').isdigit() else None,
                        logo_url=str(meta_fields.get('logo_url') or ''),
                        cover_image_url=str(meta_fields.get('cover_image_url') or ''),
                        description=str(meta_fields.get('description') or ''),
                        is_verified=True,
                        status='published',
                    )
                    reg.college = created_col
                    reg.save(update_fields=['college'])

            if reg.college_id:
                College.objects.filter(id=reg.college_id).update(is_verified=True)
                InstitutionRegistration.objects.filter(
                    college_id=reg.college_id, status='pending'
                ).exclude(id=reg.id).update(
                    status='rejected',
                    rejection_reason='Another verified owner claim for this institution was approved.',
                    reviewed_by=request.user,
                )
            if reg.boarding_school_id:
                BoardingSchool.objects.filter(id=reg.boarding_school_id).update(is_verified=True)
                InstitutionRegistration.objects.filter(
                    boarding_school_id=reg.boarding_school_id, status='pending'
                ).exclude(id=reg.id).update(
                    status='rejected',
                    rejection_reason='Another verified owner claim for this school was approved.',
                    reviewed_by=request.user,
                )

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
                    target_email = (owner_user.email or target_email).strip()
                    create_dedup_notification(
                        user=owner_user,
                        title=f'Claim Approved: {reg.institution_name}' if reg.is_claim else f'Institution Approved: {reg.institution_name}',
                        body=f'Your ownership claim for {reg.institution_name} is verified. You can now manage your profile and leads from your Owner Dashboard.',
                        link='/owner/dashboard',
                        dedup_key=f'claim_approved:{reg.id}',
                        meta={'type': 'claim_approved', 'registration_id': reg.id, 'school_name': reg.institution_name, 'status': 'approved'},
                    )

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
                        'profile_url': 'https://www.admissionquest.com/owner/dashboard',
                    },
                    sent_by=request.user,
                )
            except Exception as exc:
                email_res = {'ok': False, 'error': str(exc)}
        try:
            AuditLog.objects.create(
                actor=request.user, action='approve_institution_registration',
                target_type='InstitutionRegistration', target_id=str(reg.id),
                details={'institution': reg.institution_name, 'is_claim': reg.is_claim, 'email': target_email},
            )
        except Exception:
            pass
        return Response({'status': 'approved', 'email_notified': bool(target_email and (email_res.get('sent') or email_res.get('ok'))), 'email_result': email_res})

    @action(detail=True, methods=['post'], url_path='reject')
    def reject(self, request, pk=None):
        from .field_approvals import create_dedup_notification
        reg = self.get_object()
        reason = (request.data.get('reason') or request.data.get('rejection_reason') or '').strip()
        reg.status = 'rejected'
        reg.rejection_reason = reason or 'Rejected by Super Admin'
        reg.reviewed_by = request.user
        reg.save(update_fields=['status', 'rejection_reason', 'reviewed_by', 'updated_at'])
        if reg.owner and reg.owner.user:
            create_dedup_notification(
                user=reg.owner.user,
                title=f'Claim Request Rejected: {reg.institution_name}' if reg.is_claim else f'Institution Submission Rejected: {reg.institution_name}',
                body=f'Reason: {reg.rejection_reason}',
                link='/owner/approvals',
                dedup_key=f'claim_rejected:{reg.id}:{timezone.now().strftime("%Y%m%d%H%M")}',
                meta={'type': 'claim_rejected', 'registration_id': reg.id, 'school_name': reg.institution_name, 'status': 'rejected'},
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
                        'profile_url': 'https://www.admissionquest.com/owner/approvals',
                    },
                    sent_by=request.user,
                )
            except Exception as exc:
                email_res = {'ok': False, 'error': str(exc)}
        return Response({'status': 'rejected', 'rejection_reason': reg.rejection_reason, 'email_result': email_res})

    @action(detail=True, methods=['post'], url_path='request-info')
    def request_info(self, request, pk=None):
        """Request additional verification details/documents for a Claim School submission."""
        from .field_approvals import create_dedup_notification
        reg = self.get_object()
        remarks = (request.data.get('remarks') or request.data.get('reason') or '').strip()
        if not remarks:
            return Response({'error': 'Please specify what additional information is required.'}, status=status.HTTP_400_BAD_REQUEST)
        reg.status = 'info_requested'
        reg.rejection_reason = remarks
        reg.reviewed_by = request.user
        reg.save(update_fields=['status', 'rejection_reason', 'reviewed_by', 'updated_at'])
        if reg.owner and reg.owner.user:
            create_dedup_notification(
                user=reg.owner.user,
                title=f'Additional Info Requested: {reg.institution_name}',
                body=f'Super Admin requested additional verification details: {remarks}',
                link='/owner/approvals',
                dedup_key=f'claim_info_req:{reg.id}:{timezone.now().strftime("%Y%m%d%H%M")}',
                meta={'type': 'claim_info_requested', 'registration_id': reg.id, 'school_name': reg.institution_name, 'status': 'info_requested'},
            )
        AuditLog.objects.create(
            actor=request.user,
            action='claim_info_requested',
            target_type='InstitutionRegistration',
            target_id=str(reg.id),
            details={'institution_name': reg.institution_name, 'remarks': remarks},
        )
        return Response({'status': 'info_requested', 'remarks': remarks})

    @action(detail=True, methods=['post'], url_path='revert')
    def revert(self, request, pk=None):
        from .field_approvals import create_dedup_notification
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
        if reg.owner and reg.owner.user:
            create_dedup_notification(
                user=reg.owner.user,
                title=f'Submission Reverted to Pending: {reg.institution_name}',
                body=f'Your submission status was reverted from {prev_status} to pending for re-review.',
                link='/owner/approvals',
                dedup_key=f'claim_revert:{reg.id}:{timezone.now().strftime("%Y%m%d%H%M")}',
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
            send_templated_email(
                key='support_approved',
                to_email=t.user.email,
                context={'ticket_subject': t.subject, 'admin_reply': reply},
                sent_by=request.user,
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
            send_templated_email(
                key='support_rejected',
                to_email=t.user.email,
                context={'ticket_subject': t.subject, 'reason': reason},
                sent_by=request.user,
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
        # Pure read-only query — never perform N+1 DB writes during GET polling
        return UserNotification.objects.filter(user=self.request.user).order_by('-created_at')

    def list(self, request, *args, **kwargs):
        qs = self.get_queryset()
        unread_count = qs.filter(is_read=False).count()
        items = list(qs[:50])
        data = self.get_serializer(items, many=True).data
        resp = Response({
            'unread_count': unread_count,
            'count': len(data),
            'results': data,
        })
        resp['Cache-Control'] = 'no-store, no-cache, must-revalidate, max-age=0'
        return resp

    @action(detail=True, methods=['post'], url_path='mark-read')
    def mark_read(self, request, pk=None):
        notif = self.get_object()
        if not notif.is_read:
            notif.is_read = True
            notif.save(update_fields=['is_read'])
        return Response({'id': notif.id, 'is_read': True})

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

        from colleges.models import InstitutionSubscription, InstitutionApplication, InstitutionReview
        now = timezone.now()
        active_paid_subs = InstitutionSubscription.objects.filter(
            status='active',
            plan__price_inr__gt=0,
        ).filter(Q(expires_at__isnull=True) | Q(expires_at__gt=now)).count()
        return _no_store({
            'date': target_date.strftime('%Y-%m-%d'),
            'date_label': target_date.strftime('%A, %d %B %Y'),
            'is_today': target_date == now.astimezone(ist).date(),
            'generated_at': now.isoformat(),
            'kpis': {
                'new_users': new_users_qs.count(),
                'students': students_day,
                'owners': owners_day,
                'registrations': regs_day,
                'approvals': approvals_day,
                'rejections': rejections_day,
                'enquiries': enquiries_day,
                'audit_events': audit_qs.count(),
                'total_leads': CounsellingLead.objects.filter(is_merged=False).count(),
                'total_applications': InstitutionApplication.objects.count(),
                'total_reviews': InstitutionReview.objects.count(),
                'active_paid_subscriptions': active_paid_subs,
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
        current_sk = (request.META.get('HTTP_X_SESSION_KEY') or '').strip()
        sessions = UserSession.objects.filter(user=request.user, is_active=True)[:25]
        # Touch current session last_active if matched
        if current_sk:
            UserSession.objects.filter(user=request.user, session_key=current_sk, is_active=True).update(last_active=timezone.now())
        since_24h = timezone.now() - timedelta(hours=24)
        since_15m = timezone.now() - timedelta(minutes=15)
        failed_24h = LoginAttempt.objects.filter(succeeded=False, created_at__gte=since_24h).count()
        recent_fail_emails = (
            LoginAttempt.objects.filter(succeeded=False, created_at__gte=since_15m)
            .values_list('email', flat=True)
        )
        email_counts = {}
        for em in recent_fail_emails:
            if em:
                email_counts[em.lower()] = email_counts.get(em.lower(), 0) + 1
        locked_now = sum(1 for c in email_counts.values() if c >= 5)
        sec_logs = AuditLog.objects.filter(
            Q(target_type__in=['Security', 'SuperAdminLogin', 'PortalLogin']) | Q(actor=request.user)
        ).order_by('-created_at')[:50]
        return _no_store({
            'email': request.user.email,
            'username': request.user.username,
            'require_captcha_login': prof.require_captcha_login,
            'require_email_otp_login': prof.require_email_otp_login,
            'login_alert_email': prof.login_alert_email,
            'idle_minutes': prof.idle_minutes or 30,
            'appearance_prefs': prof.appearance_prefs or {},
            'failed_24h': failed_24h,
            'locked_now': locked_now,
            'sessions': [
                {
                    'id': s.id,
                    'user_agent': s.user_agent,
                    'ip_address': s.ip_address,
                    'created_at': s.created_at,
                    'last_active': s.last_active,
                    'is_current': bool(current_sk and s.session_key == current_sk),
                }
                for s in sessions
            ],
            'security_logs': [
                {
                    'id': l.id,
                    'action': l.action,
                    'target_type': l.target_type,
                    'target_id': l.target_id,
                    'details': l.details,
                    'actor_email': l.actor.email if l.actor else 'System',
                    'created_at': l.created_at,
                }
                for l in sec_logs
            ],
        })

    def patch(self, request):
        prof, _ = UserProfile.objects.get_or_create(user=request.user)
        security_fields = ('require_captcha_login', 'require_email_otp_login', 'login_alert_email', 'idle_minutes')
        touching_security = any(f in request.data for f in security_fields)
        if touching_security and (request.user.is_superuser or request.user.is_staff):
            cpw = request.data.get('current_password') or ''
            if not cpw or not request.user.check_password(cpw):
                return _no_store({'error': 'Current password confirmation is required to change security settings.'}, status.HTTP_400_BAD_REQUEST)
        for field in ('require_captcha_login', 'require_email_otp_login', 'login_alert_email'):
            if field in request.data:
                setattr(prof, field, bool(request.data[field]))
        if 'idle_minutes' in request.data:
            try:
                mins = int(request.data['idle_minutes'])
                prof.idle_minutes = max(5, min(240, mins))
            except (TypeError, ValueError):
                pass
        if 'appearance_prefs' in request.data and isinstance(request.data['appearance_prefs'], dict):
            prof.appearance_prefs = {**(prof.appearance_prefs or {}), **request.data['appearance_prefs']}
        prof.save()
        if touching_security:
            AuditLog.objects.create(
                actor=request.user,
                action='security_settings_updated',
                target_type='Security',
                target_id=str(request.user.id),
                details={
                    'require_captcha_login': prof.require_captcha_login,
                    'require_email_otp_login': prof.require_email_otp_login,
                    'login_alert_email': prof.login_alert_email,
                    'idle_minutes': prof.idle_minutes,
                },
            )
        return _no_store({
            'require_captcha_login': prof.require_captcha_login,
            'require_email_otp_login': prof.require_email_otp_login,
            'login_alert_email': prof.login_alert_email,
            'idle_minutes': prof.idle_minutes,
            'appearance_prefs': prof.appearance_prefs or {},
        })


class SessionDetailView(views.APIView):
    permission_classes = [IsAuthenticated]

    def delete(self, request, pk):
        sess = UserSession.objects.filter(id=pk, user=request.user, is_active=True).first()
        if not sess:
            return _no_store({'error': 'Active session not found.'}, status.HTTP_404_NOT_FOUND)
        sess.is_active = False
        sess.save(update_fields=['is_active'])
        AuditLog.objects.create(
            actor=request.user,
            action='session_revoked',
            target_type='Security',
            target_id=str(sess.id),
            details={'ip': sess.ip_address, 'ua': (sess.user_agent or '')[:100]},
        )
        return _no_store({'revoked': True, 'id': pk})


class ChangePasswordView(views.APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        current_pw = request.data.get('current_password') or ''
        new_pw = request.data.get('new_password') or ''
        captcha_token = request.data.get('captcha_token') or ''
        captcha_code = request.data.get('captcha_code') or ''
        if captcha_token and not verify_captcha_challenge(captcha_token, captcha_code):
            return _no_store({'error': 'Invalid or expired security image code.'}, status.HTTP_400_BAD_REQUEST)
        if not request.user.check_password(current_pw):
            return _no_store({'error': 'Current password is incorrect.'}, status.HTTP_400_BAD_REQUEST)
        if request.user.is_superuser or request.user.is_staff:
            prob = strong_password_problem(new_pw, request.user.email or request.user.username)
            if prob:
                return _no_store({'error': prob}, status.HTTP_400_BAD_REQUEST)
        elif len(new_pw) < 8:
            return _no_store({'error': 'New password must be at least 8 characters.'}, status.HTTP_400_BAD_REQUEST)
        request.user.set_password(new_pw)
        request.user.save()
        current_sk = (request.META.get('HTTP_X_SESSION_KEY') or '').strip()
        qs = UserSession.objects.filter(user=request.user, is_active=True)
        if current_sk:
            qs = qs.exclude(session_key=current_sk)
        revoked_others = qs.update(is_active=False)
        AuditLog.objects.create(
            actor=request.user,
            action='password_changed',
            target_type='Security',
            target_id=str(request.user.id),
            details={'signedOutOthers': revoked_others},
        )
        return _no_store({'message': 'Password updated successfully.', 'signedOutOthers': revoked_others})


class ChangeEmailRequestView(views.APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        new_email = (request.data.get('new_email') or '').strip().lower()
        current_pw = request.data.get('current_password') or request.data.get('password') or ''
        if not new_email or '@' not in new_email:
            return _no_store({'error': 'Valid new email is required.'}, status.HTTP_400_BAD_REQUEST)
        if new_email == (request.user.email or '').strip().lower():
            return _no_store({'error': 'Please enter a different email address.'}, status.HTTP_400_BAD_REQUEST)
        if not request.user.check_password(current_pw):
            return _no_store({'error': 'Current password is incorrect.'}, status.HTTP_400_BAD_REQUEST)
        if User.objects.filter(email__iexact=new_email).exclude(id=request.user.id).exists():
            return _no_store({'error': 'That email is already registered to another account.'}, status.HTTP_400_BAD_REQUEST)
        code = f"{random.randint(100000, 999999)}"
        otp_row = EmailOTP.objects.create(
            email=new_email,
            code=code,
            purpose='email_change',
            expires_at=timezone.now() + timedelta(minutes=15),
        )
        from .email_templates_service import send_templated_email
        from .email_service import send_email
        res = send_templated_email(key='otp', to_email=new_email, context={'otp': code})
        if res.get('mode') == 'missing_template':
            res = send_email(
                to_email=new_email,
                subject=f'{code} is your AdmissionQuest email verification code',
                html_content=f'<p>Your 6-digit verification code to update your account email is <strong>{code}</strong>. It expires in 15 minutes.</p>',
            )
        if not res.get('sent'):
            otp_row.delete()
            return _no_store(
                {'error': res.get('error') or 'Could not deliver verification email to the new address. Check SMTP/email configuration.'},
                status.HTTP_503_SERVICE_UNAVAILABLE,
            )
        AuditLog.objects.create(actor=request.user, action='email_change_requested', target_type='Security', target_id=new_email)
        return _no_store({'sent': True, 'new_email': new_email, 'message': f'6-digit verification code sent to {new_email}. Check your inbox and spam folder.'})


class ChangeEmailConfirmView(views.APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        new_email = (request.data.get('new_email') or '').strip().lower()
        code = (request.data.get('otp_code') or request.data.get('code') or '').strip()
        otp = EmailOTP.objects.filter(
            email__iexact=new_email,
            code=code,
            purpose='email_change',
            is_used=False,
            expires_at__gt=timezone.now(),
        ).order_by('-created_at').first()
        if not otp:
            return _no_store({'error': 'Invalid or expired verification code.'}, status.HTTP_400_BAD_REQUEST)
        if User.objects.filter(email__iexact=new_email).exclude(id=request.user.id).exists():
            return _no_store({'error': 'That email is already registered to another account.'}, status.HTTP_400_BAD_REQUEST)
        otp.is_used = True
        otp.save(update_fields=['is_used'])
        old_email = request.user.email
        request.user.email = new_email
        if request.user.username == old_email:
            request.user.username = new_email
        request.user.save()
        if old_email and '@' in old_email and old_email.lower() != new_email:
            try:
                from .email_service import send_email
                send_email(
                    to_email=old_email,
                    subject='AdmissionQuest account email changed',
                    html_content=f'<p>Your AdmissionQuest account email was changed from <strong>{old_email}</strong> to <strong>{new_email}</strong>.</p>',
                )
            except Exception:
                pass
        AuditLog.objects.create(
            actor=request.user,
            action='email_changed_verified',
            target_type='Security',
            target_id=new_email,
            details={'old_email': old_email, 'new_email': new_email},
        )
        return _no_store({'email': new_email, 'message': 'Email verified and updated.'})


class ChangeEmailView(views.APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        return _no_store(
            {'error': 'Email changes require 2-step OTP verification via /auth/change-email/request/ and /auth/change-email/confirm/.'},
            status.HTTP_400_BAD_REQUEST,
        )


class SignOutEverywhereView(views.APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        others_only = bool(request.data.get('others_only', False))
        current_sk = (request.META.get('HTTP_X_SESSION_KEY') or '').strip()
        qs = UserSession.objects.filter(user=request.user, is_active=True)
        if others_only and current_sk:
            qs = qs.exclude(session_key=current_sk)
        revoked_count = qs.update(is_active=False)
        AuditLog.objects.create(
            actor=request.user,
            action='sign_out_everywhere',
            target_type='Security',
            target_id=str(request.user.id),
            details={'revoked_count': revoked_count, 'others_only': others_only},
        )
        return _no_store({'message': f'Signed out {revoked_count} active session(s).', 'revoked_count': revoked_count})


class ImpersonateUserView(views.APIView):
    """
    Silent Super Admin impersonation: issues a scoped JWT for an Owner or Student
    WITHOUT creating a UserSession, WITHOUT updating last_login, and WITHOUT sending security alert emails.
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
