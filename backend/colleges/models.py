from django.db import models
from django.contrib.postgres.fields import ArrayField
from django.contrib.postgres.indexes import GinIndex
from django.utils import timezone
from django.utils.text import slugify


class College(models.Model):
    canonical_key = models.CharField(max_length=500, unique=True)
    name = models.TextField(db_index=True)
    popular_name = models.TextField(blank=True, null=True)
    slug = models.SlugField(max_length=500, unique=True, blank=True, null=True, db_index=True)
    country = models.CharField(max_length=64, default='India', blank=True)
    state = models.CharField(max_length=100, db_index=True)
    district = models.CharField(max_length=120, blank=True, default='')
    city = models.CharField(max_length=100, db_index=True)
    locality = models.TextField(blank=True, null=True)
    address = models.TextField(blank=True, null=True)
    pincode = models.CharField(max_length=16, blank=True, null=True)
    latitude = models.DecimalField(max_digits=9, decimal_places=6, blank=True, null=True)
    longitude = models.DecimalField(max_digits=9, decimal_places=6, blank=True, null=True)
    website = models.TextField(blank=True, null=True)
    phone = models.TextField(blank=True, null=True)
    email = models.TextField(blank=True, null=True)

    # PostgreSQL TEXT[] arrays matching schema.sql
    sections = ArrayField(models.CharField(max_length=64), default=list, blank=True)
    streams = ArrayField(models.CharField(max_length=100), default=list, blank=True, null=True)
    specialties = ArrayField(models.CharField(max_length=120), default=list, blank=True)
    institution_type = models.CharField(max_length=100, blank=True, null=True)
    ownership = models.CharField(max_length=64, blank=True, null=True)
    established_year = models.IntegerField(blank=True, null=True)
    affiliation = models.TextField(blank=True, null=True)
    accreditation = ArrayField(models.CharField(max_length=120), default=list, blank=True, null=True)
    description = models.TextField(blank=True, null=True)
    campus_description = models.TextField(blank=True, null=True)

    logo = models.ImageField(upload_to='logos/', blank=True, null=True)
    logo_url = models.TextField(blank=True, null=True)
    cover_image = models.ImageField(upload_to='covers/', blank=True, null=True)
    cover_image_url = models.TextField(blank=True, null=True)

    highest_package_lpa = models.DecimalField(max_digits=6, decimal_places=2, blank=True, null=True)
    average_package_lpa = models.DecimalField(max_digits=6, decimal_places=2, blank=True, null=True)
    median_package_lpa = models.DecimalField(max_digits=6, decimal_places=2, blank=True, null=True)
    placement_percent = models.DecimalField(max_digits=5, decimal_places=2, blank=True, null=True)

    data_warnings = ArrayField(models.TextField(), default=list, blank=True, null=True)
    source_urls = ArrayField(models.TextField(), default=list, blank=True)
    scraped_at = models.DateTimeField(blank=True, null=True)

    # Portal operational fields
    rating = models.FloatField(default=0.0)
    view_count = models.PositiveIntegerField(default=0)
    is_verified = models.BooleanField(default=False)
    is_featured = models.BooleanField(default=False, db_index=True)
    manual_rank = models.PositiveIntegerField(blank=True, null=True, db_index=True)
    status = models.CharField(max_length=32, default='published')

    # SEO fields
    seo_title = models.TextField(blank=True, null=True)
    seo_description = models.TextField(blank=True, null=True)
    focus_keyword = models.TextField(blank=True, null=True)
    canonical_url = models.TextField(blank=True, null=True)
    meta_robots = models.CharField(max_length=64, default='index, follow', blank=True)
    hreflang_tags = models.JSONField(default=list, blank=True)
    image_alt_text = models.TextField(blank=True, null=True)
    custom_tabs = models.JSONField(default=list, blank=True)
    section_headings = models.JSONField(default=dict, blank=True)
    fee_breakdown_override = models.JSONField(default=dict, blank=True)

    # Extended GurukulGateway & Scraper schema fields
    area = models.CharField(max_length=200, blank=True, default='')
    campus_size = models.CharField(max_length=100, blank=True, default='')
    food_options = models.CharField(max_length=250, blank=True, default='')
    fee_label = models.CharField(max_length=100, blank=True, default='')
    page_last_updated = models.CharField(max_length=64, blank=True, default='')
    source_site = models.CharField(max_length=120, blank=True, default='')
    source_url = models.TextField(blank=True, default='')
    latest_fee_session = models.CharField(max_length=32, blank=True, default='')
    current_admission_session = models.CharField(max_length=32, blank=True, default='')
    facility_groups = models.JSONField(default=dict, blank=True)
    admissions = models.JSONField(default=list, blank=True)
    warnings = models.JSONField(default=list, blank=True)
    mongo_extra = models.JSONField(default=dict, blank=True)

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'colleges'
        ordering = ['name']
        indexes = [
            GinIndex(fields=['sections'], name='idx_colleges_sections'),
            models.Index(fields=['name']),
            models.Index(fields=['city']),
            models.Index(fields=['state']),
            models.Index(fields=['slug']),
            models.Index(fields=['ownership']),
            models.Index(fields=['rating']),
            models.Index(fields=['status']),
            models.Index(fields=['is_verified']),
            models.Index(fields=['view_count']),
        ]

    def save(self, *args, **kwargs):
        if not self.slug:
            from .slug_utils import build_city_state_slug
            base = build_city_state_slug(self.name, self.city or '', self.state or '', fallback='college')
            slug_candidate = base
            idx = 1
            while College.objects.filter(slug=slug_candidate).exclude(pk=self.pk).exists():
                slug_candidate = f"{base[:230]}-{idx}"
                idx += 1
            self.slug = slug_candidate
        if not self.canonical_key:
            self.canonical_key = slugify(f"{self.name}-{self.city}-{self.state}") or self.slug
        super().save(*args, **kwargs)

    def __str__(self):
        return f"{self.name} ({', '.join(self.sections or [])})"


