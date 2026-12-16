from rest_framework import serializers


import threading as _threading
_aq_req_display_local = _threading.local()


def clear_aq_request_display_cache():
    """Clear per-request display-count and genuine-review memoization so every HTTP request reads live PostgreSQL state across all workers."""
    for attr in ('featured_keys', 'display_counts', 'genuine_review_stats'):
        if hasattr(_aq_req_display_local, attr):
            delattr(_aq_req_display_local, attr)


def _get_aq_genuine_review_stats():
    """Return {'college:<id>': {'count': int, 'avg': float}, 'boarding_school:<id>': ...} from genuine approved InstitutionReview records only."""
    cached = getattr(_aq_req_display_local, 'genuine_review_stats', None)
    if cached is not None:
        return cached
    stats = {}
    try:
        from django.db.models import Avg, Count
        from .models import InstitutionReview
        for row in (
            InstitutionReview.objects.filter(status='approved', college__isnull=False)
            .values('college_id')
            .annotate(c=Count('id'), avg=Avg('rating'))
        ):
            cnt = int(row['c'] or 0)
            stats[f"college:{row['college_id']}"] = {
                'count': cnt,
                'avg': round(float(row['avg'] or 0.0), 1) if cnt > 0 else 0.0,
            }
        for row in (
            InstitutionReview.objects.filter(status='approved', boarding_school__isnull=False)
            .values('boarding_school_id')
            .annotate(c=Count('id'), avg=Avg('rating'))
        ):
            cnt = int(row['c'] or 0)
            stats[f"boarding_school:{row['boarding_school_id']}"] = {
                'count': cnt,
                'avg': round(float(row['avg'] or 0.0), 1) if cnt > 0 else 0.0,
            }
    except Exception:
        stats = {}
    _aq_req_display_local.genuine_review_stats = stats
    return stats


def _get_aq_featured_keys():
    cached = getattr(_aq_req_display_local, 'featured_keys', None)
    if cached is not None:
        return cached
    keys = set()
    try:
        from sections.models import FeaturedInstitution
        from .models import College, BoardingSchool
        for cid in FeaturedInstitution.objects.filter(is_active=True, college__isnull=False).values_list('college_id', flat=True):
            keys.add(f'college:{cid}')
        for cid in College.objects.filter(is_featured=True).values_list('id', flat=True):
            keys.add(f'college:{cid}')
        for sid in FeaturedInstitution.objects.filter(is_active=True, boarding_school__isnull=False).values_list('boarding_school_id', flat=True):
            keys.add(f'boarding_school:{sid}')
        for sid in BoardingSchool.objects.filter(is_featured=True).values_list('id', flat=True):
            keys.add(f'boarding_school:{sid}')
    except Exception:
        keys = set()
    _aq_req_display_local.featured_keys = keys
    return keys


def _get_aq_display_counts():
    cached = getattr(_aq_req_display_local, 'display_counts', None)
    if cached is not None:
        return cached
    try:
        from sections.models import HomepageSection
        sec = HomepageSection.objects.filter(section_key='display_counts').first()
        data = sec.content if sec and isinstance(sec.content, dict) else {}
    except Exception:
        data = {}
    _aq_req_display_local.display_counts = data
    return data


def _apply_aq_display_counts(rep, kind: str, obj_id, instance=None):
    inst_views = getattr(instance, 'view_count', None) if instance is not None else None
    actual_views = int(inst_views if inst_views is not None else (rep.get('view_count') or rep.get('views') or 0))
    key = f'{kind}:{obj_id}'
    rev_stat = _get_aq_genuine_review_stats().get(key, {'count': 0, 'avg': 0.0})
    actual_reviews = int(rev_stat['count'])
    genuine_rating = float(rev_stat['avg']) if actual_reviews > 0 else 0.0
    is_feat = bool(rep.get('is_featured')) or (key in _get_aq_featured_keys())
    # Ratings MUST always come strictly from genuine approved InstitutionReview records — never static/seeded defaults or manual counts
    rep['rating'] = genuine_rating
    rep['actual_rating'] = genuine_rating
    rep['is_featured'] = is_feat
    rep['actual_views'] = actual_views
    rep['actual_reviews_count'] = actual_reviews
    rep['views'] = actual_views
    rep['view_count'] = actual_views
    rep['reviews_count'] = actual_reviews
    rep['views_mode'] = 'dynamic'
    rep['reviews_mode'] = 'dynamic'
    if not is_feat:
        # Non-featured institutions ALWAYS display genuine live dynamic counts
        return rep
    ov = _get_aq_display_counts().get(key)
    if isinstance(ov, dict):
        views_mode = ov.get('views_mode', 'manual' if ov.get('views') is not None else 'dynamic')
        reviews_mode = ov.get('reviews_mode', 'manual' if ov.get('reviews_count') is not None else 'dynamic')
        if views_mode == 'manual' and ov.get('views') is not None:
            rep['views'] = int(ov['views'])
            rep['view_count'] = int(ov['views'])
            rep['views_mode'] = 'manual'
        if reviews_mode == 'manual' and ov.get('reviews_count') is not None:
            rep['reviews_count'] = int(ov['reviews_count'])
            rep['reviews_mode'] = 'manual'
    return rep
