import csv
import io
import json
import openpyxl
from django.core.cache import cache
from django.db import transaction
from django.http import HttpResponse, StreamingHttpResponse
from django.utils.text import slugify
from rest_framework import status, views
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from rest_framework_simplejwt.views import TokenObtainPairView
from .serializers import CustomTokenObtainPairSerializer, UserProfileSerializer
from .permissions import IsSuperUserOnly
from colleges.models import (
    College, CollegeCourse, CourseFee, CollegePlacement, CollegeRecruiter,
    CollegeCutoff, CollegeRanking, CollegeScholarship, CollegeImportantDate,
    CollegeEntranceExam, CollegeFAQ, CollegeHighlight, CollegeFacility,
    CollegeContact, CollegeSocialLink, CollegeDocument, CollegeImage,
    BoardingSchool, BoardingSchoolFee, BoardingSchoolFacility, BoardingSchoolContact,
    CounsellingLead,
)
from sections.models import (
    FeaturedInstitution, RecommendedInstitution, TransparentRanking,
    EntranceExamItem, NewsBlog, HomepageQnA, HomepageFAQ, Testimonial,
)


def _split_list(val):
    if not val:
        return []
    if isinstance(val, list):
        return [str(x).strip() for x in val if str(x).strip()]
    return [x.strip() for x in str(val).replace(';', ',').split(',') if x.strip()]


def _to_int(val):
    if val in (None, '', 'None', 'null'):
        return None
    try:
        return int(float(str(val).replace(',', '').strip()))
    except (ValueError, TypeError):
        return None


def _to_float(val):
    if val in (None, '', 'None', 'null'):
        return None
    try:
        return float(str(val).replace(',', '').strip())
    except (ValueError, TypeError):
        return None


def _parse_json_list(val):
    if not val:
        return []
    if isinstance(val, list):
        return val
    if isinstance(val, str):
        s = val.strip()
        if s.startswith('['):
            try:
                parsed = json.loads(s)
                return parsed if isinstance(parsed, list) else []
            except Exception:
                return []
    return []


def _parse_json_dict(val):
    if not val:
        return {}
    if isinstance(val, dict):
        return val
    if isinstance(val, str):
        s = val.strip()
        if s.startswith('{'):
            try:
                parsed = json.loads(s)
                return parsed if isinstance(parsed, dict) else {}
            except Exception:
                return {}
    return {}


def _safe_get_or_create(model, defaults=None, **lookup):
    """Like get_or_create, but safely returns the first match if duplicates already exist."""
    obj = model.objects.filter(**lookup).first()
    if obj is not None:
        return obj, False
    params = {**lookup, **(defaults or {})}
    return model.objects.create(**params), True


def _safe_update_or_create(model, defaults=None, **lookup):
    """Update the first matching row if it exists, otherwise create it."""
    obj = model.objects.filter(**lookup).first()
    if obj is not None:
        if defaults:
            for k, v in defaults.items():
                setattr(obj, k, v)
            obj.save()
        return obj, False
    params = {**lookup, **(defaults or {})}
    return model.objects.create(**params), True