class CollegeSource(models.Model):
    college = models.ForeignKey(College, on_delete=models.CASCADE, related_name='sources')
    source_name = models.CharField(max_length=64, default='collegedekho.com')
    source_url = models.TextField(unique=True)

    class Meta:
        db_table = 'college_sources'

    def __str__(self):
        return f"{self.college.name} - {self.source_name}"


class CollegeCourse(models.Model):
    college = models.ForeignKey(College, on_delete=models.CASCADE, related_name='courses')
    degree = models.TextField()
    specialization = models.TextField(default='', blank=True)
    display_name = models.TextField(blank=True, null=True)
    level = models.CharField(max_length=128, blank=True, null=True)
    stream = models.CharField(max_length=128, blank=True, null=True)
    duration = models.CharField(max_length=128, blank=True, null=True)
    seats = models.IntegerField(blank=True, null=True)
    eligibility = models.TextField(blank=True, null=True)
    exams_accepted = ArrayField(models.CharField(max_length=100), default=list, blank=True, null=True)
    fee_min_inr = models.IntegerField(blank=True, null=True)
    fee_max_inr = models.IntegerField(blank=True, null=True)
    fee_period = models.CharField(max_length=64, blank=True, null=True)
    fee_raw_text = models.TextField(blank=True, null=True)

    class Meta:
        db_table = 'college_courses'

    def __str__(self):
        return f"{self.degree} ({self.specialization}) - {self.college.name}"


class CourseFee(models.Model):
    college = models.ForeignKey(College, on_delete=models.CASCADE, related_name='fees')
    fee_type = models.CharField(max_length=64)
    label = models.TextField()
    category = models.CharField(max_length=255, default='All', blank=True)
    period = models.CharField(max_length=64, default='', blank=True)
    duration_years = models.DecimalField(max_digits=3, decimal_places=1, blank=True, null=True)
    amount_min_inr = models.IntegerField(blank=True, null=True)
    amount_max_inr = models.IntegerField(blank=True, null=True)
    annual_fee_min_inr = models.IntegerField(blank=True, null=True)
    annual_fee_max_inr = models.IntegerField(blank=True, null=True)
    total_fee_min_inr = models.IntegerField(blank=True, null=True)
    total_fee_max_inr = models.IntegerField(blank=True, null=True)
    raw_text = models.TextField(blank=True, null=True)

    class Meta:
        db_table = 'course_fees'

    def __str__(self):
        return f"{self.label} ({self.fee_type}) - {self.college.name}"


class CollegePlacement(models.Model):
    college = models.ForeignKey(College, on_delete=models.CASCADE, related_name='placements')
    year = models.CharField(max_length=32, default='', blank=True)
    course = models.CharField(max_length=100, default='Overall', blank=True)
    highest_package_lpa = models.DecimalField(max_digits=6, decimal_places=2, blank=True, null=True)
    average_package_lpa = models.DecimalField(max_digits=6, decimal_places=2, blank=True, null=True)
    median_package_lpa = models.DecimalField(max_digits=6, decimal_places=2, blank=True, null=True)
    placement_percent = models.DecimalField(max_digits=5, decimal_places=2, blank=True, null=True)
    students_placed = models.IntegerField(blank=True, null=True)
    recruiters_count = models.IntegerField(blank=True, null=True)

    class Meta:
        db_table = 'college_placements'

    def __str__(self):
        return f"{self.college.name} ({self.year} - {self.course})"


class CollegeRecruiter(models.Model):
    college = models.ForeignKey(College, on_delete=models.CASCADE, related_name='recruiters')
    company_name = models.TextField()

    class Meta:
        db_table = 'college_recruiters'

    def __str__(self):
        return f"{self.company_name} @ {self.college.name}"


class CollegeCutoff(models.Model):
    college = models.ForeignKey(College, on_delete=models.CASCADE, related_name='cutoffs')
    exam = models.CharField(max_length=255)
    year = models.IntegerField(blank=True, null=True)
    round = models.CharField(max_length=255, default='', blank=True)
    course = models.TextField()
    quota = models.CharField(max_length=128, default='', blank=True)
    category = models.CharField(max_length=255, default='General', blank=True)
    gender = models.CharField(max_length=128, default='Gender-Neutral', blank=True)
    opening_rank = models.DecimalField(max_digits=10, decimal_places=2, blank=True, null=True)
    closing_rank = models.DecimalField(max_digits=10, decimal_places=2, blank=True, null=True)
    metric_type = models.CharField(max_length=64, default='rank', blank=True)
    metric_label = models.TextField(blank=True, null=True)
    source_table = models.TextField(blank=True, null=True)

    class Meta:
        db_table = 'college_cutoffs'

    def __str__(self):
        return f"{self.exam} {self.year} - {self.course} ({self.college.name})"


class CollegeRanking(models.Model):
    college = models.ForeignKey(College, on_delete=models.CASCADE, related_name='rankings')
    agency = models.CharField(max_length=100)
    year = models.IntegerField(blank=True, null=True)
    category = models.CharField(max_length=100, default='', blank=True)
    rank = models.IntegerField()

    class Meta:
        db_table = 'college_rankings'

    def __str__(self):
        return f"#{self.rank} {self.agency} ({self.year}) - {self.college.name}"


class CollegeScholarship(models.Model):
    college = models.ForeignKey(College, on_delete=models.CASCADE, related_name='scholarships')
    name = models.TextField()
    amount_raw = models.TextField(blank=True, null=True)
    eligibility = models.TextField(blank=True, null=True)
    details = models.TextField(blank=True, null=True)
    is_featured_homepage = models.BooleanField(default=False, db_index=True)
    display_order = models.PositiveIntegerField(default=100, db_index=True)

    class Meta:
        db_table = 'college_scholarships'

    def __str__(self):
        return f"{self.name} - {self.college.name}"


class CollegeFacility(models.Model):
    college = models.ForeignKey(College, on_delete=models.CASCADE, related_name='facilities')
    facility = models.TextField()
    description = models.TextField(blank=True, null=True)

    class Meta:
        db_table = 'college_facilities'

    def __str__(self):
        return f"{self.facility} - {self.college.name}"


