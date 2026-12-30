from django.core.cache import cache
from django.db.models import Exists, F, OuterRef, Q
from rest_framework import viewsets, filters
from rest_framework.decorators import action
from rest_framework.pagination import PageNumberPagination
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from accounts.permissions import IsSuperAdminOrReadOnly, IsSuperUserOnly
from .models import (
    College, CollegeSource, CollegeCourse, CourseFee, CollegePlacement,
    CollegeRecruiter, CollegeCutoff, CollegeRanking, CollegeScholarship,
    CollegeFacility, CollegeHighlight, CollegeContact, CollegeImportantDate,
    CollegeEntranceExam, CollegeFAQ, CollegeSocialLink, CollegeDocument, CollegeImage,
    BoardingSchool, BoardingSchoolFee, BoardingSchoolFacility,
    BoardingSchoolContact, BoardingSchoolSocialLink, BoardingSchoolFAQ,
    BoardingSchoolImage, CounsellingLead,
)
from .serializers import (
    CollegeListSerializer, CollegeDetailSerializer,
    CollegeSourceSerializer, CollegeCourseSerializer, CourseFeeSerializer,
    CollegePlacementSerializer, CollegeRecruiterSerializer, CollegeCutoffSerializer,
    CollegeRankingSerializer, CollegeScholarshipSerializer, CollegeFacilitySerializer,
    CollegeHighlightSerializer, CollegeContactSerializer, CollegeImportantDateSerializer,
    CollegeEntranceExamSerializer,
    CollegeFAQSerializer, CollegeSocialLinkSerializer, CollegeDocumentSerializer,
    CollegeImageSerializer,
    BoardingSchoolListSerializer, BoardingSchoolDetailSerializer,
    BoardingSchoolFeeSerializer, BoardingSchoolFacilitySerializer,
    BoardingSchoolContactSerializer, BoardingSchoolSocialLinkSerializer,
    BoardingSchoolFAQSerializer, BoardingSchoolImageSerializer,
    CounsellingLeadSerializer,
)


_DELHI_ALIASES = {'delhi', 'delhi ncr', 'delhi / ncr', 'delhi-ncr', 'new delhi', 'nct of delhi', 'delhi & ncr'}


def _filter_state_qs(qs, raw_state: str):
    st = (raw_state or '').strip()
    if not st:
        return qs
    if st.lower() in _DELHI_ALIASES:
        return qs.filter(
            Q(state__iexact='Delhi')
            | Q(state__icontains='Delhi')
            | Q(city__icontains='Delhi')
        )
    return qs.filter(state__iexact=st)


def _filter_city_qs(qs, raw_city: str):
    ct = (raw_city or '').strip()
    if not ct:
        return qs
    if ct.lower() in _DELHI_ALIASES:
        return qs.filter(
            Q(city__iexact='Delhi')
            | Q(city__icontains='Delhi')
            | Q(state__icontains='Delhi')
        )
    return qs.filter(city__iexact=ct)


class StandardPagination(PageNumberPagination):
    page_size = 20
    page_size_query_param = 'page_size'
    max_page_size = 5000


class BaseAdminOrReadViewSet(viewsets.ModelViewSet):
    permission_classes = [IsSuperAdminOrReadOnly]
    pagination_class = StandardPagination

    def perform_create(self, serializer):
        super().perform_create(serializer)
        cache.clear()

    def perform_update(self, serializer):
        old_inst = self.get_object()
        old_title = getattr(old_inst, 'seo_title', '') or ''
        old_desc = getattr(old_inst, 'seo_description', '') or ''
        obj = serializer.save()
        if hasattr(obj, 'seo_title') and ('seo_title' in self.request.data or 'seo_description' in self.request.data):
            if (obj.seo_title or '') != old_title or (obj.seo_description or '') != old_desc:
                from sections.models import SeoVersion
                etype = 'boarding_school' if obj.__class__.__name__ == 'BoardingSchool' else 'college'
                # Snapshot previous value first if no history exists yet
                if not SeoVersion.objects.filter(entity_type=etype, entity_id=str(obj.id)).exists() and (old_title or old_desc):
                    SeoVersion.objects.create(
                        entity_type=etype,
                        entity_id=str(obj.id),
                        seo_title=old_title,
                        seo_description=old_desc,
                        saved_by='Previous Value',
                    )
                SeoVersion.objects.create(
                    entity_type=etype,
                    entity_id=str(obj.id),
                    seo_title=obj.seo_title or '',
                    seo_description=obj.seo_description or '',
                    saved_by=getattr(self.request.user, 'username', 'Super Admin'),
                )
        cache.clear()

    def perform_destroy(self, instance):
        inst_id = instance.id
        inst_slug = getattr(instance, 'slug', '')
        super().perform_destroy(instance)
        try:
            from sections.models import HomepageContent
            hc = HomepageContent.objects.first()
            if hc:
                changed = False
                for field in ('featured_colleges', 'top_ranked_colleges', 'recommended_colleges', 'featured_boarding_schools'):
                    arr = getattr(hc, field, None)
                    if isinstance(arr, list):
                        filtered = [x for x in arr if x != inst_id and x != inst_slug]
                        if len(filtered) != len(arr):
                            setattr(hc, field, filtered)
                            changed = True
                if changed:
                    hc.save()
        except Exception:
            pass
        cache.clear()


