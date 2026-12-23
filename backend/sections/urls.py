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
    ResolveVendorRedirectView,
    ResolveVendorSeoView,
    SlugRedirectViewSet,
    SeoTemplateViewSet,
    SeoVersionViewSet,
    WebVitalsLogViewSet,
    ResolveRedirectAPIView,
    RedirectMapAPIView,
    BulkRedirectAndSeoImportAPIView,
    BulkRedirectDeleteAPIView,
    NginxRedirectExportAPIView,
    SeoAuditAPIView,
    IndexNowPingAPIView,
    MediaUploadAPIView,
    LandingPageVersionViewSet,
    TopRankingListViewSet,
    RankingSystemConfigView,
    ListingGuideConfigView,
    EditorialContentViewSet,
    WatermarkSettingsView,
    WatermarkBatchView,
    PhotoModerationQueueView,
    DynamicListingStatsAPIView,
    AboutPageLiveStatsView,
    ExamsDirectoryAPIView,
    ScholarshipsDirectoryAPIView,
)

from .fee_tiers import FeeTierViewSet
from .landing_cms_views import (
    AQLandingCmsPagesView,
    AQLandingCmsPageDetailView,
    AQLandingCmsInstitutionsPickerView,
    AQLandingCmsBlogsPickerView,
    AQLandingCmsFilterPreviewView,
    AQLandingCmsTemplatesView,
    AQLandingCmsTemplateDetailView,
    AQLandingCmsApplyTemplateView,
    AQLandingCmsGroupsView,
    AQLandingCmsGroupDetailView,
    AQLandingCmsSharedView,
    AQLandingCmsRestoreVersionView,
)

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
    path('listing-guide-config/', ListingGuideConfigView.as_view(), name='sections_listing_guide_config'),
    path('sitemap-urls/', SitemapURLsView.as_view(), name='sections_sitemap_urls'),
    path('resolve-vendor/', ResolveVendorRedirectView.as_view(), name='sections_resolve_vendor'),
    path('resolve-vendor-seo/', ResolveVendorSeoView.as_view(), name='sections_resolve_vendor_seo'),
    path('resolve-redirect/', ResolveRedirectAPIView.as_view(), name='sections_resolve_redirect'),
    path('redirect-map/', RedirectMapAPIView.as_view(), name='sections_redirect_map'),
    path('redirects/bulk-import/', BulkRedirectAndSeoImportAPIView.as_view(), name='sections_redirects_bulk_import'),
    path('redirects/bulk-delete/', BulkRedirectDeleteAPIView.as_view(), name='sections_redirects_bulk_delete'),
    path('redirects/nginx-export/', NginxRedirectExportAPIView.as_view(), name='sections_redirects_nginx_export'),
    path('seo-audit/', SeoAuditAPIView.as_view(), name='sections_seo_audit'),
    path('indexnow/', IndexNowPingAPIView.as_view(), name='sections_indexnow'),
    path('upload-media/', MediaUploadAPIView.as_view(), name='sections_upload_media'),
    path('watermark-settings/', WatermarkSettingsView.as_view(), name='sections_watermark_settings'),
    path('watermark-batch/', WatermarkBatchView.as_view(), name='sections_watermark_batch'),
    path('photo-queue/', PhotoModerationQueueView.as_view(), name='sections_photo_queue'),
    path('listing-stats/', DynamicListingStatsAPIView.as_view(), name='sections_listing_stats'),
    path('about-stats/', AboutPageLiveStatsView.as_view(), name='sections_about_stats'),
    path('exams-directory/', ExamsDirectoryAPIView.as_view(), name='sections_exams_directory'),
    path('scholarships-directory/', ScholarshipsDirectoryAPIView.as_view(), name='sections_scholarships_directory'),
    path('landing-cms/pages/', AQLandingCmsPagesView.as_view(), name='aq_landing_cms_pages'),
    path('landing-cms/pages/<str:page_key>/', AQLandingCmsPageDetailView.as_view(), name='aq_landing_cms_page_detail'),
    path('landing-cms/institutions-picker/', AQLandingCmsInstitutionsPickerView.as_view(), name='aq_landing_cms_institutions_picker'),
    path('landing-cms/blogs-picker/', AQLandingCmsBlogsPickerView.as_view(), name='aq_landing_cms_blogs_picker'),
    path('landing-cms/filter-preview/', AQLandingCmsFilterPreviewView.as_view(), name='aq_landing_cms_filter_preview'),
    path('landing-cms/templates/apply/', AQLandingCmsApplyTemplateView.as_view(), name='aq_landing_cms_templates_apply'),
    path('landing-cms/templates/<str:tpl_id>/', AQLandingCmsTemplateDetailView.as_view(), name='aq_landing_cms_template_detail'),
    path('landing-cms/templates/', AQLandingCmsTemplatesView.as_view(), name='aq_landing_cms_templates'),
    path('landing-cms/groups/<str:group_id>/', AQLandingCmsGroupDetailView.as_view(), name='aq_landing_cms_group_detail'),
    path('landing-cms/groups/', AQLandingCmsGroupsView.as_view(), name='aq_landing_cms_groups'),
    path('landing-cms/shared/', AQLandingCmsSharedView.as_view(), name='aq_landing_cms_shared'),
    path('landing-cms/restore-version/', AQLandingCmsRestoreVersionView.as_view(), name='aq_landing_cms_restore_version'),
    path('', include(router.urls)),
]
