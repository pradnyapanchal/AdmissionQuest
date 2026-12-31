from django.core.cache import cache
from django.db.models import Count, Avg, Min, Max, Q
from rest_framework import viewsets, views, status
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.permissions import AllowAny, IsAuthenticated
from accounts.permissions import IsSuperAdmin, IsSuperAdminOrReadOnly
from accounts.cache_epoch import get_cache_epoch, bump_cache_epoch
from colleges.models import College, BoardingSchool, CollegeCourse, CollegeScholarship, CollegeEntranceExam, CollegeImportantDate
from .models import (
    HomepageContent,
    FeaturedInstitution,
    RecommendedInstitution,
    TransparentRanking,
    EntranceExamItem,
    NewsBlog,
    HomepageQnA,
    HomepageFAQ,
    Testimonial,
    ListingPageSEO,
    SlugRedirect,
    SeoTemplate,
    SeoVersion,
    WebVitalsLog,
    LandingPageVersion,
    TopRankingList,
    EditorialContent,
    HomepageSection,
)
from .serializers import (
    HomepageContentSerializer,
    FeaturedInstitutionSerializer,
    RecommendedInstitutionSerializer,
    TransparentRankingSerializer,
    EntranceExamItemSerializer,
    NewsBlogSerializer,
    HomepageQnASerializer,
    HomepageFAQSerializer,
    TestimonialSerializer,
    ListingPageSEOSerializer,
    SlugRedirectSerializer,
    SeoTemplateSerializer,
    SeoVersionSerializer,
    WebVitalsLogSerializer,
    LandingPageVersionSerializer,
    TopRankingListSerializer,
    EditorialContentSerializer,
)


def _ensure_default_homepage_content():
    obj, created = HomepageContent.objects.get_or_create(
        key='default',
        defaults={
            'mgmt_bullets': [
                'Course and specialisation filters',
                'Entrance exams accepted: CAT, CMAT, XAT, MAT',
                'Placement information, where shared by the institute',
            ],
            'eng_bullets': [
                'JEE Main and state CET requirements',
                'Branch-wise course information',
                'Fees, location and campus facilities side by side',
            ],
            'bs_bullets': [
                'CBSE, ICSE, IB & IGCSE board filters',
                'Full, weekly and day boarding options',
                'Annual fees, campus area and student-teacher ratio',
            ],
        },
    )
    return obj


class HomepageContentViewSet(viewsets.ModelViewSet):
    queryset = HomepageContent.objects.all()
    serializer_class = HomepageContentSerializer
    permission_classes = [IsSuperAdminOrReadOnly]

    def get_queryset(self):
        _ensure_default_homepage_content()
        return super().get_queryset()

    def perform_create(self, serializer):
        obj = serializer.save()
        cache.delete('aq_homepage_aggregate')
        cache.delete('aq_homepage_aggregate_v1'); bump_cache_epoch()
        from accounts.change_history_views import record_change_and_notify
        from django.forms.models import model_to_dict
        record_change_and_notify(self.request.user, 'site_settings', obj.pk, 'Homepage & Site Settings', 'create', None, model_to_dict(obj), notify_owners=True)

    BELOW_FIELDS = (
        'overview_text',
        'why_popular_text',
        'admission_process_text',
        'how_to_choose_text',
        'methodology_text',
        'bottom_text',
        'author_name',
        'author_role',
        'author_bio',
    )

    @action(detail=False, methods=['get'], url_path='resolve', permission_classes=[AllowAny], authentication_classes=[])
    def resolve_page(self, request):
        """Public: GET /api/sections/seo-pages/resolve/?slug=...&page_key=...&state=...&city=...
        Merges Single landing page content over Category Shared (shared_<cat>) and Global Shared (shared_all).
        """
        _ensure_default_listing_seo()
        raw_slug = (request.GET.get('slug') or request.GET.get('url') or '').strip().lower().strip('/')
        page_key = (request.GET.get('page_key') or '').strip()
        state = (request.GET.get('state') or '').strip()
        city = (request.GET.get('city') or '').strip()

        all_rows = list(ListingPageSEO.objects.all())
        published = [r for r in all_rows if r.status != 'draft']

        single = None
        if raw_slug:
            for r in published:
                if (r.url_path or '').strip().lower().strip('/') == raw_slug or (r.page_key or '').strip().lower() == raw_slug:
                    single = r
                    break

        cat = page_key or (single.institution_type if single and single.institution_type else '') or (single.page_key if single else '') or 'colleges'
        if cat not in ('engineering', 'management', 'boarding_school', 'colleges'):
            if single and single.institution_type in ('engineering', 'management', 'boarding_school'):
                cat = single.institution_type
            else:
                cat = 'colleges'

        if not single:
            c_low = city.lower()
            s_low = state.lower()
            non_shared = [r for r in published if not (r.page_key or '').startswith('shared_')]
            if c_low and s_low:
                single = next(
                    (r for r in non_shared
                     if ((r.city or '').strip().lower() == c_low or ({(r.city or '').strip().lower(), c_low} <= {'bengaluru', 'bangalore'}))
                     and (r.state or '').strip().lower() == s_low
                     and (r.institution_type == cat or r.page_key == page_key)),
                    None,
                )
            if not single and c_low:
                single = next(
                    (r for r in non_shared
                     if ((r.city or '').strip().lower() == c_low or ({(r.city or '').strip().lower(), c_low} <= {'bengaluru', 'bangalore'}))
                     and (r.institution_type == cat or r.page_key == page_key)),
                    None,
                )
            if not single and s_low:
                single = next(
                    (r for r in non_shared
                     if (r.state or '').strip().lower() == s_low
                     and not (r.city or '').strip()
                     and (r.institution_type == cat or r.page_key == page_key)),
                    None,
                )
            if not single and page_key:
                single = next((r for r in non_shared if r.page_key == page_key), None)

        shared_cat_key = f'shared_{cat}'
        shared_cat = next((r for r in all_rows if r.page_key == shared_cat_key), None)
        shared_all = next((r for r in all_rows if r.page_key == 'shared_all'), None)

        single_data = ListingPageSEOSerializer(single).data if single else None
        shared_cat_data = ListingPageSEOSerializer(shared_cat).data if shared_cat else None
        shared_all_data = ListingPageSEOSerializer(shared_all).data if shared_all else None

        merged = dict(single_data) if single_data else {
            'page_key': page_key or raw_slug or cat,
            'url_path': f'/{raw_slug}' if raw_slug else '',
            'institution_type': cat,
            'city': city,
            'state': state,
            'status': 'published',
        }
        sources = {}
        for fld in self.BELOW_FIELDS:
            sv = str((single_data or {}).get(fld) or '').strip()
            cv = str((shared_cat_data or {}).get(fld) or '').strip()
            av = str((shared_all_data or {}).get(fld) or '').strip()
            # Treat default boilerplate author only as fallback if shared/single specifies one
            is_default_author = (
                fld == 'author_name' and sv == 'AdmissionQuest Editorial Team'
            ) or (
                fld == 'author_role' and sv == 'Education Research Desk'
            )
            if sv and not is_default_author:
                merged[fld] = sv
                sources[fld] = 'single'
            elif cv and not (fld == 'author_name' and cv == 'AdmissionQuest Editorial Team') and not (fld == 'author_role' and cv == 'Education Research Desk'):
                merged[fld] = cv
                sources[fld] = f'shared:{cat}'
            elif av and not (fld == 'author_name' and av == 'AdmissionQuest Editorial Team') and not (fld == 'author_role' and av == 'Education Research Desk'):
                merged[fld] = av
                sources[fld] = 'shared:all'
            else:
                merged[fld] = sv or cv or av or ''
                sources[fld] = 'default'

        # Resolve linked shared FAQs alongside custom_faqs
        resolved_faqs = []
        for cf in (merged.get('custom_faqs') or []):
            if isinstance(cf, dict) and cf.get('question') and cf.get('answer'):
                resolved_faqs.append({'question': cf['question'], 'answer': cf['answer']})
        faq_ids = merged.get('faq_ids') or []
        if faq_ids:
            for sf in HomepageFAQ.objects.filter(id__in=faq_ids):
                resolved_faqs.append({'question': sf.question, 'answer': sf.answer})
        merged['resolved_faqs'] = resolved_faqs
        merged['below_sources'] = sources
        try:
            from .landing_cms_views import resolve_cms_sections_for_listing_seo
            cms_secs, cms_faqs = resolve_cms_sections_for_listing_seo(single, cat=cat, city=city, state=state)
            merged['resolvedSections'] = cms_secs
            if cms_faqs:
                merged['resolvedFaqs'] = cms_faqs
        except Exception:
            merged['resolvedSections'] = []

        resp = Response({
            'page': merged,
            'single': single_data,
            'has_single': bool(single_data),
            'shared_category': shared_cat_data,
            'shared_all': shared_all_data,
            'below_sources': sources,
        })
        resp['Cache-Control'] = 'no-store, no-cache, must-revalidate, max-age=0'
        return resp

    def perform_update(self, serializer):
        from django.forms.models import model_to_dict
        from accounts.change_history_views import record_change_and_notify
        before = model_to_dict(serializer.instance)
        obj = serializer.save()
        cache.delete('aq_homepage_aggregate')
        cache.delete('aq_homepage_aggregate_v1'); bump_cache_epoch()
        record_change_and_notify(self.request.user, 'site_settings', obj.pk, 'Homepage & Site Settings', 'update', before, model_to_dict(obj), notify_owners=True)

    def perform_destroy(self, instance):
        from django.forms.models import model_to_dict
        from accounts.change_history_views import record_change_and_notify
        before = model_to_dict(instance)
        pk = instance.pk
        instance.delete()
        cache.delete('aq_homepage_aggregate')
        cache.delete('aq_homepage_aggregate_v1'); bump_cache_epoch()
        record_change_and_notify(self.request.user, 'site_settings', pk, 'Homepage & Site Settings', 'delete', before, None, notify_owners=True)


class FeaturedInstitutionViewSet(viewsets.ModelViewSet):
    queryset = FeaturedInstitution.objects.select_related('college', 'boarding_school').all()
    serializer_class = FeaturedInstitutionSerializer
    permission_classes = [IsSuperAdminOrReadOnly]

    def get_queryset(self):
        qs = super().get_queryset()
        section = self.request.query_params.get('section')
        if section:
            qs = qs.filter(section=section)
        return qs

    def _sync_institution_featured(self, obj, active_flag: bool, action_name: str):
        from accounts.change_history_views import record_change_and_notify
        kind = 'boarding_school' if obj.boarding_school_id else 'college'
        inst = obj.boarding_school if obj.boarding_school_id else obj.college
        if not inst:
            return
        before_feat = bool(inst.is_featured)
        inst.is_featured = active_flag
        inst.save(update_fields=['is_featured'])
        ov_key = f'{kind}:{inst.id}'
        before_ov = None
        if not active_flag:
            sec = HomepageSection.objects.filter(section_key='display_counts').first()
            if sec and isinstance(sec.content, dict) and isinstance(sec.content.get(ov_key), dict):
                before_ov = dict(sec.content[ov_key])
                updated = dict(sec.content)
                entry = dict(updated[ov_key])
                entry['views_mode'] = 'dynamic'
                entry['reviews_mode'] = 'dynamic'
                updated[ov_key] = entry
                sec.content = updated
                sec.save()
        cache.delete('aq_display_counts')
        cache.delete('aq_featured_keys')
        cache.delete('aq_homepage_aggregate_v1'); bump_cache_epoch()
        cache.delete('aq_homepage_aggregate')
        cache.delete('aq_homepage_aggregate_v1'); bump_cache_epoch()
        try:
            record_change_and_notify(
                self.request.user,
                'featured_institution',
                ov_key,
                f'{inst.name} ({"Featured" if active_flag else "Unfeatured"})',
                action_name,
                before_data={'kind': kind, 'id': inst.id, 'is_featured': before_feat, 'override': before_ov},
                after_data={'kind': kind, 'id': inst.id, 'is_featured': active_flag},
                notify_owners=True,
                notify_admins=True,
                admin_link='/super-admin?tab=views-reviews',
            )
        except Exception:
            pass

    def perform_create(self, serializer):
        obj = serializer.save()
        self._sync_institution_featured(obj, bool(obj.is_active), 'create')

    def perform_update(self, serializer):
        obj = serializer.save()
        self._sync_institution_featured(obj, bool(obj.is_active), 'update')

    def perform_destroy(self, instance):
        self._sync_institution_featured(instance, False, 'delete')
        instance.delete()


class RecommendedInstitutionViewSet(viewsets.ModelViewSet):
    queryset = RecommendedInstitution.objects.select_related('college', 'boarding_school').all()
    serializer_class = RecommendedInstitutionSerializer
    permission_classes = [IsSuperAdminOrReadOnly]


class TransparentRankingViewSet(viewsets.ModelViewSet):
    queryset = TransparentRanking.objects.select_related('college', 'boarding_school').all()
    serializer_class = TransparentRankingSerializer
    permission_classes = [IsSuperAdminOrReadOnly]


class EntranceExamItemViewSet(viewsets.ModelViewSet):
    queryset = EntranceExamItem.objects.all()
    serializer_class = EntranceExamItemSerializer
    permission_classes = [IsSuperAdminOrReadOnly]


