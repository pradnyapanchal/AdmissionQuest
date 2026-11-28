from django.db import models


class College(models.Model):
    STREAM_CHOICES = [
        ('Engineering', 'Engineering'),
        ('Management', 'Management'),
        ('Boarding School', 'Boarding School'),
    ]

    INSTITUTION_TYPE_CHOICES = [
        ('college', 'College'),
        ('school', 'School'),
        ('university', 'University'),
        ('institute', 'Institute'),
    ]

    name = models.CharField(max_length=255, db_index=True)
    short_name = models.CharField(max_length=100, blank=True)
    slug = models.SlugField(max_length=255, unique=True, db_index=True)
    stream = models.CharField(max_length=100, default='Engineering', db_index=True)
    institution_type = models.CharField(max_length=100, default='college')
    city = models.CharField(max_length=100, db_index=True)
    state = models.CharField(max_length=100, db_index=True)
    ownership = models.CharField(max_length=100, blank=True, default='Public/Govt')
    established = models.CharField(max_length=50, blank=True)
    campus_size = models.CharField(max_length=100, blank=True)
    student_count = models.CharField(max_length=100, blank=True)
    faculty_count = models.CharField(max_length=100, blank=True)
    gender = models.CharField(max_length=50, blank=True, default='Co-ed')
    rating = models.FloatField(default=4.5)
    reviews_count = models.IntegerField(default=0)
    nirf_listing = models.CharField(max_length=255, blank=True)
    careers360_rating = models.CharField(max_length=50, blank=True)
    naac_grade = models.CharField(max_length=50, blank=True)
    about = models.TextField(blank=True)
    
    # Accommodation / Facilities
    hostel = models.BooleanField(default=False)
    boys_hostel = models.BooleanField(default=False)
    girls_hostel = models.BooleanField(default=False)
    hostel_details = models.JSONField(default=list, blank=True)
    highlights = models.JSONField(default=list, blank=True)
    approvals_mentioned = models.JSONField(default=list, blank=True)
    streams_offered = models.JSONField(default=list, blank=True)
    levels_offered = models.JSONField(default=list, blank=True)
    facilities = models.JSONField(default=list, blank=True)
    
    # Media
    logo = models.ImageField(upload_to='logos/', blank=True, null=True)
    logo_url = models.CharField(max_length=1000, blank=True)
    cover_image = models.ImageField(upload_to='covers/', blank=True, null=True)
    cover_url = models.CharField(max_length=1000, blank=True)

    # Timestamps
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-rating', 'name']
        indexes = [
            models.Index(fields=['name']),
            models.Index(fields=['city']),
            models.Index(fields=['state']),
            models.Index(fields=['stream']),
            models.Index(fields=['slug']),
        ]

    def __str__(self):
        return f"{self.name} ({self.stream})"


