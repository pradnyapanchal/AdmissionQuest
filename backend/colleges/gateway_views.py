import re
from django.utils import timezone
from rest_framework import serializers, status, viewsets
from rest_framework.decorators import action
from rest_framework.response import Response

from accounts.change_history_views import record_change_and_notify
from accounts.permissions import IsOwnerOrAdmin
from .models import PaymentGatewayConfig


def validate_gateway_payload(gateway: str, key_id: str, key_secret: str, upi_id: str, is_sandbox: bool):
    gw = (gateway or '').lower().strip()
    if gw == 'upi_manual':
        gw = 'upi'
    if gw == 'razorpay':
        if not key_id or not key_secret:
            return False, 'Razorpay requires both Key ID and Key Secret.'
        if is_sandbox and not key_id.startswith('rzp_test_'):
            return False, 'Razorpay Sandbox Key ID must start with "rzp_test_".'
        if not is_sandbox and not key_id.startswith('rzp_live_'):
            return False, 'Razorpay Live Key ID must start with "rzp_live_".'
    elif gw == 'stripe':
        if not key_id or not key_secret:
            return False, 'Stripe requires both Publishable Key and Secret Key.'
        if not (key_id.startswith('pk_test_') or key_id.startswith('pk_live_')):
            return False, 'Stripe Publishable Key must start with "pk_test_" or "pk_live_".'
    elif gw == 'upi':
        if not upi_id or not re.match(r'^[\w.\-]+@[\w.\-]+$', upi_id):
            return False, 'Valid UPI ID (e.g. institution@icici) is required.'
    elif gw in ('cashfree', 'payu'):
        if not key_id or not key_secret:
            return False, f'{gw.title()} requires both App/Merchant Key ID and Secret.'
    else:
        return False, f'Unsupported payment gateway "{gateway}".'
    return True, ''


class PaymentGatewaySerializer(serializers.ModelSerializer):
    owner_name = serializers.SerializerMethodField()
    key_secret_masked = serializers.SerializerMethodField()
    account_number_masked = serializers.SerializerMethodField()
    provider = serializers.CharField(source='gateway', read_only=True)

    class Meta:
        model = PaymentGatewayConfig
        fields = [
            'id', 'owner', 'owner_name', 'gateway', 'provider', 'display_name',
            'is_active', 'is_sandbox', 'key_id', 'key_secret', 'key_secret_masked',
            'webhook_secret', 'upi_id',
            'beneficiary_type', 'beneficiary_name', 'bank_name',
            'account_number', 'account_number_masked', 'ifsc_code', 'gstin',
            'settlement_cycle', 'supported_methods',
            'validation_status', 'last_error',
            'last_validated_at', 'created_at', 'updated_at',
        ]
        extra_kwargs = {
            'key_secret': {'write_only': True},
            'webhook_secret': {'write_only': True},
            'account_number': {'write_only': True},
        }

    def get_owner_name(self, obj):
        return obj.owner.organization_name if obj.owner else 'Platform Default'

    def get_key_secret_masked(self, obj):
        if not obj.key_secret:
            return ''
        return ('*' * max(4, len(obj.key_secret) - 4)) + obj.key_secret[-4:]

    def get_account_number_masked(self, obj):
        if not obj.account_number:
            return ''
        return ('*' * max(4, len(obj.account_number) - 4)) + obj.account_number[-4:]