def _upsert_institution_row(row, target_section='management', add_to_featured=False, featured_badge='Featured', update_existing=False):
    norm_row = {str(k).strip().lower().replace(' ', '_'): v for k, v in row.items() if k is not None}
    name = str(norm_row.get('name') or norm_row.get('college_name') or norm_row.get('school_name') or '').strip()
    if not name:
        return None, None

    sec_raw = norm_row.get('section')
    if not sec_raw and isinstance(norm_row.get('sections'), list) and norm_row.get('sections'):
        sec_raw = norm_row.get('sections')[0]
    if not sec_raw:
        type_hint = str(norm_row.get('type') or '').strip().lower()
        if 'boarding' in type_hint or 'school' in type_hint or norm_row.get('boarding_type') or norm_row.get('class_fees'):
            sec_raw = 'boarding_school'
    sec = str(sec_raw or target_section or 'management').strip().lower()
    if sec in ('boarding', 'boarding school', 'boarding_school', 'school'):
        sec = 'boarding_school'
    elif sec in ('eng', 'engineering'):
        sec = 'engineering'
    elif sec in ('mgmt', 'management'):
        sec = 'management'

    city = str(norm_row.get('city') or 'Unknown').strip()
    state = str(norm_row.get('state') or 'India').strip()
    canonical_key = str(norm_row.get('canonical_key') or slugify(f"{name}-{city}-{state}")).strip()

    if sec == 'boarding_school':
        from colleges.models import BoardingSchoolImage, BoardingSchoolSocialLink, BoardingSchoolFAQ
        raw_images = _parse_json_list(norm_row.get('images'))
        raw_gallery = _parse_json_list(norm_row.get('gallery'))
        combined_imgs = []
        seen_img_urls = set()
        for src_list in (raw_images, raw_gallery):
            for im in src_list:
                u = im.strip() if isinstance(im, str) else (str(im.get('url') or '').strip() if isinstance(im, dict) else '')
                if u and u not in seen_img_urls:
                    seen_img_urls.add(u)
                    combined_imgs.append(im)
        first_img = ''
        for im in combined_imgs:
            if isinstance(im, str) and im.strip():
                first_img = im.strip()
                break
            elif isinstance(im, dict) and str(im.get('url') or '').strip():
                first_img = str(im['url']).strip()
                break
        logo_val = norm_row.get('logo_url') or (norm_row.get('logo') if isinstance(norm_row.get('logo'), str) else '') or ''
        cover_val = norm_row.get('cover_image_url') or norm_row.get('cover') or norm_row.get('image') or first_img or ''
        facility_groups_val = norm_row.get('facility_groups') if isinstance(norm_row.get('facility_groups'), dict) else {}
        defaults = {
            'name': name,
            'popular_name': norm_row.get('popular_name') or '',
            'country': norm_row.get('country') or 'India',
            'state': state,
            'city': city,
            'area': norm_row.get('area') or norm_row.get('locality') or '',
            'locality': norm_row.get('locality') or norm_row.get('area') or '',
            'address': norm_row.get('address') or '',
            'pincode': str(norm_row.get('pincode') or '')[:16],
            'latitude': _to_float(norm_row.get('latitude') if norm_row.get('latitude') is not None else norm_row.get('lat')),
            'longitude': _to_float(norm_row.get('longitude') if norm_row.get('longitude') is not None else norm_row.get('lng')),
            'website': norm_row.get('website') or '',
            'phone': norm_row.get('phone') or '',
            'email': norm_row.get('email') or '',
            'boards': _split_list(norm_row.get('boards') or norm_row.get('board')),
            'boarding_type': norm_row.get('boarding_type') or 'Full Boarding',
            'gender_type': norm_row.get('gender_type') or norm_row.get('gender') or 'Co-ed',
            'grades_offered': norm_row.get('grades_offered') or norm_row.get('classes') or '',
            'medium_of_instruction': norm_row.get('medium_of_instruction') or norm_row.get('medium') or 'English',
            'ownership': norm_row.get('ownership') or 'Private',
            'established_year': _to_int(norm_row.get('established_year') or norm_row.get('established') or norm_row.get('founded')),
            'annual_fee_min_inr': _to_int(norm_row.get('annual_fee_min_inr') or norm_row.get('fee_min')),
            'annual_fee_max_inr': _to_int(norm_row.get('annual_fee_max_inr') or norm_row.get('fee_max')),
            'description': norm_row.get('description') or '',
            'about': norm_row.get('about') or norm_row.get('description') or '',
            'hostel': bool(norm_row.get('hostel')) if norm_row.get('hostel') is not None else True,
            'academic_session': str(norm_row.get('academic_session') or norm_row.get('latest_fee_session') or '2027-28')[:64],
            'student_teacher_ratio': str(norm_row.get('student_teacher_ratio') or '')[:32],
            'campus_size': str(norm_row.get('campus_size') or '')[:100],
            'languages': _split_list(norm_row.get('languages')),
            'food_options': str(norm_row.get('food_options') or '')[:250],
            'is_verified': bool(norm_row.get('is_verified')) if norm_row.get('is_verified') is not None else bool(norm_row.get('verified') or False),
            'page_last_updated': str(norm_row.get('page_last_updated') or '')[:64],
            'affiliation_no': str(norm_row.get('affiliation_no') or '')[:100],
            'school_timing': str(norm_row.get('school_timing') or '')[:120],
            'student_count': _to_int(norm_row.get('student_count')),
            'teacher_count': _to_int(norm_row.get('teacher_count')),
            'source_site': str(norm_row.get('source_site') or '')[:120],
            'source_url': str(norm_row.get('source_url') or ''),
            'latest_fee_session': str(norm_row.get('latest_fee_session') or '')[:32],
            'current_admission_session': str(norm_row.get('current_admission_session') or '')[:32],
            'facility_groups': facility_groups_val,
            'admissions': norm_row.get('admissions') if isinstance(norm_row.get('admissions'), list) else [],
            'warnings': norm_row.get('warnings') if isinstance(norm_row.get('warnings'), list) else [],
            'mongo_extra': norm_row.get('mongo_extra') if isinstance(norm_row.get('mongo_extra'), dict) else {},
            'highlights': _split_list(norm_row.get('highlights')),
            'awards': _split_list(norm_row.get('awards')),
            'logo_url': logo_val,
            'cover_image_url': cover_val,
            'rating': _to_float(norm_row.get('rating')) or 4.5,
            'reviews_count': _to_int(norm_row.get('reviews_count') if norm_row.get('reviews_count') is not None else norm_row.get('reviews')) or 0,
        }
        if norm_row.get('slug'):
            defaults['slug'] = str(norm_row['slug']).strip()
        obj, _ = BoardingSchool.objects.update_or_create(canonical_key=canonical_key, defaults=defaults)

        fees_rows = _parse_json_list(norm_row.get('class_fees')) or _parse_json_list(norm_row.get('fees'))
        if fees_rows:
            obj.fees.all().delete()
            for idx, f in enumerate(fees_rows):
                if not isinstance(f, dict):
                    continue
                BoardingSchoolFee.objects.create(
                    school=obj,
                    fee_type=str(f.get('fee_type') or 'tuition')[:64],
                    grade_group=str(f.get('class_name') or f.get('grade_group') or f.get('label') or 'All')[:100],
                    boarding_type=str(f.get('boarding_type') or obj.boarding_type or 'Full Boarding')[:64],
                    session=str(f.get('fee_session') or f.get('session') or obj.latest_fee_session or '2026-2027')[:32],
                    annual_fee_inr=_to_int(f.get('annual_fee') if f.get('annual_fee') is not None else f.get('annual_fee_inr')),
                    monthly_fee_inr=_to_int(f.get('monthly_fee') if f.get('monthly_fee') is not None else f.get('monthly_fee_inr')),
                    one_time_fee_inr=_to_int(f.get('one_time_fee') if f.get('one_time_fee') is not None else f.get('one_time_fee_inr')),
                    first_year_total=_to_int(f.get('first_year_total')),
                    amount_min_inr=_to_int(f.get('annual_fee') or f.get('amount_min_inr') or f.get('annual_fee_min_inr')),
                    amount_max_inr=_to_int(f.get('amount_max_inr') or f.get('annual_fee_max_inr')),
                    apply_by=str(f.get('apply_by') or '')[:64],
                    is_open=bool(f.get('is_open', f.get('admissions_open', True))),
                    min_age=str(f.get('min_age') or '')[:32],
                    age_as_on=str(f.get('age_as_on') or '')[:64],
                    sort_order=idx,
                    items=f.get('items') if isinstance(f.get('items'), list) else [],
                    raw_text=str(f.get('raw_text') or ''),
                )

        if facility_groups_val:
            obj.facilities.all().delete()
            seen_fac = set()
            for cat, fac_list in facility_groups_val.items():
                if not isinstance(fac_list, list):
                    continue
                for fac in fac_list:
                    label = str(fac or '').strip()
                    if not label or (cat, label) in seen_fac:
                        continue
                    seen_fac.add((cat, label))
                    BoardingSchoolFacility.objects.create(school=obj, category=str(cat)[:64], facility=label)
        else:
            for fac in _parse_json_list(norm_row.get('facilities')):
                if isinstance(fac, dict) and fac.get('facility'):
                    _safe_get_or_create(
                        BoardingSchoolFacility,
                        school=obj,
                        facility=str(fac.get('facility')).strip(),
                        defaults={'category': str(fac.get('category') or 'general')[:64]},
                    )
                elif isinstance(fac, str) and fac.strip():
                    _safe_get_or_create(BoardingSchoolFacility, school=obj, facility=fac.strip())

        if combined_imgs or cover_val or logo_val:
            obj.images.all().delete()
            if cover_val:
                BoardingSchoolImage.objects.create(school=obj, kind='cover', url=cover_val)
            if logo_val:
                BoardingSchoolImage.objects.create(school=obj, kind='logo', url=logo_val)
            for idx, im in enumerate(combined_imgs):
                if isinstance(im, str) and im.strip():
                    u = im.strip()
                    if u != cover_val and u != logo_val:
                        BoardingSchoolImage.objects.create(school=obj, kind='gallery', url=u)
                elif isinstance(im, dict) and str(im.get('url') or '').strip():
                    u = str(im['url']).strip()
                    if u != cover_val and u != logo_val:
                        BoardingSchoolImage.objects.create(
                            school=obj,
                            kind=str(im.get('kind') or 'gallery')[:32],
                            url=u,
                        )

        social_dict = norm_row.get('social')
        if isinstance(social_dict, dict) and social_dict:
            obj.social_links.all().delete()
            for plat, url in social_dict.items():
                if url:
                    BoardingSchoolSocialLink.objects.create(school=obj, platform=str(plat)[:32], url=str(url))

        for fq in _parse_json_list(norm_row.get('faqs')):
            if isinstance(fq, dict) and (fq.get('question') or fq.get('q')):
                _safe_get_or_create(
                    BoardingSchoolFAQ,
                    school=obj,
                    question=str(fq.get('question') or fq.get('q')),
                    defaults={'answer': str(fq.get('answer') or fq.get('a') or '')},
                )

        for c in _parse_json_list(norm_row.get('contacts')):
            if isinstance(c, dict) and c.get('value'):
                _safe_get_or_create(
                    BoardingSchoolContact,
                    school=obj,
                    type=str(c.get('type') or 'phone')[:16],
                    value=str(c.get('value')).strip(),
                    defaults={'role': str(c.get('role') or 'general')[:64]},
                )

        if add_to_featured or str(norm_row.get('featured') or '').lower() in ('true', '1', 'yes'):
            _safe_get_or_create(
                FeaturedInstitution,
                boarding_school=obj,
                section='boarding_school',
                defaults={'badge': featured_badge or 'Featured', 'is_active': True},
            )
        return 'boarding_school', obj

    sections_list = _split_list(norm_row.get('sections')) or [sec]
    streams_list = _split_list(norm_row.get('streams')) or ([sec.capitalize()] if sec in ('management', 'engineering') else [])
    defaults = {
        'name': name,
        'popular_name': norm_row.get('popular_name') or '',
        'country': norm_row.get('country') or 'India',
        'state': state,
        'city': city,
        'locality': norm_row.get('locality') or '',
        'address': norm_row.get('address') or '',
        'pincode': str(norm_row.get('pincode') or '')[:16],
        'latitude': _to_float(norm_row.get('latitude')),
        'longitude': _to_float(norm_row.get('longitude')),
        'website': norm_row.get('website') or '',
        'phone': norm_row.get('phone') or '',
        'email': norm_row.get('email') or '',
        'sections': sections_list,
        'streams': streams_list,
        'specialties': _split_list(norm_row.get('specialties')),
        'institution_type': norm_row.get('institution_type') or 'college',
        'ownership': norm_row.get('ownership') or 'Private',
        'established_year': _to_int(norm_row.get('established_year') or norm_row.get('established')),
        'affiliation': norm_row.get('affiliation') or '',
        'accreditation': _split_list(norm_row.get('accreditation')),
        'description': norm_row.get('description') or '',
        'campus_description': norm_row.get('campus_description') or '',
        'logo_url': norm_row.get('logo_url') or '',
        'cover_image_url': norm_row.get('cover_image_url') or '',
        'highest_package_lpa': _to_float(norm_row.get('highest_package_lpa')),
        'average_package_lpa': _to_float(norm_row.get('average_package_lpa')),
        'median_package_lpa': _to_float(norm_row.get('median_package_lpa')),
        'placement_percent': _to_float(norm_row.get('placement_percent')),
        'data_warnings': _parse_json_list(norm_row.get('data_warnings')),
        'source_urls': _split_list(norm_row.get('source_urls')),
        'rating': _to_float(norm_row.get('rating')) or 4.5,
    }
    obj, created = College.objects.update_or_create(canonical_key=canonical_key, defaults=defaults)

    def _add_or_upsert(model, bulk_list, lookup, row_defaults=None):
        if created:
            bulk_list.append(model(**{**lookup, **(row_defaults or {})}))
        elif update_existing:
            _safe_update_or_create(model, defaults=row_defaults, **lookup)
        else:
            _safe_get_or_create(model, defaults=row_defaults, **lookup)

    bulk_courses, bulk_fees, bulk_placements, bulk_recruiters = [], [], [], []
    bulk_cutoffs, bulk_rankings, bulk_scholarships, bulk_dates = [], [], [], []
    bulk_exams, bulk_faqs, bulk_highlights, bulk_facilities = [], [], [], []
    bulk_contacts, bulk_socials, bulk_docs, bulk_images = [], [], [], []

    # 1. Courses (flat CSV column OR full nested list)
    courses_list = _parse_json_list(norm_row.get('courses'))
    if courses_list:
        for c in courses_list:
            if not isinstance(c, dict):
                continue
            deg = str(c.get('degree') or c.get('display_name') or 'Course').strip()
            spec = str(c.get('specialization') or '').strip()
            _add_or_upsert(
                CollegeCourse,
                bulk_courses,
                {'college': obj, 'degree': deg, 'specialization': spec},
                {
                    'display_name': str(c.get('display_name') or deg),
                    'level': str(c.get('level') or ''),
                    'stream': str(c.get('stream') or (streams_list[0] if streams_list else sec.capitalize())),
                    'duration': str(c.get('duration') or ''),
                    'seats': _to_int(c.get('seats')),
                    'eligibility': str(c.get('eligibility') or ''),
                    'exams_accepted': _split_list(c.get('exams_accepted')),
                    'fee_min_inr': _to_int(c.get('fee_min_inr')),
                    'fee_max_inr': _to_int(c.get('fee_max_inr')),
                    'fee_period': str(c.get('fee_period') or ''),
                    'fee_raw_text': str(c.get('fee_raw_text') or ''),
                },
            )
    elif norm_row.get('course') or norm_row.get('degree'):
        _add_or_upsert(
            CollegeCourse,
            bulk_courses,
            {
                'college': obj,
                'degree': str(norm_row.get('degree') or norm_row.get('course')).strip(),
                'specialization': str(norm_row.get('specialization') or '').strip(),
            },
            {'stream': sec.capitalize()},
        )

    # 2. Fees
    for f in _parse_json_list(norm_row.get('fees')):
        if not isinstance(f, dict):
            continue
        _add_or_upsert(
            CourseFee,
            bulk_fees,
            {
                'college': obj,
                'fee_type': str(f.get('fee_type') or 'tuition'),
                'label': str(f.get('label') or 'Tuition Fee'),
                'category': str(f.get('category') or 'All'),
            },
            {
                'period': str(f.get('period') or ''),
                'duration_years': _to_float(f.get('duration_years')),
                'amount_min_inr': _to_int(f.get('amount_min_inr')),
                'amount_max_inr': _to_int(f.get('amount_max_inr')),
                'annual_fee_min_inr': _to_int(f.get('annual_fee_min_inr')),
                'annual_fee_max_inr': _to_int(f.get('annual_fee_max_inr')),
                'total_fee_min_inr': _to_int(f.get('total_fee_min_inr')),
                'total_fee_max_inr': _to_int(f.get('total_fee_max_inr')),
                'raw_text': str(f.get('raw_text') or ''),
            },
        )

    # 3. Placements
    for p in _parse_json_list(norm_row.get('placements')):
        if not isinstance(p, dict):
            continue
        _add_or_upsert(
            CollegePlacement,
            bulk_placements,
            {'college': obj, 'year': str(p.get('year') or ''), 'course': str(p.get('course') or 'Overall')},
            {
                'highest_package_lpa': _to_float(p.get('highest_package_lpa')),
                'average_package_lpa': _to_float(p.get('average_package_lpa')),
                'median_package_lpa': _to_float(p.get('median_package_lpa')),
                'placement_percent': _to_float(p.get('placement_percent')),
                'students_placed': _to_int(p.get('students_placed')),
                'recruiters_count': _to_int(p.get('recruiters_count')),
            },
        )

    # 4. Recruiters
    for r in _parse_json_list(norm_row.get('recruiters')):
        cname = r.get('company_name') if isinstance(r, dict) else str(r)
        if cname and str(cname).strip():
            _add_or_upsert(CollegeRecruiter, bulk_recruiters, {'college': obj, 'company_name': str(cname).strip()})

    # 5. Cutoffs
    for ct in _parse_json_list(norm_row.get('cutoffs')):
        if not isinstance(ct, dict):
            continue
        _add_or_upsert(
            CollegeCutoff,
            bulk_cutoffs,
            {
                'college': obj,
                'exam': str(ct.get('exam') or ''),
                'year': _to_int(ct.get('year')),
                'round': str(ct.get('round') or ''),
                'course': str(ct.get('course') or ''),
                'quota': str(ct.get('quota') or ''),
                'category': str(ct.get('category') or 'General'),
                'gender': str(ct.get('gender') or ''),
            },
            {
                'opening_rank': _to_float(ct.get('opening_rank')),
                'closing_rank': _to_float(ct.get('closing_rank')),
                'metric_type': str(ct.get('metric_type') or 'rank'),
                'metric_label': str(ct.get('metric_label') or ''),
                'source_table': str(ct.get('source_table') or ''),
            },
        )

    # 6. Rankings
    for rk in _parse_json_list(norm_row.get('rankings')):
        if not isinstance(rk, dict):
            continue
        _add_or_upsert(
            CollegeRanking,
            bulk_rankings,
            {
                'college': obj,
                'agency': str(rk.get('agency') or ''),
                'year': _to_int(rk.get('year')),
                'category': str(rk.get('category') or 'Overall'),
            },
            {'rank': _to_int(rk.get('rank'))},
        )

    # 7. Scholarships
    for sc in _parse_json_list(norm_row.get('scholarships')):
        if not isinstance(sc, dict) or not sc.get('name'):
            continue
        _add_or_upsert(
            CollegeScholarship,
            bulk_scholarships,
            {'college': obj, 'name': str(sc.get('name')).strip()},
            {
                'amount_raw': str(sc.get('amount_raw') or ''),
                'eligibility': str(sc.get('eligibility') or ''),
                'details': str(sc.get('details') or ''),
            },
        )

    # 8. Important Dates
    for dt in _parse_json_list(norm_row.get('important_dates')):
        if not isinstance(dt, dict) or not dt.get('event'):
            continue
        _add_or_upsert(
            CollegeImportantDate,
            bulk_dates,
            {'college': obj, 'event': str(dt.get('event')).strip(), 'date_text': str(dt.get('date_text') or '')},
            {
                'date_type': str(dt.get('date_type') or 'admission'),
                'year': _to_int(dt.get('year')),
                'course': str(dt.get('course') or ''),
                'exam': str(dt.get('exam') or ''),
                'status': str(dt.get('status') or ''),
                'heading': str(dt.get('heading') or ''),
            },
        )

    # 9. Entrance Exams (handles nested `dates` list from colleges_clean.json)
    for ex in _parse_json_list(norm_row.get('entrance_exams')):
        if not isinstance(ex, dict) or not ex.get('exam'):
            continue
        dates = ex.get('dates') if isinstance(ex.get('dates'), list) else []
        if dates:
            for d in dates:
                if isinstance(d, dict):
                    _add_or_upsert(
                        CollegeEntranceExam,
                        bulk_exams,
                        {'college': obj, 'exam': str(ex.get('exam')).strip(), 'event': str(d.get('event') or '')},
                        {'date_text': str(d.get('date_text') or '')},
                    )
        else:
            _add_or_upsert(
                CollegeEntranceExam,
                bulk_exams,
                {'college': obj, 'exam': str(ex.get('exam')).strip(), 'event': str(ex.get('event') or '')},
                {'date_text': str(ex.get('date_text') or '')},
            )

    # 10. FAQs
    for fq in _parse_json_list(norm_row.get('faqs')):
        if isinstance(fq, dict) and fq.get('question'):
            _add_or_upsert(
                CollegeFAQ,
                bulk_faqs,
                {'college': obj, 'question': str(fq.get('question')).strip()},
                {'answer': str(fq.get('answer') or '')},
            )

    # 11. Highlights
    for hl in _parse_json_list(norm_row.get('highlights')):
        if isinstance(hl, dict) and hl.get('label'):
            _add_or_upsert(
                CollegeHighlight,
                bulk_highlights,
                {'college': obj, 'label': str(hl.get('label')).strip()},
                {'value': str(hl.get('value') or '')},
            )

    # 12. Facilities
    for fac in _parse_json_list(norm_row.get('facilities')):
        if isinstance(fac, dict) and fac.get('facility'):
            _add_or_upsert(
                CollegeFacility,
                bulk_facilities,
                {'college': obj, 'facility': str(fac.get('facility')).strip()},
                {'description': str(fac.get('description') or '')},
            )
        elif isinstance(fac, str) and fac.strip():
            _add_or_upsert(CollegeFacility, bulk_facilities, {'college': obj, 'facility': fac.strip()})

    # 13. Contacts
    for ct in _parse_json_list(norm_row.get('contacts')):
        if isinstance(ct, dict) and ct.get('value'):
            _add_or_upsert(
                CollegeContact,
                bulk_contacts,
                {'college': obj, 'type': str(ct.get('type') or 'phone'), 'value': str(ct.get('value')).strip()},
                {'role': str(ct.get('role') or 'general'), 'source': str(ct.get('source') or '')},
            )

    # 14. Social Links (dict in colleges_clean.json OR list of {platform, url})
    sl_raw = norm_row.get('social_links')
    sl_dict = _parse_json_dict(sl_raw)
    if sl_dict:
        for plat, url in sl_dict.items():
            if url:
                _add_or_upsert(CollegeSocialLink, bulk_socials, {'college': obj, 'platform': str(plat).strip()}, {'url': str(url).strip()})
    else:
        for sl in _parse_json_list(sl_raw):
            if isinstance(sl, dict) and sl.get('platform') and sl.get('url'):
                _add_or_upsert(
                    CollegeSocialLink,
                    bulk_socials,
                    {'college': obj, 'platform': str(sl['platform']).strip()},
                    {'url': str(sl['url']).strip()},
                )

    # 15. Documents
    for doc in _parse_json_list(norm_row.get('documents')):
        if isinstance(doc, dict) and doc.get('url'):
            _add_or_upsert(
                CollegeDocument,
                bulk_docs,
                {'college': obj, 'url': str(doc.get('url')).strip()},
                {'title': str(doc.get('title') or 'Brochure / Document')},
            )

    # 16. Images
    for img in _parse_json_list(norm_row.get('images')):
        if isinstance(img, dict) and img.get('url'):
            _add_or_upsert(
                CollegeImage,
                bulk_images,
                {'college': obj, 'url': str(img.get('url')).strip()},
                {'kind': str(img.get('kind') or 'gallery')},
            )

    if created:
        for model_cls, items in [
            (CollegeCourse, bulk_courses),
            (CourseFee, bulk_fees),
            (CollegePlacement, bulk_placements),
            (CollegeRecruiter, bulk_recruiters),
            (CollegeCutoff, bulk_cutoffs),
            (CollegeRanking, bulk_rankings),
            (CollegeScholarship, bulk_scholarships),
            (CollegeImportantDate, bulk_dates),
            (CollegeEntranceExam, bulk_exams),
            (CollegeFAQ, bulk_faqs),
            (CollegeHighlight, bulk_highlights),
            (CollegeFacility, bulk_facilities),
            (CollegeContact, bulk_contacts),
            (CollegeSocialLink, bulk_socials),
            (CollegeDocument, bulk_docs),
            (CollegeImage, bulk_images),
        ]:
            if items:
                model_cls.objects.bulk_create(items, ignore_conflicts=True)

    if add_to_featured or str(norm_row.get('featured') or '').lower() in ('true', '1', 'yes'):
        _safe_get_or_create(
            FeaturedInstitution,
            college=obj,
            section=sections_list[0] if sections_list else 'management',
            defaults={'badge': featured_badge or 'Featured', 'is_active': True},
        )
    return 'college', obj


