from django.contrib.auth.models import User
from django.core.management.base import BaseCommand
from django.db.models import Q

from accounts.models import InstitutionOwner, InstitutionRegistration, UserNotification
from colleges.models import BoardingSchool, CounsellingLead, SubscriptionPlan

TEST_EMAIL_DOMAINS = ('@aq.test', '@test.com', '@test.in', '@example.com', '@gurukul.demo', '@admissionquest.test', '@gurukulgateway.test', '.test')
PROTECTED_EMAILS = {'pradnyapanchal130@gmail.com', 'admin@admissionquest.com', 'superadmin@admissionquest.in'}


def _email_q(field: str) -> Q:
    q = Q(**{f'{field}__istartswith': 'qa_owner_'})
    for dom in TEST_EMAIL_DOMAINS:
        q |= Q(**{f'{field}__iendswith': dom})
    return q


def _is_test_user_q() -> Q:
    return (
        Q(username__in=['aq_admin_test_wf', 'owner_a_test_wf', 'owner_b_test_wf'])
        | Q(username__endswith='_test_wf')
        | Q(username__istartswith='qa_owner_')
        | _email_q('email')
        | _email_q('username')
    )


class Command(BaseCommand):
    help = 'Remove test/workflow logins, registrations, leads, and test schools/plans without removing any real data or features.'

    def handle(self, *args, **options):
        test_users = User.objects.filter(_is_test_user_q()).exclude(email__in=PROTECTED_EMAILS)
        user_ids = list(test_users.values_list('id', flat=True))

        test_owners = InstitutionOwner.objects.filter(
            Q(user_id__in=user_ids) | Q(organization_name__in=['School A WF', 'School B WF'])
        )
        owner_ids = list(test_owners.values_list('id', flat=True))

        reg_del, _ = InstitutionRegistration.objects.filter(owner_id__in=owner_ids).delete()
        notif_del, _ = UserNotification.objects.filter(user_id__in=user_ids).delete()
        lead_del, _ = CounsellingLead.objects.filter(
            Q(assigned_owner_id__in=owner_ids) | _email_q('email')
        ).delete()
        school_del, _ = BoardingSchool.objects.filter(
            slug__in=['alpha-boarding-wf', 'beta-boarding-wf', 'test-school-a-wf', 'test-school-b-wf']
        ).delete()
        plan_del, _ = SubscriptionPlan.objects.filter(slug='pro-test-wf').delete()
        owner_del, _ = test_owners.delete()
        user_del, _ = test_users.delete()

        remaining_users = list(User.objects.values_list('username', 'email', 'is_superuser', 'is_staff').order_by('id'))
        remaining_regs = list(InstitutionRegistration.objects.values_list('institution_name', 'contact_email', 'status').order_by('id'))

        self.stdout.write(self.style.SUCCESS(
            f'AQ Cleanup done — users:{user_del} owners:{owner_del} regs:{reg_del} '
            f'leads:{lead_del} schools:{school_del} plans:{plan_del} notifs:{notif_del} | '
            f'remaining_users:{len(remaining_users)} remaining_regs:{len(remaining_regs)}'
        ))
        self.stdout.write(f'AQ remaining_users: {remaining_users}')
        self.stdout.write(f'AQ remaining_regs: {remaining_regs}')
