"""Gateway-agnostic unified checkout, verification, status, webhook & manual UPI approval views for AdmissionQuest."""
import uuid
from datetime import timedelta
from django.contrib.auth import get_user_model
from django.db import transaction
from django.utils import timezone
from django.views.decorators.csrf import csrf_exempt
from django.utils.decorators import method_decorator
from rest_framework import status, views
from rest_framework.permissions import AllowAny
from rest_framework.response import Response

from accounts.models import InstitutionRegistration, TeamMember, UserNotification
from accounts.permissions import IsSuperUserOnly
from .gateway_adapters import create_provider_checkout, normalize_provider, verify_provider_payment
from .models import (
    BoardingSchool,
    College,
    InstitutionSubscription,
    InvoiceRecord,
    PaymentGatewayConfig,
    PaymentRecord,
    PlanSettingsConfig,
    SubscriptionCoupon,
    SubscriptionHistory,
    SubscriptionPlan,
)


def _get_owner_for_user(user):
    if not user or not getattr(user, 'is_authenticated', False):
        return None
    owner = getattr(user, 'owner_account', None)
    if owner:
        return owner
    tm = TeamMember.objects.select_related('owner').filter(user=user, scope='owner', is_active=True).first()
    return tm.owner if tm else None


def _is_panel_billing_user(user) -> bool:
    if not user or not getattr(user, 'is_authenticated', False):
        return False
    if getattr(user, 'is_superuser', False) or getattr(user, 'is_staff', False):
        return True
    prof = getattr(user, 'profile', None)
    return bool((prof and prof.role == 'owner') or _get_owner_for_user(user) is not None)


def _safe_return_origin(request, raw_origin: str) -> str:
    from urllib.parse import urlparse
    fallback = request.build_absolute_uri('/').rstrip('/')
    cand = str(raw_origin or '').strip().rstrip('/')
    if not cand:
        return fallback
    try:
        parsed = urlparse(cand)
        host = (parsed.hostname or '').lower()
        req_host = (urlparse(fallback).hostname or '').lower()
        if parsed.scheme in ('http', 'https') and (
            host == req_host
            or host in ('localhost', '127.0.0.1', '191.215.52.117', 'admissionquest.com')
            or host.endswith('.admissionquest.com')
        ):
            return cand
    except Exception:
        pass
    return fallback


def _get_plan_settings():
    cfg, _ = PlanSettingsConfig.objects.get_or_create(id=1)
    return cfg


def _public_gw_info(gw: PaymentGatewayConfig) -> dict:
    p = normalize_provider(gw.gateway)
    safe_pub_key = gw.key_id if p in ('razorpay', 'stripe', 'payu') else ''
    return {
        'id': gw.id,
        'provider': p,
        'display_name': gw.display_name,
        'is_default': bool(gw.is_default),
        'is_sandbox': bool(gw.is_sandbox),
        'public_key': safe_pub_key,
        'upi_id': gw.upi_id if p == 'upi' else '',
        'beneficiary_name': gw.beneficiary_name or gw.display_name,
        'supported_methods': gw.supported_methods or ['UPI', 'Cards', 'NetBanking'],
    }


def _next_invoice_number() -> str:
    cfg = _get_plan_settings()
    seq = int(cfg.invoice_next_seq or 1001)
    prefix = (cfg.invoice_prefix or 'AQ-INV-').strip()
    cfg.invoice_next_seq = seq + 1
    cfg.save(update_fields=['invoice_next_seq'])
    return f'{prefix}{timezone.now().strftime("%Y%m")}-{seq:04d}'


