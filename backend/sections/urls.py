from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import (
    FeaturedCollegeViewSet,
    TransparentRankingViewSet,
    TopCollegesViewSet,
    TrendingViewSet,
    TestimonialViewSet,
    NewsBlogViewSet,
    HomepageAggregateView,
)

router = DefaultRouter()
router.register(r'featured', FeaturedCollegeViewSet, basename='featured')
router.register(r'rankings', TransparentRankingViewSet, basename='transparent-ranking')
router.register(r'top', TopCollegesViewSet, basename='top-colleges')
router.register(r'trending', TrendingViewSet, basename='trending')
router.register(r'testimonials', TestimonialViewSet, basename='testimonial')
router.register(r'blogs', NewsBlogViewSet, basename='news-blog')

urlpatterns = [
    path('homepage/', HomepageAggregateView.as_view(), name='sections_homepage'),
    path('', include(router.urls)),
]