class NewsBlogViewSet(viewsets.ModelViewSet):
    queryset = NewsBlog.objects.all()
    serializer_class = NewsBlogSerializer
    permission_classes = [IsSuperAdminOrReadOnly]
    lookup_field = 'slug'

    def get_queryset(self):
        from django.utils import timezone
        from django.db.models import Q
        qs = NewsBlog.objects.all()
        u = getattr(self.request, 'user', None)
        if u and u.is_authenticated and (u.is_superuser or u.is_staff):
            return qs
        now = timezone.now()
        return qs.filter(is_active=True).filter(Q(scheduled_publish_at__isnull=True) | Q(scheduled_publish_at__lte=now))

    def perform_create(self, serializer):
        import uuid
        from django.utils.text import slugify
        from django.forms.models import model_to_dict
        from accounts.change_history_views import record_change_and_notify
        slug = serializer.validated_data.get('slug')
        if not slug:
            title = serializer.validated_data.get('title') or 'blog-post'
            base = slugify(title)[:200] or 'blog-post'
            slug = base if not NewsBlog.objects.filter(slug=base).exists() else f'{base}-{uuid.uuid4().hex[:6]}'
            obj = serializer.save(slug=slug)
        else:
            obj = serializer.save()
        cache.delete('aq_homepage_aggregate')
        cache.delete('aq_homepage_aggregate_v1'); bump_cache_epoch()
        record_change_and_notify(self.request.user, 'blog', obj.pk, obj.title, 'create', None, model_to_dict(obj), notify_owners=True, link=f'/blogs/{obj.slug}')

    def perform_update(self, serializer):
        from django.forms.models import model_to_dict
        from accounts.change_history_views import record_change_and_notify
        before = model_to_dict(serializer.instance)
        obj = serializer.save()
        cache.delete('aq_homepage_aggregate')
        cache.delete('aq_homepage_aggregate_v1'); bump_cache_epoch()
        record_change_and_notify(self.request.user, 'blog', obj.pk, obj.title, 'update', before, model_to_dict(obj), notify_owners=True, link=f'/blogs/{obj.slug}')

    def perform_destroy(self, instance):
        from django.forms.models import model_to_dict
        from accounts.change_history_views import record_change_and_notify
        before = model_to_dict(instance)
        pk = instance.pk
        title = instance.title
        instance.delete()
        cache.delete('aq_homepage_aggregate')
        cache.delete('aq_homepage_aggregate_v1'); bump_cache_epoch()
        record_change_and_notify(self.request.user, 'blog', pk, title, 'delete', before, None, notify_owners=True)


class HomepageQnAViewSet(viewsets.ModelViewSet):
    queryset = HomepageQnA.objects.all()
    serializer_class = HomepageQnASerializer
    permission_classes = [IsSuperAdminOrReadOnly]


class HomepageFAQViewSet(viewsets.ModelViewSet):
    queryset = HomepageFAQ.objects.all()
    serializer_class = HomepageFAQSerializer
    permission_classes = [IsSuperAdminOrReadOnly]


class TestimonialViewSet(viewsets.ModelViewSet):
    queryset = Testimonial.objects.select_related('college', 'boarding_school').all()
    serializer_class = TestimonialSerializer
    permission_classes = [IsSuperAdminOrReadOnly]


DEFAULT_LISTING_SEO = [
    ('home', 'AdmissionQuest – Find the right school or college', 'Compare verified fees, admission dates and rankings across management, engineering colleges and boarding schools in India.', 'college admissions india'),
    ('colleges', 'All Colleges in India – Fees, Cutoffs & Placements | AdmissionQuest', 'Browse and filter verified engineering and management colleges in India by state, city, fees, and ownership.', 'colleges in india'),
    ('management', 'Top Management Colleges (MBA, PGDM, BBA) | AdmissionQuest', 'Compare MBA, PGDM and BBA colleges in India by CAT/XAT/MAT cutoffs, placements, fees and rankings.', 'management colleges india'),
    ('engineering', 'Top Engineering Colleges (B.Tech, B.E.) | AdmissionQuest', 'Explore B.Tech and B.E. engineering colleges in India by JEE Main, state CETs, branches, fees and placements.', 'engineering colleges india'),
    ('boarding_school', 'Best Boarding Schools in India (CBSE, ICSE, IB) | AdmissionQuest', 'Compare residential boarding schools in India by board, boarding type, gender, annual fees and campus facilities.', 'boarding schools in india'),
]


def _ensure_default_listing_seo():
    if cache.get('aq_listing_seo_seeded'):
        return
    if ListingPageSEO.objects.count() >= len(DEFAULT_LISTING_SEO):
        cache.set('aq_listing_seo_seeded', 1, 600)
        return
    for key, title, desc, kw in DEFAULT_LISTING_SEO:
        ListingPageSEO.objects.get_or_create(
            page_key=key,
            defaults={'seo_title': title, 'seo_description': desc, 'focus_keyword': kw, 'meta_robots': 'index, follow'},
        )
    cache.set('aq_listing_seo_seeded', 1, 600)


class ListingPageSEOViewSet(viewsets.ModelViewSet):
    queryset = ListingPageSEO.objects.all().order_by('id')
    serializer_class = ListingPageSEOSerializer
    permission_classes = [IsSuperAdminOrReadOnly]

    def get_queryset(self):
        _ensure_default_listing_seo()
        qs = super().get_queryset()
        pk_key = self.request.query_params.get('page_key')
        if pk_key:
            qs = qs.filter(page_key=pk_key)
        url_p = self.request.query_params.get('url_path')
        if url_p:
            qs = qs.filter(url_path=url_p)
        return qs

    @action(detail=False, methods=['get'], url_path='resolve', permission_classes=[AllowAny])
    def resolve(self, request):
        slug = str(request.query_params.get('slug') or '').strip().lower().strip('/')
        if not slug:
            return Response({'has_single': False, 'page': None})
        from django.db.models import Q
        obj = (
            ListingPageSEO.objects.filter(status='published')
            .filter(Q(url_path__iexact=slug) | Q(page_key__iexact=slug))
            .first()
        )
        if not obj:
            return Response({'has_single': False, 'page': None})
        return Response({'has_single': True, 'page': ListingPageSEOSerializer(obj).data})

    def perform_update(self, serializer):
        obj = serializer.save()
        saved_by = getattr(self.request.user, 'username', 'Super Admin')
        LandingPageVersion.objects.create(
            landing_page=obj,
            saved_by=saved_by,
            note=self.request.data.get('version_note') or 'Updated via Super Admin',
            snapshot=ListingPageSEOSerializer(obj).data,
        )
        if 'seo_title' in self.request.data or 'seo_description' in self.request.data:
            SeoVersion.objects.create(
                entity_type='listing',
                entity_id=str(obj.id),
                seo_title=obj.seo_title or '',
                seo_description=obj.seo_description or '',
                saved_by=saved_by,
            )
        cache.delete('aq_homepage_aggregate')
        cache.delete('aq_homepage_aggregate_v1'); bump_cache_epoch()

    @action(detail=True, methods=['post'], url_path='recalculate-stats')
    def recalculate_stats(self, request, pk=None):
        obj = self.get_object()
        if obj.institution_type == 'boarding_school' or obj.page_key == 'boarding_school':
            qs = BoardingSchool.objects.filter(status='published')
            if obj.city:
                qs = qs.filter(city__iexact=obj.city)
            if obj.state:
                qs = qs.filter(state__iexact=obj.state)
            agg = qs.aggregate(
                cnt=Count('id'),
                fmin=Min('annual_fee_min_inr'),
                fmax=Max('annual_fee_max_inr'),
                r_avg=Avg('rating'),
            )
            obj.institution_count = agg['cnt'] or 0
            obj.fee_min = int(agg['fmin'] or 0)
            obj.fee_max = int(agg['fmax'] or 0)
            obj.avg_fee = int((obj.fee_min + obj.fee_max) / 2) if (obj.fee_min or obj.fee_max) else 0
            obj.avg_rating = round(float(agg['r_avg'] or 0.0), 2)
        else:
            qs = College.objects.filter(status='published')
            if obj.institution_type in ('engineering', 'management') or obj.page_key in ('engineering', 'management'):
                sec = obj.institution_type or obj.page_key
                qs = qs.filter(sections__contains=[sec])
            if obj.city:
                qs = qs.filter(city__iexact=obj.city)
            if obj.state:
                qs = qs.filter(state__iexact=obj.state)
            agg = qs.aggregate(cnt=Count('id'), r_avg=Avg('rating'))
            obj.institution_count = agg['cnt'] or 0
            obj.avg_rating = round(float(agg['r_avg'] or 0.0), 2)
        obj.manual_stats_override = False
        obj.save()
        return Response(ListingPageSEOSerializer(obj).data)

    @action(detail=True, methods=['post'], url_path='restore-version')
    def restore_version(self, request, pk=None):
        obj = self.get_object()
        vid = request.data.get('version_id')
        ver = LandingPageVersion.objects.filter(id=vid, landing_page=obj).first()
        if not ver:
            return Response({'error': 'Version not found.'}, status=status.HTTP_404_NOT_FOUND)
        snap = ver.snapshot or {}
        for fld in (
            'seo_title', 'seo_description', 'focus_keyword', 'canonical_url', 'meta_robots',
            'h1', 'intro_paragraph', 'overview_text', 'why_popular_text',
            'admission_process_text', 'how_to_choose_text', 'methodology_text', 'bottom_text',
            'author_name', 'author_role', 'author_bio', 'ranking_mode', 'rating_weight', 'fee_weight',
        ):
            if fld in snap:
                setattr(obj, fld, snap[fld])
        obj.save()
        return Response(ListingPageSEOSerializer(obj).data)

    @action(detail=False, methods=['get'], url_path='bulk-candidates', permission_classes=[IsSuperAdmin])
    def bulk_candidates(self, request):
        from django.utils.text import slugify
        existing_keys = set(ListingPageSEO.objects.values_list('page_key', flat=True))
        candidates = []
        # Engineering & Management by City
        for sec, label, path_prefix in [
            ('engineering', 'Engineering Colleges', '/colleges?stream=Engineering&city='),
            ('management', 'Management B-Schools', '/colleges?stream=Management&city='),
        ]:
            rows = (
                College.objects.filter(status='published', sections__contains=[sec])
                .exclude(city='')
                .values('city', 'state')
                .annotate(cnt=Count('id'), avg_r=Avg('rating'))
                .filter(cnt__gte=5)
                .order_by('-cnt')[:60]
            )
            for r in rows:
                city = (r['city'] or '').strip()
                state = (r['state'] or '').strip()
                pk = slugify(f"top-{sec}-colleges-in-{city}")[:110]
                if pk in existing_keys:
                    continue
                candidates.append({
                    'page_key': pk,
                    'institution_type': sec,
                    'city': city,
                    'state': state,
                    'count': r['cnt'],
                    'avg_rating': round(float(r['avg_r'] or 0.0), 2),
                    'url_path': f"/{pk}",
                    'live_href': f"{path_prefix}{city}",
                    'title_preview': f"Best {label} in {city}, {state} (2027-28) | AdmissionQuest",
                })
        # Boarding Schools by City
        s_rows = (
            BoardingSchool.objects.filter(status='published')
            .exclude(city='')
            .values('city', 'state')
            .annotate(cnt=Count('id'), avg_r=Avg('rating'))
            .filter(cnt__gte=5)
            .order_by('-cnt')[:40]
        )
        for r in s_rows:
            city = (r['city'] or '').strip()
            state = (r['state'] or '').strip()
            pk = slugify(f"boarding-schools-in-{city}")[:110]
            if pk in existing_keys:
                continue
            candidates.append({
                'page_key': pk,
                'institution_type': 'boarding_school',
                'city': city,
                'state': state,
                'count': r['cnt'],
                'avg_rating': round(float(r['avg_r'] or 0.0), 2),
                'url_path': f"/{pk}",
                'live_href': f"/boarding-schools?city={city}",
                'title_preview': f"Best Boarding Schools in {city}, {state} (2027-28) | AdmissionQuest",
            })
        return Response({'count': len(candidates), 'candidates': candidates})

    @action(detail=False, methods=['post'], url_path='bulk-generate', permission_classes=[IsSuperAdmin])
    def bulk_generate(self, request):
        from django.utils.text import slugify
        items = request.data.get('items') or []
        created = []
        for it in items[:100]:
            city = (it.get('city') or '').strip()
            state = (it.get('state') or '').strip()
            inst_type = (it.get('institution_type') or 'engineering').strip()
            pk = (it.get('page_key') or slugify(f"{inst_type}-in-{city}"))[:110]
            if not pk or ListingPageSEO.objects.filter(page_key=pk).exists():
                continue
            label = 'Boarding Schools' if inst_type == 'boarding_school' else ('Management B-Schools' if inst_type == 'management' else 'Engineering Colleges')
            live_href = f"/boarding-schools?city={city}" if inst_type == 'boarding_school' else f"/colleges?stream={inst_type.title()}&city={city}"
            obj = ListingPageSEO.objects.create(
                page_key=pk,
                url_path=f"/{pk}",
                live_href=live_href,
                status='published',
                city=city,
                state=state,
                institution_type=inst_type,
                institution_count=int(it.get('count') or 0),
                avg_rating=float(it.get('avg_rating') or 0.0),
                seo_title=f"Best {label} in {city}, {state} (2027-28) — Fees & Admissions | AdmissionQuest",
                seo_description=f"Compare verified {label} in {city}, {state}. Check annual fees, cutoffs, campus facilities, placements, and 2027-28 admission dates.",
                h1=f"Top {label} in {city}, {state}",
                intro_paragraph=f"Explore verified {label} in {city}, {state} ranked transparently by academic outcomes, fees, and campus facilities.",
            )
            created.append(obj.id)
        cache.delete('aq_homepage_aggregate')
        cache.delete('aq_homepage_aggregate_v1'); bump_cache_epoch()
        return Response({'created_count': len(created), 'created_ids': created})


