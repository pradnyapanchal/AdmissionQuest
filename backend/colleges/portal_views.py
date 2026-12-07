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

from accounts.models import AuditLog, InstitutionOwner, UserNotification
from accounts.permissions import IsOwnerOrAdmin, IsSuperUserOnly
from .models import (
    College, BoardingSchool,
    CounsellingLead, LeadEvent, LeadStageConfig, LeadTemplate,
    SavedInstitution, CampusVisit, InstitutionApplication, InstitutionReview,
    SubscriptionPlan, InstitutionSubscription, PaymentRecord, InvoiceRecord, RefundRecord,
)
from .portal_serializers import (
    EnhancedLeadSerializer, LeadStageConfigSerializer, LeadTemplateSerializer,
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


class CampusVisitViewSet(viewsets.ModelViewSet):
    serializer_class = CampusVisitSerializer
    permission_classes = [IsAuthenticated]
    pagination_class = StandardPagination

    def get_queryset(self):
        u = self.request.user
        qs = CampusVisit.objects.select_related('college', 'boarding_school')
        if u.is_superuser or u.is_staff:
            return qs
        owner = getattr(u, 'owner_account', None)
        if owner:
            owned_col_ids = list(owner.registrations.filter(status='approved', college__isnull=False).values_list('college_id', flat=True))
            owned_sch_ids = list(owner.registrations.filter(status='approved', boarding_school__isnull=False).values_list('boarding_school_id', flat=True))
            return qs.filter(Q(user=u) | Q(college_id__in=owned_col_ids) | Q(boarding_school_id__in=owned_sch_ids))
        return qs.filter(user=u)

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
        owner = getattr(u, 'owner_account', None)
        if owner:
            owned_col_ids = list(owner.registrations.filter(status='approved', college__isnull=False).values_list('college_id', flat=True))
            owned_sch_ids = list(owner.registrations.filter(status='approved', boarding_school__isnull=False).values_list('boarding_school_id', flat=True))
            return qs.filter(Q(user=u) | Q(college_id__in=owned_col_ids) | Q(boarding_school_id__in=owned_sch_ids))
        return qs.filter(user=u)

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
        if self.action in ('approve', 'reject', 'destroy', 'update', 'partial_update'):
            return [IsSuperUserOnly()]
        return [IsAuthenticated()]

    def get_queryset(self):
        qs = InstitutionReview.objects.select_related('college', 'boarding_school', 'user')
        u = self.request.user
        if u.is_authenticated and (u.is_superuser or u.is_staff):
            return qs
        college_id = self.request.query_params.get('college')
        school_id = self.request.query_params.get('boarding_school')
        if college_id:
            qs = qs.filter(college_id=college_id)
        if school_id:
            qs = qs.filter(boarding_school_id=school_id)
        if u.is_authenticated:
            owner = getattr(u, 'owner_account', None)
            if owner:
                return qs.filter(
                    Q(status='approved')
                    | Q(user=u)
                    | Q(college__in=owner.colleges.all())
                    | Q(boarding_school__in=owner.boarding_schools.all())
                ).distinct()
            return qs.filter(Q(status='approved') | Q(user=u))
        return qs.filter(status='approved')

    def perform_create(self, serializer):
        u = self.request.user
        if u.is_superuser or u.is_staff:
            st = (self.request.data.get('status') or 'approved').strip()
            serializer.save(user=u, status=st, is_verified_student=True)
        else:
            serializer.save(user=u, status='pending', is_verified_student=True)

    @action(detail=True, methods=['post'], url_path='helpful')
    def helpful(self, request, pk=None):
        rv = self.get_object()
        rv.helpful_count = (rv.helpful_count or 0) + 1
        rv.save(update_fields=['helpful_count'])
        return Response({'helpful_count': rv.helpful_count})

    @action(detail=True, methods=['post'], url_path='approve')
    def approve(self, request, pk=None):
        rv = self.get_object()
        rv.status = 'approved'
        rv.save(update_fields=['status'])
        return Response({'status': 'approved'})

    @action(detail=True, methods=['post'], url_path='reject')
    def reject(self, request, pk=None):
        rv = self.get_object()
        rv.status = 'rejected'
        rv.save(update_fields=['status'])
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

    def get_permissions(self):
        if self.action == 'create':
            return [AllowAny()]
        return [IsAuthenticated()]

    def get_queryset(self):
        u = self.request.user
        qs = CounsellingLead.objects.select_related('college', 'boarding_school').prefetch_related('events')
        if u.is_superuser or u.is_staff:
            return qs
        owner = getattr(u, 'owner_account', None)
        if owner:
            owned_col_ids = list(owner.registrations.filter(status='approved', college__isnull=False).values_list('college_id', flat=True))
            owned_sch_ids = list(owner.registrations.filter(status='approved', boarding_school__isnull=False).values_list('boarding_school_id', flat=True))
            return qs.filter(Q(assigned_owner=owner) | Q(college_id__in=owned_col_ids) | Q(boarding_school_id__in=owned_sch_ids) | Q(user=u))
        return qs.filter(user=u)

    def list(self, request, *args, **kwargs):
        queryset = self.filter_queryset(self.get_queryset())
        u = request.user
        is_free_owner = False
        if not (u.is_superuser or u.is_staff):
            owner = getattr(u, 'owner_account', None)
            if owner:
                has_paid = InstitutionSubscription.objects.filter(
                    owner=owner,
                    status='active',
                    expires_at__gt=timezone.now(),
                    plan__price_inr__gt=0,
                ).exists()
                if not has_paid:
                    is_free_owner = True

        if is_free_owner:
            queryset = queryset.order_by('-created_at')[:1]
            serializer = self.get_serializer(queryset, many=True)
            rows = []
            for item in serializer.data:
                row = dict(item)
                row['phone'] = 'Upgrade plan to view phone'
                row['email'] = 'Upgrade plan to view email'
                row['contact_locked'] = True
                rows.append(row)
            return Response({
                'count': len(rows),
                'plan_tier': 'free',
                'upgrade_required': True,
                'results': rows,
            })

        page = self.paginate_queryset(queryset)
        if page is not None:
            serializer = self.get_serializer(page, many=True)
            return self.get_paginated_response(serializer.data)
        serializer = self.get_serializer(queryset, many=True)
        return Response(serializer.data)

    def perform_create(self, serializer):
        u = self.request.user if self.request.user.is_authenticated else None
        lead = serializer.save(user=u)
        LeadEvent.objects.create(lead=lead, actor=u, event_type='created', message=f'Lead created via {lead.source}')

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
        owner = getattr(u, 'owner_account', None)
        return qs.filter(owner=owner) if owner else qs.none()

    @action(detail=False, methods=['post'], url_path='test-checkout')
    @transaction.atomic
    def test_checkout(self, request):
        """
        Testing Payment Checkout: activates the selected active plan immediately,
        logs a PaymentRecord (payment_method='test_sandbox'), and issues an InvoiceRecord.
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
        txn_id = f"TEST-{uuid.uuid4().hex[:10].upper()}"
        pay = PaymentRecord.objects.create(
            owner=owner,
            subscription=sub,
            plan=plan,
            amount_inr=plan.price_inr,
            payment_method='test_sandbox',
            transaction_id=txn_id,
            status='paid',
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
                if target_college and not FeaturedInstitution.objects.filter(college=target_college).exists():
                    sec = (target_college.sections or ['engineering'])[0]
                    FeaturedInstitution.objects.create(
                        college=target_college,
                        section=sec if sec in ('engineering', 'management', 'boarding_school') else 'engineering',
                        badge=f'{plan.name} Partner',
                        is_active=True,
                    )
                elif target_school and not FeaturedInstitution.objects.filter(boarding_school=target_school).exists():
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
            title=f'Subscription Activated: {plan.name}',
            body=f'Test payment {txn_id} succeeded. Invoice {inv.invoice_number} is ready.',
            link='/owner/billing',
        )
        return Response({
            'status': 'active',
            'subscription_id': sub.id,
            'transaction_id': txn_id,
            'invoice_number': inv.invoice_number,
            'plan': plan.name,
        }, status=status.HTTP_201_CREATED)


class PaymentRecordViewSet(viewsets.ReadOnlyModelViewSet):
    serializer_class = PaymentRecordSerializer
    permission_classes = [IsOwnerOrAdmin]

    def get_queryset(self):
        u = self.request.user
        qs = PaymentRecord.objects.select_related('plan', 'owner')
        if u.is_superuser or u.is_staff:
            return qs
        owner = getattr(u, 'owner_account', None)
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
        owner = getattr(u, 'owner_account', None)
        return qs.filter(owner=owner) if owner else qs.none()


class RefundRecordViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = RefundRecord.objects.select_related('payment').all()
    serializer_class = RefundRecordSerializer
    permission_classes = [IsSuperUserOnly]


class OwnerOverviewAPIView(views.APIView):
    permission_classes = [IsOwnerOrAdmin]

    def get(self, request):
        owner = getattr(request.user, 'owner_account', None)
        if not owner:
            return Response({
                'institutions': [], 'leads_count': 0, 'applications_count': 0,
                'visits_count': 0, 'reviews_count': 0, 'active_subscription': None,
            })
        regs = owner.registrations.select_related('college', 'boarding_school')
        col_ids = [r.college_id for r in regs if r.status == 'approved' and r.college_id]
        sch_ids = [r.boarding_school_id for r in regs if r.status == 'approved' and r.boarding_school_id]
        active_sub = owner.subscriptions.filter(status='active').select_related('plan').first()
        return Response({
            'owner': {
                'id': owner.id,
                'organization_name': owner.organization_name,
                'status': owner.status,
                'is_verified': owner.is_verified,
            },
            'registrations_count': regs.count(),
            'approved_count': len(col_ids) + len(sch_ids),
            'leads_count': CounsellingLead.objects.filter(Q(assigned_owner=owner) | Q(college_id__in=col_ids) | Q(boarding_school_id__in=sch_ids)).count(),
            'applications_count': InstitutionApplication.objects.filter(Q(college_id__in=col_ids) | Q(boarding_school_id__in=sch_ids)).count(),
            'visits_count': CampusVisit.objects.filter(Q(college_id__in=col_ids) | Q(boarding_school_id__in=sch_ids)).count(),
            'reviews_count': InstitutionReview.objects.filter(Q(college_id__in=col_ids) | Q(boarding_school_id__in=sch_ids)).count(),
            'active_subscription': InstitutionSubscriptionSerializer(active_sub).data if active_sub else None,
        })