class CollegeHighlight(models.Model):
    college = models.ForeignKey(College, on_delete=models.CASCADE, related_name='highlights')
    label = models.TextField()
    value = models.TextField()

    class Meta:
        db_table = 'college_highlights'

    def __str__(self):
        return f"{self.label}: {self.value[:40]} - {self.college.name}"


class CollegeContact(models.Model):
    college = models.ForeignKey(College, on_delete=models.CASCADE, related_name='contacts')
    type = models.CharField(max_length=16)  # phone, email, website
    value = models.TextField()
    role = models.CharField(max_length=64, default='general', blank=True, null=True)
    source = models.TextField(blank=True, null=True)

    class Meta:
        db_table = 'college_contacts'

    def __str__(self):
        return f"{self.type}: {self.value} ({self.college.name})"


class CollegeImportantDate(models.Model):
    college = models.ForeignKey(College, on_delete=models.CASCADE, related_name='important_dates')
    date_type = models.CharField(max_length=32, blank=True, null=True)
    event = models.TextField()
    date_text = models.TextField()
    year = models.IntegerField(blank=True, null=True)
    course = models.TextField(blank=True, null=True)
    exam = models.CharField(max_length=100, blank=True, null=True)
    status = models.CharField(max_length=32, blank=True, null=True)
    heading = models.TextField(blank=True, null=True)

    class Meta:
        db_table = 'college_important_dates'

    def __str__(self):
        return f"{self.event} ({self.date_text}) - {self.college.name}"


class CollegeEntranceExam(models.Model):
    college = models.ForeignKey(College, on_delete=models.CASCADE, related_name='entrance_exams')
    exam = models.CharField(max_length=100)
    event = models.TextField(blank=True, null=True)
    date_text = models.TextField(blank=True, null=True)

    class Meta:
        db_table = 'college_entrance_exams'

    def __str__(self):
        return f"{self.exam} - {self.college.name}"


class CollegeFAQ(models.Model):
    college = models.ForeignKey(College, on_delete=models.CASCADE, related_name='faqs')
    question = models.TextField()
    answer = models.TextField()

    class Meta:
        db_table = 'college_faqs'

    def __str__(self):
        return f"FAQ: {self.question[:50]} - {self.college.name}"


class CollegeSocialLink(models.Model):
    college = models.ForeignKey(College, on_delete=models.CASCADE, related_name='social_links')
    platform = models.CharField(max_length=32)
    url = models.TextField()

    class Meta:
        db_table = 'college_social_links'

    def __str__(self):
        return f"{self.platform} - {self.college.name}"


class CollegeDocument(models.Model):
    college = models.ForeignKey(College, on_delete=models.CASCADE, related_name='documents')
    title = models.TextField(blank=True, null=True)
    url = models.TextField(blank=True)
    file = models.FileField(upload_to='documents/', blank=True, null=True)

    class Meta:
        db_table = 'college_documents'

    def __str__(self):
        return f"{self.title or 'Document'} - {self.college.name}"


class CollegeImage(models.Model):
    college = models.ForeignKey(College, on_delete=models.CASCADE, related_name='images')
    kind = models.CharField(max_length=32, default='gallery')
    url = models.TextField(blank=True)
    image = models.ImageField(upload_to='gallery/', blank=True, null=True)

    class Meta:
        db_table = 'college_images'

    def __str__(self):
        return f"{self.kind} - {self.college.name}"