class LandingPageVersionViewSet(viewsets.ModelViewSet):
    queryset = LandingPageVersion.objects.all()
    serializer_class = LandingPageVersionSerializer
    permission_classes = [IsSuperAdmin]


def _ensure_default_top_lists():
    existing_slugs = set(TopRankingList.objects.values_list('slug', flat=True))
    eng_top = [
        {'id': c.id, 'kind': 'college', 'name': c.name, 'slug': c.slug, 'city': c.city, 'state': c.state, 'rating': float(c.rating or 0), 'fee_display': f"₹{c.highest_package_lpa} LPA Max" if c.highest_package_lpa else (c.ownership or 'Private')}
        for c in College.objects.filter(status='published', sections__contains=['engineering']).order_by('-rating', 'name')[:20]
    ]
    mgmt_top = [
        {'id': c.id, 'kind': 'college', 'name': c.name, 'slug': c.slug, 'city': c.city, 'state': c.state, 'rating': float(c.rating or 0), 'fee_display': f"₹{c.highest_package_lpa} LPA Max" if c.highest_package_lpa else (c.ownership or 'Private')}
        for c in College.objects.filter(status='published', sections__contains=['management']).order_by('-rating', 'name')[:20]
    ]
    bs_top = [
        {'id': s.id, 'kind': 'boarding_school', 'name': s.name, 'slug': s.slug, 'city': s.city, 'state': s.state, 'rating': float(s.rating or 0), 'fee_display': f"₹{int(s.annual_fee_min_inr):,}/yr" if s.annual_fee_min_inr else 'Residential'}
        for s in BoardingSchool.objects.filter(status='published').order_by('-rating', 'name')[:20]
    ]
    mumbai_top = [
        {'id': c.id, 'kind': 'college', 'name': c.name, 'slug': c.slug, 'city': c.city, 'state': c.state, 'rating': float(c.rating or 0), 'fee_display': f"₹{c.highest_package_lpa} LPA Max" if c.highest_package_lpa else (c.ownership or 'Verified')}
        for c in College.objects.filter(status='published', city__icontains='Mumbai').order_by('-rating', 'name')[:20]
    ]
    pune_top = [
        {'id': c.id, 'kind': 'college', 'name': c.name, 'slug': c.slug, 'city': c.city, 'state': c.state, 'rating': float(c.rating or 0), 'fee_display': f"₹{c.highest_package_lpa} LPA Max" if c.highest_package_lpa else (c.ownership or 'Verified')}
        for c in College.objects.filter(status='published', city__icontains='Pune').order_by('-rating', 'name')[:20]
    ]
    delhi_eng = [
        {'id': c.id, 'kind': 'college', 'name': c.name, 'slug': c.slug, 'city': c.city, 'state': c.state, 'rating': float(c.rating or 0), 'fee_display': c.ownership or 'Verified'}
        for c in College.objects.filter(status='published', sections__contains=['engineering'], state__icontains='Delhi').order_by('-rating', 'name')[:20]
    ]
    low_fee_bs = [
        {'id': s.id, 'kind': 'boarding_school', 'name': s.name, 'slug': s.slug, 'city': s.city, 'state': s.state, 'rating': float(s.rating or 0), 'fee_display': f"₹{int(s.annual_fee_min_inr):,}/yr" if s.annual_fee_min_inr else 'Affordable Residential'}
        for s in BoardingSchool.objects.filter(status='published', annual_fee_min_inr__isnull=False).order_by('annual_fee_min_inr', '-rating')[:20]
    ]
    presets = [
        ('Top 20 Mumbai Colleges 2027-28: Engineering, Management, Fees & Placements', 'top-20-mumbai-colleges', 'engineering', 'Mumbai', 'Mumbai Metropolitan Rankings', 'Premier Engineering and Management colleges in Mumbai curated from live AdmissionQuest records.', mumbai_top),
        ('Top 20 Pune Colleges 2027-28: Fees, Cutoffs & Placements', 'top-20-pune-colleges', 'engineering', 'Pune', 'Pune Academic Hub', 'Leading Engineering and MBA/PGDM institutes in Pune ranked transparently by verified data.', pune_top),
        ('Top 20 Engineering Colleges in India 2027-28: Fees, Cutoffs & Placements', 'top-20-engineering-colleges-india', 'engineering', 'India', 'All India Engineering Rankings', 'India is home to premier engineering institutions recognized for academic rigor, NIRF rankings, research labs, and campus placements.', eng_top),
        ('Top 20 Management B-Schools in India 2027-28: MBA, PGDM & ROI', 'top-20-management-bschools-india', 'management', 'India', 'All India B-School Rankings', 'Curated B-Schools ranked transparently by CAT/XAT cutoffs, median CTC, alumni network, and total programme ROI.', mgmt_top),
        ('Top 20 Boarding Schools in India 2027-28: Fees, Boards & Campus Life', 'top-20-boarding-schools-india', 'boarding_school', 'India', 'All India Residential Rankings', 'India’s leading residential boarding schools offering CBSE, ICSE, IB, and Cambridge curricula with 24x7 pastoral care.', bs_top),
        ('Top 20 Engineering Colleges in Delhi NCR 2027-28: Cutoffs & Fees', 'top-10-engineering-delhi-ncr', 'engineering', 'New Delhi', 'Delhi NCR Academic Rankings', 'Leading B.Tech and M.Tech campuses in Delhi NCR known for strong coding culture, research, and tech placements.', delhi_eng),
        ('Low Fees Boarding Schools in India 2027-28: Affordable Residential Education', 'top-20-low-fees-boarding-schools-india', 'boarding_school', 'India', 'Affordable Residential Education', 'Verified residential institutions in India offering quality academics and hostel facilities under affordable annual fee structures.', low_fee_bs),
    ]
    for title, slug, cat, city, eyebrow, desc, items in presets:
        if slug in existing_slugs or not items:
            continue
        TopRankingList.objects.create(
            title=title,
            slug=slug,
            category=cat,
            city=city,
            eyebrow_badge=eyebrow,
            session_tag='2027-28',
            description=desc,
            items=items,
            seo_title=f"{title} | AdmissionQuest",
            seo_description=desc,
            is_active=True,
        )


class TopRankingListViewSet(viewsets.ModelViewSet):
    queryset = TopRankingList.objects.all()
    serializer_class = TopRankingListSerializer
    permission_classes = [IsSuperAdminOrReadOnly]

    def get_queryset(self):
        _ensure_default_top_lists()
        qs = super().get_queryset()
        cat = self.request.query_params.get('category')
        if cat and cat != 'all':
            qs = qs.filter(category=cat)
        return qs

    def list(self, request, *args, **kwargs):
        resp = super().list(request, *args, **kwargs)
        resp['Cache-Control'] = 'no-store, no-cache, must-revalidate, max-age=0'
        return resp

    def perform_create(self, serializer):
        from django.forms.models import model_to_dict
        from accounts.change_history_views import record_change_and_notify
        obj = serializer.save()
        cache.delete('aq_homepage_aggregate')
        cache.delete('aq_homepage_aggregate_v1'); bump_cache_epoch()
        record_change_and_notify(
            self.request.user, 'top_ranking_list', obj.pk, obj.title or obj.slug,
            'create', None, model_to_dict(obj), notify_owners=True, notify_admins=True,
            admin_link='/super-admin?tab=top-lists',
        )

    def perform_update(self, serializer):
        from django.forms.models import model_to_dict
        from accounts.change_history_views import record_change_and_notify
        before = model_to_dict(serializer.instance)
        obj = serializer.save()
        cache.delete('aq_homepage_aggregate')
        cache.delete('aq_homepage_aggregate_v1'); bump_cache_epoch()
        record_change_and_notify(
            self.request.user, 'top_ranking_list', obj.pk, obj.title or obj.slug,
            'update', before, model_to_dict(obj), notify_owners=True, notify_admins=True,
            admin_link='/super-admin?tab=top-lists',
        )

    def perform_destroy(self, instance):
        from django.forms.models import model_to_dict
        from accounts.change_history_views import record_change_and_notify
        before = model_to_dict(instance)
        pk, label = instance.pk, instance.title or instance.slug
        instance.delete()
        cache.delete('aq_homepage_aggregate')
        cache.delete('aq_homepage_aggregate_v1'); bump_cache_epoch()
        record_change_and_notify(
            self.request.user, 'top_ranking_list', pk, label,
            'delete', before, None, notify_owners=True, notify_admins=True,
            admin_link='/super-admin?tab=top-lists',
        )


class RankingSystemConfigView(views.APIView):
    """GET (public, no-store) / PUT|POST|PATCH (Super Admin) PostgreSQL Ranking System configuration."""
    permission_classes = [IsSuperAdminOrReadOnly]

    def get(self, request):
        sec = HomepageSection.objects.filter(section_key='ranking_system_config').first()
        data = sec.content if sec and isinstance(sec.content, dict) else {}
        resp = Response(data)
        resp['Cache-Control'] = 'no-store, no-cache, must-revalidate, max-age=0'
        return resp

    def put(self, request):
        from accounts.change_history_views import record_change_and_notify
        body = request.data if isinstance(request.data, dict) else {}
        sec, _ = HomepageSection.objects.get_or_create(
            section_key='ranking_system_config',
            defaults={'title': 'Top 20 Ranking System Config', 'content': {}},
        )
        before = dict(sec.content) if isinstance(sec.content, dict) else {}
        merged = dict(before)
        for key in ('pages', 'blocks', 'authors', 'formula', 'session', 'featured_banners'):
            if key in body:
                merged[key] = body[key]
        sec.content = merged
        sec.save()
        cache.delete('aq_homepage_aggregate')
        cache.delete('aq_homepage_aggregate_v1'); bump_cache_epoch()
        record_change_and_notify(
            request.user,
            'ranking_system',
            'ranking_system_config',
            'Top 20 Ranking System Configuration',
            'update',
            before,
            merged,
            notify_owners=True,
            notify_admins=True,
            admin_link='/super-admin?tab=top-lists',
        )
        resp = Response({**merged, 'saved': True})
        resp['Cache-Control'] = 'no-store, no-cache, must-revalidate, max-age=0'
        return resp


class ListingGuideConfigView(views.APIView):
    """GET (public, no-store) / PUT|POST (Super Admin) Listing Guide layout, spacing, pointer, alignment & CRUD sections."""
    permission_classes = [IsSuperAdminOrReadOnly]

    def get(self, request):
        sec = HomepageSection.objects.filter(section_key='listing_guide_config').first()
        data = sec.content if sec and isinstance(sec.content, dict) else {}
        resp = Response(data)
        resp['Cache-Control'] = 'no-store, no-cache, must-revalidate, max-age=0'
        return resp

    def put(self, request):
        from accounts.change_history_views import record_change_and_notify
        body = request.data if isinstance(request.data, dict) else {}
        sec, _ = HomepageSection.objects.get_or_create(
            section_key='listing_guide_config',
            defaults={'title': 'Listing Guide Layout & Content Config', 'content': {}},
        )
        before = dict(sec.content) if isinstance(sec.content, dict) else {}
        merged = dict(before)
        for key in (
            'alignment',
            'spacing',
            'pointer_style',
            'card_theme',
            'default_expanded',
            'faq_mode',
            'shared_faqs',
            'global_shared_faqs',
            'include_shared_faqs',
            'contact_phone',
            'key_highlights_title',
            'top_institutions_title',
            'faq_section_title',
            'categories',
        ):
            if key in body:
                merged[key] = body[key]
        sec.content = merged
        sec.save()
        cache.delete('aq_homepage_aggregate')
        cache.delete('aq_homepage_aggregate_v1'); bump_cache_epoch()
        record_change_and_notify(
            request.user,
            'listing_guide_config',
            'listing_guide_config',
            'Listing Guide Layout, Alignment, Spacing & CRUD Sections Updated',
            'update',
            before,
            merged,
            notify_owners=False,
            notify_admins=True,
            admin_link='/super-admin?tab=seo',
        )
        resp = Response({**merged, 'saved': True})
        resp['Cache-Control'] = 'no-store, no-cache, must-revalidate, max-age=0'
        return resp

    def post(self, request):
        return self.put(request)

    def patch(self, request):
        return self.put(request)


