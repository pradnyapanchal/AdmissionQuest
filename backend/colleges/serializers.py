from rest_framework import serializers
from .models import (
    College, Contact, Location, Course, Fee, Placement, Cutoff,
    Faculty, Scholarship, GalleryImage, SocialLink, PDFDocument, FAQ, Review, CounsellingLead
)


class ContactSerializer(serializers.ModelSerializer):
    class Meta:
        model = Contact
        fields = ['id', 'college', 'address', 'pincode', 'phones', 'emails', 'website', 'created_at', 'updated_at']
        read_only_fields = ['id', 'created_at', 'updated_at']


class LocationSerializer(serializers.ModelSerializer):
    class Meta:
        model = Location
        fields = ['id', 'college', 'latitude', 'longitude', 'map_url', 'created_at', 'updated_at']
        read_only_fields = ['id', 'created_at', 'updated_at']


class CourseSerializer(serializers.ModelSerializer):
    class Meta:
        model = Course
        fields = [
            'id', 'college', 'name', 'level', 'stream', 'duration',
            'study_mode', 'seats', 'fees', 'fee_min_value', 'fee_max_value',
            'eligibility', 'exams', 'created_at', 'updated_at'
        ]
        read_only_fields = ['id', 'created_at', 'updated_at']


class FeeSerializer(serializers.ModelSerializer):
    class Meta:
        model = Fee
        fields = [
            'id', 'college', 'course_name', 'level', 'stream',
            'fee_type', 'fee_label', 'amount_text', 'amount_rupees',
            'period', 'source', 'created_at', 'updated_at'
        ]
        read_only_fields = ['id', 'created_at', 'updated_at']


class PlacementSerializer(serializers.ModelSerializer):
    class Meta:
        model = Placement
        fields = [
            'id', 'college', 'year', 'average_package', 'highest_package',
            'median_package', 'total_offers', 'companies_count',
            'top_recruiters', 'raw_data', 'created_at', 'updated_at'
        ]
        read_only_fields = ['id', 'created_at', 'updated_at']


class CutoffSerializer(serializers.ModelSerializer):
    class Meta:
        model = Cutoff
        fields = [
            'id', 'college', 'course_name', 'exam_name', 'category',
            'round', 'opening_rank', 'closing_rank', 'year',
            'created_at', 'updated_at'
        ]
        read_only_fields = ['id', 'created_at', 'updated_at']


class FacultySerializer(serializers.ModelSerializer):
    class Meta:
        model = Faculty
        fields = [
            'id', 'college', 'name', 'role', 'department',
            'qualification', 'experience', 'photo', 'photo_url',
            'created_at', 'updated_at'
        ]
        read_only_fields = ['id', 'created_at', 'updated_at']


class ScholarshipSerializer(serializers.ModelSerializer):
    class Meta:
        model = Scholarship
        fields = [
            'id', 'college', 'name', 'amount_text', 'eligibility',
            'selection_procedure', 'source', 'created_at', 'updated_at'
        ]
        read_only_fields = ['id', 'created_at', 'updated_at']


class GalleryImageSerializer(serializers.ModelSerializer):
    class Meta:
        model = GalleryImage
        fields = [
            'id', 'college', 'image', 'url', 'caption', 'kind',
            'created_at', 'updated_at'
        ]
        read_only_fields = ['id', 'created_at', 'updated_at']


class SocialLinkSerializer(serializers.ModelSerializer):
    class Meta:
        model = SocialLink
        fields = ['id', 'college', 'platform', 'url', 'created_at', 'updated_at']
        read_only_fields = ['id', 'created_at', 'updated_at']


class PDFDocumentSerializer(serializers.ModelSerializer):
    class Meta:
        model = PDFDocument
        fields = ['id', 'college', 'title', 'file', 'url', 'category', 'created_at', 'updated_at']
        read_only_fields = ['id', 'created_at', 'updated_at']


class FAQSerializer(serializers.ModelSerializer):
    class Meta:
        model = FAQ
        fields = ['id', 'college', 'question', 'answer', 'created_at', 'updated_at']
        read_only_fields = ['id', 'created_at', 'updated_at']


class ReviewSerializer(serializers.ModelSerializer):
    class Meta:
        model = Review
        fields = ['id', 'college', 'author', 'rating', 'comment', 'date', 'created_at', 'updated_at']
        read_only_fields = ['id', 'created_at', 'updated_at']


class CounsellingLeadSerializer(serializers.ModelSerializer):
    class Meta:
        model = CounsellingLead
        fields = ['id', 'name', 'phone', 'email', 'stream', 'target_college', 'state', 'message', 'created_at']
        read_only_fields = ['id', 'created_at']


class CollegeListSerializer(serializers.ModelSerializer):
    contact = serializers.SerializerMethodField()
    courses_count = serializers.IntegerField(source='courses.count', read_only=True)
    avg_package = serializers.SerializerMethodField()
    highest_package = serializers.SerializerMethodField()
    fee_display = serializers.SerializerMethodField()

    class Meta:
        model = College
        fields = [
            'id', 'name', 'short_name', 'slug', 'stream', 'institution_type',
            'city', 'state', 'ownership', 'established', 'rating', 'reviews_count',
            'nirf_listing', 'careers360_rating', 'naac_grade', 'hostel',
            'logo', 'logo_url', 'cover_image', 'cover_url',
            'contact', 'courses_count', 'avg_package', 'highest_package', 'fee_display',
            'created_at', 'updated_at'
        ]

    def get_contact(self, obj):
        if hasattr(obj, 'contact'):
            return {
                'phones': obj.contact.phones,
                'emails': obj.contact.emails,
                'website': obj.contact.website,
                'address': obj.contact.address,
            }
        return None

    def get_avg_package(self, obj):
        p = obj.placements.first()
        return p.average_package if p else None

    def get_highest_package(self, obj):
        p = obj.placements.first()
        return p.highest_package if p else None

    def get_fee_display(self, obj):
        c = obj.courses.filter(fees__isnull=False).exclude(fees='').first()
        if c:
            return c.fees
        f = obj.fees.first()
        return f.amount_text if f else "Fee on request"


class CollegeDetailSerializer(serializers.ModelSerializer):
    contact = ContactSerializer(read_only=True)
    location = LocationSerializer(read_only=True)
    courses = CourseSerializer(many=True, read_only=True)
    fees = FeeSerializer(many=True, read_only=True)
    placements = PlacementSerializer(many=True, read_only=True)
    cutoffs = CutoffSerializer(many=True, read_only=True)
    faculty_members = FacultySerializer(many=True, read_only=True)
    scholarships = ScholarshipSerializer(many=True, read_only=True)
    gallery_images = GalleryImageSerializer(many=True, read_only=True)
    social_links = SocialLinkSerializer(many=True, read_only=True)
    pdf_documents = PDFDocumentSerializer(many=True, read_only=True)
    faqs = FAQSerializer(many=True, read_only=True)
    reviews = ReviewSerializer(many=True, read_only=True)

    class Meta:
        model = College
        fields = '__all__'


class CollegeCreateUpdateSerializer(serializers.ModelSerializer):
    class Meta:
        model = College
        fields = '__all__'
        extra_kwargs = {
            'slug': {'required': False},
        }
