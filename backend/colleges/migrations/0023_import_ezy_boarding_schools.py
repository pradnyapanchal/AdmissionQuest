import gzip
import json
from decimal import Decimal, InvalidOperation
from pathlib import Path
from django.db import migrations


def _as_int(val):
    if val in (None, ''):
        return None
    try:
        return int(float(str(val).strip()))
    except Exception:
        return None


def _as_decimal(val):
    if val in (None, ''):
        return None
    try:
        num = float(str(val).strip())
        if abs(num) > 180:
            return None
        return Decimal(f'{num:.6f}')
    except (InvalidOperation, Exception):
        return None


def _as_float(val):
    if val in (None, ''):
        return 0.0
    try:
        return float(str(val).strip())
    except Exception:
        return 0.0


def import_ezy_boarding_schools(apps, schema_editor):
    BoardingSchool = apps.get_model('colleges', 'BoardingSchool')
    BoardingSchoolFacility = apps.get_model('colleges', 'BoardingSchoolFacility')
    BoardingSchoolImage = apps.get_model('colleges', 'BoardingSchoolImage')
    BoardingSchoolFee = apps.get_model('colleges', 'BoardingSchoolFee')

    dump_path = Path(__file__).resolve().parents[1] / 'data' / 'ezy_boarding_schools.json.gz'
    if not dump_path.exists():
        return

    with gzip.open(dump_path, 'rt', encoding='utf-8') as gz:
        records = json.load(gz)

    if not isinstance(records, list) or not records:
        return

    existing_slugs = set(BoardingSchool.objects.values_list('slug', flat=True))
    existing_keys = set(BoardingSchool.objects.values_list('canonical_key', flat=True))

    facilities_to_create = []
    images_to_create = []
    fees_to_create = []

    for idx, r in enumerate(records):
        name = (r.get('name') or '').strip()
        if not name:
            continue

        base_slug = (r.get('slug') or '').strip()[:450] or f'boarding-school-ezy-{idx + 1}'
        canonical_key = f'ezy-{base_slug}'[:500]
        if canonical_key in existing_keys:
            continue

        slug = base_slug
        suffix = 1
        while slug in existing_slugs:
            slug = f'{base_slug}-{suffix}'[:500]
            suffix += 1
        existing_slugs.add(slug)
        existing_keys.add(canonical_key)

        imgs = [str(im).strip() for im in (r.get('images') or []) if str(im).strip()]
        cover_url = imgs[0] if imgs else None
        logo_url = (r.get('logo') or '').strip() or None
        boards = [str(b).strip()[:64] for b in (r.get('boards') or []) if str(b).strip()]

        school_obj = BoardingSchool.objects.create(
            canonical_key=canonical_key,
            slug=slug,
            name=name[:255],
            section='boarding_school',
            country='India',
            state=(r.get('state') or 'India')[:100],
            city=(r.get('city') or '')[:100],
            locality=(r.get('area') or '')[:200],
            address=r.get('address') or '',
            latitude=_as_decimal(r.get('lat')),
            longitude=_as_decimal(r.get('lng')),
            website=(r.get('website') or '')[:500],
            phone=(r.get('phone') or '')[:100],
            email=(r.get('email') or '')[:254],
            boards=boards,
            boarding_type=(r.get('type') or 'Boarding School')[:64],
            gender_type=(r.get('gender') or '')[:32],
            grades_offered=(r.get('classes') or '')[:100],
            medium_of_instruction=(r.get('medium') or 'English')[:64],
            established_year=_as_int(r.get('founded')),
            student_teacher_ratio=(r.get('student_teacher_ratio') or '')[:32] or None,
            annual_fee_min_inr=_as_int(r.get('fee_min')),
            annual_fee_max_inr=_as_int(r.get('fee_max')),
            description=r.get('description') or '',
            academic_session=(r.get('academic_session') or '2027-28')[:64],
            hostel=bool(r.get('hostel', True)),
            admissions_open=True,
            reviews_count=_as_int(r.get('reviews')) or 0,
            logo_url=logo_url,
            cover_image_url=cover_url,
            rating=_as_float(r.get('rating')),
            is_verified=False,
            is_featured=False,
            status='published',
            source_site=(r.get('source_site') or 'ezyschooling.com')[:100],
            source_url=(r.get('source_url') or '')[:500],
            mongo_extra=r.get('mongo_extra') if isinstance(r.get('mongo_extra'), dict) else {},
        )

        seen_fac = set()
        for fc in (r.get('facilities') or []):
            label = str(fc or '').strip()
            if label and label.lower() not in seen_fac:
                seen_fac.add(label.lower())
                facilities_to_create.append(
                    BoardingSchoolFacility(
                        school=school_obj,
                        category='general',
                        facility=label[:255],
                    )
                )

        for im_idx, im_url in enumerate(imgs[:10]):
            images_to_create.append(
                BoardingSchoolImage(
                    school=school_obj,
                    kind='cover' if im_idx == 0 else 'gallery',
                    url=im_url,
                )
            )

        for f_idx, cf in enumerate(r.get('class_fees') or []):
            if not isinstance(cf, dict):
                continue
            annual_v = _as_int(cf.get('annual_fee'))
            monthly_v = _as_int(cf.get('monthly_fee'))
            one_time_v = _as_int(cf.get('one_time_fee'))
            first_yr_v = _as_int(cf.get('first_year_total'))
            fees_to_create.append(
                BoardingSchoolFee(
                    school=school_obj,
                    fee_type='tuition',
                    grade_group=str(cf.get('class_name') or 'All')[:100],
                    boarding_type=(r.get('type') or 'Boarding School')[:64],
                    period='per_year',
                    session=str(cf.get('fee_session') or '2027-28')[:32],
                    annual_fee_inr=annual_v,
                    monthly_fee_inr=monthly_v,
                    one_time_fee_inr=one_time_v,
                    first_year_total=first_yr_v,
                    amount_min_inr=annual_v or first_yr_v,
                    is_open=True,
                    sort_order=f_idx,
                    items=cf.get('items') if isinstance(cf.get('items'), list) else [],
                )
            )

    if facilities_to_create:
        BoardingSchoolFacility.objects.bulk_create(facilities_to_create, batch_size=1000)
    if images_to_create:
        BoardingSchoolImage.objects.bulk_create(images_to_create, batch_size=1000)
    if fees_to_create:
        BoardingSchoolFee.objects.bulk_create(fees_to_create, batch_size=1000)


class Migration(migrations.Migration):

    dependencies = [
        ('colleges', '0022_gurukul_boarding_only'),
    ]

    operations = [
        migrations.RunPython(import_ezy_boarding_schools, migrations.RunPython.noop),
    ]
