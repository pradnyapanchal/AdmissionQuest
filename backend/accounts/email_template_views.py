from django.utils import timezone
from rest_framework import permissions, serializers, status, viewsets
from rest_framework.decorators import action
from rest_framework.response import Response

from .email_service import get_email_provider_status
from .email_templates_service import (
    ensure_builtin_templates,
    get_email_controls,
    html_to_plain_text,
    is_template_enabled,
    save_email_controls,
    send_templated_email,
)
from .models import AuditLog, EmailSendLog, EmailTemplate


class IsSuperAdminOrStaff(permissions.BasePermission):
    def has_permission(self, request, view):
        u = request.user
        return bool(u and u.is_authenticated and (u.is_superuser or u.is_staff))


class EmailTemplateSerializer(serializers.ModelSerializer):
    enabled = serializers.SerializerMethodField()
    cc_super_admin = serializers.SerializerMethodField()

    def _controls(self):
        if 'email_controls' not in self.context:
            self.context['email_controls'] = get_email_controls()
        return self.context['email_controls']

    def get_enabled(self, obj):
        return is_template_enabled(obj, self._controls())

    def get_cc_super_admin(self, obj):
        t_ctrl = (self._controls().get('templates') or {}).get(obj.key)
        return bool(t_ctrl.get('cc_super_admin')) if isinstance(t_ctrl, dict) else False

    class Meta:
        model = EmailTemplate
        fields = [
            'id', 'key', 'name', 'category', 'send_to', 'status',
            'subject', 'body_html', 'body_text', 'width',
            'version', 'versions', 'locked', 'allowed_roles',
            'enabled', 'cc_super_admin',
            'created_at', 'updated_at',
        ]
        read_only_fields = ['id', 'version', 'versions', 'locked', 'enabled', 'cc_super_admin', 'created_at', 'updated_at']


class EmailSendLogSerializer(serializers.ModelSerializer):
    sent_by_email = serializers.CharField(source='sent_by.email', read_only=True, default='')

    class Meta:
        model = EmailSendLog
        fields = [
            'id', 'template_key', 'template_name', 'to_email', 'subject',
            'status', 'provider_mode', 'error', 'is_test', 'context_preview',
            'sent_by_email', 'created_at',
        ]


