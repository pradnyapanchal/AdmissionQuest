from unittest.mock import patch
from django.contrib.auth.models import User
from django.test import TestCase
from rest_framework.test import APIClient

from accounts.models import EmailOTP


class AdmissionQuestOtpSecurityTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.admin = User.objects.create_superuser('sa_otp_test', 'sa_otp_test@aq.test', 'AdminPass@12345')

    @patch('accounts.email_templates_service.send_templated_email', return_value={'sent': True, 'mode': 'smtp', 'provider': 'smtp', 'error': ''})
    def test_forgot_password_requires_real_otp_and_never_exposes_otp(self, _mock_mail):
        send_res = self.client.post('/api/auth/send-otp/', {'email': 'sa_otp_test@aq.test', 'purpose': 'reset'}, format='json')
        self.assertEqual(send_res.status_code, 200)
        self.assertNotIn('dev_otp', send_res.data)
        self.assertNotIn('devCode', send_res.data)
        otp_row = EmailOTP.objects.filter(email='sa_otp_test@aq.test', purpose='reset', is_used=False).latest('created_at')
        self.assertNotIn(otp_row.code, str(send_res.content))

        # Reject missing OTP
        no_otp = self.client.post('/api/auth/forgot-password/', {'email': 'sa_otp_test@aq.test', 'new_password': 'NewStrongPass@99'}, format='json')
        self.assertEqual(no_otp.status_code, 400)

        # Reject wrong/hardcoded OTP
        bad_otp = self.client.post('/api/auth/forgot-password/', {'email': 'sa_otp_test@aq.test', 'otp_code': '123456', 'new_password': 'NewStrongPass@99'}, format='json')
        if otp_row.code != '123456':
            self.assertEqual(bad_otp.status_code, 400)

        # Accept real OTP
        ok = self.client.post('/api/auth/forgot-password/', {'email': 'sa_otp_test@aq.test', 'otp_code': otp_row.code, 'new_password': 'NewStrongPass@99'}, format='json')
        self.assertEqual(ok.status_code, 200)
        self.admin.refresh_from_db()
        self.assertTrue(self.admin.check_password('NewStrongPass@99'))

    @patch('accounts.email_templates_service.send_email', return_value={'sent': True, 'mode': 'smtp', 'provider': 'smtp', 'error': ''})
    def test_super_admin_email_change_requires_otp_and_blocks_bypass(self, _mock_mail):
        self.client.force_authenticate(user=self.admin)

        bypass = self.client.post('/api/auth/change-email/', {'new_email': 'hacked@aq.test', 'password': 'AdminPass@12345'}, format='json')
        self.assertEqual(bypass.status_code, 400)

        req = self.client.post('/api/auth/change-email/request/', {'new_email': 'sa_new_test@aq.test', 'current_password': 'AdminPass@12345'}, format='json')
        self.assertEqual(req.status_code, 200)
        self.assertNotIn('dev_otp', req.data)
        otp_row = EmailOTP.objects.filter(email='sa_new_test@aq.test', purpose='email_change', is_used=False).latest('created_at')
        self.assertNotIn(otp_row.code, str(req.content))

        conf = self.client.post('/api/auth/change-email/confirm/', {'new_email': 'sa_new_test@aq.test', 'otp_code': otp_row.code}, format='json')
        self.assertEqual(conf.status_code, 200)
        self.admin.refresh_from_db()
        self.assertEqual(self.admin.email, 'sa_new_test@aq.test')