class CollegeViewSet(BaseAdminOrReadViewSet):
    queryset = College.objects.all()
    filter_backends = [filters.SearchFilter, filters.OrderingFilter]
    search_fields = ['name', 'popular_name', 'city', 'state', 'locality', 'affiliation']
    ordering_fields = ['name', 'rating', 'established_year', 'highest_package_lpa', 'average_package_lpa', 'created_at']
    ordering = ['name']

    def get_object(self):
        lookup = self.kwargs.get(self.lookup_field)
        qs = self.filter_queryset(self.get_queryset())
        if lookup and str(lookup).isdigit():
            obj = qs.filter(pk=int(lookup)).first()
            if obj:
                self.check_object_permissions(self.request, obj)
                return obj
        obj = qs.filter(slug=lookup).first()
        if obj is None and lookup:
            from sections.models import SlugRedirect
            for pfx in ('/college/', '/engineering-college/', '/management-college/'):
                r = SlugRedirect.objects.filter(old_path=f'{pfx}{lookup}', is_active=True).first()
                if r and r.new_path:
                    target_slug = r.new_path.strip('/').split('/')[-1]
                    obj = qs.filter(slug=target_slug).first()
                    if obj:
                        break
            if obj is None:
                obj = qs.filter(slug__startswith=f'{lookup}-').first()
        if obj is None:
            from rest_framework.exceptions import NotFound
            raise NotFound('College not found.')
        self.check_object_permissions(self.request, obj)
        return obj

    def get_serializer_class(self):
        if self.action == 'list':
            return CollegeListSerializer
        return CollegeDetailSerializer

    def get_queryset(self):
        qs = super().get_queryset()
        if self.action == 'list':
            qs = qs.prefetch_related('courses', 'fees', 'scholarships', 'entrance_exams', 'rankings')
        else:
            qs = qs.prefetch_related(
                'courses', 'fees', 'placements', 'recruiters', 'cutoffs',
                'rankings', 'scholarships', 'important_dates', 'entrance_exams',
                'faqs', 'highlights', 'facilities', 'contacts', 'social_links',
                'documents', 'images',
            )
        params = self.request.query_params
        section = params.get('section')
        if section:
            sec_norm = section.lower().strip()
            if sec_norm in ('m', 'mgmt', 'management'):
                sec_norm = 'management'
            elif sec_norm in ('e', 'eng', 'engineering'):
                sec_norm = 'engineering'
            qs = qs.filter(sections__contains=[sec_norm])

        stream = params.get('stream')
        if stream:
            s_opts = list({stream, stream.upper(), stream.lower(), stream.title()})
            qs = qs.filter(Q(streams__overlap=s_opts) | Q(courses__stream__iexact=stream)).distinct()

        state = params.get('state')
        if state:
            qs = _filter_state_qs(qs, state)

        city = params.get('city')
        if city:
            qs = _filter_city_qs(qs, city)

        ownership = params.get('ownership')
        if ownership:
            qs = qs.filter(ownership__iexact=ownership)

        inst_type = params.get('institution_type')
        if inst_type:
            qs = qs.filter(institution_type__iexact=inst_type)

        course = params.get('course')
        if course:
            qs = qs.filter(
                Q(courses__degree__icontains=course) | Q(courses__specialization__icontains=course)
            ).distinct()

        exam = params.get('exam')
        if exam:
            ex_opts = list({exam, exam.upper(), exam.lower(), exam.title()})
            qs = qs.filter(
                Q(entrance_exams__exam__icontains=exam) | Q(courses__exams_accepted__overlap=ex_opts)
            ).distinct()

        from sections.fee_tiers import apply_budget_filter
        qs = apply_budget_filter(qs, params.get('budget'), 'fees__annual_fee_min_inr', alt_fee_field='courses__fee_min_inr')

        max_fee = params.get('max_fee')
        if max_fee and str(max_fee).isdigit():
            m_val = int(max_fee)
            qs = qs.filter(Q(fees__annual_fee_min_inr__lte=m_val) | Q(courses__fee_min_inr__lte=m_val)).distinct()

        accreditation = params.get('accreditation')
        if accreditation:
            acc_opts = list({accreditation, accreditation.upper(), accreditation.lower(), accreditation.title()})
            qs = qs.filter(accreditation__overlap=acc_opts)

        specialty = params.get('specialty')
        if specialty:
            sp_opts = list({specialty, specialty.upper(), specialty.lower(), specialty.title()})
            qs = qs.filter(Q(specialties__overlap=sp_opts) | Q(courses__specialization__icontains=specialty)).distinct()

        status_val = params.get('status')
        if status_val:
            qs = qs.filter(status__iexact=status_val)
        else:
            u = getattr(self.request, 'user', None)
            if not (u and u.is_authenticated and (u.is_superuser or u.is_staff)):
                qs = qs.filter(status='published')
        feat_val = params.get('is_featured')
        if feat_val in ('true', '1'):
            feat_college_ids = []
            try:
                from sections.models import FeaturedInstitution
                feat_college_ids = list(
                    FeaturedInstitution.objects.filter(is_active=True, college__isnull=False)
                    .values_list('college_id', flat=True)
                )
            except Exception:
                feat_college_ids = []
            if feat_college_ids:
                qs = qs.filter(Q(is_featured=True) | Q(id__in=feat_college_ids))
            else:
                qs = qs.filter(is_featured=True)
        elif feat_val in ('false', '0'):
            qs = qs.filter(is_featured=False)

        if params.get('is_verified') in ('true', '1'):
            qs = qs.filter(is_verified=True)

        if params.get('has_warnings') in ('true', '1'):
            qs = qs.exclude(data_warnings=[]).exclude(data_warnings__isnull=True)

        if self.action == 'list' and not params.get('ordering'):
            qs = qs.annotate(
                _has_courses=Exists(CollegeCourse.objects.filter(college=OuterRef('pk'))),
                _has_fees=Exists(CourseFee.objects.filter(college=OuterRef('pk'))),
            ).order_by('-is_featured', '-_has_courses', '-_has_fees', '-rating', 'name')

        return qs

    @action(detail=False, methods=['get'], url_path='facets', permission_classes=[AllowAny])
    def facets(self, request):
        section = (request.query_params.get('section') or '').strip().lower()
        state = (request.query_params.get('state') or '').strip()
        # Live facets without 5-minute stale cache so edits reflect instantly

        qs = College.objects.filter(status='published')
        if section:
            sec_norm = section
            if sec_norm in ('e', 'eng', 'engineering'):
                sec_norm = 'engineering'
            elif sec_norm in ('m', 'mgmt', 'management'):
                sec_norm = 'management'
            qs = qs.filter(sections__contains=[sec_norm])

        city_qs = _filter_state_qs(qs, state) if state else qs

        def _dedupe_ci(vals):
            seen = {}
            for raw in vals:
                if not raw or not str(raw).strip():
                    continue
                cleaned = ' '.join(str(raw).split('|')[0].strip().split())
                if not cleaned:
                    continue
                k = cleaned.lower()
                if k not in seen or (cleaned.istitle() and not seen[k].istitle()):
                    seen[k] = cleaned.title() if cleaned.isupper() or cleaned.islower() else cleaned
            return sorted(seen.values())

        states = _dedupe_ci(qs.values_list('state', flat=True))
        cities = _dedupe_ci(city_qs.values_list('city', flat=True))
        ownerships = sorted({o.strip() for o in qs.values_list('ownership', flat=True) if o and o.strip()})

        sections_set = set()
        for arr in qs.values_list('sections', flat=True):
            if arr:
                sections_set.update(str(x).strip() for x in arr if str(x).strip())

        acc_set = set()
        for arr in qs.values_list('accreditation', flat=True):
            if arr:
                acc_set.update(str(x).strip() for x in arr if str(x).strip())

        degrees = list(
            CollegeCourse.objects.filter(college__in=qs)
            .exclude(degree__isnull=True)
            .exclude(degree='')
            .values_list('degree', flat=True)
            .distinct()[:40]
        )
        exams = list(
            CollegeEntranceExam.objects.filter(college__in=qs)
            .exclude(exam__isnull=True)
            .exclude(exam='')
            .values_list('exam', flat=True)
            .distinct()[:30]
        )
        import re as _re
        clean_degrees = []
        for d in degrees:
            ds = str(d or '').strip()
            if not ds or len(ds) > 60:
                continue
            if _re.fullmatch(r'[\d,.\s₹$+/-]+', ds):
                continue
            clean_degrees.append(ds)
        payload = {
            'sections': sorted(sections_set),
            'states': states,
            'cities': cities,
            'ownerships': ownerships,
            'accreditations': sorted(acc_set),
            'degrees': sorted(set(clean_degrees)),
            'exams': sorted({e.strip() for e in exams if e and e.strip()}),
        }
        resp = Response(payload)
        resp['Cache-Control'] = 'public, max-age=60, stale-while-revalidate=120'
        return resp

    @action(detail=True, methods=['post'], url_path='view', permission_classes=[AllowAny], authentication_classes=[])
    def record_view(self, request, *args, **kwargs):
        from .serializers import _apply_aq_display_counts, clear_aq_request_display_cache
        from .view_tracking import attach_vid_cookie, record_institution_view
        obj = self.get_object()
        result = record_institution_view(request, 'college', obj)
        clear_aq_request_display_cache()
        actual_views = int(result['actual_views'])
        obj.view_count = actual_views
        rep = _apply_aq_display_counts({'view_count': actual_views}, 'college', obj.pk, instance=obj)
        resp = Response({
            'view_count': int(rep.get('view_count') or 0),
            'actual_views': actual_views,
            'views_mode': rep.get('views_mode', 'dynamic'),
            'counted': bool(result['counted']),
            'reason': result['reason'],
            'ip_limit': int(result['ip_limit']),
        })
        attach_vid_cookie(resp, request, result['vid'])
        resp['Cache-Control'] = 'no-store, no-cache, must-revalidate, max-age=0'
        return resp

    @action(detail=False, methods=['post'], url_path='bulk-delete', permission_classes=[IsSuperUserOnly])
    def bulk_delete(self, request):
        ids = request.data.get('ids') or []
        delete_all = bool(request.data.get('delete_all'))
        section = (request.data.get('section') or '').lower().strip()
        qs = College.objects.all()
        if delete_all:
            if section in ('engineering', 'management'):
                qs = qs.filter(sections__contains=[section])
            deleted_count, _ = qs.delete()
        elif ids:
            deleted_count, _ = qs.filter(id__in=ids).delete()
        else:
            deleted_count = 0
        cache.delete('aq_homepage_aggregate')
        cache.delete('aq_homepage_aggregate_v1')
        return Response({'deleted': deleted_count})


