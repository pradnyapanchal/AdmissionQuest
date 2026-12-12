from django.db import models


class HomepageContent(models.Model):
    """
    Database-driven CMS content for the homepage so Super Admin can edit
    hero copy, path panels, about copy, and counselling CTA without touching code.
    """
    key = models.CharField(max_length=100, unique=True, default='default')
    hero_tag = models.CharField(max_length=150, default='Admissions open 2027–28')
    hero_title = models.CharField(max_length=255, default='Choose the campus that shapes your')
    hero_title_em = models.CharField(max_length=100, default='future.')
    hero_subtitle = models.TextField(
        default='Compare verified fees, admission dates and rankings across 6,000+ management and engineering colleges in 620 cities — then talk to a free counsellor.'
    )
    paths_eyebrow = models.CharField(max_length=100, default='Choose your path')
    paths_heading = models.CharField(max_length=255, default='Three routes. One clear way to compare.')

    mgmt_eyebrow = models.CharField(max_length=100, default='Management Colleges')
    mgmt_title = models.CharField(max_length=255, default='Programmes built around your career plan.')
    mgmt_desc = models.TextField(
        default='BBA, MBA and PGDM programmes — compare accreditation, specialisations, fees and the entrance exams each college accepts.'
    )
    mgmt_bullets = models.JSONField(
        default=list,
        blank=True,
        help_text='List of 3 checklist strings for Management path panel',
    )

    eng_eyebrow = models.CharField(max_length=100, default='Engineering Colleges')
    eng_title = models.CharField(max_length=255, default='From entrance exam to the right branch.')
    eng_desc = models.TextField(
        default='B.Tech, B.E. and diploma programmes with entrance-exam requirements, branch options and approvals in one place.'
    )
    eng_bullets = models.JSONField(default=list, blank=True)

    bs_eyebrow = models.CharField(max_length=100, default='Boarding Schools')
    bs_title = models.CharField(max_length=255, default='Residential campuses built for holistic growth.')
    bs_desc = models.TextField(
        default='CBSE, ICSE and IB residential schools — compare boarding types, grades offered, annual fees and campus facilities.'
    )
    bs_bullets = models.JSONField(default=list, blank=True)

    about_eyebrow = models.CharField(max_length=100, default='About')
    about_title = models.CharField(max_length=255, default='Simplifying admissions in India')
    about_desc = models.TextField(
        default='AdmissionQuest brings school and college discovery, comparison and admissions guidance together. Explore by category, state and city, compare options side by side and send enquiries from one place.'
    )
    counselling_eyebrow = models.CharField(max_length=100, default='Free counselling')
    counselling_title = models.CharField(max_length=255, default='Your next campus is one conversation away.')
    counselling_desc = models.TextField(
        default='Share a few details and a counsellor will reach out to guide your shortlist.'
    )
    footer_tagline = models.CharField(max_length=255, default='Better choices. Brighter futures.')
    city_images = models.JSONField(default=dict, blank=True)
    course_images = models.JSONField(default=dict, blank=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'homepage_content'

    def __str__(self):
        return f"HomepageContent ({self.key})"


class FeaturedInstitution(models.Model):
    college = models.ForeignKey(
        'colleges.College', on_delete=models.CASCADE, null=True, blank=True, related_name='featured_entries'
    )
    boarding_school = models.ForeignKey(
        'colleges.BoardingSchool', on_delete=models.CASCADE, null=True, blank=True, related_name='featured_entries'
    )
    section = models.CharField(max_length=64, default='management')  # management | engineering | boarding_school
    badge = models.CharField(max_length=100, default='Featured')
    highlight_text = models.CharField(max_length=255, blank=True)
    order = models.IntegerField(default=0)
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'sections_featured'
        ordering = ['order', '-created_at']


class RecommendedInstitution(models.Model):
    college = models.ForeignKey(
        'colleges.College', on_delete=models.CASCADE, null=True, blank=True, related_name='recommended_entries'
    )
    boarding_school = models.ForeignKey(
        'colleges.BoardingSchool', on_delete=models.CASCADE, null=True, blank=True, related_name='recommended_entries'
    )
    section = models.CharField(max_length=64, default='management')
    badge = models.CharField(max_length=100, default='Recommended')
    order = models.IntegerField(default=0)
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'sections_recommended'
        ordering = ['order', '-created_at']


class TransparentRanking(models.Model):
    college = models.ForeignKey(
        'colleges.College', on_delete=models.CASCADE, null=True, blank=True, related_name='ranking_entries'
    )
    boarding_school = models.ForeignKey(
        'colleges.BoardingSchool', on_delete=models.CASCADE, null=True, blank=True, related_name='ranking_entries'
    )
    section = models.CharField(max_length=64, default='management')
    rank_display = models.CharField(max_length=50, default='#1')
    metric_label = models.CharField(max_length=100, default='Overall Score')
    metric_value = models.CharField(max_length=50, default='98.5 / 100')
    badge = models.CharField(max_length=100, blank=True, default='Verified Metric')
    order = models.IntegerField(default=0)
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'sections_rankings'
        ordering = ['order', '-created_at']


class EntranceExamItem(models.Model):
    stream = models.CharField(max_length=64, default='Engineering')
    title = models.CharField(max_length=120)
    description = models.TextField()
    footer_note = models.CharField(max_length=255, default='Confirm on the official exam site')
    is_highlight = models.BooleanField(default=False)
    order = models.IntegerField(default=0)
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'sections_entrance_exams'
        ordering = ['order', 'id']


class NewsBlog(models.Model):
    title = models.CharField(max_length=255)
    slug = models.SlugField(max_length=255, unique=True)
    category = models.CharField(max_length=100, default='Engineering')
    snippet = models.TextField(blank=True)
    content = models.TextField(blank=True)
    image = models.ImageField(upload_to='blogs/', blank=True, null=True)
    image_url = models.CharField(max_length=1000, blank=True)
    author = models.CharField(max_length=100, default='AdmissionQuest Editorial Team')
    read_time = models.CharField(max_length=50, default='4 min read')
    seo_title = models.CharField(max_length=255, blank=True, default='')
    seo_description = models.TextField(blank=True, default='')
    focus_keyword = models.CharField(max_length=150, blank=True, default='')
    banner_url = models.CharField(max_length=1000, blank=True, default='')
    tags = models.JSONField(default=list, blank=True)
    internal_links = models.JSONField(default=list, blank=True)
    external_links = models.JSONField(default=list, blank=True)
    related_slugs = models.JSONField(default=list, blank=True)
    published_at = models.DateTimeField(auto_now_add=True)
    scheduled_publish_at = models.DateTimeField(null=True, blank=True, db_index=True)
    order = models.IntegerField(default=0)
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'sections_blogs'
        ordering = ['order', '-published_at']


class HomepageQnA(models.Model):
    section = models.CharField(max_length=64, default='management')
    question = models.TextField()
    answer = models.TextField()
    asked_by = models.CharField(max_length=120, default='Parent / Student')
    is_published = models.BooleanField(default=True)
    order = models.IntegerField(default=0)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'sections_qna'
        ordering = ['order', '-created_at']


class HomepageFAQ(models.Model):
    question = models.CharField(max_length=500)
    answer = models.TextField()
    order = models.IntegerField(default=0)
    is_active = models.BooleanField(default=True)

    class Meta:
        db_table = 'sections_faq'
        ordering = ['order', 'id']


class Testimonial(models.Model):
    student_name = models.CharField(max_length=255)
    college = models.ForeignKey(
        'colleges.College', on_delete=models.SET_NULL, null=True, blank=True, related_name='testimonials'
    )
    boarding_school = models.ForeignKey(
        'colleges.BoardingSchool', on_delete=models.SET_NULL, null=True, blank=True, related_name='testimonials'
    )
    course_or_role = models.CharField(max_length=255, default='B.Tech CSE Graduate')
    stream = models.CharField(max_length=100, default='Engineering')
    quote = models.TextField()
    rating = models.FloatField(default=5.0)
    avatar = models.CharField(max_length=1000, blank=True)
    order = models.IntegerField(default=0)
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'sections_testimonials'
        ordering = ['order', '-created_at']


class ListingPageSEO(models.Model):
    """
    Per-page SEO overrides, ranking formula, manual/auto stats, and
    above/below-listing editorial SEO content for homepage & every listing/landing page.
    """
    page_key = models.CharField(max_length=120, unique=True)
    url_path = models.CharField(max_length=255, blank=True, default='', db_index=True)
    live_href = models.CharField(max_length=255, blank=True, default='')
    status = models.CharField(max_length=24, default='published', db_index=True)  # published | draft
    city = models.CharField(max_length=120, blank=True, default='')
    state = models.CharField(max_length=120, blank=True, default='')
    institution_type = models.CharField(max_length=64, blank=True, default='')  # engineering | management | boarding_school
    board_or_stream = models.CharField(max_length=120, blank=True, default='')
    gender = models.CharField(max_length=32, blank=True, default='')
    fee_to = models.CharField(max_length=64, blank=True, default='')
    low_fees = models.BooleanField(default=False)
    default_sort = models.CharField(max_length=48, blank=True, default='featured')
    selected_institution_ids = models.JSONField(default=list, blank=True)
    selected_blog_ids = models.JSONField(default=list, blank=True)

    # Auto-computed + Manual Override Stats & Ranking Formula
    manual_stats_override = models.BooleanField(default=False)
    institution_count = models.IntegerField(default=0)
    fee_min = models.IntegerField(default=0)
    fee_max = models.IntegerField(default=0)
    avg_fee = models.IntegerField(default=0)
    avg_rating = models.FloatField(default=0.0)
    review_count = models.IntegerField(default=0)
    ranking_mode = models.CharField(max_length=24, default='weighted')  # weighted | rating_desc | fee_asc
    rating_weight = models.FloatField(default=0.7)
    fee_weight = models.FloatField(default=0.3)

    # Meta & Technical SEO
    seo_title = models.CharField(max_length=255, blank=True, default='')
    seo_description = models.TextField(blank=True, default='')
    focus_keyword = models.CharField(max_length=150, blank=True, default='')
    canonical_url = models.CharField(max_length=500, blank=True, default='')
    meta_robots = models.CharField(max_length=64, default='index, follow')
    no_index = models.BooleanField(default=False)
    hreflang_tags = models.JSONField(default=list, blank=True)
    breadcrumb_label = models.CharField(max_length=120, blank=True, default='')
    h1 = models.CharField(max_length=255, blank=True, default='')

    # Above-Listing & Below-Listing Editorial SEO Content
    intro_paragraph = models.TextField(blank=True, default='')
    overview_text = models.TextField(blank=True, default='')
    why_popular_text = models.TextField(blank=True, default='')
    admission_process_text = models.TextField(blank=True, default='')
    how_to_choose_text = models.TextField(blank=True, default='')
    methodology_text = models.TextField(blank=True, default='')
    bottom_text = models.TextField(blank=True, default='')

    # Author E-E-A-T & FAQs
    author_name = models.CharField(max_length=120, blank=True, default='AdmissionQuest Editorial Team')
    author_role = models.CharField(max_length=120, blank=True, default='Education Research Desk')
    author_bio = models.TextField(blank=True, default='')
    faq_ids = models.JSONField(default=list, blank=True)
    custom_faqs = models.JSONField(default=list, blank=True)

    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'sections_listing_seo'

    def __str__(self):
        return f"SEO: {self.page_key}"


class SlugRedirect(models.Model):
    old_path = models.CharField(max_length=500, unique=True)
    new_path = models.CharField(max_length=500, blank=True, default='')
    status_code = models.IntegerField(default=301)  # 301 Redirect or 410 Gone
    is_active = models.BooleanField(default=True, db_index=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'sections_slug_redirects'
        ordering = ['-created_at']


class SeoTemplate(models.Model):
    page_type = models.CharField(max_length=64, unique=True)  # college | boarding_school | blog | listing
    title_template = models.CharField(max_length=255)
    description_template = models.TextField()
    is_active = models.BooleanField(default=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'sections_seo_templates'


class SeoVersion(models.Model):
    entity_type = models.CharField(max_length=64)  # college | boarding_school | listing | blog
    entity_id = models.CharField(max_length=64)
    seo_title = models.CharField(max_length=255, blank=True, default='')
    seo_description = models.TextField(blank=True, default='')
    focus_keyword = models.CharField(max_length=150, blank=True, default='')
    saved_by = models.CharField(max_length=120, blank=True, default='Super Admin')
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'sections_seo_versions'
        ordering = ['-created_at']


class WebVitalsLog(models.Model):
    route = models.CharField(max_length=255, db_index=True)
    lcp_ms = models.FloatField(null=True, blank=True)
    inp_ms = models.FloatField(null=True, blank=True)
    cls_score = models.FloatField(null=True, blank=True)
    device = models.CharField(max_length=24, default='desktop')
    created_at = models.DateTimeField(auto_now_add=True, db_index=True)

    class Meta:
        db_table = 'sections_web_vitals'
        ordering = ['-created_at']


class LandingPageVersion(models.Model):
    landing_page = models.ForeignKey(ListingPageSEO, on_delete=models.CASCADE, related_name='versions')
    saved_by = models.CharField(max_length=120, blank=True, default='Super Admin')
    note = models.CharField(max_length=255, blank=True, default='')
    snapshot = models.JSONField(default=dict, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'sections_landing_versions'
        ordering = ['-created_at']


class TopRankingList(models.Model):
    title = models.CharField(max_length=255)
    slug = models.SlugField(max_length=180, unique=True)
    category = models.CharField(max_length=64, default='engineering')  # engineering | management | boarding_school
    city = models.CharField(max_length=120, blank=True, default='India')
    eyebrow_badge = models.CharField(max_length=120, blank=True, default='Curated Rankings')
    session_tag = models.CharField(max_length=32, blank=True, default='2027-28')
    description = models.TextField(blank=True, default='')
    seo_title = models.CharField(max_length=255, blank=True, default='')
    seo_description = models.TextField(blank=True, default='')
    bottom_content = models.TextField(blank=True, default='')
    related_tables = models.JSONField(default=list, blank=True)
    items = models.JSONField(default=list, blank=True)
    is_active = models.BooleanField(default=True, db_index=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'sections_top_ranking_lists'
        ordering = ['-updated_at']


class EditorialContent(models.Model):
    KIND_CHOICES = [
        ('guide', 'Admission Guide'),
        ('video', 'Video'),
        ('story', 'Success Story'),
        ('career', 'Career'),
        ('why_us', 'Why Us'),
        ('our_story', 'Our Story'),
        ('legal', 'Legal Page'),
        ('faq', 'FAQ'),
        ('page', 'Custom Page'),
    ]
    kind = models.CharField(max_length=32, choices=KIND_CHOICES, default='guide', db_index=True)
    title = models.CharField(max_length=255)
    slug = models.SlugField(max_length=180, unique=True)
    summary = models.TextField(blank=True, default='')
    body = models.TextField(blank=True, default='')
    media_url = models.CharField(max_length=500, blank=True, default='')
    seo_title = models.CharField(max_length=255, blank=True, default='')
    seo_description = models.TextField(blank=True, default='')
    focus_keyword = models.CharField(max_length=150, blank=True, default='')
    is_published = models.BooleanField(default=True, db_index=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'sections_editorial_content'
        ordering = ['-updated_at']


class WatermarkSettings(models.Model):
    enabled = models.BooleanField(default=True)
    text = models.CharField(max_length=120, default='ADMISSIONQUEST')
    style = models.CharField(max_length=32, default='diagonal')
    color = models.CharField(max_length=32, default='white')
    opacity = models.PositiveIntegerField(default=60)
    size = models.PositiveIntegerField(default=70)
    last_batch_summary = models.JSONField(default=dict, blank=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'sections_watermark_settings'


class FeeTier(models.Model):
    """Editable budget brackets for listing filters (Low / Average / Elite).
    max_lakh = NULL means no upper limit."""
    name = models.CharField(max_length=50)
    slug = models.SlugField(max_length=50, unique=True)
    min_lakh = models.DecimalField(max_digits=8, decimal_places=2, default=0)
    max_lakh = models.DecimalField(max_digits=8, decimal_places=2, null=True, blank=True)
    sort_order = models.PositiveIntegerField(default=0)
    is_active = models.BooleanField(default=True)

    class Meta:
        ordering = ['sort_order', 'min_lakh']

    def __str__(self):
        return self.name


class _HomepageSectionQuery:
    """QuerySet-like wrapper for HomepageSection key-value records stored in EditorialContent (kind='sys_kv')."""

    def __init__(self, section_key=None):
        self._section_key = section_key

    def _to_slug(self, key: str) -> str:
        clean = ''.join(ch if (ch.isalnum() or ch in '-_') else '-' for ch in str(key or '').strip().lower())
        return f'__sys_kv_{clean[:150]}'

    def _load_obj(self):
        if not self._section_key:
            return None
        slug = self._to_slug(self._section_key)
        row = EditorialContent.objects.filter(slug=slug, kind='sys_kv').first()
        if not row:
            return None
        return HomepageSection._from_editorial(self._section_key, row)

    def first(self):
        return self._load_obj()

    def values_list(self, field, flat=False):
        obj = self._load_obj()
        val = getattr(obj, field, None) if obj is not None else None
        results = [val] if obj is not None else []
        class _VL:
            def __init__(self, items):
                self._items = items
            def first(self):
                return self._items[0] if self._items else None
            def __iter__(self):
                return iter(self._items)
        return _VL(results)


class _HomepageSectionManager:
    def _to_slug(self, key: str) -> str:
        clean = ''.join(ch if (ch.isalnum() or ch in '-_') else '-' for ch in str(key or '').strip().lower())
        return f'__sys_kv_{clean[:150]}'

    def filter(self, section_key=None, **kwargs):
        return _HomepageSectionQuery(section_key=section_key)

    def get_or_create(self, section_key, defaults=None):
        import json as _json
        defaults = defaults or {}
        slug = self._to_slug(section_key)
        title = str(defaults.get('title') or section_key)[:255]
        default_content = defaults.get('content', {})
        row, created = EditorialContent.objects.get_or_create(
            slug=slug,
            defaults={
                'kind': 'sys_kv',
                'title': title,
                'body': _json.dumps(default_content),
                'is_published': False,
            },
        )
        return HomepageSection._from_editorial(section_key, row), created

    def update_or_create(self, section_key, defaults=None):
        import json as _json
        defaults = defaults or {}
        slug = self._to_slug(section_key)
        title = str(defaults.get('title') or section_key)[:255]
        content = defaults.get('content', {})
        row, created = EditorialContent.objects.update_or_create(
            slug=slug,
            defaults={
                'kind': 'sys_kv',
                'title': title,
                'body': _json.dumps(content),
                'is_published': False,
            },
        )
        return HomepageSection._from_editorial(section_key, row), created


class HomepageSection:
    """
    Zero-migration PostgreSQL key-value store compatible with HomepageSection.objects.* calls.
    Persists JSON payloads inside the existing sections_editorial_content table (kind='sys_kv', is_published=False).
    """
    objects = _HomepageSectionManager()

    def __init__(self, section_key: str, title: str = '', content=None, _row=None):
        self.section_key = section_key
        self.title = title or section_key
        self.content = content if content is not None else {}
        self._row = _row

    @classmethod
    def _from_editorial(cls, section_key: str, row):
        import json as _json
        try:
            parsed = _json.loads(row.body) if row.body else {}
        except Exception:
            parsed = {}
        return cls(section_key=section_key, title=row.title, content=parsed, _row=row)

    def save(self, *args, **kwargs):
        import json as _json
        slug = self.objects._to_slug(self.section_key)
        payload = _json.dumps(self.content if self.content is not None else {})
        if self._row is not None:
            self._row.title = str(self.title or self.section_key)[:255]
            self._row.body = payload
            self._row.kind = 'sys_kv'
            self._row.is_published = False
            self._row.save(update_fields=['title', 'body', 'kind', 'is_published', 'updated_at'])
        else:
            self._row, _ = EditorialContent.objects.update_or_create(
                slug=slug,
                defaults={
                    'kind': 'sys_kv',
                    'title': str(self.title or self.section_key)[:255],
                    'body': payload,
                    'is_published': False,
                },
            )