@transaction.atomic
def _finalize_paid_payment(pay: PaymentRecord, external_txn_id: str, actor_label: str = 'Gateway') -> tuple[InvoiceRecord, InstitutionSubscription | None]:
    if pay.status == 'paid':
        inv = InvoiceRecord.objects.filter(payment=pay).first()
        if not inv:
            inv = InvoiceRecord.objects.create(
                payment=pay,
                owner=pay.owner,
                invoice_number=_next_invoice_number(),
                amount_inr=pay.amount_inr,
                payer_name=pay.payer_name,
                payer_email=pay.payer_email,
                is_sandbox=pay.is_sandbox,
            )
        return inv, pay.subscription

    sub = pay.subscription
    if pay.purpose == 'subscription' and pay.owner and pay.plan:
        InstitutionSubscription.objects.filter(owner=pay.owner, status='active').update(status='expired')
        days = 30 if pay.plan.billing_cycle == 'monthly' else (90 if pay.plan.billing_cycle == 'quarterly' else 365)
        meta = pay.metadata or {}
        sub = InstitutionSubscription.objects.create(
            owner=pay.owner,
            plan=pay.plan,
            college_id=meta.get('college_id') or None,
            boarding_school_id=meta.get('boarding_school_id') or None,
            status='active',
            expires_at=timezone.now() + timedelta(days=days),
        )
        try:
            from sections.models import FeaturedInstitution
            from django.core.cache import cache
            target_col = sub.college
            target_bs = sub.boarding_school
            if not target_col and not target_bs:
                reg = InstitutionRegistration.objects.filter(owner=pay.owner, status='approved').first()
                if reg:
                    target_col = reg.college
                    target_bs = reg.boarding_school
            if target_col:
                College.objects.filter(id=target_col.id).update(is_featured=True)
                if not FeaturedInstitution.objects.filter(college=target_col).exists():
                    sec = (target_col.sections or ['engineering'])[0]
                    FeaturedInstitution.objects.create(
                        college=target_col,
                        section=sec if sec in ('engineering', 'management', 'boarding_school') else 'engineering',
                        badge=f'{pay.plan.name} Partner',
                        is_active=True,
                    )
            elif target_bs:
                BoardingSchool.objects.filter(id=target_bs.id).update(is_featured=True)
                if not FeaturedInstitution.objects.filter(boarding_school=target_bs).exists():
                    FeaturedInstitution.objects.create(
                        boarding_school=target_bs,
                        section='boarding_school',
                        badge=f'{pay.plan.name} Partner',
                        is_active=True,
                    )
            cache.delete('aq_homepage_aggregate_v1')
        except Exception:
            pass
        SubscriptionHistory.objects.create(
            subscription=sub,
            institution_name=pay.owner.organization_name,
            action='activated',
            new_plan=pay.plan.name,
            notes=f'Online payment verified via {pay.gateway_provider or pay.payment_method} ({external_txn_id})',
            actor=actor_label,
        )

    coupon_code = (pay.metadata or {}).get('coupon_code')
    if coupon_code:
        cp = SubscriptionCoupon.objects.filter(code=coupon_code).first()
        if cp:
            cp.used_count = int(cp.used_count or 0) + 1
            cp.save(update_fields=['used_count'])

    pay.subscription = sub
    pay.status = 'paid'
    if external_txn_id and external_txn_id != pay.transaction_id and not PaymentRecord.objects.filter(transaction_id=external_txn_id).exclude(id=pay.id).exists():
        pay.transaction_id = external_txn_id
    pay.save(update_fields=['subscription', 'status', 'transaction_id'])

    inv = InvoiceRecord.objects.filter(payment=pay).first()
    if not inv:
        inv = InvoiceRecord.objects.create(
            payment=pay,
            owner=pay.owner,
            invoice_number=_next_invoice_number(),
            amount_inr=pay.amount_inr,
            payer_name=pay.payer_name,
            payer_email=pay.payer_email,
            is_sandbox=pay.is_sandbox,
        )

    recipient_email = pay.payer_email or (pay.owner.user.email if pay.owner and pay.owner.user else '')
    if pay.owner and pay.owner.user:
        UserNotification.objects.create(
            user=pay.owner.user,
            title=f'Payment Verified ({pay.gateway_provider or pay.payment_method})',
            body=f'₹{pay.amount_inr} received (Ref: {pay.transaction_id}). Invoice {inv.invoice_number} is ready.',
            link='/owner/billing',
        )
    if recipient_email:
        try:
            from accounts.email_service import send_email
            send_email(
                to_email=recipient_email,
                subject=f'Payment Receipt {inv.invoice_number} — AdmissionQuest',
                html_content=(
                    f'<p>Hello {pay.payer_name or "Customer"},</p>'
                    f'<p>Your payment of <strong>INR {pay.amount_inr}</strong> via <strong>{(pay.gateway_provider or pay.payment_method).upper()}</strong> is verified.</p>'
                    f'<p>Invoice: <strong>{inv.invoice_number}</strong> | Reference: <code>{pay.transaction_id}</code></p>'
                ),
                plain_text=f'Payment of INR {pay.amount_inr} verified. Invoice {inv.invoice_number}. Ref: {pay.transaction_id}',
            )
        except Exception:
            pass
    return inv, sub