class CollegeSourceViewSet(BaseAdminOrReadViewSet):
    queryset = CollegeSource.objects.all()
    serializer_class = CollegeSourceSerializer


class CollegeCourseViewSet(BaseAdminOrReadViewSet):
    queryset = CollegeCourse.objects.select_related('college').all()
    serializer_class = CollegeCourseSerializer
    filter_backends = [filters.SearchFilter]
    search_fields = ['degree', 'specialization', 'display_name', 'college__name']

    def get_queryset(self):
        qs = super().get_queryset()
        cid = self.request.query_params.get('college')
        return qs.filter(college_id=cid) if cid else qs


class CourseFeeViewSet(BaseAdminOrReadViewSet):
    queryset = CourseFee.objects.select_related('college').all()
    serializer_class = CourseFeeSerializer

    def get_queryset(self):
        qs = super().get_queryset()
        cid = self.request.query_params.get('college')
        return qs.filter(college_id=cid) if cid else qs


class CollegeChildViewSet(BaseAdminOrReadViewSet):
    def get_queryset(self):
        qs = super().get_queryset()
        cid = self.request.query_params.get('college')
        return qs.filter(college_id=cid) if cid else qs


class CollegePlacementViewSet(CollegeChildViewSet):
    queryset = CollegePlacement.objects.select_related('college').all()
    serializer_class = CollegePlacementSerializer


class CollegeRecruiterViewSet(CollegeChildViewSet):
    queryset = CollegeRecruiter.objects.select_related('college').all()
    serializer_class = CollegeRecruiterSerializer


class CollegeCutoffViewSet(CollegeChildViewSet):
    queryset = CollegeCutoff.objects.select_related('college').all()
    serializer_class = CollegeCutoffSerializer


class CollegeRankingViewSet(CollegeChildViewSet):
    queryset = CollegeRanking.objects.select_related('college').all()
    serializer_class = CollegeRankingSerializer


class CollegeScholarshipViewSet(CollegeChildViewSet):
    queryset = CollegeScholarship.objects.select_related('college').all()
    serializer_class = CollegeScholarshipSerializer


