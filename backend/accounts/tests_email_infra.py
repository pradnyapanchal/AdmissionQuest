from datetime import timedelta
from unittest.mock import patch

from django.contrib.auth import get_user_model
from django.core.management import call_command
from django.test import TestCase
from django.utils import timezone
from rest_framework.test import APIClient

from accounts.email_templates_service import send_templated_email
from accounts.field_approvals import notify_super_admins
from accounts.models import EmailOTP, EmailSendLog, UserProfile

User = get_user_model()


class EmailInfraWorkflowTests(TestCase):
    """Verify Free Gmail SMTP/POP3 secret masking, reply-to routing, DNS check, and DB cleanup."""

    def setUp(self):
        self.admin = User.objects.create_user(
            username='email_infra_superadmin',
            email='super@admissionquest.com',
            password='TestPassword!123',
            is_staff=True,
            is_superuser=True,
        )
        UserProfile.objects.create(user=self.admin, role='admin', is_verified=True)
        self.client = APIClient()
        self.client.force_authenticate(user=self.admin)

    def test_settings_save_masks_app_password_and_sets_gmail_smtp_pop3(self):
        secret_app_pw = 'abcd efgh ijkl mnop'
        res = self.client.patch(
            '/api/auth/broadcasts/settings/',
            {
                'provider_mode': 'gmail',
                'smtp_host': 'smtp.gmail.com',
                'smtp_port': 587,
                'smtp_user': 'admissionquest.mailer@gmail.com',
                'smtp_pass': secret_app_pw,
                'pop3_host': 'pop.gmail.com',
                'pop3_port': 995,
                'sender_email': 'info@admissionquest.com',
                'sender_name': 'AdmissionQuest',
                'reply_to_email': 'info@admissionquest.com',
                'batch_size': 15,
                'batch_delay_minutes': 5,
            },
            format='json',
        )
        self.assertEqual(res.status_code, 200, res.content)
        data = res.json()
        provider = data.get('provider') or {}
        self.assertEqual(provider.get('provider_mode'), 'gmail')
        self.assertEqual(provider.get('smtp_host'), 'smtp.gmail.com')
        self.assertEqual(provider.get('pop3_host'), 'pop.gmail.com')
        self.assertEqual(provider.get('sender_email'), 'info@admissionquest.com')
        self.assertEqual(provider.get('reply_to_email'), 'info@admissionquest.com')
        self.assertTrue(provider.get('has_smtp_password'))
        self.assertNotIn('abcdefghijklmnop', str(data))
        self.assertNotIn(secret_app_pw, str(data))

    @patch('accounts.email_infra_views.send_email')
    def test_direct_send_logs_and_forwards_reply_to(self, mock_send):
        mock_send.return_value = {'sent': True, 'mode': 'smtp', 'provider': 'gmail'}
        res = self.client.post(
            '/api/auth/email-direct-send/',
            {
                'to_email': 'parent@example.com',
                'subject': 'Admission Enquiry Follow-up',
                'message': 'Thank you for contacting AdmissionQuest.',
                'reply_to': 'info@admissionquest.com',
            },
            format='json',
        )
        self.assertEqual(res.status_code, 200, res.content)
        self.assertTrue(mock_send.called)
        _, kwargs = mock_send.call_args
        self.assertEqual(kwargs.get('reply_to'), 'info@admissionquest.com')
        self.assertTrue(
            EmailSendLog.objects.filter(
                to_email='parent@example.com',
                template_key='direct_admin_reply',
                status='sent',
            ).exists()
        )

    @patch('accounts.email_service.send_email')
    @patch('accounts.email_templates_service.send_email')
    def test_reply_to_forwarded_on_templates_and_admin_alerts(self, mock_tpl_send, mock_alert_send):
        mock_tpl_send.return_value = {'sent': True, 'mode': 'smtp', 'provider': 'gmail'}
        mock_alert_send.return_value = {'sent': True, 'mode': 'smtp', 'provider': 'gmail'}

        send_templated_email(
            key='test_reply_to_tpl',
            to_email='parent@example.com',
            context={'name': 'Riya'},
            is_test=True,
            override_subject='Hello {{name}}',
            override_body_html='<p>Welcome {{name}}</p>',
            reply_to='info@admissionquest.com',
        )
        self.assertTrue(mock_tpl_send.called)
        self.assertEqual(mock_tpl_send.call_args.kwargs.get('reply_to'), 'info@admissionquest.com')

        notify_super_admins(
            title='New Enquiry',
            body='Parent asked for fees',
            event_key='other_events',
            send_email_alert=True,
            email_reply_to='lead.parent@example.com',
        )
        self.assertTrue(mock_alert_send.called)
        self.assertEqual(mock_alert_send.call_args.kwargs.get('reply_to'), 'lead.parent@example.com')

    @patch('accounts.email_infra_views._query_dns')
    def test_dns_health_endpoint_reports_mx_spf_dmarc(self, mock_dns):
        def fake_dns(rrtype, qname):
            if rrtype == 'MX':
                return ['10 eforward1.registrar-servers.com']
            if rrtype == 'TXT' and qname == 'admissionquest.com':
                return ['v=spf1 include:_spf.google.com include:spf.efwd.registrar-servers.com ~all']
            if rrtype == 'TXT' and qname == '_dmarc.admissionquest.com':
                return ['v=DMARC1; p=none; rua=mailto:info@admissionquest.com']
            return []

        mock_dns.side_effect = fake_dns
        res = self.client.get('/api/auth/email-dns-check/?domain=admissionquest.com')
        self.assertEqual(res.status_code, 200, res.content)
        checks = res.json().get('checks') or {}
        self.assertTrue(checks['mx']['ok'])
        self.assertTrue(checks['spf']['ok'])
        self.assertTrue(checks['dmarc']['ok'])

    def test_db_cleanup_endpoint_and_management_command_purge_stale_rows(self):
        old_log = EmailSendLog.objects.create(
            template_key='old_notice',
            to_email='old@example.com',
            subject='Old',
            status='sent',
        )
        fresh_log = EmailSendLog.objects.create(
            template_key='fresh_notice',
            to_email='fresh@example.com',
            subject='Fresh',
            status='sent',
        )
        EmailSendLog.objects.filter(id=old_log.id).update(created_at=timezone.now() - timedelta(days=45))

        old_otp = EmailOTP.objects.create(
            email='oldotp@example.com',
            code='123456',
            purpose='reset',
            expires_at=timezone.now() - timedelta(days=4),
        )
        EmailOTP.objects.filter(id=old_otp.id).update(created_at=timezone.now() - timedelta(days=5))

        res = self.client.post(
            '/api/auth/email-db-cleanup/',
            {'log_retention_days': 7, 'otp_retention_days': 1, 'clean_now': True},
            format='json',
        )
        self.assertEqual(res.status_code, 200, res.content)
        self.assertFalse(EmailSendLog.objects.filter(id=old_log.id).exists())
        self.assertTrue(EmailSendLog.objects.filter(id=fresh_log.id).exists())
        self.assertFalse(EmailOTP.objects.filter(id=old_otp.id).exists())

        call_command('cleanup_email_logs', '--days', '7')

    def test_broadcast_defaults_and_sitemap_json_shape(self):
        from accounts.models import EmailBroadcastCampaign
        from accounts.email_broadcast_service import run_broadcast_tick

        self.assertEqual(EmailBroadcastCampaign._meta.get_field('batch_size').default, 15)
        self.assertTrue(callable(run_broadcast_tick))

        smap = self.client.get('/api/sections/sitemap-urls/')
        self.assertEqual(smap.status_code, 200, smap.content)
        payload = smap.json()
        for key in ('colleges', 'boarding_schools', 'seo_pages', 'blogs', 'top_lists'):
            self.assertIn(key, payload)

    @patch('accounts.email_infra_views.send_email')
    def test_multi_channel_crud_masking_resolution_and_channel_send(self, mock_infra_send):
        from types import SimpleNamespace
        from accounts.email_service import (
            _provider_config,
            resolve_aq_counselling_channel,
        )

        mock_infra_send.return_value = {'sent': True, 'mode': 'smtp', 'provider': 'smtp', 'sender_email': 'engineering@admissionquest.com'}

        # 1. Default channels load cleanly
        g_res = self.client.get('/api/auth/email-channels/')
        self.assertEqual(g_res.status_code, 200, g_res.content)
        keys = [c['key'] for c in g_res.json().get('channels', [])]
        for expected in ('general', 'engineering', 'management', 'boarding', 'profile_counselling', 'owners', 'otp_auth'):
            self.assertIn(expected, keys)

        # 2. Save custom SMTP + counsellor desk emails on engineering channel (masks password)
        secret_pw = 'MailcowEngSecret99!'
        p_res = self.client.post(
            '/api/auth/email-channels/',
            {
                'channel': {
                    'key': 'engineering',
                    'label': 'Engineering Counselling',
                    'enabled': True,
                    'sender_name': 'AQ Engineering Desk',
                    'sender_email': 'engineering@admissionquest.com',
                    'reply_to_email': 'engineering@admissionquest.com',
                    'counsellor_emails': ['eng.desk@admissionquest.com', 'btech.lead@admissionquest.com'],
                    'smtp_mode': 'custom',
                    'provider_mode': 'smtp',
                    'smtp_host': 'mail.admissionquest.com',
                    'smtp_port': 587,
                    'smtp_user': 'engineering@admissionquest.com',
                    'smtp_pass': secret_pw,
                    'pop3_host': 'mail.admissionquest.com',
                    'pop3_port': 995,
                }
            },
            format='json',
        )
        self.assertEqual(p_res.status_code, 200, p_res.content)
        self.assertNotIn(secret_pw, str(p_res.json()))
        eng_item = next(c for c in p_res.json()['channels'] if c['key'] == 'engineering')
        self.assertTrue(eng_item['has_smtp_password'])
        self.assertEqual(eng_item['sender_email'], 'engineering@admissionquest.com')
        self.assertEqual(eng_item['counsellor_emails'], ['eng.desk@admissionquest.com', 'btech.lead@admissionquest.com'])

        # 3. Verify _provider_config resolves channel overrides + resolution helper maps streams properly
        cfg = _provider_config(channel='engineering')
        self.assertEqual(cfg['smtp_host'], 'mail.admissionquest.com')
        self.assertEqual(cfg['sender_email'], 'engineering@admissionquest.com')
        self.assertEqual(resolve_aq_counselling_channel(college=SimpleNamespace(category='Engineering', stream='B.Tech', name='IIT')), 'engineering')
        self.assertEqual(resolve_aq_counselling_channel(college=SimpleNamespace(category='Management', stream='MBA', name='IIM')), 'management')
        self.assertEqual(resolve_aq_counselling_channel(boarding_school=SimpleNamespace(name='Doon')), 'boarding')
        self.assertEqual(resolve_aq_counselling_channel(is_profile=True), 'profile_counselling')
        self.assertEqual(resolve_aq_counselling_channel(), 'general')

        # 4. Channel test send & Direct send with channel
        t_res = self.client.post(
            '/api/auth/email-channels/test/',
            {'channel': 'engineering', 'to_email': 'qa@example.com'},
            format='json',
        )
        self.assertEqual(t_res.status_code, 200, t_res.content)
        self.assertEqual(mock_infra_send.call_args.kwargs.get('channel'), 'engineering')

        # 5. Add & delete a custom channel
        add_res = self.client.post(
            '/api/auth/email-channels/',
            {'channel': {'key': 'medical_neet', 'label': 'Medical Desk', 'sender_email': 'medical@admissionquest.com'}},
            format='json',
        )
        self.assertEqual(add_res.status_code, 200)
        self.assertTrue(any(c['key'] == 'medical_neet' for c in add_res.json()['channels']))
        del_res = self.client.post('/api/auth/email-channels/', {'delete_key': 'medical_neet'}, format='json')
        self.assertEqual(del_res.status_code, 200)
        self.assertFalse(any(c['key'] == 'medical_neet' for c in del_res.json()['channels']))
