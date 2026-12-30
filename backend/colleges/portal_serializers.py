from rest_framework import serializers
from .models import (
    CounsellingLead, BDMLead, LeadEvent, LeadStageConfig, LeadTemplate,
    SavedInstitution, CampusVisit, InstitutionApplication, InstitutionReview,
    SubscriptionPlan, InstitutionSubscription, PaymentRecord, InvoiceRecord, RefundRecord,
)


class LeadEventSerializer(serializers.ModelSerializer):
    actor_name = serializers.CharField(source='actor.username', read_only=True, default='System')

    class Meta:
        model = LeadEvent
        fields = '__all__'
        read_only_fields = ['lead', 'actor']


class LeadStageConfigSerializer(serializers.ModelSerializer):
    class Meta:
        model = LeadStageConfig
        fields = '__all__'


class LeadTemplateSerializer(serializers.ModelSerializer):
    class Meta:
        model = LeadTemplate
        fields = '__all__'


class EnhancedLeadSerializer(serializers.ModelSerializer):
    events = LeadEventSerializer(many=True, read_only=True)
    college_name = serializers.CharField(source='college.name', read_only=True, default='')
    boarding_school_name = serializers.CharField(source='boarding_school.name', read_only=True, default='')
    college_slug = serializers.CharField(source='college.slug', read_only=True, default='')
    boarding_school_slug = serializers.CharField(source='boarding_school.slug', read_only=True, default='')
    assigned_staff_name = serializers.CharField(source='assigned_staff.name', read_only=True, default='')
    owner_is_paid = serializers.SerializerMethodField()
    owner_plan_name = serializers.SerializerMethodField()

    def _get_owner_sub(self, obj):
        from django.utils import timezone
        from django.db.models import Q
        owner = obj.assigned_owner
        if not owner and obj.college_id:
            reg = obj.college.owner_claims.filter(status='approved').select_related('owner').first()
            owner = reg.owner if reg else None
        if not owner and obj.boarding_school_id:
            reg = obj.boarding_school.owner_claims.filter(status='approved').select_related('owner').first()
            owner = reg.owner if reg else None
        if not owner:
            return None
        now = timezone.now()
        return (
            InstitutionSubscription.objects.filter(owner=owner, status='active', plan__price_inr__gt=0)
            .filter(Q(expires_at__isnull=True) | Q(expires_at__gt=now))
            .select_related('plan')
            .order_by('-expires_at', '-id')
            .first()
        )

    def get_owner_is_paid(self, obj) -> bool:
        return bool(self._get_owner_sub(obj))

    def get_owner_plan_name(self, obj) -> str:
        sub = self._get_owner_sub(obj)
        return sub.plan.name if (sub and sub.plan) else 'Free / Unpaid'

    def to_internal_value(self, data):
        if isinstance(data, dict):
            data = dict(data)
            if isinstance(data.get('stream_interest'), str):
                data['stream_interest'] = data['stream_interest'][:100]
            if isinstance(data.get('phone'), str):
                data['phone'] = data['phone'][:50]
            if isinstance(data.get('source'), str):
                data['source'] = data['source'][:64]
            if isinstance(data.get('city_preference'), str):
                data['city_preference'] = data['city_preference'][:100]
            if isinstance(data.get('budget_range'), str):
                data['budget_range'] = data['budget_range'][:100]
        return super().to_internal_value(data)

    class Meta:
        model = CounsellingLead
        fields = '__all__'


class BDMLeadSerializer(serializers.ModelSerializer):
    assigned_staff_name = serializers.CharField(source='assigned_staff.name', read_only=True, default='')
    status_label = serializers.CharField(source='get_status_display', read_only=True)

    class Meta:
        model = BDMLead
        fields = '__all__'