class Contact(models.Model):
    college = models.OneToOneField(College, on_delete=models.CASCADE, related_name='contact')
    address = models.TextField(blank=True)
    pincode = models.CharField(max_length=20, blank=True)
    phones = models.JSONField(default=list, blank=True)
    emails = models.JSONField(default=list, blank=True)
    website = models.URLField(max_length=500, blank=True, null=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return f"Contact for {self.college.name}"


class Location(models.Model):
    college = models.OneToOneField(College, on_delete=models.CASCADE, related_name='location')
    latitude = models.FloatField(null=True, blank=True)
    longitude = models.FloatField(null=True, blank=True)
    map_url = models.CharField(max_length=1000, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return f"Location for {self.college.name} ({self.latitude}, {self.longitude})"


class Course(models.Model):
    college = models.ForeignKey(College, on_delete=models.CASCADE, related_name='courses')
    name = models.CharField(max_length=255)
    level = models.CharField(max_length=100, default='UG') # UG, PG, Doctorate, Diploma, Certificate
    stream = models.CharField(max_length=100, default='Engineering')
    duration = models.CharField(max_length=100, blank=True)
    study_mode = models.CharField(max_length=100, blank=True)
    seats = models.CharField(max_length=50, blank=True)
    fees = models.CharField(max_length=100, blank=True)
    fee_min_value = models.BigIntegerField(null=True, blank=True)
    fee_max_value = models.BigIntegerField(null=True, blank=True)
    eligibility = models.TextField(blank=True)
    exams = models.JSONField(default=list, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['level', 'name']

    def __str__(self):
        return f"{self.name} - {self.college.short_name or self.college.name}"


class Fee(models.Model):
    college = models.ForeignKey(College, on_delete=models.CASCADE, related_name='fees')
    course_name = models.CharField(max_length=255, blank=True)
    level = models.CharField(max_length=100, blank=True)
    stream = models.CharField(max_length=100, blank=True)
    fee_type = models.CharField(max_length=100, blank=True)
    fee_label = models.CharField(max_length=100, blank=True)
    amount_text = models.CharField(max_length=255, blank=True)
    amount_rupees = models.BigIntegerField(null=True, blank=True)
    period = models.CharField(max_length=100, blank=True)
    source = models.CharField(max_length=255, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return f"{self.fee_label or self.course_name}: {self.amount_text} ({self.college.name})"


class Placement(models.Model):
    college = models.ForeignKey(College, on_delete=models.CASCADE, related_name='placements')
    year = models.CharField(max_length=50, blank=True)
    average_package = models.CharField(max_length=50, blank=True)
    highest_package = models.CharField(max_length=50, blank=True)
    median_package = models.CharField(max_length=50, blank=True)
    total_offers = models.IntegerField(null=True, blank=True)
    companies_count = models.IntegerField(null=True, blank=True)
    top_recruiters = models.JSONField(default=list, blank=True)
    raw_data = models.JSONField(default=dict, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return f"Placements {self.year} - {self.college.name}"


class Cutoff(models.Model):
    college = models.ForeignKey(College, on_delete=models.CASCADE, related_name='cutoffs')
    course_name = models.CharField(max_length=255, blank=True)
    exam_name = models.CharField(max_length=100, blank=True)
    category = models.CharField(max_length=100, blank=True)
    round = models.CharField(max_length=50, blank=True)
    opening_rank = models.CharField(max_length=50, blank=True)
    closing_rank = models.CharField(max_length=50, blank=True)
    year = models.CharField(max_length=50, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return f"{self.exam_name} Cutoff: {self.course_name} ({self.college.name})"


class Faculty(models.Model):
    college = models.ForeignKey(College, on_delete=models.CASCADE, related_name='faculty_members')
    name = models.CharField(max_length=255)
    role = models.CharField(max_length=255, blank=True)
    department = models.CharField(max_length=255, blank=True)
    qualification = models.CharField(max_length=255, blank=True)
    experience = models.CharField(max_length=100, blank=True)
    photo = models.ImageField(upload_to='faculty/', blank=True, null=True)
    photo_url = models.CharField(max_length=1000, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return f"{self.name} - {self.role} ({self.college.name})"


class Scholarship(models.Model):
    college = models.ForeignKey(College, on_delete=models.CASCADE, related_name='scholarships')
    name = models.CharField(max_length=255)
    amount_text = models.CharField(max_length=255, blank=True)
    eligibility = models.TextField(blank=True)
    selection_procedure = models.TextField(blank=True)
    source = models.CharField(max_length=255, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return f"{self.name} ({self.college.name})"


class GalleryImage(models.Model):
    college = models.ForeignKey(College, on_delete=models.CASCADE, related_name='gallery_images')
    image = models.ImageField(upload_to='gallery/', blank=True, null=True)
    url = models.CharField(max_length=1000, blank=True)
    caption = models.CharField(max_length=255, blank=True)
    kind = models.CharField(max_length=50, default='photo') # photo, campus, lab, event, hostel, logo
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return f"Gallery image for {self.college.name} ({self.kind})"


class SocialLink(models.Model):
    college = models.ForeignKey(College, on_delete=models.CASCADE, related_name='social_links')
    platform = models.CharField(max_length=50) # website, linkedin, facebook, twitter, youtube, instagram
    url = models.URLField(max_length=500)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return f"{self.platform}: {self.url} ({self.college.name})"


class PDFDocument(models.Model):
    college = models.ForeignKey(College, on_delete=models.CASCADE, related_name='pdf_documents')
    title = models.CharField(max_length=255)
    file = models.FileField(upload_to='documents/', blank=True, null=True)
    url = models.CharField(max_length=1000, blank=True)
    category = models.CharField(max_length=100, blank=True) # brochure, fee_structure, admission_policy
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return f"{self.title} ({self.college.name})"


class FAQ(models.Model):
    college = models.ForeignKey(College, on_delete=models.CASCADE, related_name='faqs')
    question = models.TextField()
    answer = models.TextField()
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return f"FAQ: {self.question[:40]}... ({self.college.name})"


class Review(models.Model):
    college = models.ForeignKey(College, on_delete=models.CASCADE, related_name='reviews')
    author = models.CharField(max_length=255)
    rating = models.FloatField(default=5.0)
    comment = models.TextField()
    date = models.CharField(max_length=100, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return f"Review by {self.author} for {self.college.name}"


class CounsellingLead(models.Model):
    name = models.CharField(max_length=255)
    phone = models.CharField(max_length=50)
    email = models.EmailField()
    stream = models.CharField(max_length=100, blank=True)
    target_college = models.CharField(max_length=255, blank=True)
    state = models.CharField(max_length=100, blank=True)
    message = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"Lead: {self.name} ({self.phone}) - {self.stream}"