class EditorialContentViewSet(viewsets.ModelViewSet):
    queryset = EditorialContent.objects.all()
    serializer_class = EditorialContentSerializer
    permission_classes = [IsSuperAdminOrReadOnly]

    def get_queryset(self):
        qs = super().get_queryset()
        kind = self.request.query_params.get('kind')
        slug = self.request.query_params.get('slug')
        if kind:
            qs = qs.filter(kind=kind)
        if slug:
            qs = qs.filter(slug=slug)
        return qs

    def perform_create(self, serializer):
        from django.forms.models import model_to_dict
        from accounts.change_history_views import record_change_and_notify
        obj = serializer.save()
        record_change_and_notify(self.request.user, 'editorial', obj.pk, obj.title or obj.slug, 'create', None, model_to_dict(obj), notify_owners=True)

    def perform_update(self, serializer):
        from django.forms.models import model_to_dict
        from accounts.change_history_views import record_change_and_notify
        before = model_to_dict(serializer.instance)
        obj = serializer.save()
        record_change_and_notify(self.request.user, 'editorial', obj.pk, obj.title or obj.slug, 'update', before, model_to_dict(obj), notify_owners=True)

    def perform_destroy(self, instance):
        from django.forms.models import model_to_dict
        from accounts.change_history_views import record_change_and_notify
        before = model_to_dict(instance)
        pk = instance.pk
        lbl = instance.title or instance.slug
        instance.delete()
        record_change_and_notify(self.request.user, 'editorial', pk, lbl, 'delete', before, None, notify_owners=True)


class SitemapURLsView(views.APIView):
    permission_classes = [AllowAny]

    def get(self, request):
        from django.utils import timezone
        now = timezone.now()
        colleges = list(
            College.objects.filter(status='published')
            .exclude(slug__isnull=True)
            .exclude(slug='')
            .values('slug', 'sections', 'updated_at')
        )
        schools = list(
            BoardingSchool.objects.filter(status='published')
            .exclude(slug__isnull=True)
            .exclude(slug='')
            .values('slug', 'updated_at')
        )
        blogs = list(
            NewsBlog.objects.filter(is_active=True)
            .filter(Q(scheduled_publish_at__isnull=True) | Q(scheduled_publish_at__lte=now))
            .exclude(slug='')
            .values('slug', 'updated_at')
        )
        seo_pages = list(
            ListingPageSEO.objects.filter(status='published', no_index=False)
            .exclude(meta_robots__icontains='noindex')
            .exclude(url_path='')
            .exclude(page_key__startswith='shared_')
            .exclude(page_key__in=['home', 'colleges', 'engineering', 'management', 'boarding_school'])
            .values('url_path', 'page_key', 'updated_at')
        )
        top_lists = list(
            TopRankingList.objects.filter(is_active=True)
            .exclude(slug='')
            .values('slug', 'updated_at')
        )
        return Response({
            'colleges': colleges,
            'boarding_schools': schools,
            'blogs': blogs,
            'seo_pages': seo_pages,
            'top_lists': top_lists,
        })


class ResolveVendorRedirectView(views.APIView):
    permission_classes = [AllowAny]

    def get(self, request):
        import re
        raw_slug = str(request.query_params.get('slug') or '').strip()
        if not raw_slug:
            return Response({'new_path': '/'})

        clean_slug = re.sub(r'[^a-z0-9]+', '-', raw_slug.lower()).strip('-')
        candidates = []
        parts = [p for p in clean_slug.split('-') if p]
        for trim in (0, 1, 2, 3):
            if len(parts) - trim >= 2:
                cand = '-'.join(parts[: len(parts) - trim])
                candidates.append(cand)
                # Also try collapsing single-letter initials (e.g. a-v-parekh -> av-parekh)
                collapsed = re.sub(r'(?<=\b[a-z])-(?=[a-z]\b)', '', cand)
                if collapsed != cand:
                    candidates.append(collapsed)

        for cand in candidates:
            bs = BoardingSchool.objects.filter(status='published', slug=cand).values('slug').first()
            if bs:
                return Response({'new_path': f"/boarding-school/{bs['slug']}"})
            col = College.objects.filter(status='published', slug=cand).values('slug', 'sections').first()
            if col:
                from colleges.slug_utils import get_college_route_prefix
                pfx = get_college_route_prefix(col.get('sections'))
                return Response({'new_path': f"/{pfx}/{col['slug']}"})

        # Clean directory fallback (zero ?search= query strings)
        is_school = bool(re.search(r'(school|gurukul|gurukulam|academy|vidyalaya|public|convent|international|high)', clean_slug))
        if is_school:
            return Response({'new_path': '/boarding-schools'})
        is_mgmt = bool(re.search(r'(management|mba|pgdm|business|commerce)', clean_slug))
        return Response({'new_path': '/management-colleges' if is_mgmt else '/engineering-colleges'})


_VENDOR_SEO_CACHE = None


def _load_vendor_seo_index():
    global _VENDOR_SEO_CACHE
    if _VENDOR_SEO_CACHE is not None:
        return _VENDOR_SEO_CACHE
    import json
    from pathlib import Path
    data_path = Path(__file__).resolve().parent / 'data' / 'vendor_seo_2882.json'
    by_search = {}
    by_slug = {}
    if data_path.exists():
        items = json.loads(data_path.read_text(encoding='utf-8-sig'))
        for it in items:
            sk = str(it.get('search_key') or '').strip().lower()
            if sk and sk not in by_search:
                by_search[sk] = it
            for k in (it.get('target_slug'), it.get('clean_slug'), it.get('raw_slug')):
                ks = str(k or '').strip().lower()
                if ks and ks not in by_slug:
                    by_slug[ks] = it
    _VENDOR_SEO_CACHE = (by_search, by_slug)
    return _VENDOR_SEO_CACHE


class ResolveVendorSeoView(views.APIView):
    permission_classes = [AllowAny]

    def get(self, request):
        q = str(request.query_params.get('search') or '').strip().lower()
        slug = str(request.query_params.get('slug') or '').strip().lower()
        by_search, by_slug = _load_vendor_seo_index()
        hit = None
        if slug and slug in by_slug:
            hit = by_slug[slug]
        elif q and q in by_search:
            hit = by_search[q]
        if not hit:
            return Response({'found': False, 'page': None})
        title_clean = str(hit.get('seo_title') or '')
        h1 = title_clean.split(':')[0].split('|')[0].strip() or title_clean
        return Response({
            'found': True,
            'page': {
                'h1': h1,
                'seo_title': hit.get('seo_title') or '',
                'seo_description': hit.get('seo_description') or '',
                'focus_keyword': hit.get('focus_keyword') or '',
                'canonical_url': hit.get('canonical_url') or '',
                'search_key': hit.get('search_key') or '',
            },
        })


