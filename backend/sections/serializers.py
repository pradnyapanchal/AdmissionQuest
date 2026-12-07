from rest_framework import serializers
from colleges.serializers import CollegeListSerializer, BoardingSchoolListSerializer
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
)


class HomepageContentSerializer(serializers.ModelSerializer):
    class Meta:
        model = HomepageContent
        fields = '__all__'


class FeaturedInstitutionSerializer(serializers.ModelSerializer):
    college_data = CollegeListSerializer(source='college', read_only=True)
    boarding_school_data = BoardingSchoolListSerializer(source='boarding_school', read_only=True)

    class Meta:
        model = FeaturedInstitution
        fields = '__all__'


class RecommendedInstitutionSerializer(serializers.ModelSerializer):
    college_data = CollegeListSerializer(source='college', read_only=True)
    boarding_school_data = BoardingSchoolListSerializer(source='boarding_school', read_only=True)

    class Meta:
        model = RecommendedInstitution
        fields = '__all__'


class TransparentRankingSerializer(serializers.ModelSerializer):
    college_data = CollegeListSerializer(source='college', read_only=True)
    boarding_school_data = BoardingSchoolListSerializer(source='boarding_school', read_only=True)

    class Meta:
        model = TransparentRanking
        fields = '__all__'


class EntranceExamItemSerializer(serializers.ModelSerializer):
    class Meta:
        model = EntranceExamItem
        fields = '__all__'


class NewsBlogSerializer(serializers.ModelSerializer):
    class Meta:
        model = NewsBlog
        fields = '__all__'
        extra_kwargs = {
            'slug': {'required': False, 'allow_blank': True},
        }


class HomepageQnASerializer(serializers.ModelSerializer):
    class Meta:
        model = HomepageQnA
        fields = '__all__'


class HomepageFAQSerializer(serializers.ModelSerializer):
    class Meta:
        model = HomepageFAQ
        fields = '__all__'


class TestimonialSerializer(serializers.ModelSerializer):
    college_name = serializers.CharField(source='college.name', read_only=True)
    boarding_school_name = serializers.CharField(source='boarding_school.name', read_only=True)

    class Meta:
        model = Testimonial
        fields = '__all__'


class ListingPageSEOSerializer(serializers.ModelSerializer):
    class Meta:
        model = ListingPageSEO
        fields = '__all__'


class SlugRedirectSerializer(serializers.ModelSerializer):
    class Meta:
        model = SlugRedirect
        fields = '__all__'


class SeoTemplateSerializer(serializers.ModelSerializer):
    class Meta:
        model = SeoTemplate
        fields = '__all__'


class SeoVersionSerializer(serializers.ModelSerializer):
    class Meta:
        model = SeoVersion
        fields = '__all__'


class WebVitalsLogSerializer(serializers.ModelSerializer):
    class Meta:
        model = WebVitalsLog
        fields = '__all__'


class LandingPageVersionSerializer(serializers.ModelSerializer):
    class Meta:
        model = LandingPageVersion
        fields = '__all__'


class TopRankingListSerializer(serializers.ModelSerializer):
    institutions = serializers.JSONField(source='items', required=False)

    class Meta:
        model = TopRankingList
        fields = '__all__'


class EditorialContentSerializer(serializers.ModelSerializer):
    class Meta:
        model = EditorialContent
        fields = '__all__'
