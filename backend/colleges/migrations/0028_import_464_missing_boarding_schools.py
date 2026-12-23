import json
from pathlib import Path
from django.db import migrations


def import_missing_schools(apps, schema_editor):
    BoardingSchool = apps.get_model('colleges', 'BoardingSchool')
    data_path = Path(__file__).resolve().parents[1] / 'data' / 'missing_schools_537.json'
    if not data_path.exists():
        return

    items = json.loads(data_path.read_text(encoding='utf-8-sig'))
    for item in items:
        slug = (item.get('slug') or '')[:500]
        if not slug:
            continue
        if BoardingSchool.objects.filter(slug=slug).exists():
            continue
        ckey = f"aq-clean-{slug}"[:500]
        if BoardingSchool.objects.filter(canonical_key=ckey).exists():
            continue

        def _int_or_none(v):
            try:
                return int(float(v)) if v not in (None, '') else None
            except (TypeError, ValueError):
                return None

        BoardingSchool.objects.create(
            canonical_key=ckey,
            slug=slug,
            name=(item.get('name') or slug.replace('-', ' ').title()),
            section='boarding_school',
            country='India',
            state=(item.get('state') or '')[:100],
            city=(item.get('city') or '')[:100],
            address=(item.get('address') or ''),
            pincode=(item.get('pincode') or '')[:16],
            phone=(item.get('phone') or ''),
            email=(item.get('email') or ''),
            website=(item.get('website') or ''),
            boards=item.get('boards') or [],
            boarding_type=(item.get('boarding_type') or 'Boarding School')[:64],
            gender_type=(item.get('gender_type') or 'Co-ed')[:32],
            grades_offered=(item.get('grades_offered') or '')[:100],
            description=(item.get('description') or ''),
            about=(item.get('about') or ''),
            annual_fee_min_inr=_int_or_none(item.get('annual_fee_min')),
            annual_fee_max_inr=_int_or_none(item.get('annual_fee_max')),
            seo_title=(item.get('seo_title') or ''),
            seo_description=(item.get('seo_description') or ''),
            focus_keyword=(item.get('focus_keyword') or ''),
            canonical_url=f"https://www.admissionquest.com/boarding-school/{slug}",
            status='published',
            hostel=True,
        )


class Migration(migrations.Migration):

    dependencies = [
        ('colleges', '0027_update_prashanti_gurukulam'),
    ]

    operations = [
        migrations.RunPython(import_missing_schools, migrations.RunPython.noop),
    ]