class HomepageAggregateView(views.APIView):
    permission_classes = [AllowAny]

    def get(self, request):
        from django.core.cache import cache
        cache_key = f'aq_homepage_aggregate_v1:{get_cache_epoch()}'
        if not request.query_params.get('fresh'):
            cached_payload = cache.get(cache_key)
            if cached_payload is not None:
                return Response(cached_payload)

        content_obj = _ensure_default_homepage_content()

        def _top_per_section(model_cls, limit=6, order_fields=('order', 'id')):
            items = []
            for sec in ('management', 'engineering', 'boarding_school'):
                qs = (
                    model_cls.objects.filter(is_active=True, section=sec)
                    .select_related('college', 'boarding_school')
                    .prefetch_related('college__courses', 'college__fees')
                    .order_by(*order_fields)[:limit]
                )
                items.extend(list(qs))
            return items

        featured_qs = _top_per_section(FeaturedInstitution, 20, ('order', '-id'))
        recommended_qs = _top_per_section(RecommendedInstitution, 6, ('order', '-id'))
        rankings_qs = _top_per_section(TransparentRanking, 6, ('order', 'id'))
        from django.utils import timezone
        from django.db.models import F, Q
        now = timezone.now()
        exams_qs = EntranceExamItem.objects.filter(is_active=True)
        blogs_qs = NewsBlog.objects.filter(is_active=True).filter(
            Q(scheduled_publish_at__isnull=True) | Q(scheduled_publish_at__lte=now)
        )
        qna_qs = HomepageQnA.objects.filter(is_published=True)
        faqs_qs = HomepageFAQ.objects.filter(is_active=True)
        testimonials_qs = Testimonial.objects.filter(is_active=True)

        # Live stats from PostgreSQL (published records only so totals match directories)
        pub_colleges = College.objects.filter(status='published')
        pub_bs = BoardingSchool.objects.filter(status='published')
        cities_count = pub_colleges.values('city').distinct().count() + pub_bs.values('city').distinct().count()
        states_count = pub_colleges.values('state').distinct().count()

        mgmt_count = pub_colleges.filter(sections__contains=['management']).count()
        eng_count = pub_colleges.filter(sections__contains=['engineering']).count()
        bs_count = pub_bs.count()
        total_colleges = pub_colleges.count()

        # Places breakdown (overall + per-category, published only, non-empty with count > 0)
        cities_agg = (
            pub_colleges.exclude(city='').exclude(city__isnull=True)
            .values('city', 'state')
            .annotate(total=Count('id'))
            .filter(total__gt=0)
            .order_by('-total')[:50]
        )
        states_agg = (
            pub_colleges.exclude(state='').exclude(state__isnull=True)
            .values('state')
            .annotate(total=Count('id'))
            .filter(total__gt=0)
            .order_by('-total')[:50]
        )
        cities_by_section = {
            'management': list(
                pub_colleges.filter(sections__contains=['management'])
                .exclude(city='').exclude(city__isnull=True)
                .values('city', 'state').annotate(total=Count('id')).filter(total__gt=0).order_by('-total')[:50]
            ),
            'engineering': list(
                pub_colleges.filter(sections__contains=['engineering'])
                .exclude(city='').exclude(city__isnull=True)
                .values('city', 'state').annotate(total=Count('id')).filter(total__gt=0).order_by('-total')[:50]
            ),
            'boarding_school': list(
                pub_bs.exclude(city='').exclude(city__isnull=True)
                .values('city', 'state').annotate(total=Count('id')).filter(total__gt=0).order_by('-total')[:50]
            ),
        }
        states_by_section = {
            'management': list(
                College.objects.filter(sections__contains=['management'])
                .exclude(state='').exclude(state__isnull=True)
                .values('state').annotate(total=Count('id')).filter(total__gt=0).order_by('-total')[:50]
            ),
            'engineering': list(
                College.objects.filter(sections__contains=['engineering'])
                .exclude(state='').exclude(state__isnull=True)
                .values('state').annotate(total=Count('id')).filter(total__gt=0).order_by('-total')[:50]
            ),
            'boarding_school': list(
                BoardingSchool.objects.exclude(state='').exclude(state__isnull=True)
                .values('state').annotate(total=Count('id')).filter(total__gt=0).order_by('-total')[:50]
            ),
        }

        # Popular courses
        courses_agg = (
            CollegeCourse.objects.exclude(degree='').exclude(degree__isnull=True)
            .values('degree', 'stream')
            .annotate(total=Count('college_id', distinct=True))
            .filter(total__gt=0)
            .order_by('-total')[:20]
        )

        # Packages
        top_packages = list(
            College.objects.exclude(highest_package_lpa__isnull=True)
            .order_by('-highest_package_lpa')[:9]
            .values('id', 'name', 'slug', 'city', 'state', 'sections', 'highest_package_lpa', 'average_package_lpa', 'view_count', 'rating', 'cover_image_url', 'ownership')
        )

        # Scholarships (Super Admin pinned/ordered first, then featured/ranked institutions)
        scholarships_list = list(
            CollegeScholarship.objects.select_related('college')
            .order_by(
                '-is_featured_homepage',
                'display_order',
                F('college__manual_rank').asc(nulls_last=True),
                '-college__is_featured',
                '-college__rating',
            )[:9]
            .values(
                'id', 'name', 'amount_raw', 'eligibility',
                'is_featured_homepage', 'display_order',
                'college__id', 'college__name', 'college__slug', 'college__city', 'college__sections',
            )
        )

        exams_data = EntranceExamItemSerializer(exams_qs, many=True).data
        if not exams_data:
            # Fallback to SQL-aggregated top entrance exams from college profiles
            agg_exams = list(
                CollegeEntranceExam.objects.exclude(exam__isnull=True)
                .exclude(exam='')
                .values('exam')
                .annotate(total=Count('college_id', distinct=True))
                .order_by('-total')[:8]
            )
            top_names = [row['exam'].strip() for row in agg_exams if (row.get('exam') or '').strip()]
            top_names = [row['exam'].strip() for row in agg_exams if (row.get('exam') or '').strip()]
            stream_counts: dict[str, dict[str, int]] = {}
            events_map = {}
            if top_names:
                for row in (
                    CollegeEntranceExam.objects.filter(exam__in=top_names)
                    .values('exam', 'event', 'date_text', 'college__sections')[:500]
                ):
                    en = (row.get('exam') or '').strip()
                    if not en:
                        continue
                    counts = stream_counts.setdefault(en, {})
                    for sec in (row.get('college__sections') or []):
                        counts[sec] = counts.get(sec, 0) + 1
                    if en not in events_map and (row.get('event') or row.get('date_text')):
                        events_map[en] = f"{row.get('event') or ''} {row.get('date_text') or ''}".strip()

            _MGMT_EXAMS = {'cat', 'mat', 'cmat', 'xat', 'snap', 'nmat', 'gmat', 'atma', 'iift', 'micat', 'tissnet', 'mah mba cet', 'mah-cet mba'}
            _ENG_EXAMS = {'jee main', 'jee advanced', 'gate', 'mht-cet', 'mht cet', 'bitsat', 'viteee', 'comedk', 'kcet', 'wbjee', 'srmjeee', 'keam'}

            def _resolve_exam_stream(exam_name: str) -> str:
                low = exam_name.strip().lower()
                if low in _MGMT_EXAMS:
                    return 'Management'
                if low in _ENG_EXAMS:
                    return 'Engineering'
                counts = stream_counts.get(exam_name, {})
                return 'Management' if counts.get('management', 0) > counts.get('engineering', 0) else 'Engineering'

            exams_data = [
                {
                    'id': idx + 1,
                    'title': (row['exam'] or '').strip(),
                    'stream': _resolve_exam_stream((row['exam'] or '').strip()),
                    'description': (
                        f"Accepted by {int(row['total']):,} verified colleges on AdmissionQuest."
                        + (f" Latest update: {events_map[(row['exam'] or '').strip()]}" if (row['exam'] or '').strip() in events_map else '')
                    ),
                    'footer_note': f"{int(row['total']):,} Colleges",
                    'is_highlight': False,
                }
                for idx, row in enumerate(agg_exams)
                if (row.get('exam') or '').strip()
            ]

        def _is_true_section_college(col_obj, sec_name: str) -> bool:
            if not col_obj:
                return True
            secs = [str(s).lower() for s in (col_obj.sections or [])]
            if sec_name not in secs:
                return False
            if sec_name == 'management':
                name_low = (col_obj.name or '').lower()
                if 'engineering' in secs and ('college of engineering' in name_low or 'institute of technology' in name_low):
                    return any(
                        any(tok in str(getattr(c, 'degree', '') or '').lower() for tok in ('mba', 'pgdm', 'bba', 'bbm', 'mms', 'pgp'))
                        for c in col_obj.courses.all()
                    )
            return True

        featured_qs = [x for x in featured_qs if _is_true_section_college(x.college, x.section)]
        recommended_qs = [x for x in recommended_qs if _is_true_section_college(x.college, x.section)]
        rankings_qs = [x for x in rankings_qs if _is_true_section_college(x.college, x.section)]
        featured_data = list(FeaturedInstitutionSerializer(featured_qs, many=True).data)
        rankings_data = list(TransparentRankingSerializer(rankings_qs, many=True).data)

        # Ensure every Homepage section (management, engineering, boarding_school) also shows
        # manually featured/ranked institutions AND top-rated + most-viewed institutions automatically
        try:
            from colleges.serializers import CollegeListSerializer, BoardingSchoolListSerializer
            ser_ctx = {'request': request}
            for sec in ('management', 'engineering', 'boarding_school'):
                sec_feat = [x for x in featured_data if x.get('section') == sec]
                if len(sec_feat) < 20:
                    existing_ids = {
                        eid
                        for eid in (
                            (x.get('boarding_school_data') or x.get('college_data') or {}).get('id')
                            for x in sec_feat
                        )
                        if eid is not None
                    }
                    need = 20 - len(sec_feat)
                    if sec == 'boarding_school':
                        qs_bs = BoardingSchool.objects.prefetch_related('images').filter(status='published', is_featured=True)
                        if existing_ids:
                            qs_bs = qs_bs.exclude(id__in=existing_ids)
                        extra_bs = qs_bs.order_by(F('manual_rank').asc(nulls_last=True), '-rating', '-view_count')[:need]
                        for idx, b in enumerate(extra_bs):
                            featured_data.append({
                                'id': -(b.id),
                                'section': sec,
                                'badge': 'Featured',
                                'order': 100 + idx,
                                'is_active': True,
                                'boarding_school_data': BoardingSchoolListSerializer(b, context=ser_ctx).data,
                            })
                    else:
                        qs_c = College.objects.prefetch_related('images', 'courses', 'fees', 'rankings').filter(status='published', is_featured=True, sections__contains=[sec])
                        if sec == 'management':
                            qs_mgmt_only = qs_c.filter(Q(sections=['management']) | Q(courses__degree__iregex=r'\b(mba|pgdm|bba|bbm|bms|mms|pgp|executive)\b')).distinct()
                            if qs_mgmt_only.exists():
                                qs_c = qs_mgmt_only
                        if existing_ids:
                            qs_c = qs_c.exclude(id__in=existing_ids)
                        extra_c = qs_c.order_by(F('manual_rank').asc(nulls_last=True), '-rating', '-view_count')[:need]
                        for idx, c in enumerate(extra_c):
                            featured_data.append({
                                'id': -(c.id),
                                'section': sec,
                                'badge': 'Featured',
                                'order': 100 + idx,
                                'is_active': True,
                                'college_data': CollegeListSerializer(c, context=ser_ctx).data,
                            })

                sec_rank = [x for x in rankings_data if x.get('section') == sec]
                if len(sec_rank) < 6:
                    existing_r_ids = {
                        eid
                        for eid in (
                            (x.get('boarding_school_data') or x.get('college_data') or {}).get('id')
                            for x in sec_rank
                        )
                        if eid is not None
                    }
                    need_r = 6 - len(sec_rank)
                    start_num = len(sec_rank) + 1
                    if sec == 'boarding_school':
                        qs_rbs = BoardingSchool.objects.prefetch_related('images').filter(status='published')
                        if existing_r_ids:
                            qs_rbs = qs_rbs.exclude(id__in=existing_r_ids)
                        top_bs = qs_rbs.order_by(
                            F('manual_rank').asc(nulls_last=True), '-rating', '-view_count', '-is_featured'
                        )[:need_r]
                        for idx, b in enumerate(top_bs):
                            rank_num = b.manual_rank or (start_num + idx)
                            rankings_data.append({
                                'id': -(100000 + b.id),
                                'section': sec,
                                'rank_display': f'#{rank_num}',
                                'badge': 'Top Rated & Viewed',
                                'order': rank_num,
                                'is_active': True,
                                'boarding_school_data': BoardingSchoolListSerializer(b, context=ser_ctx).data,
                            })
                    else:
                        qs_rc = College.objects.prefetch_related('images', 'courses', 'fees', 'rankings').filter(status='published', sections__contains=[sec])
                        if sec == 'management':
                            qs_rc_mgmt = qs_rc.filter(Q(sections=['management']) | Q(courses__degree__iregex=r'\b(mba|pgdm|bba|bbm|bms|mms|pgp|executive)\b')).distinct()
                            if qs_rc_mgmt.exists():
                                qs_rc = qs_rc_mgmt
                        if existing_r_ids:
                            qs_rc = qs_rc.exclude(id__in=existing_r_ids)
                        top_c = qs_rc.order_by(
                            F('manual_rank').asc(nulls_last=True), '-rating', '-view_count', '-is_featured'
                        )[:need_r]
                        for idx, c in enumerate(top_c):
                            rank_num = c.manual_rank or (start_num + idx)
                            rankings_data.append({
                                'id': -(100000 + c.id),
                                'section': sec,
                                'rank_display': f'#{rank_num}',
                                'badge': 'Top Rated & Viewed',
                                'order': rank_num,
                                'is_active': True,
                                'college_data': CollegeListSerializer(c, context=ser_ctx).data,
                            })
        except Exception as exc:
            print(f'[HOMEPAGE_AUTOFILL_WARN] {exc}')

        payload = {
            'content': HomepageContentSerializer(content_obj).data,
            'featured': featured_data,
            'recommended': RecommendedInstitutionSerializer(recommended_qs, many=True).data,
            'rankings': rankings_data,
            'exams': exams_data,
            'blogs': [
                {k: v for k, v in b.items() if k != 'content'}
                for b in NewsBlogSerializer(blogs_qs, many=True).data
            ],
            'qna': HomepageQnASerializer(qna_qs, many=True).data,
            'faqs': HomepageFAQSerializer(faqs_qs, many=True).data,
            'testimonials': TestimonialSerializer(testimonials_qs, many=True).data,
            'stats': {
                'total_listed': total_colleges + bs_count,
                'colleges_count': total_colleges,
                'management_count': mgmt_count,
                'engineering_count': eng_count,
                'boarding_school_count': bs_count,
                'cities_count': cities_count,
                'states_count': states_count,
                'categories_count': 3,
            },
            'places': {
                'cities': list(cities_agg),
                'states': list(states_agg),
                'cities_by_section': cities_by_section,
                'states_by_section': states_by_section,
            },
            'popular_courses': list(courses_agg),
            'top_packages': top_packages,
            'scholarships': scholarships_list,
            'ranking_system': (
                HomepageSection.objects.filter(section_key='ranking_system_config')
                .values_list('content', flat=True).first()
                or {}
            ),
        }
        cache.set(cache_key, payload, timeout=300)
        resp = Response(payload)
        if request.query_params.get('fresh'):
            resp['Cache-Control'] = 'no-store, no-cache, must-revalidate, max-age=0'
        else:
            resp['Cache-Control'] = 'public, max-age=30, stale-while-revalidate=60'
        return resp


class SlugRedirectViewSet(viewsets.ModelViewSet):
    queryset = SlugRedirect.objects.all()
    serializer_class = SlugRedirectSerializer
    permission_classes = [IsSuperAdminOrReadOnly]

    def perform_create(self, serializer):
        from django.forms.models import model_to_dict
        from accounts.change_history_views import record_change_and_notify
        obj = serializer.save()
        cache.delete('aq_redirect_map_v1'); bump_cache_epoch()
        record_change_and_notify(self.request.user, 'redirect', obj.pk, f'{obj.old_path} -> {obj.new_path}', 'create', None, model_to_dict(obj), notify_owners=True)

    def perform_update(self, serializer):
        from django.forms.models import model_to_dict
        from accounts.change_history_views import record_change_and_notify
        before = model_to_dict(serializer.instance)
        obj = serializer.save()
        cache.delete('aq_redirect_map_v1'); bump_cache_epoch()
        record_change_and_notify(self.request.user, 'redirect', obj.pk, f'{obj.old_path} -> {obj.new_path}', 'update', before, model_to_dict(obj), notify_owners=True)

    def perform_destroy(self, instance):
        from django.forms.models import model_to_dict
        from accounts.change_history_views import record_change_and_notify
        before = model_to_dict(instance)
        pk = instance.pk
        lbl = f'{instance.old_path} -> {instance.new_path}'
        instance.delete()
        cache.delete('aq_redirect_map_v1'); bump_cache_epoch()
        record_change_and_notify(self.request.user, 'redirect', pk, lbl, 'delete', before, None, notify_owners=True)


class SeoTemplateViewSet(viewsets.ModelViewSet):
    queryset = SeoTemplate.objects.all()
    serializer_class = SeoTemplateSerializer
    permission_classes = [IsSuperAdminOrReadOnly]


class SeoVersionViewSet(viewsets.ModelViewSet):
    queryset = SeoVersion.objects.all()
    serializer_class = SeoVersionSerializer
    permission_classes = [IsSuperAdminOrReadOnly]

    def get_queryset(self):
        qs = super().get_queryset()
        et = self.request.query_params.get('entity_type')
        eid = self.request.query_params.get('entity_id')
        if et:
            qs = qs.filter(entity_type=et)
        if eid:
            qs = qs.filter(entity_id=str(eid))
        return qs

    @action(detail=True, methods=['post'], url_path='revert', permission_classes=[IsSuperAdmin])
    def revert(self, request, pk=None):
        ver = self.get_object()
        if ver.entity_type == 'college':
            College.objects.filter(id=ver.entity_id).update(
                seo_title=ver.seo_title,
                seo_description=ver.seo_description,
            )
        elif ver.entity_type == 'boarding_school':
            BoardingSchool.objects.filter(id=ver.entity_id).update(
                seo_title=ver.seo_title,
                seo_description=ver.seo_description,
            )
        elif ver.entity_type == 'listing':
            ListingPageSEO.objects.filter(id=ver.entity_id).update(
                seo_title=ver.seo_title,
                seo_description=ver.seo_description,
            )
        cache.clear()
        return Response({
            'status': 'reverted',
            'entity_type': ver.entity_type,
            'entity_id': ver.entity_id,
            'seo_title': ver.seo_title,
            'seo_description': ver.seo_description,
        })


class WebVitalsLogViewSet(viewsets.ModelViewSet):
    queryset = WebVitalsLog.objects.all()[:500]
    serializer_class = WebVitalsLogSerializer

    def get_permissions(self):
        if self.action == 'create':
            return [AllowAny()]
        return [IsSuperAdmin()]

    def list(self, request, *args, **kwargs):
        recent = WebVitalsLog.objects.all()[:100]
        agg = WebVitalsLog.objects.aggregate(
            avg_lcp=Avg('lcp_ms'),
            avg_inp=Avg('inp_ms'),
            avg_cls=Avg('cls_score'),
        )
        return Response({
            'summary': {
                'avg_lcp_ms': round(agg['avg_lcp'] or 0, 1),
                'avg_inp_ms': round(agg['avg_inp'] or 0, 1),
                'avg_cls': round(agg['avg_cls'] or 0, 4),
                'total_samples': WebVitalsLog.objects.count(),
            },
            'results': WebVitalsLogSerializer(recent, many=True).data,
        })