from .models import (
    College, CollegeSource, CollegeCourse, CourseFee, CollegePlacement,
    CollegeRecruiter, CollegeCutoff, CollegeRanking, CollegeScholarship,
    CollegeFacility, CollegeHighlight, CollegeContact, CollegeImportantDate,
    CollegeEntranceExam, CollegeFAQ, CollegeSocialLink, CollegeDocument, CollegeImage,
    BoardingSchool, BoardingSchoolFee, BoardingSchoolFacility,
    BoardingSchoolContact, BoardingSchoolSocialLink, BoardingSchoolFAQ,
    BoardingSchoolImage, CounsellingLead,
)


class CollegeSourceSerializer(serializers.ModelSerializer):
    class Meta:
        model = CollegeSource
        fields = '__all__'


class CollegeCourseSerializer(serializers.ModelSerializer):
    class Meta:
        model = CollegeCourse
        fields = '__all__'


class CourseFeeSerializer(serializers.ModelSerializer):
    class Meta:
        model = CourseFee
        fields = '__all__'


class CollegePlacementSerializer(serializers.ModelSerializer):
    class Meta:
        model = CollegePlacement
        fields = '__all__'


class CollegeRecruiterSerializer(serializers.ModelSerializer):
    class Meta:
        model = CollegeRecruiter
        fields = '__all__'


class CollegeCutoffSerializer(serializers.ModelSerializer):
    class Meta:
        model = CollegeCutoff
        fields = '__all__'


class CollegeRankingSerializer(serializers.ModelSerializer):
    class Meta:
        model = CollegeRanking
        fields = '__all__'


class CollegeScholarshipSerializer(serializers.ModelSerializer):
    class Meta:
        model = CollegeScholarship
        fields = '__all__'


class CollegeFacilitySerializer(serializers.ModelSerializer):
    class Meta:
        model = CollegeFacility
        fields = '__all__'


class CollegeHighlightSerializer(serializers.ModelSerializer):
    class Meta:
        model = CollegeHighlight
        fields = '__all__'


class CollegeContactSerializer(serializers.ModelSerializer):
    class Meta:
        model = CollegeContact
        fields = '__all__'


class CollegeImportantDateSerializer(serializers.ModelSerializer):
    class Meta:
        model = CollegeImportantDate
        fields = '__all__'


class CollegeEntranceExamSerializer(serializers.ModelSerializer):
    class Meta:
        model = CollegeEntranceExam
        fields = '__all__'


class CollegeFAQSerializer(serializers.ModelSerializer):
    class Meta:
        model = CollegeFAQ
        fields = '__all__'


class CollegeSocialLinkSerializer(serializers.ModelSerializer):
    class Meta:
        model = CollegeSocialLink
        fields = '__all__'


class CollegeDocumentSerializer(serializers.ModelSerializer):
    class Meta:
        model = CollegeDocument
        fields = '__all__'


class CollegeImageSerializer(serializers.ModelSerializer):
    class Meta:
        model = CollegeImage
        fields = '__all__'