class ActiveGatewaysPublicView(views.APIView):
    """GET /api/payments/active-gateways/ — active gateway options & checkout mode for Owner / Super Admin billing."""

    def get(self, request):
        if not _is_panel_billing_user(request.user):
            return Response({'error': 'Owner or Super Admin authentication required for billing gateways.'}, status=status.HTTP_403_FORBIDDEN)
        cfg = _get_plan_settings()
        qs = list(PaymentGatewayConfig.objects.filter(owner__isnull=True, is_active=True).order_by('-is_default', '-id'))
        mode = cfg.checkout_mode or 'multi'
        if mode == 'single' and qs:
            qs = [qs[0]]
        return Response({
            'checkout_mode': mode,
            'tax_rate_percent': float(cfg.tax_rate_percent or 0),
            'tax_label': cfg.tax_label or 'GST',
            'gateways': [_public_gw_info(g) for g in qs],
        })


class CreateUnifiedCheckoutView(views.APIView):
    """POST /api/payments/create-checkout/ — gateway-agnostic checkout initializer (Owner & Super Admin only)."""

    def post(self, request):
        if not _is_panel_billing_user(request.user):
            return Response({'error': 'Online transactions are enabled only for Institution Owners and Super Admins.'}, status=status.HTTP_403_FORBIDDEN)
        d = request.data or {}
        is_admin = bool(getattr(request.user, 'is_superuser', False) or getattr(request.user, 'is_staff', False))
        purpose = str(d.get('purpose') or 'subscription').strip().lower()
        if purpose not in ('subscription', 'custom_pay'):
            purpose = 'subscription' if not is_admin else 'custom_pay'
        if purpose != 'subscription' and not is_admin:
            return Response({'error': 'Institution Owners may only initiate subscription transactions.'}, status=status.HTTP_403_FORBIDDEN)

        cfg = _get_plan_settings()
        owner = _get_owner_for_user(request.user)
        plan = None
        base_inr = 0.0
        coupon_applied = ''
        meta = {}

        if purpose == 'subscription':
            if not owner:
                return Response({'error': 'Please sign in to your Institution Owner account to subscribe.'}, status=status.HTTP_403_FORBIDDEN)
            plan_id = d.get('plan_id')
            plan = SubscriptionPlan.objects.filter(id=plan_id, is_active=True).first()
            if not plan:
                return Response({'error': 'Selected subscription plan is unavailable.'}, status=status.HTTP_400_BAD_REQUEST)
            base_inr = float(plan.price_inr or 0)
            if d.get('college'):
                meta['college_id'] = d.get('college')
            if d.get('boarding_school'):
                meta['boarding_school_id'] = d.get('boarding_school')
            purpose_label = f'{plan.name} Subscription'
        else:
            try:
                base_inr = float(d.get('amount_inr') or 0)
            except (TypeError, ValueError):
                base_inr = 0.0
            if base_inr < 1 or base_inr > 5000000:
                return Response({'error': 'Enter a valid payment amount between ₹1 and ₹50,00,000.'}, status=status.HTTP_400_BAD_REQUEST)
            purpose_label = str(d.get('description') or d.get('title') or 'AdmissionQuest Online Payment').strip()[:120]
            meta['description'] = purpose_label
            if d.get('reference'):
                meta['custom_reference'] = str(d.get('reference'))[:80]

        coupon_code = str(d.get('coupon_code') or '').strip().upper()
        if coupon_code and base_inr > 0:
            cp = SubscriptionCoupon.objects.filter(code=coupon_code, is_active=True).first()
            if cp and (not cp.valid_until or cp.valid_until >= timezone.now()) and (not cp.max_uses or cp.used_count < cp.max_uses):
                if cp.discount_percent:
                    base_inr = max(1.0, base_inr * (1.0 - (float(cp.discount_percent) / 100.0)))
                elif cp.discount_amount_inr:
                    base_inr = max(1.0, base_inr - float(cp.discount_amount_inr))
                coupon_applied = cp.code
                meta['coupon_code'] = cp.code

        if purpose == 'subscription' and float(plan.price_inr or 0) <= 0:
            return Response({'free_plan': True, 'plan_id': plan.id})

        payer_name = str(d.get('payer_name') or (owner.organization_name if owner else '') or getattr(request.user, 'username', '') or '').strip()[:150]
        payer_email = str(d.get('payer_email') or (request.user.email if getattr(request.user, 'is_authenticated', False) else '') or '').strip()[:150]
        payer_phone = str(d.get('payer_phone') or '').strip()[:30]
        if purpose != 'subscription' and (not payer_name or not payer_email):
            return Response({'error': 'Payer name and email address are required.'}, status=status.HTTP_400_BAD_REQUEST)

        req_provider = normalize_provider(d.get('gateway') or d.get('provider') or '')
        gw_id = d.get('gateway_id')
        gw_qs = PaymentGatewayConfig.objects.filter(owner__isnull=True, is_active=True)
        gw = None
        if gw_id:
            gw = gw_qs.filter(id=gw_id).first()
        if not gw and req_provider:
            gw = gw_qs.filter(gateway=req_provider).order_by('-is_default', '-id').first()
        if not gw:
            gw = gw_qs.order_by('-is_default', '-id').first()
        if not gw:
            return Response({'error': 'No active payment gateway is configured by Super Admin yet.'}, status=status.HTTP_400_BAD_REQUEST)

        include_gst = bool(d.get('include_gst', True))
        tax_rate = float(cfg.tax_rate_percent or 0) if include_gst else 0.0
        final_amount = int(round(base_inr * (1.0 + tax_rate / 100.0)))
        final_amount = max(1, final_amount)

        order_ref = f'AQ{uuid.uuid4().hex[:12].upper()}'
        origin = request.build_absolute_uri('/').rstrip('/')
        frontend_origin = _safe_return_origin(request, d.get('return_origin') or '')
        return_path = str(d.get('return_path') or '/owner/billing').strip()
        if not return_path.startswith('/'):
            return_path = '/owner/billing'
        sep = '&' if '?' in return_path else '?'
        return_url = f'{frontend_origin}{return_path}{sep}aq_ref={order_ref}&provider={gw.gateway}'
        webhook_url = f'{origin}/api/payments/webhook/{gw.gateway}/'

        checkout_data, err_msg = create_provider_checkout(
            gw,
            order_ref=order_ref,
            amount_inr=final_amount,
            payer_name=payer_name,
            payer_email=payer_email,
            payer_phone=payer_phone,
            purpose=purpose_label,
            return_url=return_url,
            webhook_url=webhook_url,
            brand_name='AdmissionQuest',
        )
        if not checkout_data:
            return Response({'error': err_msg or 'Could not initialize payment session.'}, status=status.HTTP_502_BAD_GATEWAY)

        pay = PaymentRecord.objects.create(
            owner=owner,
            plan=plan,
            amount_inr=final_amount,
            payment_method=gw.gateway,
            gateway_provider=gw.gateway,
            gateway_order_id=str(checkout_data.get('gateway_order_id') or order_ref),
            transaction_id=order_ref,
            purpose=purpose,
            payer_name=payer_name,
            payer_email=payer_email,
            payer_phone=payer_phone,
            is_sandbox=bool(gw.is_sandbox),
            metadata={**meta, 'gateway_id': gw.id, 'coupon_code': coupon_applied, 'tax_rate': tax_rate},
            status='pending',
        )
        return Response({
            **checkout_data,
            'payment_id': pay.id,
            'order_ref': order_ref,
            'amount_inr': final_amount,
            'is_sandbox': bool(gw.is_sandbox),
            'gateway_display_name': gw.display_name,
        }, status=status.HTTP_201_CREATED)