def _normalize_redirect_path(raw: str) -> str:
    from urllib.parse import urlparse
    s = (raw or '').strip()
    if not s:
        return ''
    if s.startswith(('http://', 'https://')):
        p = urlparse(s)
        s = p.path + (f'?{p.query}' if p.query else '')
    if not s.startswith('/'):
        s = '/' + s
    if len(s) > 1 and '?' not in s and s.endswith('/'):
        s = s.rstrip('/')
    return s[:500]


class ResolveRedirectAPIView(views.APIView):
    permission_classes = [AllowAny]

    def get(self, request):
        raw_path = (request.query_params.get('path') or '').strip()
        if not raw_path:
            return Response({'found': False})
        norm = _normalize_redirect_path(raw_path)
        candidates = [raw_path, norm]
        if '?' in norm:
            candidates.append(norm.split('?', 1)[0])
        obj = None
        for cand in candidates:
            obj = SlugRedirect.objects.filter(old_path=cand, is_active=True).first()
            if obj:
                break
        if not obj:
            return Response({'found': False})
        return Response({
            'found': True,
            'old_path': obj.old_path,
            'new_path': obj.new_path,
            'status_code': obj.status_code,
        })


class RedirectMapAPIView(views.APIView):
    permission_classes = [AllowAny]

    def get(self, request):
        cache_key = f'aq_redirect_map_v1:{get_cache_epoch()}'
        cached = cache.get(cache_key)
        if cached is not None:
            return Response(cached)
        rows = SlugRedirect.objects.filter(is_active=True).values('old_path', 'new_path', 'status_code')
        mapping = {}
        for r in rows:
            op = _normalize_redirect_path(r['old_path'])
            if op:
                mapping[op] = {'new_path': r['new_path'], 'status_code': r['status_code'] or 301}
        payload = {'redirects': mapping, 'count': len(mapping)}
        cache.set(cache_key, payload, timeout=60)
        return Response(payload)


class BulkRedirectAndSeoImportAPIView(views.APIView):
    """
    Bulk import 301 redirects AND old website SEO titles/descriptions from CSV, Excel (.xlsx), JSON, or Sitemap XML.
    Expected columns/keys: old_url (or old_path), new_url (or new_path), seo_title, seo_description, focus_keyword, status_code.
    """
    permission_classes = [IsSuperAdmin]

    def post(self, request):
        import csv, io, json, openpyxl, xml.etree.ElementTree as ET
        from urllib.parse import urlparse
        from colleges.models import College, BoardingSchool

        rows = []
        uploaded = request.FILES.get('file')
        if uploaded:
            fname = uploaded.name.lower()
            if fname.endswith('.json'):
                data = json.loads(uploaded.read().decode('utf-8'))
                rows = data if isinstance(data, list) else data.get('rows', data.get('redirects', [data]))
            elif fname.endswith('.csv'):
                text = uploaded.read().decode('utf-8-sig')
                rows = list(csv.DictReader(io.StringIO(text)))
            elif fname.endswith(('.xlsx', '.xlsm', '.xls')):
                wb = openpyxl.load_workbook(uploaded, read_only=True, data_only=True)
                ws = wb.active
                raw_rows = list(ws.iter_rows(values_only=True))
                if len(raw_rows) >= 2:
                    headers = [str(h).strip() if h is not None else f'col_{i}' for i, h in enumerate(raw_rows[0])]
                    for r in raw_rows[1:]:
                        if any(c is not None and str(c).strip() != '' for c in r):
                            rows.append(dict(zip(headers, r)))
            elif fname.endswith('.xml'):
                root = ET.fromstring(uploaded.read().decode('utf-8-sig'))
                for elem in root.iter():
                    if elem.tag.endswith('url'):
                        loc = ''
                        for child in elem:
                            if child.tag.endswith('loc') and child.text:
                                loc = child.text.strip()
                        if loc:
                            rows.append({'old_url': loc, 'new_url': urlparse(loc).path or '/'})
            else:
                return Response({'error': 'Upload .csv, .xlsx, .json, or .xml sitemap file.'}, status=400)
        elif isinstance(request.data.get('rows'), list):
            rows = request.data.get('rows')
        else:
            return Response({'error': 'Provide a file or rows list.'}, status=400)

        redirects_saved = 0
        seo_updated = 0
        for raw in rows:
            if not isinstance(raw, dict):
                continue
            r = {str(k).strip().lower().replace(' ', '_'): v for k, v in raw.items() if k is not None}
            old_raw = str(r.get('old_url') or r.get('old_path') or r.get('from') or r.get('loc') or '').strip()
            new_raw = str(r.get('new_url') or r.get('new_path') or r.get('to') or r.get('target') or '').strip()
            old_path = _normalize_redirect_path(old_raw)
            new_path = _normalize_redirect_path(new_raw) if new_raw else ''
            code = int(r.get('status_code') or 301) if str(r.get('status_code') or '').isdigit() else 301

            if old_path and new_path and old_path != new_path:
                SlugRedirect.objects.update_or_create(
                    old_path=old_path,
                    defaults={'new_path': new_path, 'status_code': code, 'is_active': True},
                )
                redirects_saved += 1

            seo_title = str(r.get('seo_title') or r.get('title') or r.get('meta_title') or '').strip()
            seo_desc = str(r.get('seo_description') or r.get('description') or r.get('meta_description') or '').strip()
            focus_kw = str(r.get('focus_keyword') or r.get('keyword') or '').strip()
            target_for_seo = new_path or old_path
            if (seo_title or seo_desc or focus_kw) and target_for_seo:
                clean_seg = target_for_seo.split('?', 1)[0].strip('/').split('/')[-1]
                if clean_seg:
                    col = College.objects.filter(slug__iexact=clean_seg).first()
                    sch = BoardingSchool.objects.filter(slug__iexact=clean_seg).first() if not col else None
                    inst = col or sch
                    if inst:
                        upd_fields = []
                        if seo_title:
                            inst.seo_title = seo_title
                            upd_fields.append('seo_title')
                        if seo_desc:
                            inst.seo_description = seo_desc
                            upd_fields.append('seo_description')
                        if focus_kw:
                            inst.focus_keyword = focus_kw
                            upd_fields.append('focus_keyword')
                        if upd_fields:
                            inst.save(update_fields=upd_fields)
                            seo_updated += 1

        cache.delete('aq_redirect_map_v1'); bump_cache_epoch()
        return Response({
            'message': f'Imported {redirects_saved} 301 redirect(s) and updated SEO metadata on {seo_updated} institution(s).',
            'redirects_saved': redirects_saved,
            'seo_updated': seo_updated,
        })


class BulkRedirectDeleteAPIView(views.APIView):
    permission_classes = [IsSuperAdmin]

    def post(self, request):
        ids = request.data.get('ids') or []
        if not isinstance(ids, list) or not ids:
            return Response({'error': 'No redirect IDs provided.'}, status=400)
        deleted, _ = SlugRedirect.objects.filter(id__in=ids).delete()
        cache.delete('aq_redirect_map_v1'); bump_cache_epoch()
        return Response({'deleted': deleted})


class NginxRedirectExportAPIView(views.APIView):
    permission_classes = [IsSuperAdmin]

    def get(self, request):
        from django.http import HttpResponse
        rows = SlugRedirect.objects.filter(is_active=True).order_by('old_path')
        lines = ['# Auto-generated Layer 1 Nginx static 301 redirects (paths without query strings)']
        for r in rows:
            if '?' in r.old_path or not r.new_path:
                continue
            lines.append(f'location = {r.old_path} {{ return {r.status_code or 301} {r.new_path}; }}')
        resp = HttpResponse('\n'.join(lines) + '\n', content_type='text/plain')
        resp['Content-Disposition'] = 'attachment; filename="nginx-301-redirects.conf"'
        return resp


class SeoAuditAPIView(views.APIView):
    permission_classes = [IsSuperAdmin]

    def get(self, request):
        # 1. Duplicate SEO titles & keyword cannibalization across ListingPageSEO & NewsBlog
        title_map = {}
        kw_map = {}
        thin_pages = []
        missing_meta = []

        for page in ListingPageSEO.objects.all():
            title = (page.seo_title or '').strip().lower()
            if title:
                title_map.setdefault(title, []).append(f"listing:{page.page_key}")
            else:
                missing_meta.append(f"listing:{page.page_key}")
            kw = (page.focus_keyword or '').strip().lower()
            if kw:
                kw_map.setdefault(kw, []).append(f"listing:{page.page_key}")
            words = len((page.intro_paragraph or '').split())
            if words < 25:
                thin_pages.append({'ref': f"listing:{page.page_key}", 'word_count': words})

        for blog in NewsBlog.objects.all():
            title = (blog.seo_title or blog.title or '').strip().lower()
            if title:
                title_map.setdefault(title, []).append(f"blog:{blog.slug}")
            kw = (blog.focus_keyword or '').strip().lower()
            if kw:
                kw_map.setdefault(kw, []).append(f"blog:{blog.slug}")
            words = len((blog.content or blog.summary or '').split())
            if words < 80:
                thin_pages.append({'ref': f"blog:{blog.slug}", 'word_count': words})

        duplicate_titles = [
            {'title': t, 'pages': refs} for t, refs in title_map.items() if len(refs) > 1
        ]
        cannibalized_keywords = [
            {'keyword': k, 'pages': refs} for k, refs in kw_map.items() if len(refs) > 1
        ]

        missing_alt_colleges = College.objects.filter(logo_url='').count()
        missing_alt_schools = BoardingSchool.objects.filter(logo_url='').count()

        return Response({
            'duplicate_titles': duplicate_titles,
            'cannibalized_keywords': cannibalized_keywords,
            'thin_pages': thin_pages[:25],
            'missing_meta': missing_meta[:25],
            'stats': {
                'total_colleges': College.objects.count(),
                'total_boarding_schools': BoardingSchool.objects.count(),
                'total_blogs': NewsBlog.objects.count(),
                'total_redirects': SlugRedirect.objects.filter(is_active=True).count(),
                'colleges_without_logo': missing_alt_colleges,
                'schools_without_logo': missing_alt_schools,
            },
        })


class IndexNowPingAPIView(views.APIView):
    permission_classes = [IsSuperAdmin]

    def post(self, request):
        urls = request.data.get('urls') or []
        if isinstance(urls, str):
            urls = [u.strip() for u in urls.split('\n') if u.strip()]
        if not urls:
            return Response({'detail': 'Provide at least one URL.'}, status=status.HTTP_400_BAD_REQUEST)
        import urllib.request
        import json as _json
        host = request.data.get('host') or 'www.admissionquest.com'
        key = request.data.get('key') or 'admissionquest-indexnow-key'
        payload = _json.dumps({
            'host': host,
            'key': key,
            'urlList': urls[:100],
        }).encode('utf-8')
        try:
            req = urllib.request.Request(
                'https://api.indexnow.org/indexnow',
                data=payload,
                headers={'Content-Type': 'application/json; charset=utf-8'},
                method='POST',
            )
            with urllib.request.urlopen(req, timeout=5) as resp:
                return Response({'status': resp.status, 'submitted': len(urls[:100])})
        except Exception as exc:
            return Response({
                'status': 'queued_local',
                'submitted': len(urls[:100]),
                'note': f'IndexNow ping attempted ({exc}); works automatically on live public domain.',
            })



class MediaUploadAPIView(views.APIView):
    """Upload JPG, PNG, WebP, or GIF image files and return a public URL."""
    permission_classes = [IsAuthenticated]

    def post(self, request):
        import os, uuid
        from pathlib import Path
        from django.core.files.storage import default_storage
        from django.conf import settings

        file_obj = request.FILES.get('file') or request.FILES.get('image')
        if not file_obj:
            return Response({'error': 'No image file provided.'}, status=status.HTTP_400_BAD_REQUEST)
        ext = os.path.splitext(file_obj.name)[1].lower()
        if ext not in ('.jpg', '.jpeg', '.png', '.webp', '.gif', '.svg'):
            return Response({'error': 'Unsupported image format. Use JPG, PNG, WebP, GIF, or SVG.'}, status=status.HTTP_400_BAD_REQUEST)

        wm_q = str(request.query_params.get('watermark', '')).strip().lower()
        skip_wm = (
            str(request.data.get('skip_watermark', '')).strip().lower() in ('1', 'true', 'yes')
            or wm_q in ('0', 'false', 'no')
            or str(request.data.get('kind') or request.data.get('role') or '').strip().lower() == 'logo'
        )
        if ext in ('.jpg', '.jpeg', '.png', '.webp') and not skip_wm:
            try:
                from colleges.image_utils import (
                    open_sharp_image, apply_watermark, save_sharp_webp,
                    get_watermark_params, originals_path_for,
                )
                file_obj.seek(0)
                rel_path = f"uploads/{uuid.uuid4().hex}.webp"
                dest_file = Path(settings.MEDIA_ROOT) / rel_path
                im = open_sharp_image(file_obj, max_width=1600)
                wm = get_watermark_params()
                if wm:
                    save_sharp_webp(im, originals_path_for(rel_path), quality=85)
                    stamped = apply_watermark(
                        im,
                        text=wm['text'],
                        style=wm['style'],
                        color=wm['color'],
                        opacity=wm['opacity'],
                        size_pct=wm['size_pct'],
                    )
                    save_sharp_webp(stamped, dest_file, quality=85)
                else:
                    save_sharp_webp(im, dest_file, quality=85)
                media_url = f"{settings.MEDIA_URL}{rel_path}".replace('//', '/')
                if not media_url.startswith('/'):
                    media_url = '/' + media_url
                return Response({'url': media_url, 'path': media_url}, status=status.HTTP_201_CREATED)
            except Exception:
                try:
                    file_obj.seek(0)
                except Exception:
                    pass

        rel_path = f"uploads/{uuid.uuid4().hex}{ext}"
        saved_path = default_storage.save(rel_path, file_obj)
        media_url = f"{settings.MEDIA_URL}{saved_path}".replace('//', '/')
        if not media_url.startswith('/'):
            media_url = '/' + media_url
        return Response({'url': media_url, 'path': media_url}, status=status.HTTP_201_CREATED)


