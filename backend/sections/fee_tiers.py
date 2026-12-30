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


def apply_budget_filter(qs, budget, fee_field, alt_fee_field=None):
    """Filter a queryset by a budget value.
    Accepts a FeeTier slug (low / average / elite or any admin-created slug) and the old
    values (under_1l, 1_3l, 3l_plus) so existing links keep working."""
    from django.db.models import Q
    if not budget:
        return qs

    def _range_q(lo, hi, inclusive_hi=True):
        q = Q()
        if lo is not None:
            cond_main = Q(**{f'{fee_field}__gte': lo})
            if alt_fee_field:
                cond_main = cond_main | Q(**{f'{alt_fee_field}__gte': lo})
            q &= cond_main
        if hi is not None:
            op = 'lte' if inclusive_hi else 'lt'
            cond_hi = Q(**{f'{fee_field}__{op}': hi})
            if alt_fee_field:
                cond_hi = cond_hi | Q(**{f'{alt_fee_field}__{op}': hi})
            q &= cond_hi
        return q

    legacy = {
        'under_1l': (None, 100000, False),
        '1_3l': (100000, 300000, True),
        '3l_plus': (300000, None, True),
    }
    if budget in legacy:
        lo, hi, inc_hi = legacy[budget]
        if budget == '3l_plus':
            cond = Q(**{f'{fee_field}__gt': 300000})
            if alt_fee_field:
                cond = cond | Q(**{f'{alt_fee_field}__gt': 300000})
            return qs.filter(cond).distinct()
        return qs.filter(_range_q(lo, hi, inc_hi)).distinct()

    tier = FeeTier.objects.filter(slug=budget, is_active=True).first()
    if not tier:
        return qs
    lo_val = tier.min_lakh * LAKH
    hi_val = tier.max_lakh * LAKH if tier.max_lakh is not None else None
    return qs.filter(_range_q(lo_val, hi_val, False)).distinct()
