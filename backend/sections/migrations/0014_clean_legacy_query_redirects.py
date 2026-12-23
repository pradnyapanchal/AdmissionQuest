import json
from pathlib import Path
from django.db import migrations


def clean_query_redirects(apps, schema_editor):
    SlugRedirect = apps.get_model('sections', 'SlugRedirect')
    red_path = Path(__file__).resolve().parents[1] / 'data' / 'redirects_301.json'
    if not red_path.exists():
        return
    items = json.loads(red_path.read_text(encoding='utf-8-sig'))
    for r in items:
        SlugRedirect.objects.update_or_create(
            old_path=r['old_path'][:500],
            defaults={
                'new_path': r['new_path'][:500],
                'status_code': int(r.get('status_code', 301)),
            },
        )


class Migration(migrations.Migration):

    dependencies = [
        ('sections', '0013_import_board_location_seo'),
    ]

    operations = [
        migrations.RunPython(clean_query_redirects, migrations.RunPython.noop),
    ]