# ===========================================================================
# SECTION 3: BOARDING SCHOOLS (matching schema.sql)
# ===========================================================================
class BoardingSchool(models.Model):
    canonical_key = models.CharField(max_length=500, unique=True)
    name = models.TextField(db_index=True)
    popular_name = models.TextField(blank=True, null=True)
    slug = models.SlugField(max_length=500, unique=True, blank=True, null=True, db_index=True)
    section = models.CharField(max_length=32, default='boarding_school')
    country = models.CharField(max_length=64, default='India', blank=True)
    state = models.CharField(max_length=100, db_index=True)
    district = models.CharField(max_length=120, blank=True, default='')
    city = models.CharField(max_length=100, db_index=True)
    locality = models.TextField(blank=True, null=True)
    address = models.TextField(blank=True, null=True)
    pincode = models.CharField(max_length=16, blank=True, null=True)
    latitude = models.DecimalField(max_digits=9, decimal_places=6, blank=True, null=True)
    longitude = models.DecimalField(max_digits=9, decimal_places=6, blank=True, null=True)
    website = models.TextField(blank=True, null=True)
    phone = models.TextField(blank=True, null=True)
    email = models.TextField(blank=True, null=True)

    boards = ArrayField(models.CharField(max_length=64), default=list, blank=True)
    boarding_type = models.CharField(max_length=64, blank=True, null=True)
    gender_type = models.CharField(max_length=32, blank=True, null=True)
    grades_offered = models.CharField(max_length=100, blank=True, null=True)
    min_grade = models.CharField(max_length=32, blank=True, null=True)
    max_grade = models.CharField(max_length=32, blank=True, null=True)
    medium_of_instruction = models.CharField(max_length=64, default='English', blank=True)
    ownership = models.CharField(max_length=64, blank=True, null=True)
    established_year = models.IntegerField(blank=True, null=True)
    campus_area_acres = models.DecimalField(max_digits=8, decimal_places=2, blank=True, null=True)
    student_teacher_ratio = models.CharField(max_length=32, blank=True, null=True)
    total_students = models.IntegerField(blank=True, null=True)
    annual_fee_min_inr = models.IntegerField(blank=True, null=True)
    annual_fee_max_inr = models.IntegerField(blank=True, null=True)
    admission_fee_inr = models.IntegerField(blank=True, null=True)
    description = models.TextField(blank=True, null=True)

    # GurukulGateway Boarding School fields
    branch_name = models.CharField(max_length=200, blank=True, default='')
    is_main_campus = models.BooleanField(default=True)
    affiliation_no = models.CharField(max_length=100, blank=True, default='')
    academic_session = models.CharField(max_length=64, blank=True, default='2027-28')
    school_timing = models.CharField(max_length=120, blank=True, default='')
    student_count = models.IntegerField(blank=True, null=True)
    teacher_count = models.IntegerField(blank=True, null=True)
    languages = ArrayField(models.CharField(max_length=64), default=list, blank=True)
    about = models.TextField(blank=True, default='')
    highlights = ArrayField(models.TextField(), default=list, blank=True)
    awards = ArrayField(models.TextField(), default=list, blank=True)
    hostel = models.BooleanField(default=True)
    international = models.BooleanField(default=False)
    partner = models.BooleanField(default=False)
    admissions_open = models.BooleanField(default=True)
    categories = ArrayField(models.CharField(max_length=100), default=list, blank=True)
    application_fee = models.IntegerField(blank=True, null=True)
    fees_note = models.TextField(blank=True, default='')
    deadline_date = models.CharField(max_length=100, blank=True, default='')
    urgent_dates = models.JSONField(default=list, blank=True)
    admission_steps = ArrayField(models.TextField(), default=list, blank=True)
    documents_required = ArrayField(models.CharField(max_length=160), default=list, blank=True)
    documents_optional = ArrayField(models.CharField(max_length=160), default=list, blank=True)
    videos = models.JSONField(default=list, blank=True)
    results = models.JSONField(default=list, blank=True)
    show_results = models.BooleanField(default=True)
    alumni = models.JSONField(default=list, blank=True)
    rating_parameters = models.JSONField(default=dict, blank=True)
    reviews_list = models.JSONField(default=list, blank=True)
    reviews_count = models.IntegerField(default=0)

    logo = models.ImageField(upload_to='school_logos/', blank=True, null=True)
    logo_url = models.TextField(blank=True, null=True)
    cover_image = models.ImageField(upload_to='school_covers/', blank=True, null=True)
    cover_image_url = models.TextField(blank=True, null=True)

    rating = models.FloatField(default=0.0)
    view_count = models.PositiveIntegerField(default=0)
    is_verified = models.BooleanField(default=False)
    is_featured = models.BooleanField(default=False, db_index=True)
    manual_rank = models.PositiveIntegerField(blank=True, null=True, db_index=True)
    status = models.CharField(max_length=32, default='published')

    # SEO fields
    seo_title = models.TextField(blank=True, null=True)
    seo_description = models.TextField(blank=True, null=True)
    focus_keyword = models.TextField(blank=True, null=True)
    canonical_url = models.TextField(blank=True, null=True)
    meta_robots = models.CharField(max_length=64, default='index, follow', blank=True)
    hreflang_tags = models.JSONField(default=list, blank=True)
    image_alt_text = models.TextField(blank=True, null=True)
    custom_tabs = models.JSONField(default=list, blank=True)
    section_headings = models.JSONField(default=dict, blank=True)
    fee_breakdown_override = models.JSONField(default=dict, blank=True)

    # Extended GurukulGateway & Scraper schema fields
    area = models.CharField(max_length=200, blank=True, default='')
    campus_size = models.CharField(max_length=100, blank=True, default='')
    food_options = models.CharField(max_length=250, blank=True, default='')
    fee_label = models.CharField(max_length=100, blank=True, default='')
    page_last_updated = models.CharField(max_length=64, blank=True, default='')
    source_site = models.CharField(max_length=120, blank=True, default='')
    source_url = models.TextField(blank=True, default='')
    latest_fee_session = models.CharField(max_length=32, blank=True, default='')
    current_admission_session = models.CharField(max_length=32, blank=True, default='')
    facility_groups = models.JSONField(default=dict, blank=True)
    admissions = models.JSONField(default=list, blank=True)
    warnings = models.JSONField(default=list, blank=True)
    mongo_extra = models.JSONField(default=dict, blank=True)

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'boarding_schools'
        ordering = ['name']
        indexes = [
            models.Index(fields=['state', 'city']),
            models.Index(fields=['name']),
            models.Index(fields=['slug']),
            models.Index(fields=['boarding_type']),
            models.Index(fields=['gender_type']),
            models.Index(fields=['rating']),
            models.Index(fields=['status']),
            models.Index(fields=['view_count']),
            GinIndex(fields=['boards'], name='idx_schools_boards'),
        ]

    def save(self, *args, **kwargs):
        if not self.slug:
            from .slug_utils import build_city_state_slug
            base = build_city_state_slug(self.name, self.city or '', self.state or '', fallback='boarding-school')
            slug_candidate = base
            idx = 1
            while BoardingSchool.objects.filter(slug=slug_candidate).exclude(pk=self.pk).exists():
                slug_candidate = f"{base[:230]}-{idx}"
                idx += 1
            self.slug = slug_candidate
        if not self.canonical_key:
            self.canonical_key = slugify(f"{self.name}-{self.city}-{self.state}") or self.slug
        super().save(*args, **kwargs)

    def __str__(self):
        return f"{self.name} ({self.city}, {self.state})"


class BoardingSchoolFee(models.Model):
    school = models.ForeignKey(BoardingSchool, on_delete=models.CASCADE, related_name='fees')
    fee_type = models.CharField(max_length=64, default='tuition')
    grade_group = models.CharField(max_length=100, default='All', blank=True)
    boarding_type = models.CharField(max_length=64, default='Full Boarding', blank=True)
    period = models.CharField(max_length=32, default='per_year', blank=True)
    session = models.CharField(max_length=32, default='2027-28', blank=True)
    amount_min_inr = models.IntegerField(blank=True, null=True)
    amount_max_inr = models.IntegerField(blank=True, null=True)
    annual_fee_inr = models.IntegerField(blank=True, null=True)
    monthly_fee_inr = models.IntegerField(blank=True, null=True)
    one_time_fee_inr = models.IntegerField(blank=True, null=True)
    first_year_total = models.IntegerField(blank=True, null=True)
    apply_by = models.CharField(max_length=64, default='', blank=True)
    is_open = models.BooleanField(default=True)
    min_age = models.CharField(max_length=32, default='', blank=True)
    age_as_on = models.CharField(max_length=64, default='', blank=True)
    sort_order = models.PositiveSmallIntegerField(default=0)
    items = models.JSONField(default=list, blank=True)
    raw_text = models.TextField(blank=True, null=True)

    class Meta:
        db_table = 'boarding_school_fees'