class VerifyUnifiedPaymentView(views.APIView):
    """POST /api/payments/verify/ — verifies gateway signature/salt/session or logs manual UPI UTR (Owner / Super Admin only)."""

    def post(self, request):
        if not _is_panel_billing_user(request.user):
            return Response({'error': 'Owner or Super Admin authentication required.'}, status=status.HTTP_403_FORBIDDEN)
        d = request.data or {}
        ref = str(d.get('order_ref') or d.get('aq_ref') or d.get('txnid') or '').strip()
        gw_order = str(d.get('gateway_order_id') or d.get('razorpay_order_id') or d.get('payment_request_id') or d.get('cf_order_id') or d.get('stripe_session_id') or '').strip()

        pay = None
        if ref:
            pay = PaymentRecord.objects.select_related('owner', 'plan', 'subscription').filter(transaction_id=ref).first()
        if not pay and gw_order:
            pay = PaymentRecord.objects.select_related('owner', 'plan', 'subscription').filter(gateway_order_id=gw_order).order_by('-id').first()
        if not pay:
            return Response({'error': 'Payment transaction record not found.'}, status=status.HTTP_404_NOT_FOUND)
        is_admin = bool(getattr(request.user, 'is_superuser', False) or getattr(request.user, 'is_staff', False))
        caller_owner = _get_owner_for_user(request.user)
        if not is_admin and (not pay.owner_id or not caller_owner or pay.owner_id != caller_owner.id):
            return Response({'error': 'You do not have permission to verify this payment.'}, status=status.HTTP_403_FORBIDDEN)

        if pay.status == 'paid':
            inv = InvoiceRecord.objects.filter(payment=pay).first()
            return Response({
                'verified': True,
                'status': 'paid',
                'transaction_id': pay.transaction_id,
                'invoice_number': inv.invoice_number if inv else '',
                'amount_inr': pay.amount_inr,
            })

        gw_id = (pay.metadata or {}).get('gateway_id')
        gw = PaymentGatewayConfig.objects.filter(id=gw_id).first() if gw_id else None
        if not gw:
            gw = PaymentGatewayConfig.objects.filter(owner__isnull=True, gateway=pay.gateway_provider or pay.payment_method, is_active=True).order_by('-is_default', '-id').first()
        if not gw:
            return Response({'error': 'Gateway configuration missing.'}, status=status.HTTP_400_BAD_REQUEST)

        verify_payload = {**dict(d), 'gateway_order_id': gw_order or pay.gateway_order_id}
        verified, st_label, ext_id, err_msg = verify_provider_payment(gw, verify_payload)

        if gw.gateway == 'upi' and st_label == 'pending':
            pay.utr_number = ext_id
            pay.status = 'pending'
            pay.save(update_fields=['utr_number', 'status'])
            User = get_user_model()
            for su in User.objects.filter(is_superuser=True)[:5]:
                UserNotification.objects.create(
                    user=su,
                    title='Pending UPI Payment Verification',
                    body=f'{pay.payer_name or "Payer"} submitted UTR {ext_id} for ₹{pay.amount_inr} ({pay.purpose}).',
                    link='/super-admin',
                )
            return Response({
                'verified': False,
                'status': 'pending',
                'utr_number': ext_id,
                'order_ref': pay.transaction_id,
                'message': 'UPI UTR submitted. Payment will be activated once verified by Super Admin.',
            })

        if not verified:
            pay.status = 'failed'
            pay.save(update_fields=['status'])
            return Response({'verified': False, 'status': 'failed', 'error': err_msg or 'Verification failed.'}, status=status.HTTP_400_BAD_REQUEST)

        inv, sub = _finalize_paid_payment(pay, ext_id, actor_label=f'{gw.gateway.title()} Checkout')
        return Response({
            'verified': True,
            'status': 'paid',
            'transaction_id': pay.transaction_id,
            'invoice_number': inv.invoice_number,
            'subscription_id': sub.id if sub else None,
            'amount_inr': pay.amount_inr,
            'payer_name': pay.payer_name,
            'purpose': pay.purpose,
        })


