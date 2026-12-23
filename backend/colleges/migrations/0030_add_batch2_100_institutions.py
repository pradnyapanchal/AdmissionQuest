import json
from pathlib import Path
from django.db import migrations


def add_batch2_institutions(apps, schema_editor):
    College = apps.get_model('colleges', 'College')
    CollegeCourse = apps.get_model('colleges', 'CollegeCourse')
    CourseFee = apps.get_model('colleges', 'CourseFee')
    BoardingSchool = apps.get_model('colleges', 'BoardingSchool')
    BoardingSchoolFee = apps.get_model('colleges', 'BoardingSchoolFee')
    BoardingSchoolFacility = apps.get_model('colleges', 'BoardingSchoolFacility')

    data_path = Path(__file__).resolve().parents[1] / 'data' / 'batch2_100_institutions.json'
    if not data_path.exists():
        return

    items = json.loads(data_path.read_text(encoding='utf-8-sig'))
    for item in items:
        slug = (item.get('slug') or '')[:500]
        if not slug:
            continue

        if item.get('kind') == 'boarding_school':
            obj, _ = BoardingSchool.objects.update_or_create(
                slug=slug,
                defaults={
                    'canonical_key': f"aq-batch2-{slug}"[:500],
                    'name': item['name'],
                    'section': 'boarding_school',
                    'country': 'India',
                    'state': (item.get('state') or '')[:100],
                    'city': (item.get('city') or '')[:100],
                    'address': item.get('address') or '',
                    'pincode': (item.get('pincode') or '')[:16],
                    'phone': item.get('phone') or '',
                    'email': item.get('email') or '',
                    'website': item.get('website') or '',
                    'boards': item.get('boards') or ['CBSE'],
                    'boarding_type': (item.get('boarding_type') or 'Boarding School')[:64],
                    'gender_type': (item.get('gender_type') or 'Co-ed')[:32],
                    'grades_offered': (item.get('grades_offered') or 'Nursery - Class 12')[:100],
                    'annual_fee_min_inr': item.get('annual_fee_min_inr'),
                    'annual_fee_max_inr': item.get('annual_fee_max_inr'),
                    'description': item.get('description') or '',
                    'cover_image_url': item.get('cover_image_url') or f"/media/covers/{slug}_cover.jpg",
                    'seo_title': item.get('seo_title') or '',
                    'seo_description': item.get('seo_description') or '',
                    'focus_keyword': item.get('focus_keyword') or '',
                    'status': 'published',
                    'is_verified': True,
                    'meta_robots': 'index, follow',
                },
            )
            fmin = item.get('annual_fee_min_inr')
            fmax = item.get('annual_fee_max_inr')
            if fmin:
                BoardingSchoolFee.objects.get_or_create(
                    school=obj,
                    grade_group=item.get('grades_offered') or 'All',
                    boarding_type=item.get('boarding_type') or 'Boarding School',
                    defaults={
                        'amount_min_inr': fmin,
                        'amount_max_inr': fmax or fmin,
                        'annual_fee_inr': fmin,
                        'period': 'per_year',
                        'session': '2027-28',
                    },
                )
            for fac in ['Campus Classrooms', 'Library', 'Science & Computer Labs', 'Sports Ground']:
                BoardingSchoolFacility.objects.get_or_create(
                    school=obj,
                    facility=fac,
                    defaults={'category': 'Campus'},
                )
        else:
            obj, _ = College.objects.update_or_create(
                slug=slug,
                defaults={
                    'canonical_key': f"aq-batch2-{slug}"[:500],
                    'name': item['name'],
                    'country': 'India',
                    'state': (item.get('state') or '')[:100],
                    'city': (item.get('city') or '')[:100],
                    'address': item.get('address') or '',
                    'pincode': (item.get('pincode') or '')[:16],
                    'phone': item.get('phone') or '',
                    'email': item.get('email') or '',
                    'website': item.get('website') or '',
                    'sections': item.get('sections') or ['engineering'],
                    'streams': item.get('streams') or ['Engineering'],
                    'institution_type': (item.get('institution_type') or 'Private College')[:100],
                    'ownership': 'Private',
                    'affiliation': item.get('affiliation') or '',
                    'accreditation': item.get('accreditation') or ['AICTE'],
                    'description': item.get('description') or '',
                    'cover_image_url': item.get('cover_image_url') or f"/media/covers/{slug}_cover.jpg",
                    'seo_title': item.get('seo_title') or '',
                    'seo_description': item.get('seo_description') or '',
                    'focus_keyword': item.get('focus_keyword') or '',
                    'status': 'published',
                    'is_verified': True,
                    'meta_robots': 'index, follow',
                },
            )
            deg = item.get('degree') or 'Degree Program'
            spec = item.get('specialization') or ''
            fmin = item.get('fee_min_inr')
            fmax = item.get('fee_max_inr')
            CollegeCourse.objects.get_or_create(
                college=obj,
                degree=deg,
                defaults={
                    'specialization': spec,
                    'display_name': f"{deg} ({spec})"[:200],
                    'level': item.get('level') or 'UG',
                    'stream': (item.get('streams') or ['Engineering'])[0],
                    'duration': item.get('duration') or '4 Years',
                    'fee_min_inr': fmin,
                    'fee_max_inr': fmax,
                    'fee_period': 'Annual',
                },
            )
            if fmin:
                CourseFee.objects.get_or_create(
                    college=obj,
                    fee_type='Tuition',
                    label=f"{deg} Annual Tuition Fee",
                    defaults={
                        'period': 'Annual',
                        'annual_fee_min_inr': fmin,
                        'annual_fee_max_inr': fmax or fmin,
                        'amount_min_inr': fmin,
                        'amount_max_inr': fmax or fmin,
                    },
                )


class Migration(migrations.Migration):

    dependencies = [
        ('colleges', '0029_add_batch1_missing_institutions'),
    ]

    operations = [
        migrations.RunPython(add_batch2_institutions, migrations.RunPython.noop),
    ]