class EmailTemplateViewSet(viewsets.ModelViewSet):
    serializer_class = EmailTemplateSerializer
    permission_classes = [IsSuperAdminOrStaff]

    def get_queryset(self):
        ensure_builtin_templates()
        qs = EmailTemplate.objects.all().order_by('id')
        category = (self.request.query_params.get('category') or '').strip()
        status_filter = (self.request.query_params.get('status') or '').strip()
        search = (self.request.query_params.get('search') or '').strip()
        if category and category.lower() != 'all':
            qs = qs.filter(category__iexact=category)
        if status_filter and status_filter.lower() != 'all':
            qs = qs.filter(status=status_filter)
        if search:
            from django.db.models import Q
            qs = qs.filter(Q(name__icontains=search) | Q(key__icontains=search) | Q(subject__icontains=search))
        return qs

    def perform_create(self, serializer):
        body_html = self.request.data.get('body_html') or ''
        body_text = self.request.data.get('body_text') or html_to_plain_text(body_html)
        obj = serializer.save(
            locked=False,
            version=1,
            versions=[],
            body_text=body_text,
            updated_by=self.request.user,
        )
        AuditLog.objects.create(
            actor=self.request.user,
            action='create_email_template',
            target_type='EmailTemplate',
            target_id=str(obj.id),
            details={'key': obj.key, 'name': obj.name},
        )

    def perform_update(self, serializer):
        inst = self.get_object()
        history = list(inst.versions or [])
        history.insert(0, {
            'version': inst.version,
            'subject': inst.subject,
            'body_html': inst.body_html,
            'body_text': inst.body_text,
            'width': inst.width,
            'saved_at': timezone.now().isoformat(),
            'saved_by': getattr(self.request.user, 'email', '') or str(self.request.user),
        })
        body_html = self.request.data.get('body_html', inst.body_html)
        body_text = self.request.data.get('body_text')
        if body_text is None:
            body_text = html_to_plain_text(body_html)
        obj = serializer.save(
            version=inst.version + 1,
            versions=history[:30],
            body_text=body_text,
            updated_by=self.request.user,
        )
        ctrl_patch = {}
        if 'enabled' in self.request.data:
            ctrl_patch['enabled'] = bool(self.request.data.get('enabled'))
        if 'cc_super_admin' in self.request.data:
            ctrl_patch['cc_super_admin'] = bool(self.request.data.get('cc_super_admin'))
        if 'send_to' in self.request.data:
            ctrl_patch['send_to'] = str(self.request.data.get('send_to') or obj.send_to)
        if ctrl_patch:
            save_email_controls({'templates': {obj.key: ctrl_patch}})
        AuditLog.objects.create(
            actor=self.request.user,
            action='update_email_template',
            target_type='EmailTemplate',
            target_id=str(obj.id),
            details={'key': obj.key, 'version': obj.version},
        )

    def destroy(self, request, *args, **kwargs):
        inst = self.get_object()
        if inst.locked:
            return Response(
                {'error': 'Built-in templates cannot be deleted. You can archive them instead.'},
                status=status.HTTP_400_BAD_REQUEST,
            )
        return super().destroy(request, *args, **kwargs)

    @action(detail=True, methods=['post'])
    def duplicate(self, request, pk=None):
        src = self.get_object()
        base_key = f'{src.key}_copy'
        key = base_key
        idx = 2
        while EmailTemplate.objects.filter(key=key).exists():
            key = f'{base_key}_{idx}'
            idx += 1
        dup = EmailTemplate.objects.create(
            key=key,
            name=f'{src.name} (Copy)',
            category=src.category,
            send_to=src.send_to,
            status='draft',
            subject=src.subject,
            body_html=src.body_html,
            body_text=src.body_text,
            width=src.width,
            version=1,
            versions=[],
            locked=False,
            allowed_roles=list(src.allowed_roles or []),
            updated_by=request.user,
        )
        return Response(EmailTemplateSerializer(dup).data, status=status.HTTP_201_CREATED)

    @action(detail=True, methods=['post'])
    def archive(self, request, pk=None):
        inst = self.get_object()
        inst.status = 'archived'
        inst.save(update_fields=['status', 'updated_at'])
        return Response(EmailTemplateSerializer(inst).data)

    @action(detail=True, methods=['post'])
    def restore(self, request, pk=None):
        inst = self.get_object()
        inst.status = 'active'
        inst.save(update_fields=['status', 'updated_at'])
        save_email_controls({'templates': {inst.key: {'enabled': True}}})
        return Response(EmailTemplateSerializer(inst).data)

    @action(detail=True, methods=['post'], url_path='toggle')
    def toggle(self, request, pk=None):
        inst = self.get_object()
        controls = get_email_controls()
        currently_enabled = is_template_enabled(inst, controls)
        next_enabled = bool(request.data.get('enabled')) if 'enabled' in request.data else (not currently_enabled)
        if next_enabled and inst.status != 'active':
            inst.status = 'active'
            inst.save(update_fields=['status', 'updated_at'])
        save_email_controls({'templates': {inst.key: {'enabled': next_enabled, 'send_to': inst.send_to}}})
        AuditLog.objects.create(
            actor=request.user,
            action='toggle_email_template',
            target_type='EmailTemplate',
            target_id=str(inst.id),
            details={'key': inst.key, 'enabled': next_enabled},
        )
        return Response(EmailTemplateSerializer(inst).data)

    @action(detail=False, methods=['get', 'post'], url_path='controls')
    def controls(self, request):
        if request.method == 'POST':
            updated = save_email_controls(request.data if isinstance(request.data, dict) else {})
            AuditLog.objects.create(
                actor=request.user,
                action='update_email_controls',
                target_type='EmailControls',
                target_id='email_controls_v1',
                details={'global_enabled': updated.get('global_enabled')},
            )
            return Response({'ok': True, 'controls': updated, 'provider_status': get_email_provider_status()})
        return Response({'controls': get_email_controls(), 'provider_status': get_email_provider_status()})

    @action(detail=True, methods=['post'], url_path='test-send')
    def test_send(self, request, pk=None):
        inst = self.get_object()
        to_email = (request.data.get('to_email') or getattr(request.user, 'email', '') or '').strip()
        if not to_email or '@' not in to_email:
            return Response({'error': 'Valid recipient email is required.'}, status=status.HTTP_400_BAD_REQUEST)
        res = send_templated_email(
            key=inst.key,
            to_email=to_email,
            context=request.data.get('context') if isinstance(request.data.get('context'), dict) else {},
            sent_by=request.user,
            is_test=True,
            override_subject=request.data.get('subject'),
            override_body_html=request.data.get('body_html'),
            override_width=request.data.get('width'),
        )
        return Response({'ok': True, 'result': res, 'to_email': to_email})

    @action(detail=False, methods=['post'], url_path='bulk-action')
    def bulk_action(self, request):
        ids = request.data.get('ids') or []
        act = (request.data.get('action') or '').strip()
        if not isinstance(ids, list) or not ids:
            return Response({'error': 'Select at least one template.'}, status=status.HTTP_400_BAD_REQUEST)
        qs = EmailTemplate.objects.filter(id__in=ids)
        count = 0
        if act in ('activate', 'restore'):
            count = qs.update(status='active')
        elif act == 'draft':
            count = qs.update(status='draft')
        elif act == 'archive':
            count = qs.update(status='archived')
        elif act == 'set_category':
            cat = (request.data.get('category') or '').strip()[:48]
            if not cat:
                return Response({'error': 'Category is required.'}, status=status.HTTP_400_BAD_REQUEST)
            count = qs.update(category=cat)
        elif act == 'delete':
            count, _ = qs.filter(locked=False).delete()
        else:
            return Response({'error': f'Unsupported bulk action: {act}'}, status=status.HTTP_400_BAD_REQUEST)
        AuditLog.objects.create(
            actor=request.user,
            action=f'bulk_email_template_{act}',
            target_type='EmailTemplate',
            target_id=','.join(str(i) for i in ids[:20]),
            details={'action': act, 'affected': count},
        )
        return Response({'ok': True, 'affected': count, 'action': act})

    @staticmethod
    def _resolve_recipients(audience: str, state: str, city: str, locality: str, category: str):
        from colleges.models import BoardingSchool, College, StudentLead
        from .models import InstitutionOwner, StudentProfile

        seen = {}
        aud = (audience or 'all').lower()
        st = (state or '').strip()
        ct = (city or '').strip()
        loc = (locality or '').strip()
        cat = (category or '').strip().lower()

        def add_rec(email, name, role, rec_state='', rec_city='', rec_loc='', rec_cat=''):
            em = (email or '').strip().lower()
            if not em or '@' not in em or em in seen:
                return
            seen[em] = {
                'email': em,
                'name': (name or em.split('@')[0]).strip(),
                'role': role,
                'state': rec_state or '',
                'city': rec_city or '',
                'locality': rec_loc or '',
                'category': rec_cat or '',
            }

        if aud in ('all', 'students'):
            sp_qs = StudentProfile.objects.select_related('user').filter(user__is_active=True)
            if st:
                sp_qs = sp_qs.filter(state__icontains=st)
            if ct:
                sp_qs = sp_qs.filter(city__icontains=ct)
            if cat and cat != 'all':
                sp_qs = sp_qs.filter(target_category__icontains=cat)
            for sp in sp_qs[:300]:
                add_rec(sp.user.email, sp.user.first_name or sp.user.username, 'Student', sp.state, sp.city, '', sp.target_category)

        if aud in ('all', 'leads'):
            lead_qs = StudentLead.objects.all()
            if ct:
                lead_qs = lead_qs.filter(city_preference__icontains=ct)
            if cat and cat != 'all':
                lead_qs = lead_qs.filter(stream_interest__icontains=cat)
            for ld in lead_qs[:300]:
                add_rec(ld.email, ld.name, 'Lead', '', ld.city_preference, '', ld.stream_interest)

        if aud in ('all', 'owners'):
            ow_qs = InstitutionOwner.objects.select_related('user').filter(user__is_active=True)
            for ow in ow_qs[:300]:
                reg = ow.registrations.first()
                r_st = getattr(reg, 'state', '') if reg else ''
                r_ct = getattr(reg, 'city', '') if reg else ''
                r_cat = getattr(reg, 'category', '') if reg else ''
                if st and st.lower() not in r_st.lower():
                    continue
                if ct and ct.lower() not in r_ct.lower():
                    continue
                if cat and cat != 'all' and cat not in r_cat.lower():
                    continue
                add_rec(ow.user.email, ow.organization_name or ow.user.first_name, 'Owner', r_st, r_ct, '', r_cat)

        if aud in ('all', 'institutions'):
            if not cat or cat in ('all', 'engineering', 'management', 'college'):
                c_qs = College.objects.exclude(email__isnull=True).exclude(email='')
                if st:
                    c_qs = c_qs.filter(state__icontains=st)
                if ct:
                    c_qs = c_qs.filter(city__icontains=ct)
                if loc:
                    c_qs = c_qs.filter(locality__icontains=loc)
                if cat in ('engineering', 'management'):
                    c_qs = c_qs.filter(section=cat)
                for c in c_qs[:300]:
                    add_rec(c.email, c.name, 'College', c.state, c.city, c.locality or '', c.section)
            if not cat or cat in ('all', 'boarding', 'boarding_school', 'school'):
                b_qs = BoardingSchool.objects.exclude(email__isnull=True).exclude(email='')
                if st:
                    b_qs = b_qs.filter(state__icontains=st)
                if ct:
                    b_qs = b_qs.filter(city__icontains=ct)
                if loc:
                    b_qs = b_qs.filter(locality__icontains=loc)
                for b in b_qs[:300]:
                    add_rec(b.email, b.name, 'Boarding School', b.state, b.city, b.locality or '', 'boarding_school')

        return list(seen.values())

    @action(detail=False, methods=['post'], url_path='audience-preview')
    def audience_preview(self, request):
        recs = self._resolve_recipients(
            audience=request.data.get('audience') or 'all',
            state=request.data.get('state') or '',
            city=request.data.get('city') or '',
            locality=request.data.get('locality') or '',
            category=request.data.get('category') or 'all',
        )
        return Response({'total': len(recs), 'sample': recs[:50]})

    @action(detail=True, methods=['post'], url_path='bulk-send')
    def bulk_send(self, request, pk=None):
        inst = self.get_object()
        recs = self._resolve_recipients(
            audience=request.data.get('audience') or 'all',
            state=request.data.get('state') or '',
            city=request.data.get('city') or '',
            locality=request.data.get('locality') or '',
            category=request.data.get('category') or 'all',
        )
        if not recs:
            return Response({'error': 'No recipients matched the selected State/City/Locality/Category filters.'}, status=status.HTTP_400_BAD_REQUEST)
        sent_count = 0
        failed_count = 0
        for rec in recs[:250]:
            res = send_templated_email(
                key=inst.key,
                to_email=rec['email'],
                to_name=rec['name'],
                context={
                    'student_name': rec['name'],
                    'owner_name': rec['name'],
                    'college_name': rec['name'] if rec['role'] in ('College', 'Boarding School') else 'AdmissionQuest Partner',
                    'profile_url': 'https://admissionquest.vercel.app',
                },
                sent_by=request.user,
                override_subject=request.data.get('subject'),
                override_body_html=request.data.get('body_html'),
                override_width=request.data.get('width'),
            )
            if res.get('sent'):
                sent_count += 1
            else:
                failed_count += 1
                last_err = res.get('error') or res.get('mode') or 'Delivery failed'
        AuditLog.objects.create(
            actor=request.user,
            action='bulk_send_email_campaign',
            target_type='EmailTemplate',
            target_id=str(inst.id),
            details={'key': inst.key, 'matched': len(recs), 'sent': sent_count, 'failed': failed_count},
        )
        return Response({
            'ok': sent_count > 0 or failed_count == 0,
            'matched': len(recs),
            'sent': sent_count,
            'failed': failed_count,
            'last_error': locals().get('last_err', ''),
        })