class CollegeListSerializer(serializers.ModelSerializer):
    courses_count = serializers.SerializerMethodField()
    scholarships_count = serializers.SerializerMethodField()
    top_courses = serializers.SerializerMethodField()
    best_rank = serializers.SerializerMethodField()
    min_fee_inr = serializers.SerializerMethodField()
    exams = serializers.SerializerMethodField()
    short_description = serializers.SerializerMethodField()

    class Meta:
        model = College
        fields = [
            'id', 'canonical_key', 'name', 'popular_name', 'slug', 'country',
            'state', 'city', 'locality', 'ownership', 'institution_type',
            'sections', 'streams', 'established_year', 'affiliation',
            'accreditation', 'logo', 'logo_url', 'cover_image', 'cover_image_url',
            'highest_package_lpa', 'average_package_lpa', 'median_package_lpa',
            'placement_percent', 'rating', 'view_count', 'is_featured', 'is_verified', 'status', 'image_alt_text',
            'courses_count', 'scholarships_count', 'top_courses', 'best_rank',
            'min_fee_inr', 'exams', 'short_description', 'created_at', 'updated_at',
        ]

    def get_courses_count(self, obj):
        return len(obj.courses.all())

    def get_scholarships_count(self, obj):
        return len(obj.scholarships.all())

    def get_top_courses(self, obj):
        seen = []
        for c in obj.courses.all():
            deg = (c.degree or '').strip()
            if deg and deg not in seen:
                seen.append(deg)
                if len(seen) >= 4:
                    break
        return seen

    def get_exams(self, obj):
        seen = []
        for e in obj.entrance_exams.all():
            ex = (e.exam or '').strip()
            if ex and ex not in seen:
                seen.append(ex)
                if len(seen) >= 3:
                    break
        return seen

    def get_short_description(self, obj):
        desc = (obj.description or '').strip()
        if not desc:
            return ''
        return desc[:180].rsplit(' ', 1)[0] + ('…' if len(desc) > 180 else '')

    def get_best_rank(self, obj):
        ranks = [r for r in obj.rankings.all() if r.rank is not None]
        if not ranks:
            ranks = list(obj.rankings.all())
            if not ranks:
                return None
            r = ranks[0]
        else:
            r = min(ranks, key=lambda item: item.rank)
        return {'agency': r.agency, 'year': r.year, 'rank': r.rank, 'category': r.category}

    def get_min_fee_inr(self, obj):
        fee_vals = [f.annual_fee_min_inr for f in obj.fees.all() if f.annual_fee_min_inr is not None]
        if fee_vals:
            return min(fee_vals)
        course_vals = [c.fee_min_inr for c in obj.courses.all() if c.fee_min_inr is not None]
        return min(course_vals) if course_vals else None

    def to_representation(self, instance):
        rep = super().to_representation(instance)
        return _apply_aq_display_counts(rep, 'college', instance.id, instance=instance)


class CollegeDetailSerializer(serializers.ModelSerializer):
    sources = CollegeSourceSerializer(many=True, read_only=True)
    courses = CollegeCourseSerializer(many=True, read_only=True)
    fees = CourseFeeSerializer(many=True, read_only=True)
    placements = CollegePlacementSerializer(many=True, read_only=True)
    recruiters = CollegeRecruiterSerializer(many=True, read_only=True)
    cutoffs = CollegeCutoffSerializer(many=True, read_only=True)
    rankings = CollegeRankingSerializer(many=True, read_only=True)
    scholarships = CollegeScholarshipSerializer(many=True, read_only=True)
    important_dates = CollegeImportantDateSerializer(many=True, read_only=True)
    entrance_exams = CollegeEntranceExamSerializer(many=True, read_only=True)
    faqs = CollegeFAQSerializer(many=True, read_only=True)
    facilities = CollegeFacilitySerializer(many=True, read_only=True)
    highlights = CollegeHighlightSerializer(many=True, read_only=True)
    contacts = CollegeContactSerializer(many=True, read_only=True)
    social_links = CollegeSocialLinkSerializer(many=True, read_only=True)
    documents = CollegeDocumentSerializer(many=True, read_only=True)
    images = CollegeImageSerializer(many=True, read_only=True)

    class Meta:
        model = College
        fields = '__all__'
        read_only_fields = ['created_at', 'updated_at']
        extra_kwargs = {
            'canonical_key': {'required': False, 'allow_blank': True},
            'slug': {'required': False, 'allow_blank': True},
        }

    def create(self, validated_data):
        import uuid
        from django.utils.text import slugify
        name = validated_data.get('name') or 'college'
        city = validated_data.get('city') or ''
        base = slugify(f'{name}-{city}')[:180] or 'college'
        if not validated_data.get('slug'):
            cand = base
            if College.objects.filter(slug=cand).exists():
                cand = f'{base}-{uuid.uuid4().hex[:6]}'
            validated_data['slug'] = cand
        if not validated_data.get('canonical_key'):
            validated_data['canonical_key'] = f"{validated_data['slug']}-{uuid.uuid4().hex[:6]}"
        return super().create(validated_data)


# Boarding School Serializers
    def to_representation(self, instance):
        rep = super().to_representation(instance)
        return _apply_aq_display_counts(rep, 'college', instance.id, instance=instance)


class BoardingSchoolFeeSerializer(serializers.ModelSerializer):
    class Meta:
        model = BoardingSchoolFee
        fields = '__all__'


class BoardingSchoolFacilitySerializer(serializers.ModelSerializer):
    class Meta:
        model = BoardingSchoolFacility
        fields = '__all__'


