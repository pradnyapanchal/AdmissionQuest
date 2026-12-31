import base64
import random
import string
import uuid
from datetime import timedelta

from django.conf import settings
from django.contrib.auth.models import User
from django.db import transaction
from django.db.models import Q
from django.utils import timezone
from rest_framework import status, views, viewsets
from rest_framework.decorators import action
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response

from .email_service import send_email
from .models import (
    AuditLog,
    EmailOTP,
    EmailSendLog,
    ImageCaptchaChallenge,
    InstitutionOwner,
    OwnerChangeRequest, InstitutionRegistration,
    PermissionRequest,
    StaffRole,
    TeamMember,
    UserNotification,
    UserProfile,
)
from .permissions import HasSectionPermission, IsOwnerOrAdmin, IsSuperUserOnly, user_has_section
from .serializers import (
    OwnerChangeRequestSerializer,
    PermissionRequestSerializer,
    StaffRoleSerializer,
    TeamMemberSerializer,
)


def _render_svg_captcha(code: str) -> str:
    chars_svg = []
    colors = ['#38bdf8', '#7dd3fc', '#22d3ee', '#a5f3fc', '#60a5fa', '#e0f2fe']
    fonts = ['Georgia, serif', 'Courier New, monospace', 'Trebuchet MS, sans-serif']
    for idx, ch in enumerate(code):
        x = 16 + idx * 27 + random.randint(-2, 2)
        y = random.randint(29, 39)
        rot = random.randint(-26, 26)
        skew = random.randint(-14, 14)
        fsize = random.randint(21, 25)
        col = colors[idx % len(colors)]
        fnt = fonts[(idx + random.randint(0, 2)) % len(fonts)]
        chars_svg.append(
            f'<text x="{x}" y="{y}" fill="{col}" font-family="{fnt}" font-size="{fsize}" '
            f'font-weight="800" opacity="0.95" transform="rotate({rot} {x} {y}) skewX({skew})">{ch}</text>'
        )

    noise_dots = []
    for _ in range(28):
        cx = random.randint(4, 184)
        cy = random.randint(4, 48)
        r = round(random.uniform(0.6, 1.8), 1)
        op = round(random.uniform(0.25, 0.75), 2)
        noise_dots.append(f'<circle cx="{cx}" cy="{cy}" r="{r}" fill="#38bdf8" opacity="{op}"/>')

    curves = []
    curve_colors = ['#1d4ed8', '#0284c7', '#22d3ee', '#3b82f6']
    for i in range(4):
        y1 = random.randint(6, 46)
        y2 = random.randint(6, 46)
        cy1 = random.randint(2, 50)
        cy2 = random.randint(2, 50)
        c = curve_colors[i % len(curve_colors)]
        curves.append(
            f'<path d="M2 {y1} C 60 {cy1}, 125 {cy2}, 186 {y2}" stroke="{c}" stroke-width="1.4" opacity="0.7" fill="none"/>'
        )

    svg = (
        f'<svg xmlns="http://www.w3.org/2000/svg" width="188" height="52" viewBox="0 0 188 52">'
        f'<defs>'
        f'<linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">'
        f'<stop offset="0%" stop-color="#04102b"/>'
        f'<stop offset="100%" stop-color="#0b2358"/>'
        f'</linearGradient>'
        f'<filter id="warp"><feTurbulence type="fractalNoise" baseFrequency="0.045" numOctaves="2" result="noise"/>'
        f'<feDisplacementMap in="SourceGraphic" in2="noise" scale="3.2" xChannelSelector="R" yChannelSelector="G"/></filter>'
        f'</defs>'
        f'<rect width="188" height="52" rx="8" fill="url(#bg)"/>'
        f'<g filter="url(#warp)">'
        f'{"".join(noise_dots)}'
        f'{"".join(chars_svg)}'
        f'{"".join(curves)}'
        f'</g>'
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
        code = ''.join(random.choices(alphabet, k=6))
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
        if purpose == 'register' and not (request.user and request.user.is_authenticated and (request.user.is_superuser or request.user.is_staff)):
            if not captcha_token or not verify_captcha_challenge(captcha_token, captcha_code):
                return Response({'error': 'Valid image security code is required before sending registration OTP.'}, status=status.HTTP_400_BAD_REQUEST)
        elif captcha_token and not verify_captcha_challenge(captcha_token, captcha_code):
            return Response({'error': 'Invalid or expired image security code.'}, status=status.HTTP_400_BAD_REQUEST)

        code = ''.join(random.choices(string.digits, k=6))
        otp_row = EmailOTP.objects.create(
            email=email,
            code=code,
            purpose=purpose,
            expires_at=timezone.now() + timedelta(minutes=10),
        )
        from .email_templates_service import send_templated_email
        from .email_service import send_email
        res = send_templated_email(
            key='otp',
            to_email=email,
            context={'otp': code},
        )
        if res.get('mode') == 'missing_template':
            res = send_email(
                to_email=email,
                subject=f'{code} is your AdmissionQuest verification code',
                html_content=f'<p>Your AdmissionQuest 6-digit verification code is <strong>{code}</strong>.</p><p>This code expires in 10 minutes. Never share this code with anyone.</p>',
            )
        if not res.get('sent'):
            otp_row.delete()
            return Response(
                {'error': res.get('error') or 'Could not deliver verification OTP email. Please check server email settings or try again.'},
                status=status.HTTP_503_SERVICE_UNAVAILABLE,
            )
        return Response({'sent': True, 'mode': res.get('mode', 'sent'), 'message': f'6-digit verification code sent to {email}.'})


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
        if purpose == 'login':
            from django.contrib.auth.models import User as DjangoUser
            from rest_framework_simplejwt.tokens import RefreshToken
            from .serializers import _serialize_user_bundle
            from .models import UserSession
            import uuid as _uuid
            user = DjangoUser.objects.filter(email__iexact=email).first() or DjangoUser.objects.filter(username__iexact=email).first()
            if not user:
                return Response({'valid': False, 'error': 'No account found for this email.'}, status=status.HTTP_404_NOT_FOUND)
            if not user.is_active:
                return Response({'valid': False, 'error': 'Your account is suspended or deactivated. Please contact support.'}, status=status.HTTP_403_FORBIDDEN)
            owner_acc = getattr(user, 'owner_account', None)
            if owner_acc and owner_acc.status in ('rejected', 'suspended'):
                return Response({'valid': False, 'error': f'Your owner account is {owner_acc.status}. Please contact AdmissionQuest support.'}, status=status.HTTP_403_FORBIDDEN)
            otp.is_used = True
            otp.save(update_fields=['is_used'])
            ua = (request.META.get('HTTP_USER_AGENT') or '')[:400]
            ip = (request.META.get('HTTP_X_FORWARDED_FOR') or request.META.get('REMOTE_ADDR') or '').split(',')[0].strip()
            sess = UserSession.objects.create(user=user, session_key=_uuid.uuid4().hex, user_agent=ua, ip_address=ip, is_active=True)
            refresh = RefreshToken.for_user(user)
            return Response({
                'valid': True,
                'refresh': str(refresh),
                'access': str(refresh.access_token),
                'user': _serialize_user_bundle(user),
                'session_key': sess.session_key,
            })
        return Response({'valid': True})


class StaffRoleViewSet(viewsets.ModelViewSet):
    queryset = StaffRole.objects.all()
    serializer_class = StaffRoleSerializer
    permission_classes = [HasSectionPermission('staff-management')]


class TeamMemberViewSet(viewsets.ModelViewSet):
    queryset = TeamMember.objects.all().select_related('owner', 'user', 'staff_role')
    serializer_class = TeamMemberSerializer
    permission_classes = [IsOwnerOrAdmin]

    def get_queryset(self):
        qs = super().get_queryset()
        u = self.request.user
        scope = self.request.query_params.get('scope')
        if u.is_superuser or u.is_staff:
            if scope == 'admin' and not (user_has_section(u, 'staff-management') or user_has_section(u, 'bdm-leads') or user_has_section(u, 'counsellor-leads') or user_has_section(u, 'enquiries')):
                return qs.none()
            return qs.filter(scope=scope) if scope else qs
        owner = getattr(u, 'owner_account', None)
        return qs.filter(scope='owner', owner=owner) if owner else qs.none()

    @transaction.atomic
    def perform_create(self, serializer):
        u = self.request.user
        scope = (self.request.data.get('scope') or ('admin' if (u.is_superuser or u.is_staff) else 'owner')).strip()
        if not (u.is_superuser or u.is_staff):
            scope = 'owner'
        if scope == 'admin' and not user_has_section(u, 'staff-management'):
            from rest_framework.exceptions import PermissionDenied
            raise PermissionDenied('You do not have permission to manage Super Admin staff.')
        owner = None if scope == 'admin' else getattr(u, 'owner_account', None)
        email = (self.request.data.get('email') or '').strip().lower()
        username = (self.request.data.get('username') or email).strip()
        name = (self.request.data.get('name') or username).strip()
        mobile = (self.request.data.get('mobile') or '').strip()
        password = (self.request.data.get('password') or '').strip() or 'TeamPass123!'
        staff_type = (self.request.data.get('staff_type') or 'custom').strip()
        staff_role_id = self.request.data.get('staff_role')
        staff_role = StaffRole.objects.filter(id=staff_role_id).first() if staff_role_id else None
        is_approved = self.request.data.get('is_approved', True)
        if isinstance(is_approved, str):
            is_approved = is_approved.lower() in ('true', '1', 'yes', 'approved')
        perms = self.request.data.get('permissions') or []
        if not perms and staff_role:
            perms = list(staff_role.allowed_sections or [])

        member_user = User.objects.filter(email__iexact=email).first() or (User.objects.filter(username__iexact=username).first() if username else None)
        if not member_user and (email or username):
            parts = name.split(' ', 1)
            member_user = User.objects.create_user(
                username=username or email,
                email=email or username,
                password=password,
                first_name=parts[0] if parts else '',
                last_name=parts[1] if len(parts) > 1 else '',
                is_staff=(scope == 'admin'),
                is_active=bool(is_approved),
            )
            UserProfile.objects.create(
                user=member_user,
                role='admin' if scope == 'admin' else 'owner',
                phone=mobile,
            )
        elif member_user and scope == 'admin':
            member_user.is_staff = True
            member_user.is_active = bool(is_approved)
            if self.request.data.get('password'):
                member_user.set_password(password)
            member_user.save()

        serializer.save(
            scope=scope,
            owner=owner,
            user=member_user,
            name=name,
            email=email or username,
            mobile=mobile,
            staff_type=staff_type,
            staff_role=staff_role,
            role_title=staff_role.name if staff_role else (self.request.data.get('role_title') or staff_type.upper()),
            permissions=perms,
            is_approved=bool(is_approved),
        )

    def perform_update(self, serializer):
        u = self.request.user
        inst = self.get_object()
        if inst.scope == 'admin' and not user_has_section(u, 'staff-management'):
            from rest_framework.exceptions import PermissionDenied
            raise PermissionDenied('You do not have permission to update Super Admin staff.')
        updated = serializer.save()
        if updated.user and updated.scope == 'admin':
            new_pw = (self.request.data.get('password') or '').strip()
            if new_pw:
                updated.user.set_password(new_pw)
            updated.user.is_active = bool(updated.is_active and updated.is_approved)
            updated.user.save()

    @action(detail=True, methods=['post'], url_path='toggle-approval')
    def toggle_approval(self, request, pk=None):
        if not user_has_section(request.user, 'staff-management'):
            return Response({'error': 'Forbidden'}, status=status.HTTP_403_FORBIDDEN)
        tm = self.get_object()
        tm.is_approved = not tm.is_approved
        tm.save(update_fields=['is_approved'])
        if tm.user:
            tm.user.is_active = bool(tm.is_active and tm.is_approved)
            tm.user.save(update_fields=['is_active'])
        return Response({'id': tm.id, 'is_approved': tm.is_approved})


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
        if self.action in ('approve', 'reject', 'revert', 'review_fields'):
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

    def create(self, request, *args, **kwargs):
        from colleges.models import BoardingSchool, College
        from .field_approvals import (
            create_field_approvals_for_submission,
            diff_institution_fields,
            notify_super_admins,
        )

        u = request.user
        owner = getattr(u, 'owner_account', None)
        if not owner:
            tm = TeamMember.objects.filter(user=u, scope='owner', is_active=True).first()
            owner = tm.owner if tm else None
        if not owner:
            owner = InstitutionOwner.objects.create(user=u, organization_name=u.get_full_name() or u.username)

        req_data = dict(request.data)
        payload = req_data.get('payload') if isinstance(req_data.get('payload'), dict) else {}
        target_type = str(req_data.get('target_type') or 'profile').strip()

        # Resolve target live institution if editing an existing school/college
        live_inst = None
        kind = None
        proposed = None
        if isinstance(payload.get('boarding_schools'), list) and payload['boarding_schools']:
            proposed = dict(payload['boarding_schools'][0])
            kind = 'boarding_school'
        elif isinstance(payload.get('colleges'), list) and payload['colleges']:
            proposed = dict(payload['colleges'][0])
            kind = 'college'
        elif target_type in ('profile', 'college', 'boarding_school'):
            proposed = dict(payload)
            kind = payload.get('institution_kind') or ('boarding_school' if target_type == 'boarding_school' else 'college')

        if proposed is not None and kind in ('college', 'boarding_school'):
            inst_id = payload.get('institution_id') or proposed.get('id')
            regs = owner.registrations.filter(status='approved').select_related('college', 'boarding_school')
            for reg in regs:
                cand = reg.boarding_school if kind == 'boarding_school' else (reg.college or reg.boarding_school)
                if cand and (not inst_id or str(cand.id) == str(inst_id)):
                    live_inst = cand
                    kind = 'boarding_school' if hasattr(cand, 'boards') else 'college'
                    break
            if not live_inst and inst_id and str(inst_id).isdigit():
                live_inst = (
                    BoardingSchool.objects.filter(id=int(inst_id)).first()
                    if kind == 'boarding_school'
                    else College.objects.filter(id=int(inst_id)).first()
                )

        if live_inst is not None and proposed is not None:
            diffs = diff_institution_fields(live_inst, proposed, kind=kind)
            if not diffs:
                return Response(
                    {
                        'changed_count': 0,
                        'changed_fields': [],
                        'message': 'No changes detected compared to the currently approved profile.',
                    },
                    status=status.HTTP_200_OK,
                )
            # Store ONLY changed keys on the change request so unchanged fields are never submitted
            slim_proposed = {d['field_name']: d['submitted_value'] for d in diffs}
            slim_payload = {
                'institution_id': live_inst.id,
                'institution_kind': kind,
                'institution_slug': getattr(live_inst, 'slug', ''),
                'changed_keys': [d['field_name'] for d in diffs],
            }
            if kind == 'boarding_school':
                slim_payload['boarding_schools'] = [slim_proposed]
            else:
                slim_payload['colleges'] = [slim_proposed]
            req_data['payload'] = slim_payload
            if not req_data.get('title'):
                req_data['title'] = f'Profile Update: {live_inst.name} ({len(diffs)} field{"s" if len(diffs) != 1 else ""})'

            serializer = self.get_serializer(data=req_data)
            serializer.is_valid(raise_exception=True)
            obj = serializer.save(owner=owner, status='pending')
            created_recs = create_field_approvals_for_submission(
                owner=owner,
                inst=live_inst,
                kind=kind,
                submitted_payload=slim_proposed,
                change_request=obj,
            )
            AuditLog.objects.create(
                actor=u,
                action='owner_change_submitted',
                target_type=obj.target_type,
                target_id=str(obj.id),
                details={'title': obj.title, 'changed_fields': [r.field_name for r in created_recs]},
            )
            out = dict(serializer.data)
            out['changed_count'] = len(created_recs)
            out['changed_fields'] = [r.field_label for r in created_recs]
            return Response(out, status=status.HTTP_201_CREATED)

        serializer = self.get_serializer(data=req_data)
        serializer.is_valid(raise_exception=True)
        obj = serializer.save(owner=owner, status='pending')
        AuditLog.objects.create(
            actor=u,
            action='owner_change_submitted',
            target_type=obj.target_type,
            target_id=str(obj.id),
            details={'title': obj.title},
        )
        notify_super_admins(
            title=f'Owner Change Approval: {obj.title}',
            body=f'{owner.organization_name} submitted a {obj.target_type} update for Super Admin approval.',
            link='/super-admin?tab=approvals&sub=changes',
            dedup_key=f'owner_cr:{obj.id}',
            meta={'type': 'owner_change_request', 'change_request_id': obj.id, 'owner_name': owner.organization_name, 'status': 'pending'},
        )
        return Response(serializer.data, status=status.HTTP_201_CREATED)

    @action(detail=True, methods=['get'], url_path='diff')
    def diff(self, request, pk=None):
        """Return a human-readable field & section diff comparing current live data vs proposed payload."""
        from colleges.serializers import CollegeDetailSerializer, BoardingSchoolDetailSerializer

        cr = self.get_object()
        payload = cr.payload if isinstance(cr.payload, dict) else {}
        if isinstance(payload.get('colleges'), list) and payload['colleges']:
            proposed = dict(payload['colleges'][0])
            kind = 'college'
        elif isinstance(payload.get('boarding_schools'), list) and payload['boarding_schools']:
            proposed = dict(payload['boarding_schools'][0])
            kind = 'boarding_school'
        else:
            proposed = dict(payload)
            kind = payload.get('institution_kind') or 'college'

        live_inst = None
        inst_id = payload.get('institution_id')
        regs = cr.owner.registrations.filter(status='approved').select_related('college', 'boarding_school')
        for reg in regs:
            candidate = reg.boarding_school if kind == 'boarding_school' else (reg.college or reg.boarding_school)
            if candidate and (not inst_id or candidate.id == inst_id):
                live_inst = candidate
                break
        if not live_inst and regs.exists():
            first_reg = regs.first()
            live_inst = first_reg.college or first_reg.boarding_school
        if not live_inst:
            from colleges.models import College, BoardingSchool
            slug_val = proposed.get('slug') or payload.get('institution_slug') or ''
            name_val = proposed.get('name') or ''
            if kind == 'boarding_school':
                if inst_id:
                    live_inst = BoardingSchool.objects.filter(id=inst_id).first()
                if not live_inst and slug_val:
                    live_inst = BoardingSchool.objects.filter(slug=slug_val).first()
                if not live_inst and name_val:
                    live_inst = BoardingSchool.objects.filter(name__iexact=name_val).first()
            else:
                if inst_id:
                    live_inst = College.objects.filter(id=inst_id).first()
                if not live_inst and slug_val:
                    live_inst = College.objects.filter(slug=slug_val).first()
                if not live_inst and name_val:
                    live_inst = College.objects.filter(name__iexact=name_val).first()

        live = {}
        if live_inst:
            if hasattr(live_inst, 'boards'):
                live = BoardingSchoolDetailSerializer(live_inst).data
                kind = 'boarding_school'
            else:
                live = CollegeDetailSerializer(live_inst).data
                kind = 'college'

        META_KEYS = {'id', 'college', 'school', 'boarding_school', 'created_at', 'updated_at'}

        def _norm(val):
            if val is None or val == '' or val == [] or val == {}:
                return ''
            if isinstance(val, list):
                return [_norm(x) if isinstance(x, (dict, list)) else str(x).strip() for x in val]
            if isinstance(val, dict):
                return {
                    str(k): _norm(v)
                    for k, v in sorted(val.items())
                    if str(k) not in META_KEYS and v not in (None, '', [], {})
                }
            if isinstance(val, float) and val.is_integer():
                return str(int(val))
            return str(val).strip()

        SCALAR_FIELDS = [
            ('name', 'Official Name'),
            ('popular_name', 'Popular / Short Name'),
            ('slug', 'URL Slug'),
            ('institution_type', 'Institution Type'),
            ('ownership', 'Ownership'),
            ('affiliation', 'Affiliation'),
            ('established_year', 'Established Year'),
            ('boarding_type', 'Boarding Type'),
            ('gender_type', 'Gender Type'),
            ('grades_offered', 'Grades Offered'),
            ('streams', 'Streams'),
            ('specialties', 'Specialties'),
            ('accreditation', 'Accreditation'),
            ('boards', 'Boards'),
            ('sections', 'Sections'),
            ('city', 'City'),
            ('state', 'State'),
            ('locality', 'Locality'),
            ('address', 'Full Address'),
            ('pincode', 'Pincode'),
            ('phone', 'Phone'),
            ('email', 'Email'),
            ('website', 'Website'),
            ('highest_package_lpa', 'Highest Package (LPA)'),
            ('average_package_lpa', 'Average Package (LPA)'),
            ('median_package_lpa', 'Median Package (LPA)'),
            ('placement_percent', 'Placement %'),
            ('annual_fee_min_inr', 'Min Annual Fee (INR)'),
            ('annual_fee_max_inr', 'Max Annual Fee (INR)'),
            ('student_teacher_ratio', 'Student-Teacher Ratio'),
            ('campus_area_acres', 'Campus Area (Acres)'),
            ('logo_url', 'Logo URL'),
            ('cover_image_url', 'Cover Image URL'),
            ('description', 'About / Description'),
            ('about', 'About School'),
            ('campus_description', 'Campus & Infrastructure'),
        ]

        decisions = payload.get('field_decisions') if isinstance(payload.get('field_decisions'), dict) else {}
        explicit_changed = set(payload['changed_keys']) if isinstance(payload.get('changed_keys'), list) else None

        field_diffs = []
        seen_keys = set()
        for key, label in SCALAR_FIELDS:
            if key not in proposed and key not in live:
                continue
            seen_keys.add(key)
            old_v = live.get(key)
            new_v = proposed.get(key)
            if key not in proposed:
                continue
            changed = (key in explicit_changed) if explicit_changed is not None else (_norm(old_v) != _norm(new_v))
            field_diffs.append({
                'key': key,
                'label': label,
                'old_value': old_v,
                'new_value': new_v,
                'changed': changed,
                'decision': decisions.get(key),
            })

        SECTION_FIELDS = [
            ('courses', 'Courses & Programs'),
            ('fees', 'Fee Structure'),
            ('admissions', 'Admissions & Eligibility'),
            ('cutoffs', 'Cutoffs'),
            ('placements', 'Placements & Recruiters'),
            ('rankings', 'Rankings & Accreditations'),
            ('scholarships', 'Scholarships'),
            ('facilities', 'Campus Facilities'),
            ('faqs', 'FAQs'),
            ('contacts', 'Contacts'),
            ('images', 'Photos & Gallery'),
            ('gallery_urls', 'Gallery URLs'),
            ('documents', 'Documents & Brochures'),
            ('results', 'Board Results'),
            ('social_links', 'Social Links'),
        ]
        section_diffs = []
        for key, label in SECTION_FIELDS:
            if key not in proposed:
                continue
            seen_keys.add(key)
            old_items = live.get(key)
            new_items = proposed.get(key)
            changed = (key in explicit_changed) if explicit_changed is not None else (_norm(old_items) != _norm(new_items))
            old_count = len(old_items) if isinstance(old_items, (list, dict)) else (1 if old_items else 0)
            new_count = len(new_items) if isinstance(new_items, (list, dict)) else (1 if new_items else 0)
            section_diffs.append({
                'key': key,
                'label': label,
                'old_items': old_items,
                'new_items': new_items,
                'old_count': old_count,
                'new_count': new_count,
                'changed': changed,
                'decision': decisions.get(key),
            })

        # Any extra top-level scalar/object keys not in the standard lists
        IGNORED_KEYS = {'institution_id', 'institution_kind', 'institution_slug', 'canonical_key', 'colleges', 'boarding_schools', 'field_decisions', 'changed_keys', 'section', 'add_to_featured', 'featured_badge'}
        for key, new_v in proposed.items():
            if key in seen_keys or key in IGNORED_KEYS:
                continue
            old_v = live.get(key)
            changed = (key in explicit_changed) if explicit_changed is not None else (_norm(old_v) != _norm(new_v))
            field_diffs.append({
                'key': key,
                'label': key.replace('_', ' ').title(),
                'old_value': old_v,
                'new_value': new_v,
                'changed': changed,
                'decision': decisions.get(key),
            })

        return Response({
            'id': cr.id,
            'title': cr.title,
            'owner_name': cr.owner.organization_name,
            'owner_email': cr.owner.user.email,
            'target_type': cr.target_type,
            'status': cr.status,
            'created_at': cr.created_at,
            'institution_name': live.get('name') or proposed.get('name') or cr.owner.organization_name,
            'institution_kind': kind,
            'has_live': bool(live),
            'field_diffs': field_diffs,
            'section_diffs': section_diffs,
            'field_decisions': decisions,
        })

    @action(detail=True, methods=['post'], url_path='review-fields')
    def review_fields(self, request, pk=None):
        """Approve or reject individual changed fields/sections with per-field reasons."""
        from django.core.cache import cache
        from colleges.models import College, BoardingSchool
        from .views import _upsert_institution_row

        cr = self.get_object()
        decisions = request.data.get('decisions') or {}
        if not isinstance(decisions, dict) or not decisions:
            return Response({'error': 'decisions map is required.'}, status=400)

        payload = dict(cr.payload) if isinstance(cr.payload, dict) else {}
        payload['field_decisions'] = decisions

        approved_keys = {k for k, v in decisions.items() if isinstance(v, dict) and v.get('status') == 'approved'}
        rejected_items = [
            (k, str(v.get('reason') or 'Rejected by Super Admin').strip())
            for k, v in decisions.items()
            if isinstance(v, dict) and v.get('status') == 'rejected'
        ]

        # Extract proposed row
        if isinstance(payload.get('colleges'), list) and payload['colleges']:
            proposed = dict(payload['colleges'][0])
            kind = 'college'
        elif isinstance(payload.get('boarding_schools'), list) and payload['boarding_schools']:
            proposed = dict(payload['boarding_schools'][0])
            kind = 'boarding_school'
        else:
            proposed = dict(payload)
            kind = payload.get('institution_kind') or 'college'

        # Find target live institution
        regs = cr.owner.registrations.filter(status='approved').select_related('college', 'boarding_school')
        inst_id = payload.get('institution_id')
        live_inst = None
        for reg in regs:
            cand = reg.boarding_school if kind == 'boarding_school' else (reg.college or reg.boarding_school)
            if cand and (not inst_id or cand.id == inst_id):
                live_inst = cand
                break
        if not live_inst:
            slug_val = proposed.get('slug') or payload.get('institution_slug') or ''
            if kind == 'boarding_school':
                live_inst = (BoardingSchool.objects.filter(id=inst_id).first() if inst_id else None) or (
                    BoardingSchool.objects.filter(slug=slug_val).first() if slug_val else None
                )
            else:
                live_inst = (College.objects.filter(id=inst_id).first() if inst_id else None) or (
                    College.objects.filter(slug=slug_val).first() if slug_val else None
                )

        if approved_keys and live_inst:
            from django.db import transaction
            from colleges.serializers import CollegeDetailSerializer, BoardingSchoolDetailSerializer
            from .models import FieldApprovalRecord
            with transaction.atomic():
                if kind == 'boarding_school' or hasattr(live_inst, 'boards'):
                    base_data = BoardingSchoolDetailSerializer(live_inst).data
                    SCALAR_PRESERVE = (
                        'name', 'popular_name', 'slug', 'country', 'state', 'district', 'city', 'locality',
                        'address', 'pincode', 'latitude', 'longitude', 'website', 'phone', 'email',
                        'boards', 'boarding_type', 'gender_type', 'grades_offered', 'ownership',
                        'established_year', 'campus_area_acres', 'student_teacher_ratio',
                        'annual_fee_min_inr', 'annual_fee_max_inr', 'description', 'about',
                        'logo_url', 'cover_image_url', 'rating', 'is_verified',
                    )
                else:
                    base_data = CollegeDetailSerializer(live_inst).data
                    SCALAR_PRESERVE = (
                        'name', 'popular_name', 'slug', 'country', 'state', 'district', 'city', 'locality',
                        'address', 'pincode', 'latitude', 'longitude', 'website', 'phone', 'email',
                        'sections', 'streams', 'specialties', 'institution_type', 'ownership',
                        'established_year', 'affiliation', 'accreditation', 'description',
                        'campus_description', 'logo_url', 'cover_image_url',
                        'highest_package_lpa', 'average_package_lpa', 'median_package_lpa',
                        'placement_percent', 'rating', 'is_verified',
                    )
                filtered = {'canonical_key': live_inst.canonical_key}
                for sk in SCALAR_PRESERVE:
                    if sk in base_data:
                        filtered[sk] = base_data[sk]
                for k in approved_keys:
                    if k in proposed:
                        filtered[k] = proposed[k]
                secs = payload.get('sections') or getattr(live_inst, 'sections', None) or ['engineering']
                target_sec = 'boarding_school' if kind == 'boarding_school' else (secs[0] if isinstance(secs, list) and secs else 'engineering')
                _upsert_institution_row(filtered, target_section=target_sec, update_existing=True)
                FieldApprovalRecord.objects.filter(change_request=cr, field_name__in=approved_keys).update(
                    status='approved', reviewed_by=request.user, reviewed_at=timezone.now()
                )
            cache.clear()

        if rejected_items:
            from .models import FieldApprovalRecord
            for rk, rreason in rejected_items:
                FieldApprovalRecord.objects.filter(change_request=cr, field_name=rk).update(
                    status='rejected', admin_remarks=rreason, reviewed_by=request.user, reviewed_at=timezone.now()
                )

        if approved_keys and not rejected_items:
            cr.status = 'approved'
            cr.rejection_reason = ''
        elif rejected_items and not approved_keys:
            cr.status = 'rejected'
            cr.rejection_reason = '; '.join([f"{k.replace('_', ' ').title()}: {r}" for k, r in rejected_items])
        else:
            cr.status = 'approved'
            cr.rejection_reason = 'Partial approval — Rejected: ' + '; '.join(
                [f"{k.replace('_', ' ').title()}: {r}" for k, r in rejected_items]
            )
        cr.payload = payload
        cr.reviewed_by = request.user
        cr.save(update_fields=['status', 'rejection_reason', 'payload', 'reviewed_by', 'updated_at'])

        AuditLog.objects.create(
            actor=request.user,
            action='owner_change_field_reviewed',
            target_type=cr.target_type,
            target_id=str(cr.id),
            details={
                'title': cr.title,
                'approved_fields': sorted(approved_keys),
                'rejected_fields': [{'field': k, 'reason': r} for k, r in rejected_items],
            },
        )
        summary_lines = []
        if approved_keys:
            summary_lines.append(f"Approved ({len(approved_keys)}): {', '.join(k.replace('_', ' ').title() for k in sorted(approved_keys))}")
        if rejected_items:
            summary_lines.append('Rejected: ' + '; '.join([f"{k.replace('_', ' ').title()} ({r})" for k, r in rejected_items]))
        summary_msg = ' | '.join(summary_lines) or 'Reviewed by Super Admin.'

        self._notify_owner(
            cr,
            title=f'Change Review Update: {cr.title}',
            body=summary_msg,
            subject=f'AdmissionQuest Change Review: {cr.title}',
            html=f'<p>Your change request <strong>{cr.title}</strong> was reviewed:</p><p>{summary_msg}</p>',
        )
        return Response({
            'status': cr.status,
            'approved_count': len(approved_keys),
            'rejected_count': len(rejected_items),
            'rejection_reason': cr.rejection_reason,
        })

    def _notify_owner(self, cr, title: str, body: str, subject: str, html: str):
        from .field_approvals import create_dedup_notification
        recipients = set()
        if cr.owner and cr.owner.user:
            recipients.add(cr.owner.user)
        for tm in TeamMember.objects.select_related('user').filter(owner=cr.owner, scope='owner', is_active=True):
            if tm.user:
                recipients.add(tm.user)
        payload = cr.payload if isinstance(cr.payload, dict) else {}
        inst_id = payload.get('institution_id')
        if inst_id:
            kind = payload.get('institution_kind') or 'college'
            reg_qs = InstitutionRegistration.objects.filter(status='approved').select_related('owner__user')
            reg_qs = reg_qs.filter(boarding_school_id=inst_id) if kind == 'boarding_school' else reg_qs.filter(college_id=inst_id)
            for reg in reg_qs:
                if reg.owner and reg.owner.user:
                    recipients.add(reg.owner.user)
        for u in recipients:
            create_dedup_notification(
                user=u,
                title=title,
                body=body,
                link='/owner/approvals',
                dedup_key=f'cr_owner_notify:{cr.id}:{u.id}:{timezone.now().strftime("%Y%m%d%H%M")}',
            )
        to_email = (cr.owner.user.email if cr.owner and cr.owner.user else '') or (
            cr.owner.registrations.exclude(contact_email='').values_list('contact_email', flat=True).first() or ''
        )
        if to_email:
            res = send_email(to_email=to_email, subject=subject, html_content=html)
            EmailSendLog.objects.create(
                template_key=f'change_request_{cr.status}',
                template_name='Owner Change Request Update',
                to_email=to_email,
                subject=subject[:255],
                status='sent' if res.get('sent') else (res.get('mode') or 'failed'),
                provider_mode=str(res.get('provider') or res.get('mode') or 'smtp'),
                error=str(res.get('error') or '')[:500],
                is_test=False,
            )

    @action(detail=True, methods=['post'], url_path='approve')
    def approve(self, request, pk=None):
        from django.core.cache import cache
        from colleges.models import CollegeImage, BoardingSchoolImage
        from .views import _upsert_institution_row
        cr = self.get_object()
        cr.status = 'approved'
        cr.reviewed_by = request.user
        cr.rejection_reason = ''
        cr.save(update_fields=['status', 'reviewed_by', 'rejection_reason', 'updated_at'])

        # Apply approved changes immediately to the owner's approved institutions
        payload = cr.payload if isinstance(cr.payload, dict) else {}
        if cr.target_type == 'owner_profile':
            owner_u = cr.owner.user
            if payload.get('name'):
                owner_u.first_name = str(payload['name']).strip()[:150]
                owner_u.save(update_fields=['first_name'])
            prof = getattr(owner_u, 'profile', None)
            if prof:
                if payload.get('phone') is not None:
                    prof.phone = str(payload['phone']).strip()[:32]
                if payload.get('avatar_url') is not None:
                    prof.avatar_url = str(payload['avatar_url']).strip()
                prof.save()
            if payload.get('organization_name'):
                cr.owner.organization_name = str(payload['organization_name']).strip()
            if payload.get('designation') is not None:
                cr.owner.designation = str(payload['designation']).strip()
            cr.owner.save()
        regs = cr.owner.registrations.filter(status='approved').select_related('college', 'boarding_school')

        if isinstance(payload.get('colleges'), list) and payload['colleges']:
            secs = payload.get('sections') or ['engineering']
            target_sec = secs[0] if isinstance(secs, list) and secs else 'engineering'
            for row in payload['colleges']:
                if isinstance(row, dict):
                    row_copy = dict(row)
                    for reg in regs:
                        if reg.college and (not payload.get('institution_id') or reg.college.id == payload.get('institution_id')):
                            row_copy['canonical_key'] = reg.college.canonical_key
                            break
                    _upsert_institution_row(row_copy, target_section=target_sec, update_existing=True)
        elif isinstance(payload.get('boarding_schools'), list) and payload['boarding_schools']:
            for row in payload['boarding_schools']:
                if isinstance(row, dict):
                    row_copy = dict(row)
                    for reg in regs:
                        if reg.boarding_school and (not payload.get('institution_id') or reg.boarding_school.id == payload.get('institution_id')):
                            row_copy['canonical_key'] = reg.boarding_school.canonical_key
                            break
                    _upsert_institution_row(row_copy, target_section='boarding_school', update_existing=True)
        else:
            for reg in regs:
                inst = reg.college or reg.boarding_school
                if not inst:
                    continue
                for field in (
                    'name', 'popular_name', 'institution_type', 'affiliation', 'ownership',
                    'description', 'campus_description', 'website', 'phone', 'email',
                    'address', 'city', 'state', 'pincode', 'locality',
                    'logo_url', 'cover_image_url', 'boarding_type', 'gender_type', 'grades_offered',
                ):
                    if field in payload and payload[field] not in (None, '') and hasattr(inst, field):
                        setattr(inst, field, payload[field])
                if payload.get('established_year') and hasattr(inst, 'established_year'):
                    try:
                        inst.established_year = int(payload['established_year'])
                    except Exception:
                        pass
                if reg.college:
                    for num_fld in ('highest_package_lpa', 'average_package_lpa', 'placement_percent'):
                        if payload.get(num_fld) not in (None, '') and hasattr(inst, num_fld):
                            try:
                                setattr(inst, num_fld, float(payload[num_fld]))
                            except Exception:
                                pass
                if reg.boarding_school:
                    if payload.get('about') or payload.get('announcement') or payload.get('details'):
                        ann = str(payload.get('announcement') or payload.get('details') or payload.get('about') or '').strip()
                        if ann:
                            inst.about = ann if not getattr(inst, 'about', '') or cr.target_type != 'announcements' else f"{inst.about}\n\n[Update] {ann}".strip()[:4000]
                    if payload.get('annual_fee_min_inr'):
                        inst.annual_fee_min_inr = int(payload['annual_fee_min_inr'])
                    if payload.get('annual_fee_max_inr'):
                        inst.annual_fee_max_inr = int(payload['annual_fee_max_inr'])
                    if isinstance(payload.get('results'), list) and payload['results']:
                        inst.results = payload['results']
                    elif payload.get('results'):
                        inst.results = [str(payload['results']).strip()]
                if reg.college:
                    ann_text = str(payload.get('announcement') or (payload.get('details') if cr.target_type in ('announcements', 'results') else '') or '').strip()
                    if ann_text and hasattr(inst, 'description'):
                        existing_desc = (inst.description or '').strip()
                        inst.description = f"{existing_desc}\n\n[{cr.target_type.title()}] {ann_text}".strip()[:4000]
                inst.save()
                if 'gallery_urls' in payload and isinstance(payload.get('gallery_urls'), list):
                    clean_urls = [str(u).strip() for u in payload['gallery_urls'] if str(u).strip()]
                    if reg.college:
                        CollegeImage.objects.filter(college=reg.college, kind='gallery').exclude(url__in=clean_urls).delete()
                        for u_str in clean_urls:
                            CollegeImage.objects.get_or_create(college=reg.college, kind='gallery', url=u_str)
                    elif reg.boarding_school:
                        BoardingSchoolImage.objects.filter(school=reg.boarding_school, kind='gallery').exclude(url__in=clean_urls).delete()
                        for u_str in clean_urls:
                            BoardingSchoolImage.objects.get_or_create(school=reg.boarding_school, kind='gallery', url=u_str)
        cache.clear()

        AuditLog.objects.create(
            actor=request.user,
            action='owner_change_approved',
            target_type=cr.target_type,
            target_id=str(cr.id),
            details={'title': cr.title, 'owner': cr.owner.organization_name},
        )
        changed_summary = ', '.join(
            k.replace('_', ' ').title()
            for k in (payload.get('colleges', [{}])[0].keys() if isinstance(payload.get('colleges'), list) and payload.get('colleges') else payload.keys())
            if k not in ('institution_id', 'institution_kind', 'institution_slug', 'canonical_key', 'sections', 'field_decisions')
        )[:240]
        self._notify_owner(
            cr,
            title=f'Change Approved: {cr.title}',
            body=f'Approved and published live: {changed_summary or cr.title}.',
            subject=f'AdmissionQuest Change Approved: {cr.title}',
            html=f'<p>Your change request <strong>{cr.title}</strong> has been approved by Super Admin and is now live.</p><p><strong>Approved items:</strong> {changed_summary or cr.title}</p>',
        )
        return Response({'status': 'approved'})

    @action(detail=True, methods=['post'], url_path='reject')
    def reject(self, request, pk=None):
        reason = (request.data.get('reason') or request.data.get('rejection_reason') or '').strip()
        cr = self.get_object()
        cr.status = 'rejected'
        cr.rejection_reason = reason or 'Rejected by Super Admin'
        cr.reviewed_by = request.user
        cr.save(update_fields=['status', 'rejection_reason', 'reviewed_by', 'updated_at'])
        AuditLog.objects.create(
            actor=request.user,
            action='owner_change_rejected',
            target_type=cr.target_type,
            target_id=str(cr.id),
            details={'title': cr.title, 'reason': reason},
        )
        self._notify_owner(
            cr,
            title=f'Change Rejected: {cr.title}',
            body=f'Reason: {cr.rejection_reason}',
            subject=f'AdmissionQuest Change Rejected: {cr.title}',
            html=f'<p>Your change request <strong>{cr.title}</strong> was rejected.</p><p><strong>Reason:</strong> {cr.rejection_reason}</p>',
        )
        return Response({'status': 'rejected', 'rejection_reason': cr.rejection_reason})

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