class WatermarkSettingsView(views.APIView):
    """Platform Standard Watermark configuration (Default: ADMISSIONQUEST, Diagonal, White, 60% opacity, 70% size)."""
    permission_classes = [IsSuperAdminOrReadOnly]

    def _get_obj(self):
        from .models import WatermarkSettings
        obj, _ = WatermarkSettings.objects.get_or_create(
            id=1,
            defaults={
                'enabled': True,
                'text': 'ADMISSIONQUEST',
                'style': 'diagonal',
                'color': 'white',
                'opacity': 60,
                'size': 70,
            },
        )
        return obj

    def get(self, request):
        obj = self._get_obj()
        return Response({
            'enabled': obj.enabled,
            'text': obj.text,
            'style': obj.style,
            'color': obj.color,
            'opacity': obj.opacity,
            'size': obj.size,
            'last_batch_summary': obj.last_batch_summary,
            'updated_at': obj.updated_at,
        })

    def patch(self, request):
        if not (request.user.is_authenticated and (request.user.is_superuser or request.user.is_staff)):
            return Response({'error': 'Admin access required.'}, status=status.HTTP_403_FORBIDDEN)
        obj = self._get_obj()
        from django.forms.models import model_to_dict
        from accounts.change_history_views import record_change_and_notify
        before = model_to_dict(obj)
        for f in ('enabled', 'text', 'style', 'color'):
            if f in request.data:
                setattr(obj, f, request.data[f])
        if 'opacity' in request.data:
            obj.opacity = max(10, min(100, int(request.data['opacity'])))
        if 'size' in request.data:
            obj.size = max(20, min(100, int(request.data['size'])))
        obj.save()
        record_change_and_notify(request.user, 'watermark', obj.pk, 'Watermark Settings', 'update', before, model_to_dict(obj), notify_owners=True)
        return Response({
            'enabled': obj.enabled,
            'text': obj.text,
            'style': obj.style,
            'color': obj.color,
            'opacity': obj.opacity,
            'size': obj.size,
        })


class WatermarkBatchView(views.APIView):
    """Preview 3 sample photos, apply batch watermark policy, or rollback."""
    permission_classes = [IsAuthenticated]

    def post(self, request):
        if not (request.user.is_superuser or request.user.is_staff):
            return Response({'error': 'Admin access required.'}, status=status.HTTP_403_FORBIDDEN)
        from colleges.models import College, CollegeImage
        from .models import WatermarkSettings
        from accounts.models import AuditLog

        action_name = request.data.get('action') or 'preview'
        target_mode = request.data.get('target') or 'all'
        limit = int(request.data.get('limit') or 100)
        picked_ids = request.data.get('pickedIds') or request.data.get('picked_ids') or []
        inst_category = str(request.data.get('instCategory') or request.data.get('inst_category') or '').strip().lower()
        inst_query = str(request.data.get('instQuery') or request.data.get('inst_query') or '').strip()

        if action_name == 'preview':
            samples = []
            for img in CollegeImage.objects.select_related('college').order_by('-id')[:3]:
                samples.append({
                    'id': img.id,
                    'institution': img.college.name,
                    'url': img.image.url if img.image else img.url,
                    'kind': img.kind,
                })
            return Response({'samples': samples})

        from pathlib import Path
        from django.conf import settings
        from django.db.models import Q
        from colleges.models import BoardingSchool, BoardingSchoolImage
        from colleges.image_utils import apply_watermark, open_sharp_image, originals_path_for, save_sharp_webp

        obj, _ = WatermarkSettings.objects.get_or_create(id=1)
        media_root = Path(settings.MEDIA_ROOT)
        rel_targets = []
        seen_rel = set()

        def _add_rel(raw_val):
            s = str(raw_val or '').strip()
            if not s or s.startswith('http://') or s.startswith('https://'):
                return
            if s.startswith('/media/'):
                s = s[len('/media/'):]
            s = s.lstrip('/')
            if s and s not in seen_rel:
                seen_rel.add(s)
                rel_targets.append(s)

        col_qs = College.objects.only('id', 'cover_image', 'cover_image_url')
        bs_qs = BoardingSchool.objects.only('id', 'cover_image', 'cover_image_url')
        if target_mode == 'pick' and isinstance(picked_ids, list) and picked_ids:
            col_sel_ids = []
            bs_sel_ids = []
            for pid in picked_ids:
                sp = str(pid)
                if sp.startswith('boarding:') and sp.split(':', 1)[1].isdigit():
                    bs_sel_ids.append(int(sp.split(':', 1)[1]))
                elif sp.startswith('college:') and sp.split(':', 1)[1].isdigit():
                    col_sel_ids.append(int(sp.split(':', 1)[1]))
                elif sp.isdigit():
                    col_sel_ids.append(int(sp))
                    bs_sel_ids.append(int(sp))
            col_qs = col_qs.filter(id__in=col_sel_ids) if col_sel_ids else col_qs.none()
            bs_qs = bs_qs.filter(id__in=bs_sel_ids) if bs_sel_ids else bs_qs.none()
        elif target_mode == 'filter':
            if inst_category == 'boarding':
                col_qs = col_qs.none()
            elif inst_category in ('engineering', 'management'):
                bs_qs = bs_qs.none()
                col_qs = col_qs.filter(sections__contains=[inst_category])
            if inst_query:
                q_filt = Q(name__icontains=inst_query) | Q(city__icontains=inst_query) | Q(state__icontains=inst_query)
                col_qs = col_qs.filter(q_filt)
                bs_qs = bs_qs.filter(q_filt)

        col_ids = list(col_qs.values_list('id', flat=True))
        bs_ids = list(bs_qs.values_list('id', flat=True))

        for c in col_qs:
            _add_rel(c.cover_image)
            _add_rel(c.cover_image_url)
        for b in bs_qs:
            _add_rel(b.cover_image)
            _add_rel(b.cover_image_url)
        for ci in CollegeImage.objects.filter(college_id__in=col_ids).exclude(kind='logo').only('image', 'url'):
            _add_rel(ci.image)
            _add_rel(ci.url)
        for bi in BoardingSchoolImage.objects.filter(school_id__in=bs_ids).exclude(kind='logo').only('image', 'url'):
            _add_rel(bi.image)
            _add_rel(bi.url)

        if target_mode == 'sample':
            rel_targets = rel_targets[:limit]

        processed = 0
        for rel_path in rel_targets:
            live_file = media_root / rel_path
            orig_file = originals_path_for(rel_path)
            if not live_file.exists() and not orig_file.exists():
                continue
            try:
                if not orig_file.exists() and live_file.exists():
                    im_orig = open_sharp_image(live_file, max_width=1600)
                    save_sharp_webp(im_orig, orig_file, quality=85)
                src = orig_file if orig_file.exists() else live_file
                im = open_sharp_image(src, max_width=1600)
                if action_name in ('rollback', 'remove'):
                    save_sharp_webp(im, live_file, quality=85)
                else:
                    stamped = apply_watermark(
                        im,
                        text=obj.text or 'ADMISSIONQUEST',
                        style=obj.style or 'diagonal',
                        color=obj.color or '#ffffff',
                        opacity=int(obj.opacity if obj.opacity is not None else 60),
                        size_pct=int(obj.size if obj.size is not None else 70),
                    ) if obj.enabled else im
                    save_sharp_webp(stamped, live_file, quality=85)
                processed += 1
            except Exception:
                continue

        affected_colleges = College.objects.count() + BoardingSchool.objects.count()
        summary = {
            'action': action_name,
            'target': target_mode,
            'affected_institutions': affected_colleges,
            'affected_photos': processed,
            'settings': {
                'text': obj.text,
                'style': obj.style,
                'color': obj.color,
                'opacity': obj.opacity,
                'size': obj.size,
            },
        }
        obj.last_batch_summary = summary
        obj.save(update_fields=['last_batch_summary', 'updated_at'])
        AuditLog.objects.create(
            actor=request.user,
            action=f'watermark_batch_{action_name}',
            target_type='WatermarkStudio',
            target_id='1',
            details=summary,
        )
        return Response(summary)