class SavedInstitutionSerializer(serializers.ModelSerializer):
    institution_name = serializers.SerializerMethodField()
    institution_slug = serializers.SerializerMethodField()
    institution_kind = serializers.SerializerMethodField()
    city = serializers.SerializerMethodField()
    state = serializers.SerializerMethodField()
    rating = serializers.SerializerMethodField()
    fee_summary = serializers.SerializerMethodField()

    class Meta:
        model = SavedInstitution
        fields = [
            'id', 'user', 'college', 'boarding_school', 'in_compare', 'created_at',
            'institution_name', 'institution_slug', 'institution_kind', 'city', 'state', 'rating', 'fee_summary',
        ]
        read_only_fields = ['user']

    def _inst(self, obj):
        return obj.college or obj.boarding_school

    def get_institution_name(self, obj):
        inst = self._inst(obj)
        return inst.name if inst else ''

    def get_institution_slug(self, obj):
        inst = self._inst(obj)
        return inst.slug if inst else ''

    def get_institution_kind(self, obj):
        return 'college' if obj.college_id else 'boarding_school'

    def get_city(self, obj):
        inst = self._inst(obj)
        return inst.city if inst else ''

    def get_state(self, obj):
        inst = self._inst(obj)
        return inst.state if inst else ''

    def get_rating(self, obj):
        inst = self._inst(obj)
        return inst.rating if inst else None

    def get_fee_summary(self, obj):
        if obj.boarding_school:
            mn = obj.boarding_school.annual_fee_min_inr
            return f"₹{mn:,}/yr" if mn else 'On request'
        if obj.college:
            f = obj.college.fees.first()
            if f and (f.annual_fee_min_inr or f.amount_min_inr):
                return f"₹{(f.annual_fee_min_inr or f.amount_min_inr):,}/yr"
        return 'On request'


class CampusVisitSerializer(serializers.ModelSerializer):
    institution_name = serializers.SerializerMethodField()
    institution_slug = serializers.SerializerMethodField()

    class Meta:
        model = CampusVisit
        fields = '__all__'
        read_only_fields = ['user']

    def get_institution_name(self, obj):
        inst = obj.college or obj.boarding_school
        return inst.name if inst else ''

    def get_institution_slug(self, obj):
        inst = obj.college or obj.boarding_school
        return inst.slug if inst else ''


class InstitutionApplicationSerializer(serializers.ModelSerializer):
    institution_name = serializers.SerializerMethodField()
    institution_slug = serializers.SerializerMethodField()
    institution_kind = serializers.SerializerMethodField()

    class Meta:
        model = InstitutionApplication
        fields = '__all__'
        read_only_fields = ['user']

    def get_institution_name(self, obj):
        inst = obj.college or obj.boarding_school
        return inst.name if inst else ''

    def get_institution_slug(self, obj):
        inst = obj.college or obj.boarding_school
        return inst.slug if inst else ''

    def get_institution_kind(self, obj):
        return 'college' if obj.college_id else 'boarding_school'


class InstitutionReviewSerializer(serializers.ModelSerializer):
    institution_name = serializers.SerializerMethodField()

    class Meta:
        model = InstitutionReview
        fields = '__all__'
        read_only_fields = ['user']
        extra_kwargs = {
            'reviewer_name': {'required': False, 'allow_blank': True},
            'reviewer_role': {'required': False, 'allow_blank': True},
        }

    def get_institution_name(self, obj):
        inst = obj.college or obj.boarding_school
        return inst.name if inst else ''


class SubscriptionPlanSerializer(serializers.ModelSerializer):
    subscribers_count = serializers.SerializerMethodField()

    class Meta:
        model = SubscriptionPlan
        fields = '__all__'

    def get_subscribers_count(self, obj):
        return obj.subscriptions.filter(status='active').count()


class InstitutionSubscriptionSerializer(serializers.ModelSerializer):
    plan_name = serializers.CharField(source='plan.name', read_only=True)
    plan_price = serializers.IntegerField(source='plan.price_inr', read_only=True)
    billing_cycle = serializers.CharField(source='plan.billing_cycle', read_only=True)
    owner_name = serializers.CharField(source='owner.organization_name', read_only=True)

    class Meta:
        model = InstitutionSubscription
        fields = '__all__'
        read_only_fields = ['owner']


class PaymentRecordSerializer(serializers.ModelSerializer):
    plan_name = serializers.CharField(source='plan.name', read_only=True, default='')
    owner_name = serializers.SerializerMethodField()

    class Meta:
        model = PaymentRecord
        fields = '__all__'
        read_only_fields = ['owner']

    def get_owner_name(self, obj):
        if obj.owner:
            return obj.owner.organization_name
        return obj.payer_name or 'Direct Online Payer'


class InvoiceRecordSerializer(serializers.ModelSerializer):
    owner_name = serializers.SerializerMethodField()
    transaction_id = serializers.CharField(source='payment.transaction_id', read_only=True)
    plan_name = serializers.CharField(source='payment.plan.name', read_only=True, default='')

    class Meta:
        model = InvoiceRecord
        fields = '__all__'

    def get_owner_name(self, obj):
        if obj.owner:
            return obj.owner.organization_name
        return obj.payer_name or 'Direct Online Payer'


class RefundRecordSerializer(serializers.ModelSerializer):
    transaction_id = serializers.CharField(source='payment.transaction_id', read_only=True)

    class Meta:
        model = RefundRecord
        fields = '__all__'
