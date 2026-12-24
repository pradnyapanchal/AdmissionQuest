import logging
from datetime import timedelta
from django.contrib.auth.models import User
from django.test import TestCase
from django.utils import timezone
from rest_framework.test import APIClient

from accounts.models import AuditLog, EmailBroadcastSettings, InstitutionOwner, InstitutionRegistration, UserNotification
from accounts.email_broadcast_service import get_broadcast_settings
from colleges.models import BoardingSchool, CounsellingLead, InstitutionSubscription, PlanAlertLog, SubscriptionPlan
from colleges.portal_views import get_owner_plan_access, unlock_lead_for_owner


class AdmissionQuestLeadWorkflowTests(TestCase):
    def setUp(self):
        self._req_logger = logging.getLogger('django.request')
        self._prev_req_level = self._req_logger.level
        self._req_logger.setLevel(logging.ERROR)
        self.admin = User.objects.create_superuser('aq_admin_test_wf', 'admin_wf@aq.test', 'Pass@12345')
        self.user_a = User.objects.create_user('owner_a_test_wf', 'ownera_wf@aq.test', 'Pass@12345')
        self.user_b = User.objects.create_user('owner_b_test_wf', 'ownerb_wf@aq.test', 'Pass@12345')
        self.owner_a = InstitutionOwner.objects.create(user=self.user_a, organization_name='School A WF', status='pending', is_verified=False)
        self.owner_b = InstitutionOwner.objects.create(user=self.user_b, organization_name='School B WF', status='approved', is_verified=True)
        self.school_a = BoardingSchool.objects.create(name='Alpha Boarding WF', slug='alpha-boarding-wf', city='Dehradun', state='Uttarakhand')
        self.school_b = BoardingSchool.objects.create(name='Beta Boarding WF', slug='beta-boarding-wf', city='Pune', state='Maharashtra')
        InstitutionRegistration.objects.create(owner=self.owner_a, kind='boarding_school', boarding_school=self.school_a, status='approved')
        InstitutionRegistration.objects.create(owner=self.owner_b, kind='boarding_school', boarding_school=self.school_b, status='approved')
        self.pro_plan = SubscriptionPlan.objects.create(
            name='Pro Test WF', slug='pro-test-wf', price_inr=5000, billing_cycle='yearly', max_leads=5, export_allowed=True, is_active=True
        )
        self.client = APIClient()

    def tearDown(self):
        self._req_logger.setLevel(self._prev_req_level)
        super().tearDown()

    def test_unverified_owner_blocked_then_verified_opens_access(self):
        self.client.force_authenticate(user=self.user_a)
        res = self.client.get('/api/leads/')
        self.assertEqual(res.status_code, 403)
        self.assertTrue(res.data.get('verification_required'))

        # Super Admin verifies Owner A
        self.client.force_authenticate(user=self.admin)
        v_res = self.client.post(f'/api/auth/owners/{self.owner_a.id}/approve/')
        self.assertEqual(v_res.status_code, 200)
        self.owner_a.refresh_from_db()
        self.assertTrue(self.owner_a.is_verified)
        self.assertTrue(UserNotification.objects.filter(user=self.user_a).exists())

        self.client.force_authenticate(user=self.user_a)
        ok_res = self.client.get('/api/leads/')
        self.assertEqual(ok_res.status_code, 200)

    def test_owner_isolation_and_profile_counselling_routing(self):
        lead_a = CounsellingLead.objects.create(
            name='Rohan', phone='9876543210', email='rohan@test.com',
            boarding_school=self.school_a, assigned_owner=self.owner_a, is_profile_counselling=True, source='profile_counselling'
        )
        lead_b = CounsellingLead.objects.create(
            name='Meera', phone='9876500000', email='meera@test.com',
            boarding_school=self.school_b, assigned_owner=self.owner_b, is_profile_counselling=True, source='profile_counselling'
        )
        # Owner B cannot access Owner A's lead
        self.client.force_authenticate(user=self.user_b)
        self.assertEqual(self.client.get(f'/api/leads/{lead_a.id}/').status_code, 404)
        self.assertEqual(self.client.get(f'/api/leads/{lead_b.id}/').status_code, 200)

        # Super Admin sees profile counselling leads with Paid/Unpaid status
        self.client.force_authenticate(user=self.admin)
        sa_res = self.client.get('/api/leads/?profile_only=1')
        self.assertEqual(sa_res.status_code, 200)
        rows = sa_res.data.get('results', [])
        row_ids = [r['id'] for r in rows]
        self.assertIn(lead_a.id, row_ids)
        self.assertIn(lead_b.id, row_ids)
        self.assertIn('owner_is_paid', rows[0])

    def test_usage_80_100_expiry_alerts_exports_and_trash_restore(self):
        self.owner_a.status = 'approved'
        self.owner_a.is_verified = True
        self.owner_a.save()
        sub = InstitutionSubscription.objects.create(
            owner=self.owner_a, plan=self.pro_plan, status='active', expires_at=timezone.now() + timedelta(days=5)
        )
        # 7d expiry alert fires once
        get_owner_plan_access(self.user_a)
        get_owner_plan_access(self.user_a)
        self.assertEqual(PlanAlertLog.objects.filter(owner=self.owner_a, alert_key='expiry_7d').count(), 1)

        # Create 5 leads and unlock 4 (80%) then 5 (100%)
        leads = [
            CounsellingLead.objects.create(
                name=f'Stu{i}', phone=f'980000000{i}', email=f's{i}@test.com',
                boarding_school=self.school_a, assigned_owner=self.owner_a
            )
            for i in range(5)
        ]
        for l in leads[:4]:
            self.assertTrue(unlock_lead_for_owner(self.owner_a, l, actor=self.user_a)['unlocked'])
        self.assertEqual(PlanAlertLog.objects.filter(owner=self.owner_a, alert_key='usage_80').count(), 1)
        self.assertTrue(unlock_lead_for_owner(self.owner_a, leads[4], actor=self.user_a)['unlocked'])
        self.assertEqual(PlanAlertLog.objects.filter(owner=self.owner_a, alert_key='usage_100').count(), 1)

        # Exports (csv, xlsx, pdf, json)
        self.client.force_authenticate(user=self.user_a)
        for fmt in ('csv', 'xlsx', 'pdf', 'json'):
            exp = self.client.get(f'/api/leads/export/?format={fmt}')
            self.assertEqual(exp.status_code, 200)
            self.assertGreater(len(exp.content), 20)

        # Trash + Restore + Super Admin Delete Forever
        target = leads[0]
        self.assertEqual(self.client.delete(f'/api/leads/{target.id}/').status_code, 200)
        self.assertEqual(self.client.post(f'/api/leads/{target.id}/restore/').status_code, 200)
        self.assertEqual(self.client.delete(f'/api/leads/{target.id}/?permanent=1').status_code, 403)

        self.client.force_authenticate(user=self.admin)
        self.assertEqual(self.client.delete(f'/api/leads/{target.id}/?permanent=1').status_code, 204)
        self.assertTrue(AuditLog.objects.filter(action='lead_delete_forever', target_id=str(target.id)).exists())

    def test_broadcast_defaults_15_every_5_min(self):
        cfg = get_broadcast_settings()
        self.assertEqual(cfg.batch_size, 15)
        self.assertEqual(cfg.batch_delay_minutes, 5)

    def test_auth_notifications_and_pending_owner_profile_vs_leads_gate(self):
        # Pending owner can log in to fill profile, yet /api/leads/ strictly returns 403
        self.client.logout()
        login_res = self.client.post('/api/auth/portal-login/', {
            'username': 'ownera_wf@aq.test',
            'password': 'Pass@12345',
        }, format='json')
        self.assertEqual(login_res.status_code, 200)
        self.assertIn('access', login_res.data)
        self.assertTrue(UserNotification.objects.filter(user=self.admin, title__icontains='Signed In').exists())
        self.assertTrue(UserNotification.objects.filter(user=self.user_a, title__icontains='Sign-In').exists())

        # Unverified owner can load their dashboard/overview to fill profile
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {login_res.data['access']}")
        ov = self.client.get('/api/owner/overview/')
        self.assertEqual(ov.status_code, 200)
        # Platform leads remain strictly locked (403)
        self.assertEqual(self.client.get('/api/leads/').status_code, 403)

        # Rejected owner is blocked at login (403)
        self.owner_a.status = 'rejected'
        self.owner_a.rejection_reason = 'Incomplete KYC'
        self.owner_a.save()
        self.client.credentials()
        rej_res = self.client.post('/api/auth/portal-login/', {
            'username': 'ownera_wf@aq.test',
            'password': 'Pass@12345',
        }, format='json')
        self.assertEqual(rej_res.status_code, 403)
