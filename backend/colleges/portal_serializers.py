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
    assigned_staff_name = serializers.CharField(source='assigned_staff.name', read_only=True, default='')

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
    owner_name = serializers.CharField(source='owner.organization_name', read_only=True)

    class Meta:
        model = PaymentRecord
        fields = '__all__'
        read_only_fields = ['owner']


class InvoiceRecordSerializer(serializers.ModelSerializer):
    owner_name = serializers.CharField(source='owner.organization_name', read_only=True)
    transaction_id = serializers.CharField(source='payment.transaction_id', read_only=True)
    plan_name = serializers.CharField(source='payment.plan.name', read_only=True, default='')

    class Meta:
        model = InvoiceRecord
        fields = '__all__'


class RefundRecordSerializer(serializers.ModelSerializer):
    transaction_id = serializers.CharField(source='payment.transaction_id', read_only=True)

    class Meta:
        model = RefundRecord
        fields = '__all__'