class BoardingSchoolFacility(models.Model):
    school = models.ForeignKey(BoardingSchool, on_delete=models.CASCADE, related_name='facilities')
    category = models.CharField(max_length=64, default='general', blank=True)
    facility = models.TextField()

    class Meta:
        db_table = 'boarding_school_facilities'


class BoardingSchoolContact(models.Model):
    school = models.ForeignKey(BoardingSchool, on_delete=models.CASCADE, related_name='contacts')
    type = models.CharField(max_length=16)
    value = models.TextField()
    role = models.CharField(max_length=64, default='admissions', blank=True, null=True)

    class Meta:
        db_table = 'boarding_school_contacts'


class BoardingSchoolSocialLink(models.Model):
    school = models.ForeignKey(BoardingSchool, on_delete=models.CASCADE, related_name='social_links')
    platform = models.CharField(max_length=32)
    url = models.TextField()

    class Meta:
        db_table = 'boarding_school_social_links'


class BoardingSchoolFAQ(models.Model):
    school = models.ForeignKey(BoardingSchool, on_delete=models.CASCADE, related_name='faqs')
    question = models.TextField()
    answer = models.TextField()

    class Meta:
        db_table = 'boarding_school_faqs'


class BoardingSchoolImage(models.Model):
    school = models.ForeignKey(BoardingSchool, on_delete=models.CASCADE, related_name='images')
    kind = models.CharField(max_length=32, default='gallery')
    url = models.TextField(blank=True)
    image = models.ImageField(upload_to='school_gallery/', blank=True, null=True)

    class Meta:
        db_table = 'boarding_school_images'


class CounsellingLead(models.Model):
    name = models.TextField()
    phone = models.CharField(max_length=50)
    email = models.EmailField(blank=True)
    stream_interest = models.CharField(max_length=100, default='Management Colleges')
    city_preference = models.CharField(max_length=100, blank=True)
    budget_range = models.CharField(max_length=100, blank=True)
    message = models.TextField(blank=True)
    stage = models.CharField(max_length=48, default='new', db_index=True)
    priority = models.CharField(max_length=24, default='medium')
    source = models.CharField(max_length=64, default='website')
    college = models.ForeignKey(College, on_delete=models.SET_NULL, null=True, blank=True, related_name='leads')
    boarding_school = models.ForeignKey(BoardingSchool, on_delete=models.SET_NULL, null=True, blank=True, related_name='leads')
    assigned_owner = models.ForeignKey('accounts.InstitutionOwner', on_delete=models.SET_NULL, null=True, blank=True, related_name='assigned_leads')
    assigned_staff = models.ForeignKey('accounts.TeamMember', on_delete=models.SET_NULL, null=True, blank=True, related_name='assigned_counsellor_leads')
    assigned_to = models.CharField(max_length=120, blank=True, default='')
    next_followup_at = models.DateTimeField(null=True, blank=True, db_index=True)
    user = models.ForeignKey('auth.User', on_delete=models.SET_NULL, null=True, blank=True, related_name='submitted_leads')
    notes = models.TextField(blank=True, default='')
    billing_type = models.CharField(max_length=24, default='subscription', db_index=True)
    is_profile_counselling = models.BooleanField(default=False, db_index=True)
    lead_price_inr = models.IntegerField(default=0)
    commission_rate = models.DecimalField(max_digits=5, decimal_places=2, default=0)
    commission_amount_inr = models.IntegerField(default=0)
    commission_status = models.CharField(max_length=24, default='none', db_index=True)
    commission_reversal_reason = models.TextField(blank=True, default='')
    admission_proof = models.CharField(max_length=500, blank=True, default='')
    referrer_name = models.CharField(max_length=120, blank=True, default='')
    referral_reward = models.CharField(max_length=120, blank=True, default='')
    deleted_at = models.DateTimeField(null=True, blank=True, db_index=True)
    deleted_by = models.ForeignKey('auth.User', on_delete=models.SET_NULL, null=True, blank=True, related_name='deleted_leads')
    is_merged = models.BooleanField(default=False, db_index=True)
    merged_into = models.ForeignKey('self', on_delete=models.SET_NULL, null=True, blank=True, related_name='merged_children')
    first_responded_at = models.DateTimeField(null=True, blank=True)
    first_response_time = models.IntegerField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True, db_index=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'counselling_leads'
        ordering = ['-created_at']
        indexes = [
            models.Index(fields=['college', 'created_at']),
            models.Index(fields=['boarding_school', 'created_at']),
            models.Index(fields=['assigned_owner', 'stage']),
        ]

    def __str__(self):
        return f"Lead: {self.name} ({self.phone})"