class PaymentStatusView(views.APIView):
    """GET /api/payments/status/?ref=... — receipt status lookup (Owner / Super Admin only)."""

    def get(self, request):
        if not _is_panel_billing_user(request.user):
            return Response({'error': 'Owner or Super Admin authentication required.'}, status=status.HTTP_403_FORBIDDEN)
        ref = str(request.query_params.get('ref') or request.query_params.get('order_ref') or '').strip()
        if not ref:
            return Response({'error': 'Reference is required.'}, status=status.HTTP_400_BAD_REQUEST)
        pay = PaymentRecord.objects.select_related('plan').filter(transaction_id=ref).first() or PaymentRecord.objects.select_related('plan').filter(gateway_order_id=ref).first()
        if not pay:
            return Response({'error': 'Payment record not found.'}, status=status.HTTP_404_NOT_FOUND)
        is_admin = bool(getattr(request.user, 'is_superuser', False) or getattr(request.user, 'is_staff', False))
        caller_owner = _get_owner_for_user(request.user)
        if not is_admin and (not pay.owner_id or not caller_owner or pay.owner_id != caller_owner.id):
            return Response({'error': 'Permission denied.'}, status=status.HTTP_403_FORBIDDEN)
        inv = InvoiceRecord.objects.filter(payment=pay).first()
        return Response({
            'status': pay.status,
            'order_ref': pay.transaction_id,
            'gateway': pay.gateway_provider or pay.payment_method,
            'amount_inr': pay.amount_inr,
            'purpose': pay.plan.name if pay.plan else ((pay.metadata or {}).get('description') or pay.purpose),
            'payer_name': pay.payer_name,
            'utr_number': pay.utr_number,
            'invoice_number': inv.invoice_number if inv else '',
            'is_sandbox': pay.is_sandbox,
            'created_at': pay.created_at,
        })


