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
    site_config = serializers.SerializerMethodField()

    class Meta:
        model = HomepageContent
        fields = '__all__'

    def get_site_config(self, obj):
        ci = obj.course_images if isinstance(obj.course_images, dict) else {}
        cfg = ci.get('_site_config')
        return cfg if isinstance(cfg, dict) else {}

    def update(self, instance, validated_data):
        raw_sc = self.initial_data.get('site_config') if isinstance(self.initial_data, dict) else None
        inst = super().update(instance, validated_data)
        if isinstance(raw_sc, dict):
            ci = dict(inst.course_images) if isinstance(inst.course_images, dict) else {}
            ci['_site_config'] = raw_sc
            inst.course_images = ci
            inst.save(update_fields=['course_images', 'updated_at'])
        return inst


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
    institutions = serializers.JSONField(source='items', read_only=True)

    class Meta:
        model = TopRankingList
        fields = '__all__'


class EditorialContentSerializer(serializers.ModelSerializer):
    class Meta:
        model = EditorialContent
        fields = '__all__'