class CollegeFacilityViewSet(CollegeChildViewSet):
    queryset = CollegeFacility.objects.select_related('college').all()
    serializer_class = CollegeFacilitySerializer


class CollegeHighlightViewSet(CollegeChildViewSet):
    queryset = CollegeHighlight.objects.select_related('college').all()
    serializer_class = CollegeHighlightSerializer


class CollegeContactViewSet(CollegeChildViewSet):
    queryset = CollegeContact.objects.select_related('college').all()
    serializer_class = CollegeContactSerializer


class CollegeImportantDateViewSet(CollegeChildViewSet):
    queryset = CollegeImportantDate.objects.select_related('college').all()
    serializer_class = CollegeImportantDateSerializer


class CollegeEntranceExamViewSet(CollegeChildViewSet):
    queryset = CollegeEntranceExam.objects.select_related('college').all()
    serializer_class = CollegeEntranceExamSerializer


class CollegeFAQViewSet(CollegeChildViewSet):
    queryset = CollegeFAQ.objects.select_related('college').all()
    serializer_class = CollegeFAQSerializer


class CollegeSocialLinkViewSet(CollegeChildViewSet):
    queryset = CollegeSocialLink.objects.select_related('college').all()
    serializer_class = CollegeSocialLinkSerializer


class CollegeDocumentViewSet(CollegeChildViewSet):
    queryset = CollegeDocument.objects.select_related('college').all()
    serializer_class = CollegeDocumentSerializer


class CollegeImageViewSet(CollegeChildViewSet):
    queryset = CollegeImage.objects.select_related('college').all()
    serializer_class = CollegeImageSerializer