@method_decorator(csrf_exempt, name='dispatch')
class GatewayWebhookView(views.APIView):
    """POST /api/payments/webhook/<provider>/ — server-to-server verified payment webhook."""
    permission_classes = [AllowAny]
    authentication_classes = []

    def post(self, request, provider: str):
        prov = normalize_provider(provider)
        d = request.data if isinstance(request.data, dict) else {}
        if not d and request.POST:
            d = request.POST.dict()

        gw_order = str(
            d.get('payment_request_id')
            or d.get('txnid')
            or (d.get('data', {}) or {}).get('order', {}).get('order_id')
            or (d.get('payload', {}) or {}).get('payment', {}).get('entity', {}).get('order_id')
            or (d.get('data', {}) or {}).get('object', {}).get('id')
            or ''
        ).strip()
        if not gw_order:
            return Response({'received': True, 'ignored': 'no_order_ref'})

        pay = PaymentRecord.objects.select_related('owner', 'plan', 'subscription').filter(gateway_order_id=gw_order).order_by('-id').first()
        if not pay:
            pay = PaymentRecord.objects.select_related('owner', 'plan', 'subscription').filter(transaction_id=gw_order).order_by('-id').first()
        if not pay:
            return Response({'received': True, 'ignored': 'unknown_order'})

        gw_id = (pay.metadata or {}).get('gateway_id')
        gw = PaymentGatewayConfig.objects.filter(id=gw_id).first() or PaymentGatewayConfig.objects.filter(owner__isnull=True, gateway=prov, is_active=True).order_by('-is_default', '-id').first()
        if not gw:
            return Response({'error': 'Gateway missing'}, status=status.HTTP_400_BAD_REQUEST)

        # Provider webhook verification via Salt / Secret
        if prov == 'instamojo':
            from .gateway_adapters import verify_instamojo_mac
            if not verify_instamojo_mac(d, gw.salt or ''):
                return Response({'error': 'Invalid MAC'}, status=status.HTTP_400_BAD_REQUEST)
            if str(d.get('status') or '').lower() in ('credit', 'completed', 'paid'):
                _finalize_paid_payment(pay, str(d.get('payment_id') or gw_order), actor_label='Instamojo Webhook')
        elif prov == 'payu':
            verified, _, ext_id, _ = verify_provider_payment(gw, d)
            if not verified:
                return Response({'error': 'Invalid PayU hash'}, status=status.HTTP_400_BAD_REQUEST)
            _finalize_paid_payment(pay, ext_id, actor_label='PayU Webhook')
        elif prov == 'razorpay':
            import hashlib, hmac
            sig = request.META.get('HTTP_X_RAZORPAY_SIGNATURE', '')
            sec = gw.webhook_secret or gw.key_secret
            if not sig or not sec:
                return Response({'error': 'Missing Razorpay webhook signature or secret'}, status=status.HTTP_400_BAD_REQUEST)
            exp = hmac.new(sec.encode(), request.body, hashlib.sha256).hexdigest()
            if not hmac.compare_digest(exp, sig):
                return Response({'error': 'Invalid Razorpay signature'}, status=status.HTTP_400_BAD_REQUEST)
            verified, _, ext_id, _ = verify_provider_payment(gw, {'gateway_order_id': gw_order, 'razorpay_order_id': gw_order, 'razorpay_payment_id': ((d.get('payload') or {}).get('payment') or {}).get('entity', {}).get('id', ''), 'razorpay_signature': sig})
            # Mark paid once webhook signature matched and event is payment.captured
            if d.get('event') == 'payment.captured':
                pid = ((d.get('payload') or {}).get('payment') or {}).get('entity', {}).get('id', gw_order)
                _finalize_paid_payment(pay, str(pid), actor_label='Razorpay Webhook')
        else:
            verified, _, ext_id, _ = verify_provider_payment(gw, {'gateway_order_id': gw_order, 'cf_order_id': gw_order, 'stripe_session_id': gw_order})
            if verified:
                _finalize_paid_payment(pay, ext_id, actor_label=f'{prov.title()} Webhook')
        return Response({'received': True})


class ApproveManualUpiPaymentView(views.APIView):
    """POST /api/super-admin/payments/<int:pk>/approve-upi/ — SA verifies and settles pending UPI UTR."""
    permission_classes = [IsSuperUserOnly]

    def post(self, request, pk: int):
        pay = PaymentRecord.objects.select_related('owner', 'plan', 'subscription').filter(id=pk).first()
        if not pay:
            return Response({'error': 'Payment not found.'}, status=status.HTTP_404_NOT_FOUND)
        decision = str((request.data or {}).get('decision') or 'approve').strip().lower()
        if decision == 'reject':
            pay.status = 'failed'
            pay.save(update_fields=['status'])
            return Response({'status': 'failed', 'message': 'UPI payment marked failed.'})
        inv, sub = _finalize_paid_payment(pay, pay.utr_number or pay.transaction_id, actor_label='Super Admin UPI Verification')
        return Response({
            'status': 'paid',
            'invoice_number': inv.invoice_number,
            'subscription_id': sub.id if sub else None,
        })
