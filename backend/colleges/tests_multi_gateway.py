import hashlib
import hmac
import logging
from django.contrib.auth.models import User
from django.test import TestCase
from rest_framework.test import APIClient

from accounts.models import InstitutionOwner
from colleges.gateway_adapters import (
    compute_payu_request_hash,
    verify_instamojo_mac,
    verify_payu_response_hash,
)
from colleges.models import (
    PaymentGatewayConfig,
    PaymentRecord,
    PlanSettingsConfig,
    SubscriptionPlan,
)


class AdmissionQuestMultiGatewayTests(TestCase):
    def setUp(self):
        self._req_logger = logging.getLogger('django.request')
        self._prev_req_level = self._req_logger.level
        self._req_logger.setLevel(logging.ERROR)
        self.client = APIClient()
        self.admin = User.objects.create_superuser('mg_admin_aq', 'mg_admin@aq.test', 'Pass@12345')
        self.owner_user = User.objects.create_user('mg_owner_aq', 'mg_owner@aq.test', 'Pass@12345')
        self.owner = InstitutionOwner.objects.create(
            user=self.owner_user, organization_name='Wave University', status='approved', is_verified=True
        )
        self.plan = SubscriptionPlan.objects.create(
            name='Gold Partner', slug='gold-partner-mg', price_inr=1000, billing_cycle='yearly', max_leads=50, is_active=True
        )
        PaymentGatewayConfig.objects.all().update(is_active=False, is_default=False)
        PlanSettingsConfig.objects.update_or_create(id=1, defaults={'tax_rate_percent': 18.0, 'checkout_mode': 'multi'})

    def tearDown(self):
        self._req_logger.setLevel(self._prev_req_level)
        super().tearDown()

    def test_salt_and_secrets_never_exposed_and_checkout_modes(self):
        self.client.force_authenticate(user=self.admin)
        # Create Instamojo with Private Salt
        r1 = self.client.post('/api/payment-gateways/', {
            'gateway': 'instamojo',
            'display_name': 'Instamojo Live',
            'key_id': 'mojo_api_123456',
            'key_secret': 'mojo_auth_secret_9876',
            'salt': 'mojo_private_salt_5566',
            'is_sandbox': True,
            'is_active': True,
        }, format='json')
        self.assertEqual(r1.status_code, 201)
        self.assertEqual(r1.data.get('salt_masked', '')[-4:], '5566')
        self.assertNotIn('mojo_private_salt_5566', str(r1.data))
        self.assertNotIn('mojo_auth_secret_9876', str(r1.data))

        # Create UPI gateway
        r2 = self.client.post('/api/payment-gateways/', {
            'gateway': 'upi',
            'display_name': 'Direct College UPI',
            'upi_id': 'aqdesk@icici',
            'beneficiary_name': 'AdmissionQuest',
            'is_sandbox': False,
            'is_active': True,
        }, format='json')
        self.assertEqual(r2.status_code, 201)

        # Panel-only policy: anonymous callers cannot fetch payment gateways or checkout
        pub = APIClient()
        self.assertIn(pub.get('/api/payments/active-gateways/').status_code, (401, 403))

        # Owner CAN read safe active-gateways (with neither salt nor secret)
        owner_client = APIClient()
        owner_client.force_authenticate(user=self.owner_user)
        g_res = owner_client.get('/api/payments/active-gateways/')
        self.assertEqual(g_res.status_code, 200)
        self.assertEqual(len(g_res.data['gateways']), 2)
        self.assertNotIn('mojo_private_salt_5566', str(g_res.data))
        self.assertNotIn('mojo_auth_secret_9876', str(g_res.data))

        # Switch to single default mode + change default to UPI
        self.client.post(f"/api/payment-gateways/{r2.data['id']}/set-default/")
        self.client.post('/api/payment-gateways/checkout-mode/', {'checkout_mode': 'single'}, format='json')
        g_single = owner_client.get('/api/payments/active-gateways/')
        self.assertEqual(g_single.data['checkout_mode'], 'single')
        self.assertEqual(len(g_single.data['gateways']), 1)
        self.assertEqual(g_single.data['gateways'][0]['provider'], 'upi')

    def test_payu_salt_hash_instamojo_mac_and_public_upi_flow(self):
        # 1. Adapter Salt cryptographic verification
        req_hash = compute_payu_request_hash('merchantK', 'TXN100', '1180.00', 'Gold Plan', 'Riya', 'riya@test.com', 'S3cr3tSalt')
        self.assertEqual(len(req_hash), 128)
        rev_raw = 'S3cr3tSalt|success|||||||||||riya@test.com|Riya|Gold Plan|1180.00|TXN100|merchantK'
        rev_hash = hashlib.sha512(rev_raw.encode()).hexdigest()
        self.assertTrue(verify_payu_response_hash('merchantK', 'TXN100', '1180.00', 'Gold Plan', 'Riya', 'riya@test.com', 'success', 'S3cr3tSalt', rev_hash))
        self.assertFalse(verify_payu_response_hash('merchantK', 'TXN100', '1180.00', 'Gold Plan', 'Riya', 'riya@test.com', 'success', 'WrongSalt', rev_hash))

        mojo_payload = {'amount': '1180.00', 'buyer': 'Riya', 'payment_id': 'MOJO123', 'status': 'Credit'}
        mac_msg = '1180.00|Riya|MOJO123|Credit'
        mojo_payload['mac'] = hmac.new(b'MojoSaltKey', mac_msg.encode(), hashlib.sha1).hexdigest()
        self.assertTrue(verify_instamojo_mac(mojo_payload, 'MojoSaltKey'))
        self.assertFalse(verify_instamojo_mac(mojo_payload, 'BadSaltKey'))

        # 2. Anonymous & student callers blocked from payment creation; Super Admin / Owner UPI QR + manual SA approval works
        upi_gw = PaymentGatewayConfig.objects.create(
            gateway='upi', display_name='Panel UPI', upi_id='pay@icici', is_active=True, is_default=True, is_sandbox=False
        )
        pub = APIClient()
        self.assertIn(pub.post('/api/payments/create-checkout/', {
            'purpose': 'custom_pay', 'gateway': 'upi', 'amount_inr': 1000, 'payer_name': 'Anon', 'payer_email': 'anon@test.com'
        }, format='json').status_code, (401, 403))

        self.client.force_authenticate(user=self.admin)
        chk = self.client.post('/api/payments/create-checkout/', {
            'purpose': 'custom_pay',
            'gateway': 'upi',
            'gateway_id': upi_gw.id,
            'amount_inr': 1000,
            'include_gst': True,
            'payer_name': 'Wave Admin Tx',
            'payer_email': 'admin_tx@test.com',
            'payer_phone': '9876543210',
            'description': 'Partner Listing Adjustment',
        }, format='json')
        self.assertEqual(chk.status_code, 201)
        self.assertEqual(chk.data['mode'], 'upi_qr')
        self.assertEqual(chk.data['amount_inr'], 1180)
        order_ref = chk.data['order_ref']

        # Submitting UTR must stay pending (never self-paid)
        v_upi = self.client.post('/api/payments/verify/', {'order_ref': order_ref, 'utr_number': '432198765432'}, format='json')
        self.assertEqual(v_upi.status_code, 200)
        self.assertEqual(v_upi.data['status'], 'pending')
        pay = PaymentRecord.objects.get(transaction_id=order_ref)
        self.assertEqual(pay.status, 'pending')

        # Super Admin approves UPI -> marks paid & generates invoice
        app_res = self.client.post(f'/api/super-admin/payments/{pay.id}/approve-upi/', {'decision': 'approve'}, format='json')
        self.assertEqual(app_res.status_code, 200)
        self.assertEqual(app_res.data['status'], 'paid')
        self.assertTrue(bool(app_res.data['invoice_number']))

    def test_subscription_activation_with_payu_salt_coupon_and_instamojo_webhook(self):
        from colleges.models import InstitutionSubscription, SubscriptionCoupon
        SubscriptionCoupon.objects.create(code='SUB50', discount_percent=50, is_active=True)

        payu_gw = PaymentGatewayConfig.objects.create(
            gateway='payu', display_name='PayU Live', key_id='PAYUKEY1', salt='PAYUSALT99',
            is_active=True, is_default=True, is_sandbox=True,
        )
        mojo_gw = PaymentGatewayConfig.objects.create(
            gateway='instamojo', display_name='Instamojo Live', key_id='MOJOKEY1', key_secret='MOJOTOKEN1',
            salt='MOJOSALT88', is_active=True, is_sandbox=True,
        )

        # 1. Owner starts PayU subscription checkout with 50% coupon + 18% GST: 1000 * 0.5 * 1.18 = 590
        self.client.force_authenticate(user=self.owner_user)
        chk = self.client.post('/api/payments/create-checkout/', {
            'purpose': 'subscription',
            'gateway': 'payu',
            'gateway_id': payu_gw.id,
            'plan_id': self.plan.id,
            'coupon_code': 'SUB50',
            'include_gst': True,
        }, format='json')
        self.assertEqual(chk.status_code, 201)
        self.assertEqual(chk.data['mode'], 'post_form')
        self.assertEqual(chk.data['amount_inr'], 590)

        # Tampered hash must fail & leave subscription inactive
        txnid = chk.data['order_ref']
        bad = self.client.post('/api/payments/verify/', {
            'order_ref': txnid,
            'txnid': txnid,
            'status': 'success',
            'amount': '590.00',
            'productinfo': 'Gold Partner Subscription',
            'firstname': 'Wave University',
            'email': 'mg_owner@aq.test',
            'hash': 'tampered_hash',
        }, format='json')
        self.assertEqual(bad.status_code, 400)
        self.assertFalse(InstitutionSubscription.objects.filter(owner=self.owner, status='active').exists())

        # Valid reverse SHA-512 hash activates subscription & generates invoice
        rev_raw = f"PAYUSALT99|success|||||||||||mg_owner@aq.test|Wave University|Gold Partner Subscription|590.00|{txnid}|PAYUKEY1"
        rev_hash = hashlib.sha512(rev_raw.encode()).hexdigest()
        good = self.client.post('/api/payments/verify/', {
            'order_ref': txnid,
            'txnid': txnid,
            'status': 'success',
            'amount': '590.00',
            'productinfo': 'Gold Partner Subscription',
            'firstname': 'Wave University',
            'email': 'mg_owner@aq.test',
            'hash': rev_hash,
            'mihpayid': 'PAYUSUB777',
        }, format='json')
        self.assertEqual(good.status_code, 200)
        self.assertEqual(good.data['status'], 'paid')
        self.assertTrue(InstitutionSubscription.objects.filter(owner=self.owner, plan=self.plan, status='active').exists())

        # 2. Server-to-server Instamojo Webhook activates pending subscription payment without user browser
        wh_pay = PaymentRecord.objects.create(
            owner=self.owner,
            plan=self.plan,
            amount_inr=1180,
            payment_method='instamojo',
            gateway_provider='instamojo',
            gateway_order_id='MOJO_REQ_777',
            transaction_id='AQWHMOJO777',
            purpose='subscription',
            payer_name='Wave University',
            payer_email='mg_owner@aq.test',
            is_sandbox=True,
            metadata={'gateway_id': mojo_gw.id},
            status='pending',
        )
        wh_body = {'payment_id': 'MOJOPAY888', 'payment_request_id': 'MOJO_REQ_777', 'status': 'Credit'}
        mac_msg = 'MOJOPAY888|MOJO_REQ_777|Credit'
        wh_body['mac'] = hmac.new(b'MOJOSALT88', mac_msg.encode(), hashlib.sha1).hexdigest()
        pub = APIClient()
        wh_res = pub.post('/api/payments/webhook/instamojo/', wh_body, format='json')
        self.assertEqual(wh_res.status_code, 200)
        wh_pay.refresh_from_db()
        self.assertEqual(wh_pay.status, 'paid')
        self.assertIsNotNone(wh_pay.subscription)