class BoardingSchoolContactSerializer(serializers.ModelSerializer):
    class Meta:
        model = BoardingSchoolContact
        fields = '__all__'


class BoardingSchoolSocialLinkSerializer(serializers.ModelSerializer):
    class Meta:
        model = BoardingSchoolSocialLink
        fields = '__all__'


class BoardingSchoolFAQSerializer(serializers.ModelSerializer):
    class Meta:
        model = BoardingSchoolFAQ
        fields = '__all__'


class BoardingSchoolImageSerializer(serializers.ModelSerializer):
    class Meta:
        model = BoardingSchoolImage
        fields = '__all__'


class BoardingSchoolListSerializer(serializers.ModelSerializer):
    short_description = serializers.SerializerMethodField()

    class Meta:
        model = BoardingSchool
        fields = [
            'id', 'canonical_key', 'name', 'popular_name', 'slug', 'section',
            'country', 'state', 'city', 'locality', 'boards', 'boarding_type',
            'gender_type', 'grades_offered', 'medium_of_instruction', 'ownership',
            'established_year', 'annual_fee_min_inr', 'annual_fee_max_inr',
            'logo', 'logo_url', 'cover_image', 'cover_image_url', 'image_alt_text',
            'rating', 'view_count', 'reviews_count', 'is_featured', 'is_verified', 'status', 'short_description', 'created_at', 'updated_at',
        ]

    def get_short_description(self, obj):
        desc = (obj.description or '').strip()
        if not desc:
            return ''
        return desc[:180].rsplit(' ', 1)[0] + ('…' if len(desc) > 180 else '')

    def to_representation(self, instance):
        rep = super().to_representation(instance)
        rep = _apply_aq_display_counts(rep, 'boarding_school', instance.id, instance=instance)
        if not rep.get('cover_image_url') and not rep.get('cover_image'):
            cov = instance.images.filter(kind='cover').first() or instance.images.exclude(kind='logo').first()
            if cov:
                rep['cover_image_url'] = cov.image.url if cov.image else cov.url
        if not rep.get('logo_url') and not rep.get('logo'):
            lg = instance.images.filter(kind='logo').first()
            if lg:
                rep['logo_url'] = lg.image.url if lg.image else lg.url
        return rep