class BDMLead(models.Model):
    STATUS_CHOICES = [
        ('fresh_client', 'Fresh Client'),
        ('not_responding', 'Not Responding Call'),
        ('proposal_sent', 'Proposal Sent'),
        ('positive_call', 'Positive Call'),
        ('hot_call', 'Hot Call'),
        ('converted', 'Converted into Client'),
        ('with_client', 'With Client / Managed'),
        ('not_interested', 'Not Interested'),
        ('hold_case', 'Hold Case'),
        ('fake', 'Fake'),
    ]
    institution_name = models.CharField(max_length=255)
    category = models.CharField(max_length=64, default='Engineering')  # Engineering | Management | Boarding School
    contact_person = models.CharField(max_length=150, blank=True, default='')
    email = models.EmailField(blank=True, default='')
    phone = models.CharField(max_length=50, blank=True, default='')
    city = models.CharField(max_length=120, blank=True, default='')
    state = models.CharField(max_length=120, blank=True, default='')
    status = models.CharField(max_length=48, choices=STATUS_CHOICES, default='fresh_client', db_index=True)
    assigned_staff = models.ForeignKey('accounts.TeamMember', on_delete=models.SET_NULL, null=True, blank=True, related_name='bdm_leads')
    next_followup_at = models.DateTimeField(null=True, blank=True, db_index=True)
    notes = models.TextField(blank=True, default='')
    created_at = models.DateTimeField(auto_now_add=True, db_index=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'bdm_leads'
        ordering = ['-created_at']

    def __str__(self):
        return f"BDM Lead: {self.institution_name} ({self.status})"


class LeadEvent(models.Model):
    lead = models.ForeignKey(CounsellingLead, on_delete=models.CASCADE, related_name='events')
    actor = models.ForeignKey('auth.User', on_delete=models.SET_NULL, null=True, blank=True)
    event_type = models.CharField(max_length=48, default='note')
    message = models.TextField()
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'lead_events'
        ordering = ['-created_at']


class LeadStageConfig(models.Model):
    key = models.CharField(max_length=48, unique=True)
    label = models.CharField(max_length=80)
    color = models.CharField(max_length=32, default='#2563eb')
    order = models.IntegerField(default=0)
    is_active = models.BooleanField(default=True)

    class Meta:
        db_table = 'lead_stage_configs'
        ordering = ['order', 'id']


class LeadTemplate(models.Model):
    title = models.CharField(max_length=120)
    channel = models.CharField(max_length=32, default='email')
    body = models.TextField()
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'lead_templates'
        ordering = ['-created_at']


class SavedInstitution(models.Model):
    user = models.ForeignKey('auth.User', on_delete=models.CASCADE, related_name='saved_institutions')
    college = models.ForeignKey(College, on_delete=models.CASCADE, null=True, blank=True, related_name='saved_by')
    boarding_school = models.ForeignKey(BoardingSchool, on_delete=models.CASCADE, null=True, blank=True, related_name='saved_by')
    in_compare = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'saved_institutions'
        ordering = ['-created_at']


class CampusVisit(models.Model):
    STATUS_CHOICES = [
        ('requested', 'Requested'),
        ('confirmed', 'Confirmed'),
        ('completed', 'Completed'),
        ('cancelled', 'Cancelled'),
    ]
    user = models.ForeignKey('auth.User', on_delete=models.CASCADE, related_name='campus_visits')
    college = models.ForeignKey(College, on_delete=models.CASCADE, null=True, blank=True, related_name='campus_visits')
    boarding_school = models.ForeignKey(BoardingSchool, on_delete=models.CASCADE, null=True, blank=True, related_name='campus_visits')
    visit_date = models.CharField(max_length=64)
    visitor_name = models.CharField(max_length=150)
    visitor_phone = models.CharField(max_length=32)
    notes = models.TextField(blank=True, default='')
    status = models.CharField(max_length=24, choices=STATUS_CHOICES, default='requested', db_index=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'campus_visits'
        ordering = ['-created_at']


class InstitutionApplication(models.Model):
    STATUS_CHOICES = [
        ('submitted', 'Submitted'),
        ('under_review', 'Under Review'),
        ('shortlisted', 'Shortlisted'),
        ('offer_made', 'Offer Made'),
        ('accepted', 'Accepted'),
        ('rejected', 'Rejected'),
    ]
    user = models.ForeignKey('auth.User', on_delete=models.CASCADE, related_name='applications')
    college = models.ForeignKey(College, on_delete=models.CASCADE, null=True, blank=True, related_name='applications')
    boarding_school = models.ForeignKey(BoardingSchool, on_delete=models.CASCADE, null=True, blank=True, related_name='applications')
    applicant_name = models.CharField(max_length=150)
    phone = models.CharField(max_length=32)
    email = models.EmailField()
    target_programme = models.CharField(max_length=150)  # e.g. B.Tech CSE / MBA / Class 6 Boarding
    exam_score = models.CharField(max_length=120, blank=True, default='')
    documents_summary = models.JSONField(default=list, blank=True)
    notes = models.TextField(blank=True, default='')
    status = models.CharField(max_length=24, choices=STATUS_CHOICES, default='submitted', db_index=True)
    owner_remarks = models.TextField(blank=True, default='')
    created_at = models.DateTimeField(auto_now_add=True, db_index=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'institution_applications'
        ordering = ['-created_at']


class InstitutionReview(models.Model):
    STATUS_CHOICES = [
        ('pending', 'Pending Moderation'),
        ('approved', 'Approved'),
        ('rejected', 'Rejected'),
    ]
    user = models.ForeignKey('auth.User', on_delete=models.SET_NULL, null=True, blank=True, related_name='reviews')
    college = models.ForeignKey(College, on_delete=models.CASCADE, null=True, blank=True, related_name='reviews')
    boarding_school = models.ForeignKey(BoardingSchool, on_delete=models.CASCADE, null=True, blank=True, related_name='reviews')
    reviewer_name = models.CharField(max_length=120)
    reviewer_role = models.CharField(max_length=64, default='Student / Parent')
    rating = models.FloatField(default=0.0)
    rating_parameters = models.JSONField(default=dict, blank=True)
    title = models.CharField(max_length=255, blank=True, default='')
    comment = models.TextField()
    pros = models.TextField(blank=True, default='')
    cons = models.TextField(blank=True, default='')
    helpful_count = models.PositiveIntegerField(default=0)
    is_verified_student = models.BooleanField(default=True)
    owner_reply = models.TextField(blank=True, default='')
    status = models.CharField(max_length=24, choices=STATUS_CHOICES, default='pending', db_index=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'institution_reviews'
        ordering = ['-created_at']


class SubscriptionPlan(models.Model):
    CYCLE_CHOICES = [
        ('monthly', 'Monthly'),
        ('quarterly', 'Quarterly'),
        ('yearly', 'Yearly'),
    ]
    name = models.CharField(max_length=120)
    slug = models.SlugField(max_length=120, unique=True)
    price_inr = models.IntegerField(default=0)
    billing_cycle = models.CharField(max_length=24, choices=CYCLE_CHOICES, default='yearly')
    max_listings = models.IntegerField(default=1)
    max_leads = models.IntegerField(default=100)
    featured_boost = models.BooleanField(default=False)
    analytics_access = models.BooleanField(default=True)
    export_allowed = models.BooleanField(default=True)
    max_staff_accounts = models.IntegerField(default=3)
    trial_days = models.IntegerField(default=0)
    description = models.TextField(blank=True, default='')
    features = models.JSONField(default=list, blank=True)
    is_active = models.BooleanField(default=True, db_index=True)
    order = models.IntegerField(default=0)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'subscription_plans'
        ordering = ['order', 'price_inr']

    def __str__(self):
        return f"{self.name} (₹{self.price_inr}/{self.billing_cycle})"


class InstitutionSubscription(models.Model):
    STATUS_CHOICES = [
        ('active', 'Active'),
        ('cancelled', 'Cancelled'),
        ('expired', 'Expired'),
    ]
    owner = models.ForeignKey('accounts.InstitutionOwner', on_delete=models.CASCADE, related_name='subscriptions')
    plan = models.ForeignKey(SubscriptionPlan, on_delete=models.PROTECT, related_name='subscriptions')
    college = models.ForeignKey(College, on_delete=models.SET_NULL, null=True, blank=True, related_name='subscriptions')
    boarding_school = models.ForeignKey(BoardingSchool, on_delete=models.SET_NULL, null=True, blank=True, related_name='subscriptions')
    status = models.CharField(max_length=24, choices=STATUS_CHOICES, default='active', db_index=True)
    started_at = models.DateTimeField(auto_now_add=True)
    expires_at = models.DateTimeField(null=True, blank=True)
    auto_renew = models.BooleanField(default=True)
    custom_max_leads = models.IntegerField(null=True, blank=True)
    is_trial = models.BooleanField(default=False)

    class Meta:
        db_table = 'institution_subscriptions'
        ordering = ['-started_at']
        indexes = [
            models.Index(fields=['owner', 'status', 'expires_at']),
        ]


class OwnerLeadAccess(models.Model):
    """Per-subscription unique lead unlock ledger preventing duplicate counting and concurrent over-limit access."""

    owner = models.ForeignKey('accounts.InstitutionOwner', on_delete=models.CASCADE, related_name='lead_accesses')
    subscription = models.ForeignKey(InstitutionSubscription, on_delete=models.CASCADE, null=True, blank=True, related_name='lead_accesses')
    lead = models.ForeignKey(CounsellingLead, on_delete=models.CASCADE, related_name='owner_accesses')
    unique_lead_key = models.CharField(max_length=180, db_index=True)
    accessed_by = models.ForeignKey('auth.User', on_delete=models.SET_NULL, null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True, db_index=True)

    class Meta:
        db_table = 'owner_lead_accesses'
        ordering = ['-created_at']
        constraints = [
            models.UniqueConstraint(
                fields=['owner', 'subscription', 'unique_lead_key'],
                name='uniq_aq_owner_sub_lead_key',
            ),
        ]
        indexes = [
            models.Index(fields=['owner', 'subscription']),
            models.Index(fields=['owner', 'lead']),
        ]


class PlanAlertLog(models.Model):
    """Deduplicated alert ledger for 80%/100% lead usage and 7d/1d expiry notifications."""

    owner = models.ForeignKey('accounts.InstitutionOwner', on_delete=models.CASCADE, related_name='plan_alerts')
    subscription = models.ForeignKey(InstitutionSubscription, on_delete=models.CASCADE, null=True, blank=True, related_name='plan_alerts')
    alert_key = models.CharField(max_length=64, db_index=True)
    sent_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'plan_alert_logs'
        constraints = [
            models.UniqueConstraint(
                fields=['owner', 'subscription', 'alert_key'],
                name='uniq_owner_sub_alert_key',
            ),
        ]


class PaymentRecord(models.Model):
    STATUS_CHOICES = [
        ('pending', 'Pending'),
        ('paid', 'Paid'),
        ('failed', 'Failed'),
        ('refunded', 'Refunded'),
    ]
    owner = models.ForeignKey('accounts.InstitutionOwner', on_delete=models.CASCADE, null=True, blank=True, related_name='payments')
    subscription = models.ForeignKey(InstitutionSubscription, on_delete=models.SET_NULL, null=True, blank=True, related_name='payments')
    plan = models.ForeignKey(SubscriptionPlan, on_delete=models.SET_NULL, null=True, blank=True)
    amount_inr = models.IntegerField(default=0)
    payment_method = models.CharField(max_length=48, default='test_sandbox')
    gateway_provider = models.CharField(max_length=32, blank=True, default='', db_index=True)
    gateway_order_id = models.CharField(max_length=120, blank=True, default='', db_index=True)
    transaction_id = models.CharField(max_length=120, unique=True)
    utr_number = models.CharField(max_length=64, blank=True, default='')
    purpose = models.CharField(max_length=64, default='subscription', db_index=True)
    payer_name = models.CharField(max_length=160, blank=True, default='')
    payer_email = models.CharField(max_length=160, blank=True, default='')
    payer_phone = models.CharField(max_length=40, blank=True, default='')
    is_sandbox = models.BooleanField(default=True, db_index=True)
    metadata = models.JSONField(default=dict, blank=True)
    status = models.CharField(max_length=24, choices=STATUS_CHOICES, default='paid', db_index=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'payment_records'
        ordering = ['-created_at']


class InvoiceRecord(models.Model):
    payment = models.OneToOneField(PaymentRecord, on_delete=models.CASCADE, related_name='invoice')
    owner = models.ForeignKey('accounts.InstitutionOwner', on_delete=models.CASCADE, null=True, blank=True, related_name='invoices')
    invoice_number = models.CharField(max_length=64, unique=True)
    amount_inr = models.IntegerField(default=0)
    payer_name = models.CharField(max_length=160, blank=True, default='')
    payer_email = models.CharField(max_length=160, blank=True, default='')
    is_sandbox = models.BooleanField(default=True, db_index=True)
    issued_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'invoice_records'
        ordering = ['-issued_at']


class RefundRecord(models.Model):
    STATUS_CHOICES = [
        ('processed', 'Processed'),
        ('pending', 'Pending'),
    ]
    payment = models.ForeignKey(PaymentRecord, on_delete=models.CASCADE, related_name='refunds')
    amount_inr = models.IntegerField(default=0)
    reason = models.TextField(blank=True, default='')
    status = models.CharField(max_length=24, choices=STATUS_CHOICES, default='processed')
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'refund_records'
        ordering = ['-created_at']


class PlanSettingsConfig(models.Model):
    default_tier = models.CharField(max_length=48, default='free')
    default_trial_days = models.IntegerField(default=14)
    grace_period_days = models.IntegerField(default=7)
    reminder_days_before = models.JSONField(default=list, blank=True)
    tax_rate_percent = models.FloatField(default=18.0)
    tax_label = models.CharField(max_length=32, default='GST')
    invoice_prefix = models.CharField(max_length=32, default='AQ-INV-')
    invoice_next_seq = models.IntegerField(default=1001)
    checkout_mode = models.CharField(max_length=16, default='multi')  # 'single' | 'multi'
    auto_downgrade_to_free = models.BooleanField(default=True)
    updated_at = models.DateTimeField(auto_now=True)
    updated_by = models.CharField(max_length=160, blank=True, default='')

    class Meta:
        db_table = 'plan_settings_config'


class SubscriptionCoupon(models.Model):
    code = models.CharField(max_length=48, unique=True)
    discount_percent = models.IntegerField(default=0)
    discount_amount_inr = models.IntegerField(default=0)
    max_uses = models.IntegerField(default=100)
    used_count = models.IntegerField(default=0)
    valid_until = models.DateTimeField(null=True, blank=True)
    is_active = models.BooleanField(default=True, db_index=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'subscription_coupons'
        ordering = ['-created_at']


class SubscriptionHistory(models.Model):
    subscription = models.ForeignKey(InstitutionSubscription, on_delete=models.SET_NULL, null=True, blank=True, related_name='history')
    institution_name = models.CharField(max_length=255, blank=True, default='')
    action = models.CharField(max_length=48, db_index=True)
    previous_plan = models.CharField(max_length=120, blank=True, default='')
    new_plan = models.CharField(max_length=120, blank=True, default='')
    notes = models.TextField(blank=True, default='')
    actor = models.CharField(max_length=160, blank=True, default='Super Admin')
    created_at = models.DateTimeField(auto_now_add=True, db_index=True)

    class Meta:
        db_table = 'subscription_history'
        ordering = ['-created_at']


class PaymentGatewayConfig(models.Model):
    GATEWAY_CHOICES = [
        ('razorpay', 'Razorpay'),
        ('instamojo', 'Instamojo'),
        ('payu', 'PayU'),
        ('cashfree', 'Cashfree'),
        ('stripe', 'Stripe'),
        ('upi', 'UPI / Direct QR'),
    ]
    owner = models.ForeignKey('accounts.InstitutionOwner', on_delete=models.CASCADE, null=True, blank=True, related_name='payment_gateways')
    gateway = models.CharField(max_length=32, choices=GATEWAY_CHOICES, default='razorpay', db_index=True)
    display_name = models.CharField(max_length=120, default='Razorpay Live')
    is_active = models.BooleanField(default=False, db_index=True)
    is_default = models.BooleanField(default=False, db_index=True)
    is_sandbox = models.BooleanField(default=True)
    key_id = models.CharField(max_length=255, blank=True, default='')
    key_secret = models.CharField(max_length=255, blank=True, default='')
    salt = models.CharField(max_length=255, blank=True, default='')
    webhook_secret = models.CharField(max_length=255, blank=True, default='')
    upi_id = models.CharField(max_length=120, blank=True, default='')
    BENEFICIARY_CHOICES = [
        ('platform', 'AdmissionQuest Platform'),
        ('institution', 'Institution / School Account'),
        ('split', 'Platform + Institution Split'),
    ]
    beneficiary_type = models.CharField(max_length=24, choices=BENEFICIARY_CHOICES, default='platform')
    beneficiary_name = models.CharField(max_length=160, blank=True, default='')
    bank_name = models.CharField(max_length=120, blank=True, default='')
    account_number = models.CharField(max_length=64, blank=True, default='')
    ifsc_code = models.CharField(max_length=24, blank=True, default='')
    gstin = models.CharField(max_length=24, blank=True, default='')
    settlement_cycle = models.CharField(max_length=32, blank=True, default='T+2')
    supported_methods = models.JSONField(default=list, blank=True)
    validation_status = models.CharField(max_length=32, default='unverified')
    last_error = models.TextField(blank=True, default='')
    last_validated_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'payment_gateway_configs'
        ordering = ['-is_default', '-is_active', '-updated_at']


class ViewTrackingSetting(models.Model):
    """Live Super Admin configuration for unique view tracking (daily IP cap 1..1000)."""
    key = models.CharField(max_length=64, primary_key=True, default='default')
    daily_ip_limit = models.PositiveIntegerField(default=20)
    updated_by = models.CharField(max_length=160, blank=True, default='')
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'view_tracking_settings'

    def __str__(self) -> str:
        return f'{self.key}={self.daily_ip_limit}'


class InstitutionDailyView(models.Model):
    """Unique daily view log for Colleges and Boarding Schools using httpOnly vid cookie and HMAC-hashed IP."""
    entity_type = models.CharField(max_length=24, db_index=True)  # 'college' or 'boarding_school'
    entity_id = models.PositiveIntegerField(db_index=True)
    vid = models.CharField(max_length=64, db_index=True)
    ip_hash = models.CharField(max_length=64, db_index=True)
    view_date = models.DateField(default=timezone.localdate, db_index=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'institution_daily_views'
        constraints = [
            models.UniqueConstraint(
                fields=['entity_type', 'entity_id', 'vid', 'view_date'],
                name='uniq_aq_inst_daily_vid',
            ),
        ]
        indexes = [
            models.Index(
                fields=['entity_type', 'entity_id', 'view_date', 'ip_hash'],
                name='idv_ent_date_ip_idx',
            ),
            models.Index(fields=['view_date'], name='idv_view_date_idx'),
        ]

    def __str__(self) -> str:
        return f'{self.entity_type}:{self.entity_id} {self.view_date}'

