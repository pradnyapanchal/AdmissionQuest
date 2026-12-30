from django.utils import timezone
from rest_framework import serializers, status, viewsets
from rest_framework.decorators import action
from rest_framework.response import Response

from accounts.change_history_views import record_change_and_notify
from accounts.permissions import IsOwnerOrAdmin
from .gateway_adapters import normalize_provider, test_gateway_connection, validate_credentials
from .models import PaymentGatewayConfig, PlanSettingsConfig


def validate_gateway_payload(gateway: str, key_id: str, key_secret: str, upi_id: str, is_sandbox: bool, salt: str = ''):
    return validate_credentials(gateway, key_id, key_secret, salt=salt, upi_id=upi_id, is_sandbox=is_sandbox)


class PaymentGatewaySerializer(serializers.ModelSerializer):
    owner_name = serializers.SerializerMethodField()
    key_secret_masked = serializers.SerializerMethodField()
    salt_masked = serializers.SerializerMethodField()
    webhook_secret_masked = serializers.SerializerMethodField()
    account_number_masked = serializers.SerializerMethodField()
    provider = serializers.CharField(source='gateway', read_only=True)

    class Meta:
        model = PaymentGatewayConfig
        fields = [
            'id', 'owner', 'owner_name', 'gateway', 'provider', 'display_name',
            'is_active', 'is_default', 'is_sandbox', 'key_id', 'key_secret', 'key_secret_masked',
            'salt', 'salt_masked', 'webhook_secret', 'webhook_secret_masked', 'upi_id',
            'beneficiary_type', 'beneficiary_name', 'bank_name',
            'account_number', 'account_number_masked', 'ifsc_code', 'gstin',
            'settlement_cycle', 'supported_methods',
            'validation_status', 'last_error',
            'last_validated_at', 'created_at', 'updated_at',
        ]
        extra_kwargs = {
            'key_secret': {'write_only': True},
            'salt': {'write_only': True},
            'webhook_secret': {'write_only': True},
            'account_number': {'write_only': True},
        }

    def get_owner_name(self, obj):
        return obj.owner.organization_name if obj.owner else 'Platform Default'

    def _mask(self, val: str):
        if not val:
            return ''
        return ('*' * max(4, min(12, len(val) - 4))) + val[-4:]

    def get_key_secret_masked(self, obj):
        return self._mask(obj.key_secret or '')

    def get_salt_masked(self, obj):
        return self._mask(obj.salt or '')

    def get_webhook_secret_masked(self, obj):
        return self._mask(obj.webhook_secret or '')

    def get_account_number_masked(self, obj):
        return self._mask(obj.account_number or '')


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
        gw = normalize_provider(d.get('gateway') or d.get('provider') or 'razorpay')
        d['gateway'] = gw
        u = request.user
        if u.is_superuser or u.is_staff:
            if not d.get('owner'):
                d['owner'] = None
        else:
            owner = getattr(u, 'owner_account', None)
            if not owner:
                return Response({'error': 'Owner account required.'}, status=status.HTTP_403_FORBIDDEN)
            d['owner'] = owner.id

        ok, err_msg = validate_credentials(
            gw,
            d.get('key_id', ''),
            d.get('key_secret', ''),
            salt=d.get('salt', ''),
            upi_id=d.get('upi_id', ''),
            is_sandbox=bool(d.get('is_sandbox', True)),
        )
        if not ok:
            return Response({'error': err_msg}, status=status.HTTP_400_BAD_REQUEST)

        serializer = self.get_serializer(data=d)
        serializer.is_valid(raise_exception=True)
        make_default = bool(d.get('is_default')) or not PaymentGatewayConfig.objects.filter(owner_id=d.get('owner'), is_default=True).exists()
        if make_default:
            PaymentGatewayConfig.objects.filter(owner_id=d.get('owner'), is_default=True).update(is_default=False)
        obj = serializer.save(
            is_default=make_default,
            validation_status='valid',
            last_error='',
            last_validated_at=timezone.now(),
        )
        record_change_and_notify(
            u, 'payment_gateway', obj.id, obj.display_name, 'create',
            after_data={'gateway': obj.gateway, 'is_active': obj.is_active, 'is_default': obj.is_default},
            notify_owners=bool(u.is_superuser or u.is_staff),
        )
        return Response(self.get_serializer(obj).data, status=status.HTTP_201_CREATED)

    def update(self, request, *args, **kwargs):
        obj = self.get_object()
        before = {'display_name': obj.display_name, 'is_active': obj.is_active, 'is_default': obj.is_default, 'is_sandbox': obj.is_sandbox, 'key_id': obj.key_id, 'upi_id': obj.upi_id}
        d = request.data.copy()
        gw = normalize_provider(d.get('gateway') or d.get('provider') or obj.gateway)
        d['gateway'] = gw
        kid = d.get('key_id', obj.key_id)
        ksec = d.get('key_secret') or obj.key_secret
        slt = d.get('salt') or obj.salt
        upi = d.get('upi_id', obj.upi_id)
        sbx = bool(d.get('is_sandbox', obj.is_sandbox))
        ok, err_msg = validate_credentials(gw, kid, ksec, salt=slt, upi_id=upi, is_sandbox=sbx)
        if not ok:
            return Response({'error': err_msg}, status=status.HTTP_400_BAD_REQUEST)
        res = super().update(request, *args, **kwargs)
        obj.refresh_from_db()
        if d.get('is_default'):
            PaymentGatewayConfig.objects.filter(owner_id=obj.owner_id, is_default=True).exclude(id=obj.id).update(is_default=False)
        obj.validation_status = 'valid'
        obj.last_error = ''
        obj.last_validated_at = timezone.now()
        obj.save(update_fields=['validation_status', 'last_error', 'last_validated_at'])
        record_change_and_notify(
            request.user, 'payment_gateway', obj.id, obj.display_name, 'update',
            before_data=before,
            after_data={'display_name': obj.display_name, 'is_active': obj.is_active, 'is_default': obj.is_default},
            notify_owners=bool(request.user.is_superuser or request.user.is_staff),
        )
        return res

    @action(detail=True, methods=['post'])
    def toggle(self, request, pk=None):
        obj = self.get_object()
        if not obj.is_active:
            ok, err_msg = validate_credentials(obj.gateway, obj.key_id, obj.key_secret, salt=obj.salt, upi_id=obj.upi_id, is_sandbox=obj.is_sandbox)
            if not ok:
                obj.validation_status = 'invalid'
                obj.last_error = err_msg
                obj.save(update_fields=['validation_status', 'last_error'])
                return Response({'error': f'Cannot activate: {err_msg}'}, status=status.HTTP_400_BAD_REQUEST)
        obj.is_active = not obj.is_active
        obj.save(update_fields=['is_active'])
        return Response(self.get_serializer(obj).data)

    @action(detail=True, methods=['post'], url_path='set-default')
    def set_default(self, request, pk=None):
        obj = self.get_object()
        ok, err_msg = validate_credentials(obj.gateway, obj.key_id, obj.key_secret, salt=obj.salt, upi_id=obj.upi_id, is_sandbox=obj.is_sandbox)
        if not ok:
            return Response({'error': f'Cannot set default: {err_msg}'}, status=status.HTTP_400_BAD_REQUEST)
        PaymentGatewayConfig.objects.filter(owner_id=obj.owner_id, is_default=True).update(is_default=False)
        obj.is_default = True
        obj.is_active = True
        obj.save(update_fields=['is_default', 'is_active'])
        return Response(self.get_serializer(obj).data)

    @action(detail=True, methods=['post'])
    def validate(self, request, pk=None):
        obj = self.get_object()
        ok, err_msg = validate_credentials(obj.gateway, obj.key_id, obj.key_secret, salt=obj.salt, upi_id=obj.upi_id, is_sandbox=obj.is_sandbox)
        obj.validation_status = 'valid' if ok else 'invalid'
        obj.last_error = '' if ok else err_msg
        obj.last_validated_at = timezone.now()
        obj.save(update_fields=['validation_status', 'last_error', 'last_validated_at'])
        if not ok:
            return Response({'valid': False, 'error': err_msg}, status=status.HTTP_400_BAD_REQUEST)
        return Response({'valid': True, 'validation_status': 'valid', 'message': err_msg, 'last_validated_at': obj.last_validated_at})

    @action(detail=True, methods=['post'])
    def test(self, request, pk=None):
        obj = self.get_object()
        ok, message = test_gateway_connection(obj)
        obj.validation_status = 'valid' if ok else 'invalid'
        obj.last_error = '' if ok else message
        obj.last_validated_at = timezone.now()
        obj.save(update_fields=['validation_status', 'last_error', 'last_validated_at'])
        if not ok:
            return Response({'valid': False, 'error': message}, status=status.HTTP_400_BAD_REQUEST)
        return Response({'valid': True, 'message': message, 'last_validated_at': obj.last_validated_at})

    @action(detail=False, methods=['get', 'post'], url_path='checkout-mode')
    def checkout_mode(self, request):
        cfg, _ = PlanSettingsConfig.objects.get_or_create(id=1)
        if request.method == 'POST':
            if not (request.user.is_superuser or request.user.is_staff):
                return Response({'error': 'Super Admin access required.'}, status=status.HTTP_403_FORBIDDEN)
            mode = str(request.data.get('checkout_mode') or 'multi').strip().lower()
            if mode not in ('single', 'multi'):
                return Response({'error': 'Invalid checkout mode.'}, status=status.HTTP_400_BAD_REQUEST)
            cfg.checkout_mode = mode
            cfg.save(update_fields=['checkout_mode'])
        return Response({'checkout_mode': cfg.checkout_mode or 'multi'})

    @action(detail=False, methods=['get'], url_path='active-routing')
    def active_routing(self, request):
        platform_gw = PaymentGatewayConfig.objects.filter(owner__isnull=True, is_active=True).order_by('-is_default', '-id').first()
        owner = getattr(request.user, 'owner_account', None)
        owner_gw = PaymentGatewayConfig.objects.filter(owner=owner, is_active=True).order_by('-is_default', '-id').first() if owner else None
        return Response({
            'platform_gateway': self.get_serializer(platform_gw).data if platform_gw else None,
            'owner_gateway': self.get_serializer(owner_gw).data if owner_gw else None,
        })