class BoardingSchoolViewSet(BaseAdminOrReadViewSet):
    queryset = BoardingSchool.objects.prefetch_related('images').all()
    filter_backends = [filters.SearchFilter, filters.OrderingFilter]
    search_fields = ['name', 'popular_name', 'city', 'state', 'locality', 'boarding_type']
    ordering_fields = ['name', 'rating', 'annual_fee_min_inr', 'established_year', 'created_at']
    ordering = ['name']

    def get_object(self):
        lookup = self.kwargs.get(self.lookup_field)
        qs = self.filter_queryset(self.get_queryset())
        if lookup and str(lookup).isdigit():
            obj = qs.filter(pk=int(lookup)).first()
            if obj:
                self.check_object_permissions(self.request, obj)
                return obj
        obj = qs.filter(slug=lookup).first()
        if obj is None and lookup:
            from sections.models import SlugRedirect
            r = SlugRedirect.objects.filter(old_path=f'/boarding-school/{lookup}', is_active=True).first()
            if r and r.new_path:
                target_slug = r.new_path.strip('/').split('/')[-1]
                obj = qs.filter(slug=target_slug).first()
            if obj is None:
                obj = qs.filter(slug__startswith=f'{lookup}-').first()
        if obj is None:
            from rest_framework.exceptions import NotFound
            raise NotFound('Boarding school not found.')
        self.check_object_permissions(self.request, obj)
        return obj

    def get_serializer_class(self):
        if self.action == 'list':
            return BoardingSchoolListSerializer
        return BoardingSchoolDetailSerializer

    def _sync_nested(self, school, data):
        from .models import (
            BoardingSchoolFee, BoardingSchoolFacility, BoardingSchoolContact,
            BoardingSchoolSocialLink, BoardingSchoolFAQ, BoardingSchoolImage,
        )
        fees_payload = data.get('fees') if isinstance(data.get('fees'), list) else data.get('class_fees')
        if isinstance(fees_payload, list):
            school.fees.all().delete()
            for idx, f in enumerate(fees_payload):
                if not isinstance(f, dict):
                    continue
                annual_val = f.get('annual_fee_inr') if f.get('annual_fee_inr') is not None else (f.get('annual_fee') if f.get('annual_fee') is not None else f.get('annualFee'))
                monthly_val = f.get('monthly_fee_inr') if f.get('monthly_fee_inr') is not None else (f.get('monthly_fee') if f.get('monthly_fee') is not None else f.get('monthlyFee'))
                one_time_val = f.get('one_time_fee_inr') if f.get('one_time_fee_inr') is not None else (f.get('one_time_fee') if f.get('one_time_fee') is not None else f.get('oneTimeFee'))
                BoardingSchoolFee.objects.create(
                    school=school,
                    fee_type=f.get('fee_type') or 'tuition',
                    grade_group=f.get('grade_group') or f.get('class_name') or f.get('className') or 'All',
                    boarding_type=f.get('boarding_type') or school.boarding_type or 'Full Boarding',
                    period=f.get('period') or 'per_year',
                    session=f.get('session') or f.get('fee_session') or school.latest_fee_session or school.academic_session or '2027-28',
                    annual_fee_inr=annual_val if annual_val not in ('', None) else None,
                    monthly_fee_inr=monthly_val if monthly_val not in ('', None) else None,
                    one_time_fee_inr=one_time_val if one_time_val not in ('', None) else None,
                    first_year_total=f.get('first_year_total') if f.get('first_year_total') not in ('', None) else None,
                    amount_min_inr=f.get('amount_min_inr') or (annual_val if annual_val not in ('', None) else None),
                    amount_max_inr=f.get('amount_max_inr') or None,
                    apply_by=f.get('apply_by') or f.get('applyBy') or '',
                    is_open=bool(f.get('is_open', f.get('admissions_open', f.get('open', True)))),
                    min_age=str(f.get('min_age') or f.get('minAge') or ''),
                    age_as_on=str(f.get('age_as_on') or f.get('ageAsOn') or ''),
                    sort_order=int(f.get('sort_order') or idx),
                    items=f.get('items') if isinstance(f.get('items'), list) else [],
                    raw_text=f.get('raw_text') or '',
                )
        if isinstance(data.get('facility_groups'), dict) and data.get('facility_groups'):
            school.facilities.all().delete()
            seen_fac = set()
            for cat, items in data['facility_groups'].items():
                if not isinstance(items, list):
                    continue
                for fc in items:
                    label = str(fc or '').strip()
                    if not label or (cat, label) in seen_fac:
                        continue
                    seen_fac.add((cat, label))
                    BoardingSchoolFacility.objects.create(school=school, category=str(cat)[:64], facility=label)
        elif 'facilities' in data and isinstance(data.get('facilities'), list):
            school.facilities.all().delete()
            for fc in data['facilities']:
                if isinstance(fc, str) and fc.strip():
                    BoardingSchoolFacility.objects.create(school=school, category='general', facility=fc.strip())
                elif isinstance(fc, dict) and str(fc.get('facility') or '').strip():
                    BoardingSchoolFacility.objects.create(
                        school=school,
                        category=fc.get('category') or 'general',
                        facility=str(fc['facility']).strip(),
                    )
        if 'faqs' in data and isinstance(data.get('faqs'), list):
            school.faqs.all().delete()
            for fq in data['faqs']:
                if isinstance(fq, dict) and (fq.get('question') or fq.get('q')):
                    BoardingSchoolFAQ.objects.create(
                        school=school,
                        question=str(fq.get('question') or fq.get('q')),
                        answer=str(fq.get('answer') or fq.get('a') or ''),
                    )
        img_payload = data.get('images') if isinstance(data.get('images'), list) else data.get('gallery')
        if isinstance(img_payload, list) or data.get('cover_image_url') or data.get('logo_url'):
            if isinstance(img_payload, list):
                school.images.all().delete()
                if school.cover_image_url:
                    BoardingSchoolImage.objects.create(school=school, kind='cover', url=school.cover_image_url)
                if school.logo_url:
                    BoardingSchoolImage.objects.create(school=school, kind='logo', url=school.logo_url)
                for idx, im in enumerate(img_payload):
                    if isinstance(im, str) and im.strip():
                        u = im.strip()
                        if u != school.cover_image_url and u != school.logo_url:
                            BoardingSchoolImage.objects.create(school=school, kind='gallery', url=u)
                    elif isinstance(im, dict) and str(im.get('url') or '').strip():
                        u = str(im['url']).strip()
                        if u != school.cover_image_url and u != school.logo_url:
                            BoardingSchoolImage.objects.create(
                                school=school,
                                kind=im.get('kind') or im.get('label') or 'gallery',
                                url=u,
                            )
        if 'social_links' in data and isinstance(data.get('social_links'), list):
            school.social_links.all().delete()
            for sl in data['social_links']:
                if isinstance(sl, dict) and sl.get('url'):
                    BoardingSchoolSocialLink.objects.create(
                        school=school,
                        platform=str(sl.get('platform') or 'website'),
                        url=str(sl['url']),
                    )
        elif isinstance(data.get('social'), dict) and data.get('social'):
            school.social_links.all().delete()
            for plat, url in data['social'].items():
                if url:
                    BoardingSchoolSocialLink.objects.create(school=school, platform=str(plat)[:32], url=str(url))

    def perform_create(self, serializer):
        obj = serializer.save()
        self._sync_nested(obj, self.request.data)
        cache.clear()

    def perform_update(self, serializer):
        old_inst = self.get_object()
        old_title = old_inst.seo_title or ''
        old_desc = old_inst.seo_description or ''
        obj = serializer.save()
        self._sync_nested(obj, self.request.data)
        try:
            from accounts.field_approvals import notify_super_admins
            notify_super_admins(
                title=f'Boarding School Updated: {obj.name}',
                body=f'{obj.name} ({obj.city}, {obj.state}) profile details were updated.',
                link=f'/boarding-school/{obj.slug}',
                event_key='profile_change',
                send_email_alert=True,
            )
        except Exception:
            pass
        if 'seo_title' in self.request.data or 'seo_description' in self.request.data:
            if (obj.seo_title or '') != old_title or (obj.seo_description or '') != old_desc:
                from sections.models import SeoVersion
                if not SeoVersion.objects.filter(entity_type='boarding_school', entity_id=str(obj.id)).exists() and (old_title or old_desc):
                    SeoVersion.objects.create(
                        entity_type='boarding_school',
                        entity_id=str(obj.id),
                        seo_title=old_title,
                        seo_description=old_desc,
                        saved_by='Previous Value',
                    )
                SeoVersion.objects.create(
                    entity_type='boarding_school',
                    entity_id=str(obj.id),
                    seo_title=obj.seo_title or '',
                    seo_description=obj.seo_description or '',
                    saved_by=getattr(self.request.user, 'username', 'Super Admin'),
                )
        cache.clear()

    def get_queryset(self):
        qs = super().get_queryset()
        params = self.request.query_params
        state = params.get('state')
        if state:
            qs = _filter_state_qs(qs, state)
        city = params.get('city')
        if city:
            qs = _filter_city_qs(qs, city)
        board = params.get('board')
        if board:
            b_opts = list({board, board.upper(), board.lower(), board.title()})
            qs = qs.filter(boards__overlap=b_opts)
        gender = params.get('gender_type')
        if gender:
            qs = qs.filter(gender_type__iexact=gender)
        btype = params.get('boarding_type')
        if btype:
            qs = qs.filter(boarding_type__iexact=btype)
        grades = params.get('grades')
        if grades:
            qs = qs.filter(grades_offered__iexact=grades)
        ownership = params.get('ownership')
        if ownership:
            qs = qs.filter(ownership__iexact=ownership)
        status_val = params.get('status')
        if status_val:
            qs = qs.filter(status__iexact=status_val)
        else:
            u = getattr(self.request, 'user', None)
            if not (u and u.is_authenticated and (u.is_superuser or u.is_staff)):
                qs = qs.filter(status='published')
        feat_val = params.get('is_featured')
        if feat_val in ('true', '1'):
            feat_school_ids = []
            try:
                from sections.models import FeaturedInstitution
                feat_school_ids = list(
                    FeaturedInstitution.objects.filter(is_active=True, boarding_school__isnull=False)
                    .values_list('boarding_school_id', flat=True)
                )
            except Exception:
                feat_school_ids = []
            if feat_school_ids:
                qs = qs.filter(Q(is_featured=True) | Q(id__in=feat_school_ids))
            else:
                qs = qs.filter(is_featured=True)
        elif feat_val in ('false', '0'):
            qs = qs.filter(is_featured=False)
        if params.get('is_verified') in ('true', '1'):
            qs = qs.filter(is_verified=True)
        from sections.fee_tiers import apply_budget_filter
        qs = apply_budget_filter(qs, params.get('budget'), 'annual_fee_min_inr')
        if self.action == 'list' and not params.get('ordering'):
            qs = qs.order_by('-is_featured', '-rating', 'name')
        return qs

    @action(detail=False, methods=['get'], url_path='facets', permission_classes=[AllowAny])
    def facets(self, request):
        state = (request.query_params.get('state') or '').strip()
        # Live boarding facets without 5-minute stale cache

        qs = BoardingSchool.objects.filter(status='published')
        city_qs = _filter_state_qs(qs, state) if state else qs

        def _dedupe_ci(vals):
            seen = {}
            for raw in vals:
                if not raw or not str(raw).strip():
                    continue
                cleaned = ' '.join(str(raw).split('|')[0].strip().split())
                if not cleaned:
                    continue
                k = cleaned.lower()
                if k not in seen or (cleaned.istitle() and not seen[k].istitle()):
                    seen[k] = cleaned.title() if cleaned.isupper() or cleaned.islower() else cleaned
            return sorted(seen.values())

        states = _dedupe_ci(qs.values_list('state', flat=True))
        cities = _dedupe_ci(city_qs.values_list('city', flat=True))
        ownerships = sorted({o.strip() for o in qs.values_list('ownership', flat=True) if o and o.strip()})
        import re as _re
        _VALID_GENDERS = {
            'co-ed': 'Co-ed',
            'coed': 'Co-ed',
            'co-educational': 'Co-ed',
            'boys': 'Boys',
            'boys only': 'Boys',
            'girls': 'Girls',
            'girls only': 'Girls',
            'boys & girls': 'Co-ed',
        }
        gender_map = {}
        for g in qs.values_list('gender_type', flat=True):
            gs = str(g or '').strip()
            if not gs:
                continue
            norm_g = _VALID_GENDERS.get(gs.lower())
            if norm_g:
                gender_map.setdefault(norm_g.lower(), norm_g)
        gender_types = sorted(gender_map.values())
        boarding_types = sorted({
            b.strip()
            for b in qs.values_list('boarding_type', flat=True)
            if b and b.strip() and len(b.strip()) <= 40
            and not _re.fullmatch(r'[\d,.\s₹$+/-]+', b.strip())
            and _re.search(r'[A-Za-z]{2,}', b.strip())
        })
        _DEGREE_POLLUTION_RE = _re.compile(
            r'\b(b\.?\s*tech|m\.?\s*tech|b\.?\s*e\.?|m\.?\s*e\.?|m\.?\s*eng|mba|pgdm|bba|bbm|bms|mms|bca|mca|b\.?\s*sc|m\.?\s*sc|b\.?\s*des|m\.?\s*des|b\.?\s*arch|diploma|ph\.?\s*d|fellowship|executive|bmlt|mha|m\.?optom)\b',
            _re.I,
        )
        raw_classes = []
        for g in qs.values_list('grades_offered', flat=True):
            gs = str(g or '').strip()
            if not gs or len(gs) > 40 or _DEGREE_POLLUTION_RE.search(gs):
                continue
            if gs.lower() in ('01-dec', '1-dec', 'dec-01'):
                gs = '1 - 12'
            raw_classes.append(gs)
        classes = sorted(set(raw_classes))

        _BOARD_EXCLUDE = {
            'boarding', 'other', 'test', 'dummy', 'sample', 'na', 'n/a', 'none',
            'ugc', 'ugc deemed university', 'ugc recognized', 'aicte', 'nba', 'naac a++',
            'engineering', 'management', 'management & it', 'skill-based', 'professional',
            'university', 'university partnered', 'autonomous', 'aviation', 'finland', 'pu', 'karnataka pu',
            'institute of eminence', 'makaut', 'makaut west bengal', 'gtu', 'rtu',
            'rtu kota', 'bput odisha', 'csvtu bhilai', 'mlsu', 'sgbau amravati',
            'university of kerala', 'university of rajasthan', 'tamil nadu dr. m.g.r. medical university',
        }
        _BOARD_PRIORITY = {
            'cbse': 0, 'icse': 1, 'cisce': 2, 'ib': 3, 'igcse': 4,
            'cambridge': 5, 'isc': 6, 'state board': 7, 'nios': 8,
        }

        def _valid_board(raw_val):
            s = ' '.join(str(raw_val or '').split('|')[0].replace('?', '').replace('\ufffd', '').strip().split())
            if not s or not _re.search(r'[A-Za-z]{2,}', s):
                return ''
            if s.count('(') != s.count(')'):
                return ''
            low = s.lower()
            if low in _BOARD_EXCLUDE or 'test' in low.split():
                return ''
            if low == 'ib board':
                return 'IB'
            return s

        boards_seen = {}
        for arr in qs.values_list('boards', flat=True):
            if arr:
                for x in arr:
                    b = _valid_board(x)
                    if b:
                        boards_seen.setdefault(b.lower(), b)

        payload = {
            'states': states,
            'cities': cities,
            'ownerships': ownerships,
            'gender_types': gender_types,
            'boarding_types': boarding_types,
            'classes': classes,
            'boards': sorted(boards_seen.values(), key=lambda x: (_BOARD_PRIORITY.get(x.lower(), 99), x)),
        }
        resp = Response(payload)
        resp['Cache-Control'] = 'public, max-age=60, stale-while-revalidate=120'
        return resp

    @action(detail=False, methods=['get'], url_path='affiliated-summary', permission_classes=[AllowAny])
    def affiliated_summary(self, request):
        from collections import Counter, defaultdict
        from django.utils.text import slugify

        board_param = (request.query_params.get('board') or '').strip()
        board_norm = board_param.lower().replace('-', ' ').strip()

        rows = list(BoardingSchool.objects.filter(status='published').values_list('state', 'city', 'boards'))
        board_counts = Counter()
        board_display = {}

        def _clean(val):
            return ' '.join(str(val or '').split('|')[0].strip().split())

        import re as _re
        _AFF_BOARD_EXCLUDE = {
            'boarding', 'other', 'test', 'dummy', 'sample', 'na', 'n/a', 'none',
            'ugc', 'ugc deemed university', 'ugc recognized', 'aicte', 'nba', 'naac a++',
            'engineering', 'management', 'management & it', 'skill-based', 'professional',
            'university', 'university partnered', 'autonomous', 'aviation',
            'institute of eminence', 'makaut', 'makaut west bengal', 'gtu', 'rtu',
            'rtu kota', 'bput odisha', 'csvtu bhilai', 'mlsu', 'sgbau amravati',
            'university of kerala', 'university of rajasthan', 'tamil nadu dr. m.g.r. medical university',
        }

        def _clean_board(val):
            b = _clean(val).replace('?', '').replace('\ufffd', '').strip()
            if not b or not _re.search(r'[A-Za-z]{2,}', b) or b.count('(') != b.count(')'):
                return ''
            low = b.lower()
            if low in _AFF_BOARD_EXCLUDE or 'test' in low.split():
                return ''
            if low == 'ib board':
                return 'IB'
            return b

        for _, _, arr in rows:
            if not arr:
                continue
            seen_in_row = set()
            for raw_b in arr:
                b = _clean_board(raw_b)
                if not b:
                    continue
                k = b.lower()
                if k not in seen_in_row:
                    seen_in_row.add(k)
                    board_counts[k] += 1
                    if k not in board_display:
                        board_display[k] = b

        boards_list = [
            {
                'name': board_display[k],
                'slug': slugify(board_display[k]) or k.replace(' ', '-'),
                'count': cnt,
            }
            for k, cnt in sorted(board_counts.items(), key=lambda x: (-x[1], board_display[x[0]]))
        ]

        def _matches_board(arr):
            if not board_norm:
                return True
            if not arr:
                return False
            for raw_b in arr:
                b = _clean(raw_b).lower()
                if not b:
                    continue
                if b == board_norm:
                    return True
                if board_norm in ('state', 'state board') and 'state' in b:
                    return True
                if board_norm in ('ib', 'ib board') and (b == 'ib' or b == 'ib board'):
                    return True
            return False

        state_counts = Counter()
        state_display = {}
        state_city_counts = defaultdict(Counter)
        city_counts = Counter()
        city_display = {}
        city_state = {}
        total_matching = 0

        for raw_state, raw_city, arr in rows:
            if not _matches_board(arr):
                continue
            total_matching += 1
            st = _clean(raw_state)
            ct = _clean(raw_city)
            if st:
                sk = st.lower()
                state_counts[sk] += 1
                if sk not in state_display or (st.istitle() and not state_display[sk].istitle()):
                    state_display[sk] = st
                if ct:
                    state_city_counts[sk][ct] += 1
            if ct:
                ck = ct.lower()
                city_counts[ck] += 1
                if ck not in city_display or (ct.istitle() and not city_display[ck].istitle()):
                    city_display[ck] = ct
                if st and ck not in city_state:
                    city_state[ck] = st

        states_out = []
        for sk, cnt in sorted(state_counts.items(), key=lambda x: (-x[1], state_display[x[0]])):
            top_cities = [c for c, _ in state_city_counts[sk].most_common(3)]
            s_name = state_display[sk]
            states_out.append({
                'name': s_name,
                'slug': slugify(s_name),
                'count': cnt,
                'top_cities': top_cities,
            })

        cities_out = []
        for ck, cnt in sorted(city_counts.items(), key=lambda x: (-x[1], city_display[x[0]])):
            c_name = city_display[ck]
            cities_out.append({
                'name': c_name,
                'state': city_state.get(ck, ''),
                'slug': slugify(c_name),
                'count': cnt,
            })

        resp = Response({
            'board': board_param,
            'total_schools': total_matching,
            'boards': boards_list,
            'states': states_out,
            'cities': cities_out,
        })
        resp['Cache-Control'] = 'no-store, no-cache, must-revalidate, max-age=0'
        return resp

    @action(detail=True, methods=['post'], url_path='view', permission_classes=[AllowAny], authentication_classes=[])
    def record_view(self, request, *args, **kwargs):
        from .serializers import _apply_aq_display_counts, clear_aq_request_display_cache
        from .view_tracking import attach_vid_cookie, record_institution_view
        obj = self.get_object()
        result = record_institution_view(request, 'boarding_school', obj)
        clear_aq_request_display_cache()
        actual_views = int(result['actual_views'])
        obj.view_count = actual_views
        rep = _apply_aq_display_counts({'view_count': actual_views}, 'boarding_school', obj.pk, instance=obj)
        resp = Response({
            'view_count': int(rep.get('view_count') or 0),
            'actual_views': actual_views,
            'views_mode': rep.get('views_mode', 'dynamic'),
            'counted': bool(result['counted']),
            'reason': result['reason'],
            'ip_limit': int(result['ip_limit']),
        })
        attach_vid_cookie(resp, request, result['vid'])
        resp['Cache-Control'] = 'no-store, no-cache, must-revalidate, max-age=0'
        return resp

    @action(detail=False, methods=['post'], url_path='bulk-delete', permission_classes=[IsSuperUserOnly])
    def bulk_delete(self, request):
        ids = request.data.get('ids') or []
        delete_all = bool(request.data.get('delete_all'))
        qs = BoardingSchool.objects.all()
        if delete_all:
            deleted_count, _ = qs.delete()
        elif ids:
            deleted_count, _ = qs.filter(id__in=ids).delete()
        else:
            deleted_count = 0
        cache.delete('aq_homepage_aggregate')
        cache.delete('aq_homepage_aggregate_v1')
        return Response({'deleted': deleted_count})


