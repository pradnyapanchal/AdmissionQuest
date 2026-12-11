"""Editable Low / Average / Elite fee brackets (FeeTier) - serializer, API view and filter helper."""
from decimal import Decimal

from rest_framework import serializers, viewsets
from accounts.permissions import IsSuperAdminOrReadOnly

from .models import FeeTier

LAKH = Decimal('100000')


class FeeTierSerializer(serializers.ModelSerializer):
    label = serializers.SerializerMethodField()

    class Meta:
        model = FeeTier
        fields = ['id', 'name', 'slug', 'min_lakh', 'max_lakh', 'sort_order', 'is_active', 'label']

    def get_label(self, obj):
        lo = f"{obj.min_lakh:g}"
        if obj.max_lakh is None:
            return f"{obj.name} (₹{lo}L+)"
        return f"{obj.name} (₹{lo}–{obj.max_lakh:g}L)"


class FeeTierViewSet(viewsets.ModelViewSet):
    """GET is public (active tiers only for non-admins). Writes need Super Admin."""
    serializer_class = FeeTierSerializer
    permission_classes = [IsSuperAdminOrReadOnly]
    pagination_class = None

    def get_queryset(self):
        qs = FeeTier.objects.all()
        user = getattr(self.request, 'user', None)
        is_admin = bool(user and user.is_authenticated and (user.is_superuser or user.is_staff))
        if not is_admin:
            qs = qs.filter(is_active=True)
        return qs


def apply_budget_filter(qs, budget, fee_field):
    """Filter a queryset by a budget value.
    Accepts a FeeTier slug (low / average / elite or any admin-created slug) and the old
    values (under_1l, 1_3l, 3l_plus) so existing links keep working."""
    if not budget:
        return qs
    legacy = {
        'under_1l': (None, 100000, 'lt'),
        '1_3l': (100000, 300000, 'lte'),
        '3l_plus': (300000, None, 'gt'),
    }
    if budget in legacy:
        lo, hi, mode = legacy[budget]
        if lo is not None:
            qs = qs.filter(**{f'{fee_field}__gte' if mode == 'lte' else f'{fee_field}__gt': lo})
        if hi is not None:
            qs = qs.filter(**{f'{fee_field}__lt' if mode == 'lt' else f'{fee_field}__lte': hi})
        return qs.distinct()
    tier = FeeTier.objects.filter(slug=budget, is_active=True).first()
    if not tier:
        return qs
    qs = qs.filter(**{f'{fee_field}__gte': tier.min_lakh * LAKH})
    if tier.max_lakh is not None:
        qs = qs.filter(**{f'{fee_field}__lt': tier.max_lakh * LAKH})
    return qs.distinct()
