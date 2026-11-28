from django.db import models


class FeaturedCollege(models.Model):
    college = models.ForeignKey('colleges.College', on_delete=models.CASCADE, related_name='featured_sections')
    badge = models.CharField(max_length=100, default='Featured')
    highlight_text = models.CharField(max_length=255, blank=True)
    order = models.IntegerField(default=0)
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['order', '-created_at']

    def __str__(self):
        return f"Featured: {self.college.name} (Order: {self.order})"


class TransparentRanking(models.Model):
    college = models.ForeignKey('colleges.College', on_delete=models.CASCADE, related_name='transparent_ranking_sections')
    rank_display = models.CharField(max_length=50, default='#1')
    metric_label = models.CharField(max_length=100, default='Overall Score')
    metric_value = models.CharField(max_length=50, default='98.5 / 100')
    badge = models.CharField(max_length=100, blank=True, default='Verified Metric')
    order = models.IntegerField(default=0)
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['order', '-created_at']

    def __str__(self):
        return f"{self.rank_display} - {self.college.name}"


class TopColleges(models.Model):
    college = models.ForeignKey('colleges.College', on_delete=models.CASCADE, related_name='top_colleges_sections')
    stream = models.CharField(max_length=100, default='Engineering') # Engineering, Management
    badge = models.CharField(max_length=100, default='Top Choice')
    order = models.IntegerField(default=0)
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['order', '-created_at']

    def __str__(self):
        return f"Top ({self.stream}): {self.college.name}"


class Trending(models.Model):
    college = models.ForeignKey('colleges.College', on_delete=models.CASCADE, related_name='trending_sections')
    badge = models.CharField(max_length=100, default='High Placement')
    views_or_applicants = models.CharField(max_length=100, blank=True, default='14.2k views this week')
    order = models.IntegerField(default=0)
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['order', '-created_at']

    def __str__(self):
        return f"Trending: {self.college.name} (Badge: {self.badge})"


class Testimonial(models.Model):
    student_name = models.CharField(max_length=255)
    college = models.ForeignKey('colleges.College', on_delete=models.SET_NULL, null=True, blank=True, related_name='testimonials')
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
        ordering = ['order', '-created_at']

    def __str__(self):
        return f"Testimonial from {self.student_name} ({self.stream})"


class NewsBlog(models.Model):
    title = models.CharField(max_length=255)
    slug = models.SlugField(max_length=255, unique=True)
    category = models.CharField(max_length=100, default='Admissions 2027')
    snippet = models.TextField(blank=True)
    content = models.TextField(blank=True)
    image = models.ImageField(upload_to='blogs/', blank=True, null=True)
    image_url = models.CharField(max_length=1000, blank=True)
    author = models.CharField(max_length=100, default='AdmissionQuest Editorial Team')
    read_time = models.CharField(max_length=50, default='4 min read')
    published_at = models.DateTimeField(auto_now_add=True)
    order = models.IntegerField(default=0)
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['order', '-published_at']

    def __str__(self):
        return self.title