class BoardingSchoolChildViewSet(BaseAdminOrReadViewSet):
    def get_queryset(self):
        qs = super().get_queryset()
        sid = self.request.query_params.get('boarding_school') or self.request.query_params.get('school')
        return qs.filter(school_id=sid) if sid else qs


class BoardingSchoolFeeViewSet(BoardingSchoolChildViewSet):
    queryset = BoardingSchoolFee.objects.select_related('school').all()
    serializer_class = BoardingSchoolFeeSerializer


class BoardingSchoolFacilityViewSet(BoardingSchoolChildViewSet):
    queryset = BoardingSchoolFacility.objects.select_related('school').all()
    serializer_class = BoardingSchoolFacilitySerializer


class BoardingSchoolContactViewSet(BoardingSchoolChildViewSet):
    queryset = BoardingSchoolContact.objects.select_related('school').all()
    serializer_class = BoardingSchoolContactSerializer


class BoardingSchoolSocialLinkViewSet(BoardingSchoolChildViewSet):
    queryset = BoardingSchoolSocialLink.objects.select_related('school').all()
    serializer_class = BoardingSchoolSocialLinkSerializer


class BoardingSchoolFAQViewSet(BoardingSchoolChildViewSet):
    queryset = BoardingSchoolFAQ.objects.select_related('school').all()
    serializer_class = BoardingSchoolFAQSerializer


