import json
from pathlib import Path
from django.db import migrations


def _s(val, default=''):
    if val is None or val == '':
        return default
    if isinstance(val, list):
        return ', '.join(str(x) for x in val if x is not None)
    return str(val)


def _to_int(val):
    if val is None or val == '':
        return None
    try:
        return int(float(str(val).replace(',', '').strip()))
    except (ValueError, TypeError):
        return None


def add_batch6_institutions(apps, schema_editor):
    College = apps.get_model('colleges', 'College')
    CollegeCourse = apps.get_model('colleges', 'CollegeCourse')
    CourseFee = apps.get_model('colleges', 'CourseFee')
    BoardingSchool = apps.get_model('colleges', 'BoardingSchool')
    BoardingSchoolFee = apps.get_model('colleges', 'BoardingSchoolFee')
    BoardingSchoolFacility = apps.get_model('colleges', 'BoardingSchoolFacility')

    data_path = Path(__file__).resolve().parents[1] / 'data' / 'batch6_985_institutions.json'
    if not data_path.exists():
        return

    items = json.loads(data_path.read_text(encoding='utf-8-sig'))
    for item in items:
        slug = _s(item.get('slug'))[:500]
        if not slug:
            continue

        cover_url = _s(item.get('cover_image') or item.get('cover_image_url'), f"/media/covers/{slug}_cover.jpg")

        if item.get('kind') == 'boarding_school':
            board_raw = _s(item.get('board'), 'CBSE')
            boards = [b.strip() for b in board_raw.replace('/', ',').split(',') if b.strip()] or ['CBSE']
            grades_raw = item.get('grades_offered') or ['Nursery - Class 12']
            grades_str = ', '.join(str(x) for x in grades_raw) if isinstance(grades_raw, list) else _s(grades_raw, 'Nursery - Class 12')
            fmin = _to_int(item.get('annual_fee_min'))
            fmax = _to_int(item.get('annual_fee_max')) or fmin

            obj, _ = BoardingSchool.objects.update_or_create(
                slug=slug,
                defaults={
                    'canonical_key': f"aq-batch6-{slug}"[:500],
                    'name': _s(item.get('name'))[:255],
                    'section': 'boarding_school',
                    'country': 'India',
                    'state': _s(item.get('state'))[:100],
                    'city': _s(item.get('city'))[:100],
                    'address': _s(item.get('address')),
                    'pincode': _s(item.get('pincode'))[:16],
                    'phone': _s(item.get('phone')),
                    'email': _s(item.get('email')),
                    'website': _s(item.get('website')),
                    'boards': boards,
                    'boarding_type': _s(item.get('affiliation'), 'Boarding School')[:64],
                    'gender_type': _s(item.get('school_type'), 'Co-ed')[:32],
                    'grades_offered': grades_str[:100],
                    'annual_fee_min_inr': fmin,
                    'annual_fee_max_inr': fmax,
                    'description': _s(item.get('description')),
                    'cover_image_url': cover_url,
                    'seo_title': _s(item.get('seo_title')),
                    'seo_description': _s(item.get('seo_description')),
                    'focus_keyword': _s(item.get('focus_keyword')),
                    'status': 'published',
                    'is_verified': True,
                    'meta_robots': 'index, follow',
                },
            )

            fee_rows = item.get('fee_structure') or []
            if isinstance(fee_rows, dict):
                fee_rows = [fee_rows]
            dict_rows = [r for r in fee_rows if isinstance(r, dict)]
            if dict_rows:
                for row in dict_rows:
                    rfee = _to_int(row.get('fee')) or fmin
                    if rfee:
                        BoardingSchoolFee.objects.get_or_create(
                            school=obj,
                            grade_group=_s(row.get('class_name'), 'All')[:100],
                            boarding_type='Boarding School',
                            defaults={
                                'amount_min_inr': rfee,
                                'amount_max_inr': rfee,
                                'annual_fee_inr': rfee,
                                'period': 'per_year',
                                'session': '2027-28',
                            },
                        )
            elif fmin:
                BoardingSchoolFee.objects.get_or_create(
                    school=obj,
                    grade_group=grades_str[:100] or 'All',
                    boarding_type='Boarding School',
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
            cat = _s(item.get('category'), 'Engineering')
            sec = 'management' if 'management' in cat.lower() else 'engineering'
            fmin = _to_int(item.get('annual_fee_min'))
            fmax = _to_int(item.get('annual_fee_max')) or fmin
            degrees = item.get('degrees_offered') or ['Degree Program']
            deg_primary = _s(degrees[0], 'Degree Program') if isinstance(degrees, list) and degrees else _s(degrees, 'Degree Program')

            obj, _ = College.objects.update_or_create(
                slug=slug,
                defaults={
                    'canonical_key': f"aq-batch6-{slug}"[:500],
                    'name': _s(item.get('name'))[:255],
                    'country': 'India',
                    'state': _s(item.get('state'))[:100],
                    'city': _s(item.get('city'))[:100],
                    'address': _s(item.get('address')),
                    'pincode': _s(item.get('pincode'))[:16],
                    'phone': _s(item.get('phone')),
                    'email': _s(item.get('email')),
                    'website': _s(item.get('website')),
                    'sections': [sec],
                    'streams': [cat],
                    'institution_type': 'Private / Affiliated College',
                    'ownership': 'Private',
                    'affiliation': _s(item.get('affiliation')),
                    'accreditation': ['AICTE'],
                    'description': _s(item.get('description')),
                    'cover_image_url': cover_url,
                    'seo_title': _s(item.get('seo_title')),
                    'seo_description': _s(item.get('seo_description')),
                    'focus_keyword': _s(item.get('focus_keyword')),
                    'status': 'published',
                    'is_verified': True,
                    'meta_robots': 'index, follow',
                },
            )

            fee_rows = item.get('fee_structure') or []
            if isinstance(fee_rows, dict):
                fee_rows = [fee_rows]
            dict_rows = [r for r in fee_rows if isinstance(r, dict)]
            if dict_rows:
                for row in dict_rows:
                    prog = _s(row.get('program'), deg_primary)[:100]
                    rfee = _to_int(row.get('annual_fee')) or fmin
                    dur = _s(row.get('duration'), '4 Years')[:50]
                    CollegeCourse.objects.get_or_create(
                        college=obj,
                        degree=prog,
                        defaults={
                            'specialization': _s(item.get('courses_summary'))[:200],
                            'display_name': prog[:200],
                            'level': 'PG' if any(x in prog.upper() for x in ['MBA', 'M.TECH', 'MCA', 'M.E', 'PG']) else 'UG',
                            'stream': cat,
                            'duration': dur,
                            'fee_min_inr': rfee,
                            'fee_max_inr': rfee,
                            'fee_period': 'Annual',
                        },
                    )
                    if rfee:
                        CourseFee.objects.get_or_create(
                            college=obj,
                            fee_type='Tuition',
                            label=f"{prog} Annual Tuition Fee"[:200],
                            defaults={
                                'period': 'Annual',
                                'annual_fee_min_inr': rfee,
                                'annual_fee_max_inr': rfee,
                                'amount_min_inr': rfee,
                                'amount_max_inr': rfee,
                            },
                        )
            else:
                CollegeCourse.objects.get_or_create(
                    college=obj,
                    degree=deg_primary[:100],
                    defaults={
                        'specialization': _s(item.get('courses_summary'))[:200],
                        'display_name': deg_primary[:200],
                        'level': 'UG',
                        'stream': cat,
                        'duration': '4 Years',
                        'fee_min_inr': fmin,
                        'fee_max_inr': fmax,
                        'fee_period': 'Annual',
                    },
                )
                if fmin:
                    CourseFee.objects.get_or_create(
                        college=obj,
                        fee_type='Tuition',
                        label=f"{deg_primary} Annual Tuition Fee"[:200],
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
        ('colleges', '0033_add_batch5_300_institutions'),
    ]

    operations = [
        migrations.RunPython(add_batch6_institutions, migrations.RunPython.noop),
    ]
