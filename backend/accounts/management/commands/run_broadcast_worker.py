import time
from django.core.management.base import BaseCommand

from accounts.email_broadcast_service import process_due_broadcast_batches


class Command(BaseCommand):
    help = 'Run the rate-limited email broadcast batch worker.'

    def add_arguments(self, parser):
        parser.add_argument('--once', action='store_true', help='Process due batches once and exit.')
        parser.add_argument('--interval', type=int, default=20, help='Polling interval in seconds.')

    def handle(self, *args, **options):
        if options['once']:
            count = process_due_broadcast_batches()
            self.stdout.write(self.style.SUCCESS(f'Processed {count} broadcast emails.'))
            return

        interval = max(5, int(options['interval'] or 20))
        self.stdout.write(self.style.SUCCESS(f'Email broadcast worker started (poll={interval}s)...'))
        while True:
            try:
                process_due_broadcast_batches()
            except Exception as exc:
                self.stderr.write(f'Broadcast worker error: {exc}')
            time.sleep(interval)
