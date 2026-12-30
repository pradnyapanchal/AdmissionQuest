import logging
from io import StringIO
from django.contrib.auth.models import User
from django.core.management import call_command
from django.test import TestCase
from rest_framework.test import APIClient

from accounts.models import InstitutionOwner, InstitutionRegistration, TeamMember
from colleges.models import BoardingSchool, College, CollegeCourse, SubscriptionCoupon, SubscriptionPlan


class AdmissionQuestWaveFixesTests(TestCase):
    def setUp(self):
        self._req_logger = logging.getLogger('django.request')
        self._prev_req_level = self._req_logger.level
        self._req_logger.setLevel(logging.ERROR)
        self.client = APIClient()

        self.student = User.objects.create_user('student_wave', 'stu_wave@aq.test', 'Pass@12345')
        self.owner_user = User.objects.create_user('owner_wave', 'own_wave@aq.test', 'Pass@12345')
        self.owner = InstitutionOwner.objects.create(user=self.owner_user, organization_name='Wave Org', status='approved', is_verified=True)
        self.team_user = User.objects.create_user('team_wave', 'team_wave@aq.test', 'Pass@12345')
        TeamMember.objects.create(
            scope='owner', owner=self.owner, user=self.team_user, name='Team Billing', email='team_wave@aq.test',
            role_title='Manager', permissions=['view_billing'], is_active=True
        )

        self.plan = SubscriptionPlan.objects.create(
            name='Wave Paid Plan', slug='wave-paid-plan', price_inr=1000, billing_cycle='yearly', max_leads=20, is_active=True
        )
        self.coupon = SubscriptionCoupon.objects.create(
            code='WAVE25', discount_percent=25, is_active=True
        )

    def tearDown(self):
        self._req_logger.setLevel(self._prev_req_level)
        super().tearDown()

    def test_coupon_validation_and_deactivate_rbac(self):
        self.client.force_authenticate(user=self.owner_user)
        c_res = self.client.post('/api/billing/validate-coupon/', {'code': 'WAVE25', 'amount_inr': 1000}, format='json')
        self.assertEqual(c_res.status_code, 200)
        self.assertTrue(c_res.data['valid'])
        self.assertEqual(c_res.data['final_amount_inr'], 750)

        # Student receives 403 on deactivate_plan (never 404 or 200)
        self.client.force_authenticate(user=self.student)
        stu_res = self.client.post('/api/subscriptions/deactivate/')
        self.assertEqual(stu_res.status_code, 403)

        # Owner team member allowed
        self.client.force_authenticate(user=self.team_user)
        tm_res = self.client.post('/api/subscriptions/deactivate/')
        self.assertEqual(tm_res.status_code, 200)

    def test_clean_directory_pollutions_and_facets(self):
        bs = BoardingSchool.objects.create(
            canonical_key='polluted-wave-school',
            name='Polluted Wave School',
            slug='polluted-wave-school',
            city='Pune',
            state='Maharashtra',
            gender_type='co-educational day & residential',
            boards=['CBSE', '110022', '+2)', 'ICSE'],
            about='About Us Welcome to our campus <!--[if gte mso 9]><xml>test</xml><![endif]-->',
            status='published',
        )
        col = College.objects.create(
            canonical_key='polluted-wave-college',
            name='Polluted Wave College',
            slug='polluted-wave-college',
            city='Pune',
            state='Maharashtra',
            fee_label='125000',
            status='published',
        )
        CollegeCourse.objects.create(college=col, degree='12345', specialization='Finance')

        out = StringIO()
        call_command('clean_directory_pollutions', stdout=out)

        bs.refresh_from_db()
        self.assertEqual(bs.gender_type, 'Co-ed')
        self.assertNotIn('110022', bs.boards)
        self.assertNotIn('+2)', bs.boards)
        self.assertFalse(bs.about.startswith('About Us'))
        self.assertNotIn('[if gte mso', bs.about)

        f_col = self.client.get('/api/colleges/facets/')
        self.assertEqual(f_col.status_code, 200)
        self.assertNotIn('12345', f_col.data.get('degrees', []))

        f_bs = self.client.get('/api/boarding-schools/facets/')
        self.assertEqual(f_bs.status_code, 200)
        self.assertNotIn('110022', f_bs.data.get('boards', []))
