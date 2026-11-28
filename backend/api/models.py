from django.db import models


class Institution(models.Model):
    CATEGORY_CHOICES = [
        ('boarding_school', 'Boarding School'),
        ('engineering_college', 'Engineering College'),
        ('management_college', 'Management College'),
    ]

    OWNERSHIP_CHOICES = [
        ('Government', 'Government'),
        ('Private', 'Private'),
        ('Autonomous', 'Autonomous'),
    ]

    id = models.CharField(max_length=100, primary_key=True)
    slug = models.SlugField(max_length=255, unique=True)
    name = models.CharField(max_length=255)
    short_name = models.CharField(max_length=50)
    category = models.CharField(max_length=50, choices=CATEGORY_CHOICES)
    ownership = models.CharField(max_length=50, choices=OWNERSHIP_CHOICES)
    established_year = models.IntegerField()
    city = models.CharField(max_length=100)
    state = models.CharField(max_length=100)
    address = models.TextField()
    phone = models.CharField(max_length=50)
    email = models.EmailField()
    website = models.URLField(max_length=500)
    rating = models.FloatField(default=4.5)
    review_count = models.IntegerField(default=0)
    rating_breakdown = models.JSONField(default=dict, blank=True)
    verified = models.BooleanField(default=True)
    admissions_open = models.BooleanField(default=True)
    featured = models.BooleanField(default=False)
    recommended = models.BooleanField(default=False)
    completeness_score = models.IntegerField(default=90)
    approval_status = models.CharField(max_length=20, default='approved')
    logo = models.TextField(blank=True)
    cover_image = models.TextField(blank=True)
    gallery = models.JSONField(default=list, blank=True)
    videos = models.JSONField(default=list, blank=True)
    naac_grade = models.CharField(max_length=20, blank=True, null=True)
    nirf_rank = models.IntegerField(blank=True, null=True)
    aicte_approved = models.BooleanField(default=True)
    nba_accredited = models.BooleanField(default=False)
    campus_size = models.CharField(max_length=100, blank=True)
    affiliated_university = models.CharField(max_length=255, blank=True)
    hostel_available = models.BooleanField(default=True)
    hostel_fee_per_year = models.IntegerField(blank=True, null=True)
    fee_min = models.IntegerField(default=0)
    fee_max = models.IntegerField(default=0)
    average_package = models.FloatField(blank=True, null=True)
    highest_package = models.FloatField(blank=True, null=True)
    median_package = models.FloatField(blank=True, null=True)
    placement_percentage = models.IntegerField(blank=True, null=True)
    top_recruiters = models.JSONField(default=list, blank=True)
    placement_history = models.JSONField(default=list, blank=True)

    # Boarding Schools
    board = models.JSONField(default=list, blank=True)
    gender = models.CharField(max_length=50, blank=True)
    classes_offered = models.CharField(max_length=100, blank=True)
    daily_routine = models.JSONField(default=list, blank=True)
    class_wise_fees = models.JSONField(default=list, blank=True)
    academic_results = models.JSONField(default=list, blank=True)

    # Common Details
    about = models.TextField(blank=True)
    highlights = models.JSONField(default=list, blank=True)
    facilities = models.JSONField(default=list, blank=True)
    admission_process = models.JSONField(default=list, blank=True)
    important_dates = models.JSONField(default=list, blank=True)
    scholarships = models.JSONField(default=list, blank=True)
    student_faculty_ratio = models.CharField(max_length=50, blank=True)
    faqs = models.JSONField(default=list, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return self.name


class Course(models.Model):
    LEVEL_CHOICES = [
        ('undergraduate', 'Undergraduate'),
        ('postgraduate', 'Postgraduate'),
        ('diploma', 'Diploma'),
        ('doctoral', 'Doctoral'),
    ]

    MODE_CHOICES = [
        ('Full-time', 'Full-time'),
        ('Part-time', 'Part-time'),
        ('Both', 'Both'),
    ]

    id = models.CharField(max_length=100, primary_key=True)
    institution = models.ForeignKey(Institution, related_name='courses', on_delete=models.CASCADE)
    name = models.CharField(max_length=255)
    degree = models.CharField(max_length=100)
    level = models.CharField(max_length=50, choices=LEVEL_CHOICES)
    branch = models.CharField(max_length=100, blank=True, null=True)
    specialisation = models.CharField(max_length=255, blank=True, null=True)
    duration = models.CharField(max_length=50)
    annual_fee = models.IntegerField(default=0)
    seats = models.IntegerField(default=60)
    eligibility = models.TextField()
    exam_accepted = models.JSONField(default=list, blank=True)
    last_cutoff = models.CharField(max_length=150, blank=True, null=True)
    cutoffs_by_year = models.JSONField(default=dict, blank=True)

    # Doctoral Specific Fields
    mode = models.CharField(max_length=50, choices=MODE_CHOICES, blank=True, null=True)
    research_areas = models.JSONField(default=list, blank=True)
    fellowship_or_stipend = models.CharField(max_length=255, blank=True, null=True)
    supervisor_required = models.BooleanField(default=False)
    intake_per_year = models.IntegerField(blank=True, null=True)

    def __str__(self):
        return f"{self.name} ({self.level}) - {self.institution.name}"


class FacultyMember(models.Model):
    institution = models.ForeignKey(Institution, related_name='faculty', on_delete=models.CASCADE)
    name = models.CharField(max_length=255)
    role = models.CharField(max_length=255)
    qualification = models.CharField(max_length=255)
    experience = models.CharField(max_length=100)
    photo = models.TextField(blank=True, null=True)

    def __str__(self):
        return f"{self.name} - {self.institution.name}"


class Review(models.Model):
    institution = models.ForeignKey(Institution, related_name='reviews', on_delete=models.CASCADE)
    author = models.CharField(max_length=255)
    role = models.CharField(max_length=255)
    date = models.CharField(max_length=100)
    rating = models.FloatField()
    comment = models.TextField()
    status = models.CharField(max_length=20, default='approved')

    def __str__(self):
        return f"{self.author} ({self.rating}*) on {self.institution.name}"


class CounsellingLead(models.Model):
    name = models.CharField(max_length=255)
    phone = models.CharField(max_length=50)
    email = models.EmailField()
    category = models.CharField(max_length=100)
    state = models.CharField(max_length=100)
    session = models.CharField(max_length=50, default='2027–28')
    consent = models.BooleanField(default=True)
    institution_name = models.CharField(max_length=255, blank=True, null=True)
    course_name = models.CharField(max_length=255, blank=True, null=True)
    level = models.CharField(max_length=50, blank=True, null=True)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.name} ({self.category}, {self.state}) - {self.created_at.strftime('%Y-%m-%d %H:%M')}"
