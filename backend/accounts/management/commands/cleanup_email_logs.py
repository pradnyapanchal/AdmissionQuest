from django.core.management.base import BaseCommand

from accounts.email_infra_views import run_email_db_cleanup


class Command(BaseCommand):
    help = 'Clean up stale email logs, expired OTPs, and old broadcast recipient rows to keep VPS DB lean.'

    def add_arguments(self, parser):
        parser.add_argument('--days', type=int, default=None, help='Override email log retention days.')

    def handle(self, *args, **options):
        freed = run_email_db_cleanup(days_override=options.get('days'))
        self.stdout.write(self.style.SUCCESS(f'Cleanup complete: {freed}'))
