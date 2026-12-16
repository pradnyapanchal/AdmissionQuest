import json
from pathlib import Path
from django.db import migrations


def import_legacy_seo_and_redirects(apps, schema_editor):
    ListingPageSEO = apps.get_model('sections', 'ListingPageSEO')
    SlugRedirect = apps.get_model('sections', 'SlugRedirect')

    data_dir = Path(__file__).resolve().parents[1] / 'data'
    seo_path = data_dir / 'seo_pages_867.json'
    redirects_path = data_dir / 'redirects_301.json'

    if seo_path.exists():
        seo_items = json.loads(seo_path.read_text(encoding='utf-8-sig'))
        for item in seo_items:
            ListingPageSEO.objects.update_or_create(
                page_key=item['page_key'][:120],
                defaults={
                    'url_path': item['url_path'][:255],
                    'live_href': item['live_href'][:255],
                    'status': item.get('status', 'published'),
                    'city': item.get('city', '')[:120],
                    'state': item.get('state', '')[:120],
                    'institution_type': item.get('institution_type', '')[:64],
                    'h1': item.get('h1', '')[:255],
                    'seo_title': item.get('seo_title', '')[:255],
                    'seo_description': item.get('seo_description', ''),
                    'focus_keyword': item.get('focus_keyword', '')[:150],
                    'canonical_url': item.get('canonical_url', '')[:500],
                    'meta_robots': item.get('meta_robots', 'index, follow')[:64],
                },
            )

    if redirects_path.exists():
        redirect_items = json.loads(redirects_path.read_text(encoding='utf-8-sig'))
        for r in redirect_items:
            SlugRedirect.objects.update_or_create(
                old_path=r['old_path'][:500],
                defaults={
                    'new_path': r['new_path'][:500],
                    'status_code': int(r.get('status_code', 301)),
                },
            )


class Migration(migrations.Migration):

    dependencies = [
        ('sections', '0011_toprankinglist_extras'),
    ]

    operations = [
        migrations.RunPython(import_legacy_seo_and_redirects, migrations.RunPython.noop),
    ]
