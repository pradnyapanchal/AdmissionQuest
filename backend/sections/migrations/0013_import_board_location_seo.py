import json
from pathlib import Path
from django.db import migrations


def import_board_location_seo(apps, schema_editor):
    ListingPageSEO = apps.get_model('sections', 'ListingPageSEO')
    data_path = Path(__file__).resolve().parents[1] / 'data' / 'board_seo_pages_631.json'
    if not data_path.exists():
        return

    items = json.loads(data_path.read_text(encoding='utf-8-sig'))
    for item in items:
        ListingPageSEO.objects.update_or_create(
            page_key=item['page_key'][:120],
            defaults={
                'url_path': item['url_path'][:255],
                'live_href': item['live_href'][:255],
                'status': item.get('status', 'published'),
                'city': item.get('city', '')[:120],
                'state': item.get('state', '')[:120],
                'institution_type': item.get('institution_type', 'boarding_school')[:64],
                'board_or_stream': item.get('board_or_stream', '')[:120],
                'h1': item.get('h1', '')[:255],
                'seo_title': item.get('seo_title', '')[:255],
                'seo_description': item.get('seo_description', ''),
                'focus_keyword': item.get('focus_keyword', '')[:150],
                'overview_text': item.get('overview_text', ''),
                'canonical_url': item.get('canonical_url', '')[:500],
                'meta_robots': item.get('meta_robots', 'index, follow')[:64],
            },
        )


class Migration(migrations.Migration):

    dependencies = [
        ('sections', '0012_import_legacy_seo_and_redirects'),
    ]

    operations = [
        migrations.RunPython(import_board_location_seo, migrations.RunPython.noop),
    ]