class CustomLoginView(TokenObtainPairView):
    serializer_class = CustomTokenObtainPairSerializer

    def post(self, request, *args, **kwargs):
        from django.contrib.auth.models import User as AuthUser
        from django.db.models import Q
        data = dict(request.data)
        for k, v in list(data.items()):
            if isinstance(v, list) and len(v) == 1:
                data[k] = v[0]
        ident = (data.get('username') or data.get('email') or '').strip()
        raw_pw = data.get('password') or ''
        if ident:
            candidates = list(
                AuthUser.objects.filter(Q(username__iexact=ident) | Q(email__iexact=ident))
                .order_by('-is_superuser', '-is_staff', '-is_active', 'id')
            )
            matched = next((u for u in candidates if u.check_password(raw_pw)), candidates[0] if candidates else None)
            data['username'] = matched.username if matched else ident
        serializer = self.get_serializer(data=data)
        serializer.is_valid(raise_exception=True)
        resp = Response(serializer.validated_data, status=status.HTTP_200_OK)
        resp['Cache-Control'] = 'no-store, no-cache, must-revalidate, max-age=0'
        return resp


class MeView(views.APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        serializer = UserProfileSerializer(request.user)
        return Response(serializer.data)


class DashboardStatsView(views.APIView):
    permission_classes = [IsSuperUserOnly]

    def get(self, request):
        colleges_total = College.objects.count()
        schools_total = BoardingSchool.objects.count()
        pub_colleges = College.objects.filter(status__iexact='published').count()
        draft_colleges = College.objects.filter(status__iexact='draft').count()
        arch_colleges = College.objects.filter(status__iexact='archived').count()
        pub_schools = BoardingSchool.objects.filter(status__iexact='published').count()
        draft_schools = BoardingSchool.objects.filter(status__iexact='draft').count()
        arch_schools = BoardingSchool.objects.filter(status__iexact='archived').count()

        # True featured sets (union of is_featured=True and FeaturedInstitution join table)
        feat_col_ids = set(College.objects.filter(is_featured=True).values_list('id', flat=True))
        feat_col_ids.update(FeaturedInstitution.objects.filter(college_id__isnull=False).values_list('college_id', flat=True))
        feat_sch_ids = set(BoardingSchool.objects.filter(is_featured=True).values_list('id', flat=True))
        feat_sch_ids.update(FeaturedInstitution.objects.filter(boarding_school_id__isnull=False).values_list('boarding_school_id', flat=True))

        stats = {
            'colleges_count': colleges_total,
            'published_colleges': pub_colleges,
            'draft_colleges': draft_colleges,
            'archived_colleges': arch_colleges,
            'inactive_colleges': max(0, colleges_total - pub_colleges),
            'featured_colleges': len(feat_col_ids),
            'unfeatured_colleges': max(0, colleges_total - len(feat_col_ids)),
            'management_colleges': College.objects.filter(sections__contains=['management']).count(),
            'engineering_colleges': College.objects.filter(sections__contains=['engineering']).count(),
            'boarding_schools_count': schools_total,
            'published_schools': pub_schools,
            'draft_schools': draft_schools,
            'archived_schools': arch_schools,
            'inactive_schools': max(0, schools_total - pub_schools),
            'featured_schools': len(feat_sch_ids),
            'unfeatured_schools': max(0, schools_total - len(feat_sch_ids)),
            'total_institutions': colleges_total + schools_total,
            'courses_count': CollegeCourse.objects.count(),
            'fees_count': CourseFee.objects.count() + BoardingSchoolFee.objects.count(),
            'placements_count': CollegePlacement.objects.count(),
            'cutoffs_count': CollegeCutoff.objects.count(),
            'scholarships_count': CollegeScholarship.objects.count(),
            'facilities_count': CollegeFacility.objects.count() + BoardingSchoolFacility.objects.count(),
            'contacts_count': CollegeContact.objects.count() + BoardingSchoolContact.objects.count(),
            'gallery_count': CollegeImage.objects.count(),
            'leads_count': CounsellingLead.objects.count(),
            'featured_count': len(feat_col_ids) + len(feat_sch_ids),
            'recommended_count': RecommendedInstitution.objects.count(),
            'rankings_count': TransparentRanking.objects.count(),
            'exams_count': EntranceExamItem.objects.count(),
            'blogs_count': NewsBlog.objects.count(),
            'qna_count': HomepageQnA.objects.count(),
            'faqs_count': HomepageFAQ.objects.count(),
            'testimonials_count': Testimonial.objects.count(),
        }
        resp = Response(stats)
        resp['Cache-Control'] = 'no-store, no-cache, must-revalidate, max-age=0'
        return resp


class ExportCollegesCSVView(views.APIView):
    permission_classes = [IsSuperUserOnly]

    def get(self, request):
        response = HttpResponse(content_type='text/csv')
        response['Content-Disposition'] = 'attachment; filename="institutions_export.csv"'

        writer = csv.writer(response)
        writer.writerow([
            'Type', 'ID', 'Canonical Key', 'Name', 'Slug', 'Sections/Boards',
            'City', 'State', 'Ownership', 'Established Year', 'Phone', 'Email', 'Website', 'Created At'
        ])

        for c in College.objects.all().order_by('name'):
            writer.writerow([
                'College', c.id, c.canonical_key, c.name, c.slug, ','.join(c.sections or []),
                c.city, c.state, c.ownership, c.established_year, c.phone, c.email, c.website, c.created_at
            ])
        for b in BoardingSchool.objects.all().order_by('name'):
            writer.writerow([
                'Boarding School', b.id, b.canonical_key, b.name, b.slug, ','.join(b.boards or []),
                b.city, b.state, b.ownership, b.established_year, b.phone, b.email, b.website, b.created_at
            ])
        return response


class UniversalImportView(views.APIView):
    """
    Accepts Excel (.xlsx / .xls), CSV (.csv), JSON (.json or JSON body), or Form Data
    for ALL sections: management, engineering, boarding_school, and featured.
    """
    permission_classes = [IsSuperUserOnly]

    def post(self, request):
        target_section = request.data.get('section', 'management')
        add_to_featured = str(request.data.get('add_to_featured', '')).lower() in ('true', '1', 'yes', 'on')
        featured_badge = request.data.get('featured_badge', 'Featured')

        rows = []
        uploaded_file = request.FILES.get('file')

        try:
            if uploaded_file:
                fname = uploaded_file.name.lower()
                if fname.endswith('.json'):
                    payload = json.loads(uploaded_file.read().decode('utf-8'))
                    # Support folder-keyed media maps like { "Accord_School": { "cover": "...", "logo": "...", "gallery": [...] } }
                    if (
                        isinstance(payload, dict)
                        and 'name' not in payload
                        and 'colleges' not in payload
                        and 'rows' not in payload
                        and any(
                            isinstance(v, dict) and any(k in v for k in ('cover', 'logo', 'gallery', 'images'))
                            for v in payload.values()
                        )
                    ):
                        from colleges.models import BoardingSchoolImage
                        updated_schools = 0
                        for folder_key, media in payload.items():
                            if not isinstance(media, dict):
                                continue
                            clean_name = str(folder_key).replace('_', ' ').strip()
                            school = (
                                BoardingSchool.objects.filter(slug__iexact=slugify(clean_name)).first()
                                or BoardingSchool.objects.filter(name__iexact=clean_name).first()
                                or BoardingSchool.objects.filter(name__icontains=clean_name).first()
                            )
                            if not school:
                                continue
                            cover_u = str(media.get('cover') or media.get('cover_image_url') or '').strip()
                            logo_u = str(media.get('logo') or media.get('logo_url') or '').strip()
                            gal_list = media.get('gallery') or media.get('images') or []
                            if cover_u:
                                school.cover_image_url = cover_u
                            if logo_u:
                                school.logo_url = logo_u
                            if cover_u or logo_u:
                                school.save(update_fields=['cover_image_url', 'logo_url', 'updated_at'])
                            if cover_u or logo_u or (isinstance(gal_list, list) and gal_list):
                                school.images.all().delete()
                                if cover_u:
                                    BoardingSchoolImage.objects.create(school=school, kind='cover', url=cover_u)
                                if logo_u:
                                    BoardingSchoolImage.objects.create(school=school, kind='logo', url=logo_u)
                                if isinstance(gal_list, list):
                                    for g in gal_list:
                                        gu = g.strip() if isinstance(g, str) else (str(g.get('url') or '').strip() if isinstance(g, dict) else '')
                                        if gu:
                                            BoardingSchoolImage.objects.create(school=school, kind='gallery', url=gu)
                            updated_schools += 1
                        cache.clear()
                        return Response({
                            'message': f'Updated images for {updated_schools} boarding school(s).',
                            'colleges_count': 0,
                            'boarding_schools_count': updated_schools,
                            'total': updated_schools,
                            'error_count': 0,
                            'errors': [],
                        })
                    rows = payload if isinstance(payload, list) else payload.get('colleges', payload.get('rows', [payload]))
                elif fname.endswith('.csv'):
                    text = uploaded_file.read().decode('utf-8-sig')
                    rows = list(csv.DictReader(io.StringIO(text)))
                elif fname.endswith(('.xlsx', '.xlsm', '.xls')):
                    wb = openpyxl.load_workbook(uploaded_file, read_only=True, data_only=True)
                    ws = wb.active
                    raw_rows = list(ws.iter_rows(values_only=True))
                    if len(raw_rows) >= 2:
                        headers = [str(h).strip() if h is not None else f'col_{i}' for i, h in enumerate(raw_rows[0])]
                        for r in raw_rows[1:]:
                            if any(cell is not None and str(cell).strip() != '' for cell in r):
                                rows.append(dict(zip(headers, r)))
                else:
                    return Response(
                        {'error': 'Unsupported file type. Upload .xlsx, .csv, or .json.'},
                        status=status.HTTP_400_BAD_REQUEST,
                    )
            elif 'data' in request.data:
                payload = request.data.get('data')
                if isinstance(payload, str):
                    payload = json.loads(payload)
                rows = payload if isinstance(payload, list) else [payload]
            elif request.data.get('name'):
                # Form Data single entry
                rows = [dict(request.data.items())]
            else:
                return Response(
                    {'error': 'Provide a file (.xlsx, .csv, .json), JSON data, or form fields with name.'},
                    status=status.HTTP_400_BAD_REQUEST,
                )

            imported_colleges = 0
            imported_schools = 0
            errors = []
            for idx, row in enumerate(rows):
                try:
                    with transaction.atomic():
                        kind, obj = _upsert_institution_row(
                            row,
                            target_section=target_section,
                            add_to_featured=add_to_featured,
                            featured_badge=featured_badge,
                        )
                        if kind == 'college':
                            imported_colleges += 1
                        elif kind == 'boarding_school':
                            imported_schools += 1
                except Exception as row_err:
                    row_name = row.get('name') or f'row #{idx + 1}' if isinstance(row, dict) else f'row #{idx + 1}'
                    errors.append(f'{row_name}: {str(row_err)}')

            cache.clear()
            return Response({
                'message': f'Imported {imported_colleges} college(s) and {imported_schools} boarding school(s).'
                           + (f' ({len(errors)} row(s) skipped)' if errors else ''),
                'colleges_count': imported_colleges,
                'boarding_schools_count': imported_schools,
                'total': imported_colleges + imported_schools,
                'error_count': len(errors),
                'errors': errors[:50],
            })
        except Exception as e:
            return Response({'error': str(e)}, status=status.HTTP_400_BAD_REQUEST)


class BrokenLinkCheckView(views.APIView):
    """
    Scans internal & external URLs across Colleges and Boarding Schools
    and reports HTTP status or invalid link errors.
    """
    permission_classes = [IsSuperUserOnly]

    def get(self, request):
        import urllib.request
        import urllib.error

        candidates = []
        for c in College.objects.all()[:50]:
            if c.website:
                candidates.append(('College Website', c.name, c.website))
            if c.cover_image_url and c.cover_image_url.startswith('http'):
                candidates.append(('College Cover Image', c.name, c.cover_image_url))
        for b in BoardingSchool.objects.all()[:50]:
            if b.website:
                candidates.append(('Boarding School Website', b.name, b.website))
            if b.cover_image_url and b.cover_image_url.startswith('http'):
                candidates.append(('Boarding School Cover Image', b.name, b.cover_image_url))

        results = []
        broken_count = 0
        for kind, owner, url in candidates:
            target = url if url.startswith(('http://', 'https://')) else f'https://{url}'
            try:
                req = urllib.request.Request(target, method='HEAD', headers={'User-Agent': 'AdmissionQuestLinkChecker/1.0'})
                with urllib.request.urlopen(req, timeout=4) as resp:
                    code = resp.status
                    is_broken = code >= 400
            except urllib.error.HTTPError as he:
                code = he.code
                is_broken = code >= 400
            except Exception as exc:
                code = 0
                is_broken = True
                target = f"{target} ({str(exc)[:60]})"
            if is_broken:
                broken_count += 1
            results.append({'kind': kind, 'owner': owner, 'url': target, 'status': code, 'broken': is_broken})

        return Response({'checked': len(results), 'broken_count': broken_count, 'results': results})


def _sql_literal(val):
    if val is None:
        return 'NULL'
    if isinstance(val, bool):
        return 'TRUE' if val else 'FALSE'
    if isinstance(val, (int, float)):
        return str(val)
    if isinstance(val, (list, dict)):
        raw = json.dumps(val, ensure_ascii=False).replace("'", "''")
        return f"'{raw}'"
    raw = str(val).replace("'", "''")
    return f"'{raw}'"


class ExportSQLView(views.APIView):
    """Exports Colleges and/or Boarding Schools as portable PostgreSQL INSERT statements (streaming)."""
    permission_classes = [IsSuperUserOnly]

    def get(self, request):
        scope = (request.query_params.get('type') or 'all').lower()

        def sql_stream():
            yield '-- AdmissionQuest PostgreSQL SQL Export\nBEGIN;\n'

            if scope in ('all', 'colleges'):
                yield '\n-- Colleges\n'
                cols = [
                    'canonical_key', 'name', 'popular_name', 'slug', 'country', 'state', 'city',
                    'locality', 'address', 'pincode', 'website', 'phone', 'email',
                    'institution_type', 'ownership', 'established_year', 'affiliation',
                    'description', 'campus_description', 'logo_url', 'cover_image_url',
                    'highest_package_lpa', 'average_package_lpa', 'median_package_lpa',
                    'placement_percent', 'rating', 'is_verified', 'status',
                ]
                col_list = ', '.join(cols)
                for c in College.objects.all().order_by('id').iterator(chunk_size=500):
                    vals = [_sql_literal(getattr(c, col)) for col in cols]
                    yield (
                        f"INSERT INTO colleges ({col_list}) VALUES ({', '.join(vals)}) "
                        f"ON CONFLICT (canonical_key) DO NOTHING;\n"
                    )

            if scope in ('all', 'boarding_schools'):
                yield '\n-- Boarding Schools\n'
                cols = [
                    'canonical_key', 'name', 'popular_name', 'slug', 'section', 'country',
                    'state', 'city', 'locality', 'address', 'pincode', 'website', 'phone', 'email',
                    'boarding_type', 'gender_type', 'grades_offered', 'medium_of_instruction',
                    'ownership', 'established_year', 'campus_area_acres', 'student_teacher_ratio',
                    'total_students', 'annual_fee_min_inr', 'annual_fee_max_inr', 'application_fee',
                    'description', 'about', 'logo_url', 'cover_image_url', 'rating', 'is_verified', 'status',
                ]
                col_list = ', '.join(cols)
                for b in BoardingSchool.objects.all().order_by('id').iterator(chunk_size=500):
                    vals = [_sql_literal(getattr(b, col)) for col in cols]
                    yield (
                        f"INSERT INTO boarding_schools ({col_list}) VALUES ({', '.join(vals)}) "
                        f"ON CONFLICT (canonical_key) DO NOTHING;\n"
                    )

            yield 'COMMIT;\n'

        resp = StreamingHttpResponse(sql_stream(), content_type='application/sql; charset=utf-8')
        resp['Content-Disposition'] = f'attachment; filename="admissionquest_{scope}_export.sql"'
        return resp


class ImportSQLView(views.APIView):
    """Imports SQL INSERT/UPDATE statements (.sql file upload or pasted SQL text) into PostgreSQL."""
    permission_classes = [IsSuperUserOnly]

    def post(self, request):
        from django.db import connection, transaction

        sql_text = ''
        uploaded = request.FILES.get('file')
        if uploaded:
            sql_text = uploaded.read().decode('utf-8-sig', errors='replace')
        elif request.data.get('sql'):
            sql_text = str(request.data.get('sql'))
        else:
            return Response({'error': 'Upload a .sql file or paste SQL statements.'}, status=status.HTTP_400_BAD_REQUEST)

        # Split safely by semicolon outside single-quoted strings
        statements = []
        buf = []
        in_quote = False
        i = 0
        while i < len(sql_text):
            ch = sql_text[i]
            if ch == "'":
                if in_quote and i + 1 < len(sql_text) and sql_text[i + 1] == "'":
                    buf.append("''")
                    i += 2
                    continue
                in_quote = not in_quote
                buf.append(ch)
            elif ch == ';' and not in_quote:
                stmt = ''.join(buf).strip()
                if stmt and not stmt.startswith('--'):
                    up = stmt.upper()
                    if up not in ('BEGIN', 'COMMIT'):
                        statements.append(stmt)
                buf = []
            else:
                buf.append(ch)
            i += 1
        tail = ''.join(buf).strip()
        if tail and not tail.startswith('--') and tail.upper() not in ('BEGIN', 'COMMIT'):
            statements.append(tail)

        if not statements:
            return Response({'error': 'No executable SQL statements found.'}, status=status.HTTP_400_BAD_REQUEST)

        try:
            with transaction.atomic():
                with connection.cursor() as cursor:
                    for stmt in statements:
                        cursor.execute(stmt)
        except Exception as exc:
            return Response({'error': f'SQL execution failed: {str(exc)}'}, status=status.HTTP_400_BAD_REQUEST)

        cache.clear()
        return Response({'status': 'ok', 'statements_executed': len(statements)})