class BoardingSchoolDetailSerializer(serializers.ModelSerializer):
    fees = BoardingSchoolFeeSerializer(many=True, read_only=True)
    facilities = BoardingSchoolFacilitySerializer(many=True, read_only=True)
    contacts = BoardingSchoolContactSerializer(many=True, read_only=True)
    social_links = BoardingSchoolSocialLinkSerializer(many=True, read_only=True)
    faqs = BoardingSchoolFAQSerializer(many=True, read_only=True)
    images = BoardingSchoolImageSerializer(many=True, read_only=True)

    class Meta:
        model = BoardingSchool
        fields = '__all__'
        read_only_fields = ['created_at', 'updated_at']
        extra_kwargs = {
            'canonical_key': {'required': False, 'allow_blank': True},
            'slug': {'required': False, 'allow_blank': True},
        }

    def to_internal_value(self, data):
        if isinstance(data, dict):
            data = dict(data)
            # Accept Gurukul Gateway & scraper field aliases alongside native field names
            if not data.get('gender_type') and data.get('gender'):
                data['gender_type'] = data['gender']
            if not data.get('grades_offered') and data.get('classes'):
                data['grades_offered'] = data['classes']
            if data.get('established_year') in (None, '') and data.get('founded') not in (None, ''):
                data['established_year'] = data['founded']
            if not data.get('medium_of_instruction') and data.get('medium'):
                data['medium_of_instruction'] = data['medium']
            if data.get('annual_fee_min_inr') in (None, '') and data.get('fee_min') not in (None, ''):
                data['annual_fee_min_inr'] = data['fee_min']
            if data.get('annual_fee_max_inr') in (None, '') and data.get('fee_max') not in (None, ''):
                data['annual_fee_max_inr'] = data['fee_max']
            if data.get('latitude') in (None, '') and data.get('lat') not in (None, ''):
                data['latitude'] = data['lat']
            if data.get('longitude') in (None, '') and data.get('lng') not in (None, ''):
                data['longitude'] = data['lng']
            if not data.get('logo_url') and isinstance(data.get('logo'), str) and data['logo'].startswith('http'):
                data['logo_url'] = data.pop('logo')
            elif isinstance(data.get('logo'), str):
                # Avoid ImageField validation error when logo is sent as a URL or empty string
                if not data.get('logo_url') and data['logo']:
                    data['logo_url'] = data['logo']
                data.pop('logo', None)
            if isinstance(data.get('cover_image'), str):
                if not data.get('cover_image_url') and data['cover_image']:
                    data['cover_image_url'] = data['cover_image']
                data.pop('cover_image', None)
            if data.get('reviews_count') in (None, '') and data.get('reviews') not in (None, ''):
                try:
                    data['reviews_count'] = int(data['reviews'])
                except (TypeError, ValueError):
                    pass
            if data.get('is_verified') is None and data.get('verified') is not None:
                data['is_verified'] = bool(data['verified'])
            if not data.get('locality') and data.get('area'):
                data['locality'] = data['area']
            if not data.get('area') and data.get('locality'):
                data['area'] = data['locality']
            # Coerce empty strings on nullable numeric fields to None so DRF doesn't reject ''
            for num_field in (
                'established_year', 'campus_area_acres', 'total_students',
                'annual_fee_min_inr', 'annual_fee_max_inr', 'admission_fee_inr',
                'student_count', 'teacher_count', 'application_fee',
                'latitude', 'longitude', 'manual_rank', 'reviews_count',
            ):
                if data.get(num_field) == '':
                    data[num_field] = None
        return super().to_internal_value(data)

    def create(self, validated_data):
        import uuid
        from django.utils.text import slugify
        name = validated_data.get('name') or 'boarding-school'
        city = validated_data.get('city') or ''
        base = slugify(f'{name}-{city}')[:180] or 'boarding-school'
        if not validated_data.get('slug'):
            cand = base
            if BoardingSchool.objects.filter(slug=cand).exists():
                cand = f'{base}-{uuid.uuid4().hex[:6]}'
            validated_data['slug'] = cand
        if not validated_data.get('canonical_key'):
            validated_data['canonical_key'] = f"{validated_data['slug']}-{uuid.uuid4().hex[:6]}"
        return super().create(validated_data)

    def to_representation(self, instance):
        rep = super().to_representation(instance)
        rep = _apply_aq_display_counts(rep, 'boarding_school', instance.id, instance=instance)
        # Provide Gurukul Gateway normalized aliases for profile rendering
        fees_list = rep.get('fees') or []
        rep['class_fees'] = [
            {
                'id': f.get('id'),
                'class_name': f.get('grade_group') or 'All',
                'session': f.get('session') or instance.academic_session or '2027-28',
                'boarding_type': f.get('boarding_type') or instance.boarding_type or 'Full Boarding',
                'annual_fee': f.get('annual_fee_inr') if f.get('annual_fee_inr') is not None else f.get('amount_min_inr'),
                'monthly_fee': f.get('monthly_fee_inr'),
                'one_time_fee': f.get('one_time_fee_inr'),
                'first_year_total': f.get('first_year_total'),
                'apply_by': f.get('apply_by') or '',
                'admissions_open': f.get('is_open', True),
                'min_age': f.get('min_age') or '',
                'age_as_on': f.get('age_as_on') or '',
                'items': f.get('items') or [],
            }
            for f in fees_list
        ]
        rep['gallery'] = [
            im.get('image') or im.get('url')
            for im in (rep.get('images') or [])
            if (im.get('image') or im.get('url')) and im.get('kind') != 'logo'
        ]
        if not rep.get('cover_image_url') and not rep.get('cover_image') and rep['gallery']:
            rep['cover_image_url'] = rep['gallery'][0]
        if not rep.get('logo_url') and not rep.get('logo'):
            lg = next((im for im in (rep.get('images') or []) if im.get('kind') == 'logo'), None)
            if lg:
                rep['logo_url'] = lg.get('image') or lg.get('url')
        rep['cover'] = rep.get('cover_image_url') or rep.get('cover_image') or ''
        rep['logo'] = rep.get('logo_url') or rep.get('logo') or ''
        rep['social'] = {
            sl.get('platform'): sl.get('url')
            for sl in (rep.get('social_links') or [])
            if sl.get('platform') and sl.get('url')
        }
        if not rep.get('campus_size') and instance.campus_area_acres:
            rep['campus_size'] = f"{instance.campus_area_acres} Acres"
        return rep


class CounsellingLeadSerializer(serializers.ModelSerializer):
    def to_internal_value(self, data):
        if isinstance(data, dict):
            data = dict(data)
            if isinstance(data.get('stream_interest'), str):
                data['stream_interest'] = data['stream_interest'][:100]
            if isinstance(data.get('phone'), str):
                data['phone'] = data['phone'][:50]
            if isinstance(data.get('source'), str):
                data['source'] = data['source'][:64]
        return super().to_internal_value(data)

    class Meta:
        model = CounsellingLead
        fields = '__all__'
        read_only_fields = ['created_at']
