from rest_framework import serializers
from .models import FeaturedCollege, TransparentRanking, TopColleges, Trending, Testimonial, NewsBlog
from colleges.serializers import CollegeListSerializer


class FeaturedCollegeSerializer(serializers.ModelSerializer):
    college_detail = CollegeListSerializer(source='college', read_only=True)

    class Meta:
        model = FeaturedCollege
        fields = ['id', 'college', 'college_detail', 'badge', 'highlight_text', 'order', 'is_active', 'created_at', 'updated_at']


class TransparentRankingSerializer(serializers.ModelSerializer):
    college_detail = CollegeListSerializer(source='college', read_only=True)

    class Meta:
        model = TransparentRanking
        fields = ['id', 'college', 'college_detail', 'rank_display', 'metric_label', 'metric_value', 'badge', 'order', 'is_active', 'created_at', 'updated_at']


class TopCollegesSerializer(serializers.ModelSerializer):
    college_detail = CollegeListSerializer(source='college', read_only=True)

    class Meta:
        model = TopColleges
        fields = ['id', 'college', 'college_detail', 'stream', 'badge', 'order', 'is_active', 'created_at', 'updated_at']


class TrendingSerializer(serializers.ModelSerializer):
    college_detail = CollegeListSerializer(source='college', read_only=True)

    class Meta:
        model = Trending
        fields = ['id', 'college', 'college_detail', 'badge', 'views_or_applicants', 'order', 'is_active', 'created_at', 'updated_at']


class TestimonialSerializer(serializers.ModelSerializer):
    college_detail = CollegeListSerializer(source='college', read_only=True)

    class Meta:
        model = Testimonial
        fields = ['id', 'student_name', 'college', 'college_detail', 'course_or_role', 'stream', 'quote', 'rating', 'avatar', 'order', 'is_active', 'created_at', 'updated_at']


class NewsBlogSerializer(serializers.ModelSerializer):
    class Meta:
        model = NewsBlog
        fields = ['id', 'title', 'slug', 'category', 'snippet', 'content', 'image', 'image_url', 'author', 'read_time', 'published_at', 'order', 'is_active', 'created_at', 'updated_at']
