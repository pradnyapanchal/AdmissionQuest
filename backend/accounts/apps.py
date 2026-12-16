import sys
from django.apps import AppConfig


class AccountsConfig(AppConfig):
    default_auto_field = 'django.db.models.BigAutoField'
    name = 'accounts'

    def ready(self):
        argv_str = ' '.join(sys.argv).lower()
        if any(skip in argv_str for skip in ('makemigrations', 'migrate', 'collectstatic', 'check', 'shell', 'run_broadcast_worker')):
            return
        try:
            from .email_broadcast_service import start_broadcast_worker_once
            start_broadcast_worker_once()
        except Exception:
            pass
