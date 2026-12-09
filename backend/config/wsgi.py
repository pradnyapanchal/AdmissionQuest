"""
WSGI config for config project.

It exposes the WSGI callable as a module-level variable named ``application``.

For more information on this file, see
https://docs.djangoproject.com/en/5.2/howto/deployment/wsgi/
"""

import os

from django.core.wsgi import get_wsgi_application

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'config.settings')

application = get_wsgi_application()

# Fast check: only run pending migrations if new tables are not yet created
try:
    from django.db import connection
    if 'accounts_login_attempt' not in connection.introspection.table_names():
        from django.core.management import call_command
        call_command('migrate', verbosity=0, interactive=False)
except Exception:
    pass
