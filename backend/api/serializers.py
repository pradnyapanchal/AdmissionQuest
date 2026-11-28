from rest_framework import serializers
from .models import Institution, Course, FacultyMember, Review, CounsellingLead


class CourseSerializer(serializers.ModelSerializer):
    class Meta:
        model = Course
        fields = [
            'id', 'name', 'degree', 'level', 'branch', 'specialisation',
            'duration', 'annual_fee', 'seats', 'eligibility', 'exam_accepted',
            'last_cutoff', 'cutoffs_by_year', 'mode', 'research_areas',
            'fellowship_or_stipend', 'supervisor_required', 'intake_per_year'
        ]


class FacultyMemberSerializer(serializers.ModelSerializer):
    class Meta:
        model = FacultyMember
        fields = ['name', 'role', 'qualification', 'experience', 'photo']


class ReviewSerializer(serializers.ModelSerializer):
    class Meta:
        model = Review
        fields = ['id', 'author', 'role', 'date', 'rating', 'comment', 'status']


class InstitutionSerializer(serializers.ModelSerializer):
    courses = CourseSerializer(many=True, read_only=True)
    faculty = FacultyMemberSerializer(many=True, read_only=True)
    reviews = ReviewSerializer(many=True, read_only=True)
    fee_range = serializers.SerializerMethodField()

    class Meta:
        model = Institution
        fields = [
            'id', 'slug', 'name', 'short_name', 'category', 'ownership',
            'established_year', 'city', 'state', 'address', 'phone', 'email',
            'website', 'rating', 'review_count', 'rating_breakdown', 'verified',
            'admissions_open', 'featured', 'recommended', 'completeness_score',
            'approval_status', 'logo', 'cover_image', 'gallery', 'videos',
            'naac_grade', 'nirf_rank', 'aicte_approved', 'nba_accredited',
            'campus_size', 'affiliated_university', 'hostel_available',
            'hostel_fee_per_year', 'fee_range', 'average_package', 'highest_package',
            'median_package', 'placement_percentage', 'top_recruiters',
            'placement_history', 'board', 'gender', 'classes_offered',
            'daily_routine', 'class_wise_fees', 'academic_results', 'about',
            'highlights', 'facilities', 'admission_process', 'important_dates',
            'scholarships', 'student_faculty_ratio', 'faqs', 'courses', 'faculty',
            'reviews', 'created_at', 'updated_at'
        ]

    def get_fee_range(self, obj):
        return {'min': obj.fee_min, 'max': obj.fee_max}


class CounsellingLeadSerializer(serializers.ModelSerializer):
    class Meta:
        model = CounsellingLead
        fields = [
            'id', 'name', 'phone', 'email', 'category', 'state', 'session',
            'consent', 'institution_name', 'course_name', 'level', 'created_at'
        ]
        read_only_fields = ['id', 'created_at']
