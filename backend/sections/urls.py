from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import (
    HomepageContentViewSet,
    FeaturedInstitutionViewSet,
    RecommendedInstitutionViewSet,
    TransparentRankingViewSet,
    EntranceExamItemViewSet,
    NewsBlogViewSet,
    HomepageQnAViewSet,
    HomepageFAQViewSet,
    TestimonialViewSet,
    ListingPageSEOViewSet,
    HomepageAggregateView,
    SitemapURLsView,
    SlugRedirectViewSet,
    SeoTemplateViewSet,
    SeoVersionViewSet,
    WebVitalsLogViewSet,
    ResolveRedirectAPIView,
    SeoAuditAPIView,
    IndexNowPingAPIView,
    MediaUploadAPIView,
    LandingPageVersionViewSet,
    TopRankingListViewSet,
    RankingSystemConfigView,
    EditorialContentViewSet,
    WatermarkSettingsView,
    WatermarkBatchView,
    PhotoModerationQueueView,
    DynamicListingStatsAPIView,
    AboutPageLiveStatsView,
)

from .fee_tiers import FeeTierViewSet

router = DefaultRouter()
router.register(r'content', HomepageContentViewSet, basename='homepage-content')
router.register(r'featured', FeaturedInstitutionViewSet, basename='featured')
router.register(r'recommended', RecommendedInstitutionViewSet, basename='recommended')
router.register(r'rankings', TransparentRankingViewSet, basename='transparent-ranking')
router.register(r'exams', EntranceExamItemViewSet, basename='entrance-exams-cms')
router.register(r'blogs', NewsBlogViewSet, basename='news-blog')
router.register(r'qna', HomepageQnAViewSet, basename='homepage-qna')
router.register(r'faqs', HomepageFAQViewSet, basename='homepage-faq')
router.register(r'testimonials', TestimonialViewSet, basename='testimonial')
router.register(r'seo-pages', ListingPageSEOViewSet, basename='listing-seo')
router.register(r'slug-redirects', SlugRedirectViewSet, basename='slug-redirect')
router.register(r'seo-templates', SeoTemplateViewSet, basename='seo-template')
router.register(r'seo-versions', SeoVersionViewSet, basename='seo-version')
router.register(r'web-vitals', WebVitalsLogViewSet, basename='web-vitals')
router.register(r'landing-versions', LandingPageVersionViewSet, basename='landing-version')
router.register(r'top-lists', TopRankingListViewSet, basename='top-ranking-list')
router.register(r'fee-tiers', FeeTierViewSet, basename='fee-tier')
router.register(r'editorial-content', EditorialContentViewSet, basename='editorial-content')
router.register(r'editorial', EditorialContentViewSet, basename='editorial')

urlpatterns = [
    path('homepage/', HomepageAggregateView.as_view(), name='sections_homepage'),
    path('ranking-system/', RankingSystemConfigView.as_view(), name='sections_ranking_system'),
    path('sitemap-urls/', SitemapURLsView.as_view(), name='sections_sitemap_urls'),
    path('resolve-redirect/', ResolveRedirectAPIView.as_view(), name='sections_resolve_redirect'),
    path('seo-audit/', SeoAuditAPIView.as_view(), name='sections_seo_audit'),
    path('indexnow/', IndexNowPingAPIView.as_view(), name='sections_indexnow'),
    path('upload-media/', MediaUploadAPIView.as_view(), name='sections_upload_media'),
    path('watermark-settings/', WatermarkSettingsView.as_view(), name='sections_watermark_settings'),
    path('watermark-batch/', WatermarkBatchView.as_view(), name='sections_watermark_batch'),
    path('photo-queue/', PhotoModerationQueueView.as_view(), name='sections_photo_queue'),
    path('listing-stats/', DynamicListingStatsAPIView.as_view(), name='sections_listing_stats'),
    path('about-stats/', AboutPageLiveStatsView.as_view(), name='sections_about_stats'),
    path('', include(router.urls)),
]