class PaymentGatewayViewSet(viewsets.ModelViewSet):
    serializer_class = PaymentGatewaySerializer
    permission_classes = [IsOwnerOrAdmin]

    def get_queryset(self):
        u = self.request.user
        if u.is_superuser or u.is_staff:
            return PaymentGatewayConfig.objects.select_related('owner').all()
        owner = getattr(u, 'owner_account', None)
        if owner:
            return PaymentGatewayConfig.objects.filter(owner=owner)
        return PaymentGatewayConfig.objects.none()

    def create(self, request, *args, **kwargs):
        d = request.data.copy()
        if not d.get('gateway') and d.get('provider'):
            d['gateway'] = d['provider']
        if str(d.get('gateway', '')).lower().strip() == 'upi_manual':
            d['gateway'] = 'upi'
        u = request.user
        if not (u.is_superuser or u.is_staff):
            owner = getattr(u, 'owner_account', None)
            if not owner:
                return Response({'error': 'Owner account required.'}, status=status.HTTP_403_FORBIDDEN)
            d['owner'] = owner.id
        ok, err_msg = validate_gateway_payload(
            d.get('gateway', 'razorpay'),
            d.get('key_id', ''),
            d.get('key_secret', ''),
            d.get('upi_id', ''),
            bool(d.get('is_sandbox', True)),
        )
        if not ok:
            return Response({'error': err_msg}, status=status.HTTP_400_BAD_REQUEST)
        serializer = self.get_serializer(data=d)
        serializer.is_valid(raise_exception=True)
        obj = serializer.save(validation_status='valid', last_error='', last_validated_at=timezone.now())
        record_change_and_notify(
            u, 'payment_gateway', obj.id, obj.display_name, 'create',
            after_data={'gateway': obj.gateway, 'is_active': obj.is_active},
            notify_owners=bool(u.is_superuser or u.is_staff),
        )
        return Response(self.get_serializer(obj).data, status=status.HTTP_201_CREATED)

    def update(self, request, *args, **kwargs):
        obj = self.get_object()
        before = {'display_name': obj.display_name, 'is_active': obj.is_active, 'is_sandbox': obj.is_sandbox, 'key_id': obj.key_id, 'upi_id': obj.upi_id, 'validation_status': obj.validation_status}
        d = request.data
        gw = d.get('gateway') or d.get('provider') or obj.gateway
        kid = d.get('key_id', obj.key_id)
        ksec = d.get('key_secret') or obj.key_secret
        upi = d.get('upi_id', obj.upi_id)
        sbx = bool(d.get('is_sandbox', obj.is_sandbox))
        ok, err_msg = validate_gateway_payload(gw, kid, ksec, upi, sbx)
        if not ok:
            return Response({'error': err_msg}, status=status.HTTP_400_BAD_REQUEST)
        res = super().update(request, *args, **kwargs)
        obj.refresh_from_db()
        obj.validation_status = 'valid'
        obj.last_error = ''
        obj.last_validated_at = timezone.now()
        obj.save(update_fields=['validation_status', 'last_error', 'last_validated_at'])
        record_change_and_notify(
            request.user, 'payment_gateway', obj.id, obj.display_name, 'update',
            before_data=before,
            after_data={'display_name': obj.display_name, 'is_active': obj.is_active},
            notify_owners=bool(request.user.is_superuser or request.user.is_staff),
        )
        return res

    @action(detail=True, methods=['post'])
    def toggle(self, request, pk=None):
        obj = self.get_object()
        before = {'display_name': obj.display_name, 'is_active': obj.is_active, 'is_sandbox': obj.is_sandbox, 'key_id': obj.key_id, 'upi_id': obj.upi_id, 'validation_status': obj.validation_status}
        if not obj.is_active:
            ok, err_msg = validate_gateway_payload(obj.gateway, obj.key_id, obj.key_secret, obj.upi_id, obj.is_sandbox)
            if not ok:
                obj.validation_status = 'invalid'
                obj.last_error = err_msg
                obj.save(update_fields=['validation_status', 'last_error'])
                return Response({'error': f'Cannot activate: {err_msg}'}, status=status.HTTP_400_BAD_REQUEST)
        obj.is_active = not obj.is_active
        obj.save(update_fields=['is_active'])
        record_change_and_notify(
            request.user, 'payment_gateway', obj.id, obj.display_name, 'update',
            before_data=before, after_data={'is_active': obj.is_active},
            notify_owners=True,
        )
        return Response(self.get_serializer(obj).data)

    @action(detail=True, methods=['post'])
    def validate(self, request, pk=None):
        obj = self.get_object()
        ok, err_msg = validate_gateway_payload(obj.gateway, obj.key_id, obj.key_secret, obj.upi_id, obj.is_sandbox)
        obj.validation_status = 'valid' if ok else 'invalid'
        obj.last_error = '' if ok else err_msg
        obj.last_validated_at = timezone.now()
        obj.save(update_fields=['validation_status', 'last_error', 'last_validated_at'])
        if not ok:
            return Response({'valid': False, 'error': err_msg}, status=status.HTTP_400_BAD_REQUEST)
        return Response({'valid': True, 'validation_status': 'valid', 'last_validated_at': obj.last_validated_at})

    @action(detail=False, methods=['get'], url_path='active-routing')
    def active_routing(self, request):
        platform_gw = PaymentGatewayConfig.objects.filter(owner__isnull=True, is_active=True).first()
        owner = getattr(request.user, 'owner_account', None)
        owner_gw = PaymentGatewayConfig.objects.filter(owner=owner, is_active=True).first() if owner else None
        return Response({
            'platform_gateway': self.get_serializer(platform_gw).data if platform_gw else None,
            'owner_gateway': self.get_serializer(owner_gw).data if owner_gw else None,
        })