class PhotoModerationQueueView(views.APIView):
    """List & moderate uploaded institution gallery/cover/logo photos across all colleges & boarding schools."""
    permission_classes = [IsAuthenticated]

    def get(self, request):
        if not (request.user.is_superuser or request.user.is_staff):
            return Response({'error': 'Admin access required.'}, status=status.HTTP_403_FORBIDDEN)
        from colleges.models import College, CollegeImage, BoardingSchool, BoardingSchoolImage

        search = (request.query_params.get('search') or '').strip()
        institution_key = (request.query_params.get('institution_id') or '').strip()
        category = (request.query_params.get('category') or request.query_params.get('section') or '').strip().lower()
        state_f = (request.query_params.get('state') or '').strip()
        city_f = (request.query_params.get('city') or '').strip()
        kind_f = (request.query_params.get('kind') or '').strip().lower()
        try:
            page = max(1, int(request.query_params.get('page') or 1))
        except (TypeError, ValueError):
            page = 1
        try:
            page_size = min(200, max(12, int(request.query_params.get('page_size') or 60)))
        except (TypeError, ValueError):
            page_size = 60

        items = []
        include_colleges = category in ('', 'all', 'engineering', 'management', 'college')
        include_schools = category in ('', 'all', 'boarding', 'boarding_school')

        if include_colleges:
            c_qs = College.objects.all()
            if category in ('engineering', 'management'):
                c_qs = c_qs.filter(sections__icontains=category)
            if search:
                c_qs = c_qs.filter(name__icontains=search)
            if state_f:
                c_qs = c_qs.filter(state__iexact=state_f)
            if city_f:
                c_qs = c_qs.filter(city__iexact=city_f)
            if institution_key.startswith('college:'):
                try:
                    c_qs = c_qs.filter(id=int(institution_key.split(':', 1)[1]))
                except ValueError:
                    pass
            elif institution_key.startswith('school:'):
                c_qs = c_qs.none()

            c_ids = list(c_qs.values_list('id', flat=True))
            if kind_f in ('', 'gallery', 'cover', 'logo'):
                img_qs = CollegeImage.objects.select_related('college').filter(college_id__in=c_ids).order_by('-id')
                if kind_f:
                    img_qs = img_qs.filter(kind__iexact=kind_f)
                for img in img_qs:
                    if not img.url:
                        continue
                    items.append({
                        'id': f'cimg_{img.id}',
                        'raw_id': img.id,
                        'source': 'college_image',
                        'institution_key': f'college:{img.college_id}',
                        'institution_id': img.college_id,
                        'institution_name': img.college.name,
                        'city': img.college.city or '',
                        'state': img.college.state or '',
                        'sections': img.college.sections or ['engineering'],
                        'kind': img.kind or 'gallery',
                        'url': img.url,
                    })
            # Also include direct cover_image_url / logo_url on College
            for c in c_qs.only('id', 'name', 'city', 'state', 'sections', 'cover_image_url', 'logo_url'):
                if kind_f in ('', 'cover') and c.cover_image_url:
                    items.append({
                        'id': f'ccover_{c.id}',
                        'raw_id': c.id,
                        'source': 'college_cover',
                        'institution_key': f'college:{c.id}',
                        'institution_id': c.id,
                        'institution_name': c.name,
                        'city': c.city or '',
                        'state': c.state or '',
                        'sections': c.sections or ['engineering'],
                        'kind': 'cover',
                        'url': c.cover_image_url,
                    })
                if kind_f in ('', 'logo') and c.logo_url:
                    items.append({
                        'id': f'clogo_{c.id}',
                        'raw_id': c.id,
                        'source': 'college_logo',
                        'institution_key': f'college:{c.id}',
                        'institution_id': c.id,
                        'institution_name': c.name,
                        'city': c.city or '',
                        'state': c.state or '',
                        'sections': c.sections or ['engineering'],
                        'kind': 'logo',
                        'url': c.logo_url,
                    })

        if include_schools:
            s_qs = BoardingSchool.objects.all()
            if search:
                s_qs = s_qs.filter(name__icontains=search)
            if state_f:
                s_qs = s_qs.filter(state__iexact=state_f)
            if city_f:
                s_qs = s_qs.filter(city__iexact=city_f)
            if institution_key.startswith('school:'):
                try:
                    s_qs = s_qs.filter(id=int(institution_key.split(':', 1)[1]))
                except ValueError:
                    pass
            elif institution_key.startswith('college:'):
                s_qs = s_qs.none()

            s_ids = list(s_qs.values_list('id', flat=True))
            if kind_f in ('', 'gallery', 'cover', 'logo'):
                simg_qs = BoardingSchoolImage.objects.select_related('school').filter(school_id__in=s_ids).order_by('-id')
                if kind_f:
                    simg_qs = simg_qs.filter(kind__iexact=kind_f)
                for img in simg_qs:
                    if not img.url:
                        continue
                    items.append({
                        'id': f'simg_{img.id}',
                        'raw_id': img.id,
                        'source': 'school_image',
                        'institution_key': f'school:{img.school_id}',
                        'institution_id': img.school_id,
                        'institution_name': img.school.name,
                        'city': img.school.city or '',
                        'state': img.school.state or '',
                        'sections': ['boarding_school'],
                        'kind': img.kind or 'gallery',
                        'url': img.url,
                    })
            for s in s_qs.only('id', 'name', 'city', 'state', 'cover_image_url', 'logo_url'):
                if kind_f in ('', 'cover') and s.cover_image_url:
                    items.append({
                        'id': f'scover_{s.id}',
                        'raw_id': s.id,
                        'source': 'school_cover',
                        'institution_key': f'school:{s.id}',
                        'institution_id': s.id,
                        'institution_name': s.name,
                        'city': s.city or '',
                        'state': s.state or '',
                        'sections': ['boarding_school'],
                        'kind': 'cover',
                        'url': s.cover_image_url,
                    })
                if kind_f in ('', 'logo') and s.logo_url:
                    items.append({
                        'id': f'slogo_{s.id}',
                        'raw_id': s.id,
                        'source': 'school_logo',
                        'institution_key': f'school:{s.id}',
                        'institution_id': s.id,
                        'institution_name': s.name,
                        'city': s.city or '',
                        'state': s.state or '',
                        'sections': ['boarding_school'],
                        'kind': 'logo',
                        'url': s.logo_url,
                    })

        total_count = len(items)
        total_pages = max(1, (total_count + page_size - 1) // page_size)
        if page > total_pages:
            page = total_pages
        start = (page - 1) * page_size
        page_items = items[start:start + page_size]

        # Build distinct pickers (when requested or on page 1)
        inst_options = [
            {'key': f'college:{c.id}', 'name': c.name, 'category': 'College'}
            for c in College.objects.only('id', 'name').order_by('name')[:1500]
        ] + [
            {'key': f'school:{s.id}', 'name': s.name, 'category': 'Boarding School'}
            for s in BoardingSchool.objects.only('id', 'name').order_by('name')[:1500]
        ]
        states = sorted({
            x for x in list(College.objects.values_list('state', flat=True).distinct()) + list(BoardingSchool.objects.values_list('state', flat=True).distinct())
            if x
        })
        cities = sorted({
            x for x in list(College.objects.values_list('city', flat=True).distinct()) + list(BoardingSchool.objects.values_list('city', flat=True).distinct())
            if x
        })[:500]

        return Response({
            'count': total_count,
            'page': page,
            'page_size': page_size,
            'total_pages': total_pages,
            'results': page_items,
            'institutions': inst_options,
            'states': states,
            'cities': cities,
        })

    def post(self, request):
        if not (request.user.is_superuser or request.user.is_staff):
            return Response({'error': 'Admin access required.'}, status=status.HTTP_403_FORBIDDEN)
        from colleges.models import College, CollegeImage, BoardingSchool, BoardingSchoolImage
        img_id = str(request.data.get('id') or '')
        action_name = request.data.get('action')
        if action_name == 'reject' and img_id:
            if img_id.startswith('cimg_'):
                CollegeImage.objects.filter(id=int(img_id.split('_', 1)[1])).delete()
            elif img_id.startswith('simg_'):
                BoardingSchoolImage.objects.filter(id=int(img_id.split('_', 1)[1])).delete()
            elif img_id.startswith('ccover_'):
                College.objects.filter(id=int(img_id.split('_', 1)[1])).update(cover_image_url='')
            elif img_id.startswith('clogo_'):
                College.objects.filter(id=int(img_id.split('_', 1)[1])).update(logo_url='')
            elif img_id.startswith('scover_'):
                BoardingSchool.objects.filter(id=int(img_id.split('_', 1)[1])).update(cover_image_url='')
            elif img_id.startswith('slogo_'):
                BoardingSchool.objects.filter(id=int(img_id.split('_', 1)[1])).update(logo_url='')
            elif img_id.isdigit():
                CollegeImage.objects.filter(id=int(img_id)).delete()
            return Response({'status': 'rejected'})
        return Response({'status': 'approved'})


class DynamicListingStatsAPIView(views.APIView):
    """Returns live PostgreSQL counts, ownership/fee breakdowns & top 10 institutions for dynamic SEO listing sections."""
    permission_classes = [AllowAny]
    authentication_classes = []

    def get(self, request):
        from colleges.models import College, BoardingSchool
        category = (request.query_params.get('category') or 'engineering').strip().lower()
        city = (request.query_params.get('city') or '').strip()
        state = (request.query_params.get('state') or '').strip()

        if category == 'boarding_school':
            qs = BoardingSchool.objects.filter(status='published')
            if city:
                qs = qs.filter(city__iexact=city)
            if state:
                qs = qs.filter(state__iexact=state)
            total = qs.count()
            top_10 = [
                {
                    'name': s.name,
                    'slug': s.slug,
                    'city': s.city,
                    'state': s.state,
                    'fee': f"₹{int(s.annual_fee_min_inr):,}" if s.annual_fee_min_inr else 'On Request',
                    'established': s.established_year or '—',
                    'board': ', '.join(s.boards or []) if isinstance(s.boards, list) else (s.boards or 'CBSE'),
                    'rating': float(s.rating or 0),
                }
                for s in qs.order_by('-rating', 'name')[:10]
            ]
            return Response({
                'category': category,
                'total': total,
                'top_10': top_10,
                'ownership_counts': [],
            })

        qs = College.objects.filter(status='published')
        if category in ('engineering', 'management'):
            qs = qs.filter(sections__contains=[category])
        if city:
            qs = qs.filter(city__iexact=city)
        if state:
            qs = qs.filter(state__iexact=state)
        total = qs.count()
        priv_count = qs.filter(ownership__icontains='Private').count()
        govt_count = qs.filter(ownership__icontains='Government').count() + qs.filter(ownership__icontains='Public').count()
        top_10 = [
            {
                'name': c.name,
                'slug': c.slug,
                'city': c.city,
                'state': c.state,
                'fee': f"₹{c.highest_package_lpa} LPA" if c.highest_package_lpa else (c.ownership or '—'),
                'established': c.established_year or '—',
                'board': ', '.join(c.accreditation or []) if isinstance(c.accreditation, list) else 'AICTE',
                'rating': float(c.rating or 0.0),
            }
            for c in qs.order_by('-rating', 'name')[:10]
        ]
        return Response({
            'category': category,
            'total': total,
            'ownership_counts': [
                {'label': 'Private Institutions', 'count': priv_count},
                {'label': 'Government / Public Institutions', 'count': govt_count},
            ],
            'top_10': top_10,
        })


class AboutPageLiveStatsView(views.APIView):
    """Returns 100% real PostgreSQL counts & Super Admin-controlled About Us config."""
    permission_classes = [AllowAny]

    def get(self, request):
        from colleges.models import College, BoardingSchool, CounsellingLead
        c_qs = College.objects.filter(status='published')
        s_qs = BoardingSchool.objects.filter(status='published')
        total_colleges = c_qs.count()
        engineering_colleges = c_qs.filter(sections__contains=['engineering']).count()
        management_colleges = c_qs.filter(sections__contains=['management']).count()
        boarding_schools = s_qs.count()
        states = set(x.strip() for x in list(c_qs.values_list('state', flat=True)) + list(s_qs.values_list('state', flat=True)) if x and x.strip())
        cities = set(x.strip() for x in list(c_qs.values_list('city', flat=True)) + list(s_qs.values_list('city', flat=True)) if x and x.strip())
        verified_count = c_qs.filter(is_verified=True).count() + s_qs.filter(is_verified=True).count()
        enquiries_count = CounsellingLead.objects.count()
        return Response({
            'total_institutions': total_colleges + boarding_schools,
            'total_colleges': total_colleges,
            'engineering_colleges': engineering_colleges,
            'management_colleges': management_colleges,
            'boarding_schools': boarding_schools,
            'states_covered': len(states),
            'cities_covered': len(cities),
            'verified_count': verified_count,
            'enquiries_count': enquiries_count,
        })


class ExamsDirectoryAPIView(views.APIView):
    """Aggregates ALL entrance exams & upcoming exam dates from college profiles."""
    permission_classes = [AllowAny]

    def get(self, request):
        stream_filter = (request.GET.get('stream') or '').strip().lower()
        search_q = (request.GET.get('search') or '').strip().lower()

        buckets = {}
        for row in (
            CollegeEntranceExam.objects.select_related('college')
            .filter(college__status='published')
            .values(
                'exam', 'event', 'date_text',
                'college__id', 'college__name', 'college__slug',
                'college__city', 'college__state', 'college__sections',
            )
        ):
            ex_name = (row.get('exam') or '').strip()
            if not ex_name:
                continue
            secs = row.get('college__sections') or []
            if stream_filter and stream_filter not in [s.lower() for s in secs]:
                continue
            if search_q and search_q not in ex_name.lower():
                continue

            b = buckets.setdefault(ex_name, {
                'exam': ex_name,
                'streams': set(),
                'college_ids': set(),
                'colleges': [],
                'dates': [],
                'seen_dates': set(),
            })
            for s in secs:
                b['streams'].add(s)
            cid = row['college__id']
            if cid not in b['college_ids']:
                b['college_ids'].add(cid)
                if len(b['colleges']) < 8:
                    b['colleges'].append({
                        'id': cid,
                        'name': row['college__name'],
                        'slug': row['college__slug'],
                        'city': row['college__city'],
                        'state': row['college__state'],
                    })
            ev = (row.get('event') or '').strip()
            dt = (row.get('date_text') or '').strip()
            if ev or dt:
                dk = f'{ev}|{dt}'
                if dk not in b['seen_dates'] and len(b['dates']) < 6:
                    b['seen_dates'].add(dk)
                    b['dates'].append({'event': ev or 'Exam Schedule', 'date_text': dt})

        # Also enrich with CollegeImportantDate rows that reference an exam
        for drow in (
            CollegeImportantDate.objects.select_related('college')
            .filter(college__status='published')
            .exclude(exam__isnull=True)
            .exclude(exam='')
            .values('exam', 'event', 'date_text', 'status', 'college__sections')[:1500]
        ):
            ex_name = (drow.get('exam') or '').strip()
            if not ex_name or ex_name not in buckets:
                continue
            b = buckets[ex_name]
            ev = (drow.get('event') or '').strip()
            dt = (drow.get('date_text') or '').strip()
            dk = f'{ev}|{dt}'
            if (ev or dt) and dk not in b['seen_dates'] and len(b['dates']) < 8:
                b['seen_dates'].add(dk)
                b['dates'].append({
                    'event': ev or 'Upcoming Event',
                    'date_text': dt,
                    'status': drow.get('status') or '',
                })

        items = []
        for b in sorted(buckets.values(), key=lambda x: len(x['college_ids']), reverse=True):
            items.append({
                'exam': b['exam'],
                'streams': sorted(b['streams']),
                'colleges_count': len(b['college_ids']),
                'colleges': b['colleges'],
                'upcoming_dates': b['dates'],
            })

        return Response({'count': len(items), 'results': items})


class ScholarshipsDirectoryAPIView(views.APIView):
    """Returns ALL scholarships published across college profiles."""
    permission_classes = [AllowAny]

    def get(self, request):
        stream_filter = (request.GET.get('stream') or '').strip().lower()
        search_q = (request.GET.get('search') or '').strip().lower()

        qs = CollegeScholarship.objects.select_related('college').filter(college__status='published')
        if stream_filter:
            qs = qs.filter(college__sections__contains=[stream_filter])
        if search_q:
            qs = qs.filter(
                Q(name__icontains=search_q)
                | Q(college__name__icontains=search_q)
                | Q(college__city__icontains=search_q)
                | Q(eligibility__icontains=search_q)
            )

        rows = list(
            qs.order_by('-is_featured_homepage', 'display_order', '-college__rating')[:240]
            .values(
                'id', 'name', 'amount_raw', 'eligibility',
                'college__id', 'college__name', 'college__slug',
                'college__city', 'college__state', 'college__sections',
            )
        )
        return Response({'count': len(rows), 'results': rows})
