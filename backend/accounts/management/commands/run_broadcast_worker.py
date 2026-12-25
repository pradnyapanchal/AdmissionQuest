import time
from django.core.management.base import BaseCommand

from accounts.email_broadcast_service import process_due_broadcast_batches
from accounts.email_infra_views import get_cleanup_policy, run_email_db_cleanup


class Command(BaseCommand):
    help = 'Run the rate-limited email broadcast batch worker.'

    def add_arguments(self, parser):
        parser.add_argument('--once', action='store_true', help='Process due batches once and exit.')
        parser.add_argument('--interval', type=int, default=20, help='Polling interval in seconds.')

    def _maybe_auto_cleanup(self, last_ts: float) -> float:
        now = time.time()
        if now - last_ts < 86400:
            return last_ts
        try:
            pol = get_cleanup_policy()
            if pol.get('auto_cleanup_enabled'):
                run_email_db_cleanup()
        except Exception:
            pass
        return now

    def handle(self, *args, **options):
        if options['once']:
            count = process_due_broadcast_batches()
            self._maybe_auto_cleanup(0.0)
            self.stdout.write(self.style.SUCCESS(f'Processed {count} broadcast emails.'))
            return

        interval = max(5, int(options['interval'] or 20))
        self.stdout.write(self.style.SUCCESS(f'Email broadcast worker started (poll={interval}s)...'))
        last_cleanup = 0.0
        while True:
            try:
                process_due_broadcast_batches()
                last_cleanup = self._maybe_auto_cleanup(last_cleanup)
            except Exception as exc:
                self.stderr.write(f'Broadcast worker error: {exc}')
            time.sleep(interval)
