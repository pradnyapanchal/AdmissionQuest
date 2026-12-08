from django.utils import timezone
from rest_framework import permissions, serializers, status, viewsets
from rest_framework.decorators import action
from rest_framework.response import Response

from .email_templates_service import (
    ensure_builtin_templates,
    html_to_plain_text,
    send_templated_email,
)
from .models import AuditLog, EmailSendLog, EmailTemplate


class IsSuperAdminOrStaff(permissions.BasePermission):
    def has_permission(self, request, view):
        u = request.user
        return bool(u and u.is_authenticated and (u.is_superuser or u.is_staff))


class EmailTemplateSerializer(serializers.ModelSerializer):
    class Meta:
        model = EmailTemplate
        fields = [
            'id', 'key', 'name', 'category', 'send_to', 'status',
            'subject', 'body_html', 'body_text', 'width',
            'version', 'versions', 'locked', 'allowed_roles',
            'created_at', 'updated_at',
        ]
        read_only_fields = ['id', 'version', 'versions', 'locked', 'created_at', 'updated_at']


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
        return Response(EmailTemplateSerializer(inst).data)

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