class BoardingSchoolImageViewSet(BoardingSchoolChildViewSet):
    queryset = BoardingSchoolImage.objects.select_related('school').all()
    serializer_class = BoardingSchoolImageSerializer


class CounsellingLeadViewSet(viewsets.ModelViewSet):
    queryset = CounsellingLead.objects.all()
    serializer_class = CounsellingLeadSerializer
    pagination_class = StandardPagination

    def perform_authentication(self, request):
        if self.action == 'create':
            try:
                super().perform_authentication(request)
            except Exception:
                # Never reject a public counselling lead if a stale/expired JWT is in localStorage
                return
            return
        super().perform_authentication(request)

    def get_permissions(self):
        if self.action == 'create':
            return [AllowAny()]
        return [IsSuperUserOnly()]

    def perform_create(self, serializer):
        from django.contrib.auth.models import User
        from django.db.models import Q
        from accounts.models import UserNotification, InstitutionRegistration
        u = self.request.user if self.request.user.is_authenticated else None
        lead = serializer.save(user=u)
        inst_name = (
            lead.college.name if lead.college else
            (lead.boarding_school.name if lead.boarding_school else 'AdmissionQuest')
        )
        try:
            from accounts.field_approvals import notify_super_admins
            notify_super_admins(
                title=f'New Counselling Lead: {lead.name}',
                body=f'{lead.name} ({lead.phone}) enquired for {inst_name}.',
                link='/super-admin?tab=leads',
                event_key='new_enquiry',
                send_email_alert=True,
                email_subject=f'New Student Enquiry for {inst_name} — {lead.name}',
                email_reply_to=(lead.email or '').strip(),
            )
        except Exception:
            pass
        owner_users = set()
        if lead.assigned_owner and lead.assigned_owner.user:
            owner_users.add(lead.assigned_owner.user)
        if lead.college_id:
            for reg in InstitutionRegistration.objects.filter(college_id=lead.college_id, status='approved').select_related('owner__user'):
                if reg.owner and reg.owner.user:
                    owner_users.add(reg.owner.user)
        if lead.boarding_school_id:
            for reg in InstitutionRegistration.objects.filter(boarding_school_id=lead.boarding_school_id, status='approved').select_related('owner__user'):
                if reg.owner and reg.owner.user:
                    owner_users.add(reg.owner.user)
        for ou in owner_users:
            UserNotification.objects.create(
                user=ou,
                title=f'New Student Lead: {lead.name}',
                body=f'New counselling enquiry for {inst_name}. View in Leads CRM.',
                link='/owner/leads',
            )
        if getattr(lead, 'email', ''):
            try:
                from django.utils import timezone as dj_tz
                from accounts.email_service import (
                    get_channel_counsellor_emails,
                    resolve_aq_counselling_channel,
                    send_email,
                )
                from accounts.email_templates_service import send_templated_email
                is_prof = bool(getattr(lead, 'college_id', None) or getattr(lead, 'boarding_school_id', None))
                tpl_key = 'counseling_booked' if is_prof else 'homepage_counseling_success'
                chan_key = resolve_aq_counselling_channel(
                    college=getattr(lead, 'college', None),
                    boarding_school=getattr(lead, 'boarding_school', None),
                    stream=getattr(lead, 'stream_interest', '') or '',
                    source_page=getattr(lead, 'source', '') or '',
                    is_profile=is_prof,
                )
                send_templated_email(
                    key=tpl_key,
                    to_email=lead.email,
                    to_name=lead.name,
                    channel=chan_key,
                    context={
                        'student_name': lead.name,
                        'college_name': inst_name,
                        'counselor_name': 'AdmissionQuest Counseling Team',
                        'session_date': dj_tz.localdate().strftime('%d %b %Y'),
                        'session_time': 'Within 24 hours',
                        'meeting_link': 'https://www.admissionquest.com/counselling',
                        'profile_url': 'https://www.admissionquest.com',
                    },
                )
                lead_low = (lead.email or '').strip().lower()
                for c_email in get_channel_counsellor_emails(chan_key):
                    if c_email.lower() == lead_low:
                        continue
                    try:
                        send_email(
                            to_email=c_email,
                            subject=f'[{chan_key.replace("_", " ").title()} Desk] New Lead for {inst_name} — {lead.name}',
                            html_content=(
                                f'<h3>Counselling Lead ({chan_key})</h3>'
                                f'<p><strong>Institution:</strong> {inst_name}</p>'
                                f'<p><strong>Student / Parent:</strong> {lead.name}</p>'
                                f'<p><strong>Contact:</strong> {lead.phone or "N/A"} | {lead.email}</p>'
                            ),
                            reply_to=lead.email.strip(),
                            channel=chan_key,
                        )
                    except Exception:
                        pass
            except Exception as exc:
                print(f'[CounsellingLeadViewSet email error] lead_id={lead.id}: {exc}')
