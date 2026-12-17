import json
from decimal import Decimal, InvalidOperation
from pathlib import Path
from django.db import migrations


def _as_list(val):
    if isinstance(val, list):
        return val
    if isinstance(val, str):
        s = val.strip()
        if not s:
            return []
        try:
            parsed = json.loads(s)
            if isinstance(parsed, list):
                return parsed
        except Exception:
            pass
    return []


def _as_dict(val):
    if isinstance(val, dict):
        return val
    if isinstance(val, str):
        s = val.strip()
        if not s:
            return {}
        try:
            parsed = json.loads(s)
            if isinstance(parsed, dict):
                return parsed
        except Exception:
            pass
    return {}


def _as_int(val):
    if val is None or val == '':
        return None
    try:
        return int(float(str(val).strip()))
    except Exception:
        return None


def _as_decimal(val):
    if val is None or val == '':
        return None
    try:
        return Decimal(str(val).strip())
    except (InvalidOperation, Exception):
        return None


def import_gurukul_boarding_schools(apps, schema_editor):
    BoardingSchool = apps.get_model('colleges', 'BoardingSchool')
    BoardingSchoolFacility = apps.get_model('colleges', 'BoardingSchoolFacility')
    BoardingSchoolImage = apps.get_model('colleges', 'BoardingSchoolImage')
    BoardingSchoolFee = apps.get_model('colleges', 'BoardingSchoolFee')
    BoardingSchoolFAQ = apps.get_model('colleges', 'BoardingSchoolFAQ')

    dump_path = Path(__file__).resolve().parents[1] / 'data' / 'gurukul_schools_dump.json'
    if not dump_path.exists():
        return

    records = json.loads(dump_path.read_text(encoding='utf-8-sig'))

    schools_raw = [
        r for r in records
        if r.get('model') == 'core.school'
        and (
            'boarding' in ((r.get('fields') or {}).get('type') or '').lower()
            or 'boarding' in ((r.get('fields') or {}).get('boarding_type') or '').lower()
            or 'residential' in ((r.get('fields') or {}).get('type') or '').lower()
        )
    ]
    if not schools_raw:
        return

    facilities_by_school = {}
    photos_by_school = {}
    classfees_by_school = {}
    reviews_by_school = {}

    for r in records:
        m = r.get('model')
        f = r.get('fields') or {}
        sid = f.get('school')
        if sid is None:
            continue
        if m == 'core.facility':
            facilities_by_school.setdefault(sid, []).append(f)
        elif m == 'core.photo':
            photos_by_school.setdefault(sid, []).append(f)
        elif m == 'core.classfee':
            classfees_by_school.setdefault(sid, []).append(f)
        elif m == 'core.review':
            reviews_by_school.setdefault(sid, []).append(f)

    # Remove all existing boarding school data cleanly
    BoardingSchool.objects.all().delete()

    seen_slugs = set()
    facilities_to_create = []
    images_to_create = []
    fees_to_create = []
    faqs_to_create = []

    for r in schools_raw:
        pk = r.get('pk')
        f = r.get('fields') or {}

        base_slug = (f.get('slug') or '').strip()[:480] or f'boarding-school-{pk}'
        slug = base_slug
        suffix = 1
        while slug in seen_slugs:
            slug = f'{base_slug}-{suffix}'
            suffix += 1
        seen_slugs.add(slug)

        school_photos = photos_by_school.get(pk, [])
        cover_photo_url = (f.get('image') or '').strip()
        if not cover_photo_url:
            for p in school_photos:
                if p.get('is_cover') and p.get('url'):
                    cover_photo_url = p['url'].strip()
                    break
        if not cover_photo_url and school_photos:
            cover_photo_url = (school_photos[0].get('url') or '').strip()

        school_reviews = reviews_by_school.get(pk, [])
        reviews_list = [
            {
                'author': rv.get('author') or 'Parent',
                'role': rv.get('role') or 'Parent',
                'rating': rv.get('rating') or 5,
                'title': rv.get('title') or '',
                'text': rv.get('text') or '',
                'verified': bool(rv.get('verified', True)),
                'reviewed_on': rv.get('reviewed_on') or '',
                'source': rv.get('source') or 'GurukulGateway',
            }
            for rv in school_reviews
        ]

        views_val = _as_int(f.get('views')) or 0
        is_feat = bool(f.get('pin_recommended')) or views_val >= 8000

        boards = [str(b)[:64] for b in _as_list(f.get('boards')) if b]
        languages = [str(l)[:64] for l in _as_list(f.get('languages')) if l]
        highlights = [str(h) for h in _as_list(f.get('highlights')) if h]
        awards = [str(a) for a in _as_list(f.get('awards')) if a]
        categories = [str(c)[:100] for c in _as_list(f.get('categories')) if c]
        admission_steps = [str(s) for s in _as_list(f.get('admission_steps')) if s]
        docs_req = [str(d)[:160] for d in _as_list(f.get('documents_required')) if d]
        docs_opt = [str(d)[:160] for d in _as_list(f.get('documents_optional')) if d]

        school_obj = BoardingSchool.objects.create(
            canonical_key=slug[:500],
            slug=slug[:500],
            name=(f.get('name') or 'Boarding School').strip(),
            popular_name=(f.get('initials') or '')[:200] or None,
            section='boarding_school',
            country='India',
            state=(f.get('state') or 'India')[:100],
            city=(f.get('city') or '')[:100],
            area=(f.get('area') or '')[:200],
            address=f.get('address') or '',
            latitude=_as_decimal(f.get('lat')),
            longitude=_as_decimal(f.get('lng')),
            website=f.get('website') or '',
            phone=f.get('phone') or '',
            email=f.get('email') or '',
            boards=boards,
            boarding_type=(f.get('boarding_type') or f.get('type') or 'Boarding School')[:64],
            gender_type=(f.get('gender') or '')[:32],
            grades_offered=(f.get('classes') or '')[:100],
            medium_of_instruction=(f.get('medium') or 'English')[:64],
            established_year=_as_int(f.get('founded')),
            student_teacher_ratio=(f.get('student_teacher_ratio') or '')[:32] or None,
            campus_size=(f.get('campus_size') or '')[:100],
            annual_fee_min_inr=_as_int(f.get('fee_min')),
            annual_fee_max_inr=_as_int(f.get('fee_max')),
            fee_label=(f.get('fee_label') or '')[:100],
            description=f.get('description') or '',
            branch_name=(f.get('branch_name') or '')[:200],
            is_main_campus=bool(f.get('is_main_campus', True)),
            academic_session=(f.get('academic_session') or f.get('session') or '2027-28')[:64],
            languages=languages,
            highlights=highlights,
            awards=awards,
            hostel=bool(f.get('hostel', True)),
            international=bool(f.get('international', False)),
            partner=bool(f.get('partner', False)),
            admissions_open=bool(f.get('admissions_open', True)),
            categories=categories,
            application_fee=_as_int(f.get('application_fee')),
            admission_steps=admission_steps,
            documents_required=docs_req,
            documents_optional=docs_opt,
            videos=_as_list(f.get('videos')),
            results=_as_list(f.get('results')),
            alumni=_as_list(f.get('alumni')),
            rating_parameters=_as_dict(f.get('rating_parameters')),
            reviews_list=reviews_list,
            reviews_count=_as_int(f.get('reviews')) or len(reviews_list),
            logo_url=f.get('logo') or None,
            cover_image_url=cover_photo_url or None,
            rating=float(f.get('rating') or 0.0),
            view_count=views_val,
            is_verified=bool(f.get('verified', False)),
            is_featured=is_feat,
            status='published',
            source_site='GurukulGateway',
            source_url=f.get('source_url') or '',
            mongo_extra=_as_dict(f.get('mongo_extra')),
        )

        # Facilities (from core.facility records, fallback to school.facilities JSON)
        fac_rows = facilities_by_school.get(pk, [])
        if fac_rows:
            for fac in fac_rows:
                fac_name = (fac.get('name') or '').strip()
                if fac_name:
                    facilities_to_create.append(
                        BoardingSchoolFacility(
                            school=school_obj,
                            category=(fac.get('group') or 'general')[:64],
                            facility=fac_name,
                        )
                    )
        else:
            for fac_name in _as_list(f.get('facilities')):
                if fac_name:
                    facilities_to_create.append(
                        BoardingSchoolFacility(
                            school=school_obj,
                            category='general',
                            facility=str(fac_name),
                        )
                    )

        # Photos / Gallery
        seen_urls = set()
        for p in school_photos:
            u = (p.get('url') or '').strip()
            if u and u not in seen_urls:
                seen_urls.add(u)
                images_to_create.append(
                    BoardingSchoolImage(
                        school=school_obj,
                        kind='cover' if p.get('is_cover') else 'gallery',
                        url=u,
                    )
                )
        for g_url in _as_list(f.get('gallery')):
            u = (g_url.get('url') if isinstance(g_url, dict) else str(g_url or '')).strip()
            if u and u not in seen_urls:
                seen_urls.add(u)
                images_to_create.append(
                    BoardingSchoolImage(
                        school=school_obj,
                        kind='gallery',
                        url=u,
                    )
                )

        # Class Fees
        for cf in classfees_by_school.get(pk, []):
            fees_to_create.append(
                BoardingSchoolFee(
                    school=school_obj,
                    fee_type='tuition',
                    grade_group=(cf.get('class_name') or 'All')[:100],
                    boarding_type=(f.get('boarding_type') or 'Full Boarding')[:64],
                    session=(cf.get('session') or '2027-28')[:32],
                    annual_fee_inr=_as_int(cf.get('annual_fee')),
                    monthly_fee_inr=_as_int(cf.get('monthly_fee')),
                    amount_min_inr=_as_int(cf.get('annual_fee')),
                    amount_max_inr=_as_int(cf.get('annual_fee')),
                    apply_by=(cf.get('apply_by') or '')[:64],
                    is_open=bool(cf.get('admissions_open', True)),
                    min_age=(cf.get('min_age') or '')[:32],
                    age_as_on=(cf.get('age_as_on') or '')[:64],
                    sort_order=_as_int(cf.get('sort_order')) or 0,
                )
            )

        # FAQs
        for fq in _as_list(f.get('faqs')):
            if isinstance(fq, dict):
                q = (fq.get('q') or fq.get('question') or '').strip()
                a = (fq.get('a') or fq.get('answer') or '').strip()
                if q and a:
                    faqs_to_create.append(
                        BoardingSchoolFAQ(school=school_obj, question=q, answer=a)
                    )

    if facilities_to_create:
        BoardingSchoolFacility.objects.bulk_create(facilities_to_create, batch_size=500)
    if images_to_create:
        BoardingSchoolImage.objects.bulk_create(images_to_create, batch_size=500)
    if fees_to_create:
        BoardingSchoolFee.objects.bulk_create(fees_to_create, batch_size=500)
    if faqs_to_create:
        BoardingSchoolFAQ.objects.bulk_create(faqs_to_create, batch_size=500)


class Migration(migrations.Migration):

    dependencies = [
        ('colleges', '0020_rename_counselling_college_6b180b_idx_counselling_college_445362_idx_and_more'),
    ]

    operations = [
        migrations.RunPython(import_gurukul_boarding_schools, migrations.RunPython.noop),
    ]