class EmailSendLogViewSet(viewsets.ReadOnlyModelViewSet):
    serializer_class = EmailSendLogSerializer
    permission_classes = [IsSuperAdminOrStaff]

    def get_queryset(self):
        qs = EmailSendLog.objects.select_related('sent_by').all().order_by('-created_at')
        key = (self.request.query_params.get('template_key') or '').strip()
        st = (self.request.query_params.get('status') or '').strip()
        q = (self.request.query_params.get('q') or '').strip()
        if key:
            qs = qs.filter(template_key=key)
        if st:
            qs = qs.filter(status=st)
        if q:
            from django.db.models import Q
            qs = qs.filter(Q(to_email__icontains=q) | Q(subject__icontains=q) | Q(template_name__icontains=q))
        return qs[:200]

    @action(detail=True, methods=['post'], url_path='retry')
    def retry(self, request, pk=None):
        log_row = EmailSendLog.objects.filter(pk=pk).first()
        if not log_row:
            return Response({'error': 'Email log entry not found.'}, status=status.HTTP_404_NOT_FOUND)
        res = send_templated_email(
            key=log_row.template_key,
            to_email=log_row.to_email,
            context=log_row.context_preview if isinstance(log_row.context_preview, dict) else {},
            sent_by=request.user,
            is_test=bool(log_row.is_test),
        )
        return Response({'ok': bool(res.get('sent')), 'result': res, 'to_email': log_row.to_email})
