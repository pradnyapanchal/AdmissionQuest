from rest_framework import viewsets, views
from rest_framework.response import Response
from .models import (
    FeaturedCollege, TransparentRanking, TopColleges, Trending, Testimonial, NewsBlog
)
from .serializers import (
    FeaturedCollegeSerializer,
    TransparentRankingSerializer,
    TopCollegesSerializer,
    TrendingSerializer,
    TestimonialSerializer,
    NewsBlogSerializer,
)
from accounts.permissions import IsSuperUserOrReadOnly


class FeaturedCollegeViewSet(viewsets.ModelViewSet):
    queryset = FeaturedCollege.objects.all().select_related('college').order_by('order')
    serializer_class = FeaturedCollegeSerializer
    permission_classes = [IsSuperUserOrReadOnly]


class TransparentRankingViewSet(viewsets.ModelViewSet):
    queryset = TransparentRanking.objects.all().select_related('college').order_by('order')
    serializer_class = TransparentRankingSerializer
    permission_classes = [IsSuperUserOrReadOnly]


class TopCollegesViewSet(viewsets.ModelViewSet):
    queryset = TopColleges.objects.all().select_related('college').order_by('order')
    serializer_class = TopCollegesSerializer
    permission_classes = [IsSuperUserOrReadOnly]

    def get_queryset(self):
        qs = super().get_queryset()
        stream = self.request.query_params.get('stream')
        if stream:
            qs = qs.filter(stream__iexact=stream)
        return qs


class TrendingViewSet(viewsets.ModelViewSet):
    queryset = Trending.objects.all().select_related('college').order_by('order')
    serializer_class = TrendingSerializer
    permission_classes = [IsSuperUserOrReadOnly]


class TestimonialViewSet(viewsets.ModelViewSet):
    queryset = Testimonial.objects.all().order_by('order')
    serializer_class = TestimonialSerializer
    permission_classes = [IsSuperUserOrReadOnly]

    def get_queryset(self):
        qs = super().get_queryset()
        stream = self.request.query_params.get('stream')
        if stream:
            qs = qs.filter(stream__iexact=stream)
        return qs


class NewsBlogViewSet(viewsets.ModelViewSet):
    queryset = NewsBlog.objects.all().order_by('order', '-published_at')
    serializer_class = NewsBlogSerializer
    permission_classes = [IsSuperUserOrReadOnly]
    lookup_field = 'slug'


class HomepageAggregateView(views.APIView):
    """
    Public aggregated endpoint returning all database-driven homepage sections
    """
    def get(self, request):
        stream = request.query_params.get('stream', 'Engineering')

        featured = FeaturedCollege.objects.filter(is_active=True).select_related('college').order_by('order')[:6]
        rankings = TransparentRanking.objects.filter(is_active=True).select_related('college').order_by('order')[:8]
        top_colleges = TopColleges.objects.filter(is_active=True).select_related('college').order_by('order')
        if stream and stream.lower() != 'all':
            top_colleges = top_colleges.filter(stream__iexact=stream)
        top_colleges = top_colleges[:8]

        trending = Trending.objects.filter(is_active=True).select_related('college').order_by('order')[:6]
        testimonials = Testimonial.objects.filter(is_active=True).select_related('college').order_by('order')
        if stream and stream.lower() != 'all':
            testimonials = testimonials.filter(stream__iexact=stream)
        testimonials = testimonials[:6]

        news_blogs = NewsBlog.objects.filter(is_active=True).order_by('order', '-published_at')[:4]

        return Response({
            'featured': FeaturedCollegeSerializer(featured, many=True).data,
            'transparent_rankings': TransparentRankingSerializer(rankings, many=True).data,
            'top_colleges': TopCollegesSerializer(top_colleges, many=True).data,
            'trending': TrendingSerializer(trending, many=True).data,
            'testimonials': TestimonialSerializer(testimonials, many=True).data,
            'news_blogs': NewsBlogSerializer(news_blogs, many=True).data,
        })
