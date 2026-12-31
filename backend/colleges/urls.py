from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import (
    CollegeViewSet, CollegeSourceViewSet, CollegeCourseViewSet, CourseFeeViewSet,
    CollegePlacementViewSet, CollegeRecruiterViewSet, CollegeCutoffViewSet,
    CollegeRankingViewSet, CollegeScholarshipViewSet, CollegeFacilityViewSet,
    CollegeHighlightViewSet, CollegeContactViewSet, CollegeImportantDateViewSet,
    CollegeEntranceExamViewSet,
    CollegeFAQViewSet, CollegeSocialLinkViewSet, CollegeDocumentViewSet,
    CollegeImageViewSet,
    BoardingSchoolViewSet, BoardingSchoolFeeViewSet, BoardingSchoolFacilityViewSet,
    BoardingSchoolContactViewSet, BoardingSchoolSocialLinkViewSet,
    BoardingSchoolFAQViewSet, BoardingSchoolImageViewSet,
)
from .portal_views import (
    DisplayCountsView,
    SavedInstitutionViewSet,
    CampusVisitViewSet,
    InstitutionApplicationViewSet,
    InstitutionReviewViewSet,
    LeadStageConfigViewSet,
    LeadTemplateViewSet,
    CRMLeadViewSet,
    BDMLeadViewSet,
    SubscriptionPlanViewSet,
    InstitutionSubscriptionViewSet,
    PaymentRecordViewSet,
    InvoiceRecordViewSet,
    RefundRecordViewSet,
    OwnerOverviewAPIView,
    ClaimInfoAPIView,
    SalesReportView,
    InstitutionPlanLifecycleView,
    AllImportantDatesAPIView,
)
from .gateway_views import PaymentGatewayViewSet
from .unified_payment_views import (
    ActiveGatewaysPublicView,
    ApproveManualUpiPaymentView,
    CreateUnifiedCheckoutView,
    GatewayWebhookView,
    PaymentStatusView,
    VerifyUnifiedPaymentView,
)
from .smart_search import (
    SmartSearchAPIView,
    RecommendationsAPIView,
    SetInstitutionRankAPIView,
)
from .parity_views import (
    ParentChildrenView,
    ParentChildDetailView,
    ParentActiveChildView,
    ParentEligibilityCheckView,
    ParentBatchSubmitView,
    ParentApplicationWithdrawView,
    ParentOffersView,
    ParentOfferDecideView,
    ParentDocumentsView,
    ParentPrivacyDownloadView,
    LeadMergeView,
    LeadBulkActionView,
    LeadReportsView,
    OwnerPlanToggleView,
    PlanSettingsView,
    SubscriptionLifecycleActionView,
    SubscriptionHistoryView,
    SubscriptionCouponView,
    OwnerCouponValidateView,
    PaymentRefundView,
)
from .view_tracking import TrackViewProxyAPIView, ViewSettingsAPIView

router = DefaultRouter()
router.register(r'colleges', CollegeViewSet, basename='college')
router.register(r'college-sources', CollegeSourceViewSet, basename='college-source')
router.register(r'courses', CollegeCourseViewSet, basename='course')
router.register(r'fees', CourseFeeViewSet, basename='fee')
router.register(r'placements', CollegePlacementViewSet, basename='placement')
router.register(r'recruiters', CollegeRecruiterViewSet, basename='recruiter')
router.register(r'cutoffs', CollegeCutoffViewSet, basename='cutoff')
router.register(r'rankings', CollegeRankingViewSet, basename='college-ranking')
router.register(r'scholarships', CollegeScholarshipViewSet, basename='scholarship')
router.register(r'facilities', CollegeFacilityViewSet, basename='facility')
router.register(r'highlights', CollegeHighlightViewSet, basename='highlight')
router.register(r'contacts', CollegeContactViewSet, basename='contact')
router.register(r'important-dates', CollegeImportantDateViewSet, basename='important-date')
router.register(r'entrance-exams', CollegeEntranceExamViewSet, basename='entrance-exam')
router.register(r'faqs', CollegeFAQViewSet, basename='faq')
router.register(r'social-links', CollegeSocialLinkViewSet, basename='social-link')
router.register(r'documents', CollegeDocumentViewSet, basename='document')
router.register(r'images', CollegeImageViewSet, basename='college-image')

router.register(r'boarding-schools', BoardingSchoolViewSet, basename='boarding-school')
router.register(r'boarding-school-fees', BoardingSchoolFeeViewSet, basename='boarding-school-fee')
router.register(r'boarding-school-facilities', BoardingSchoolFacilityViewSet, basename='boarding-school-facility')
router.register(r'boarding-school-contacts', BoardingSchoolContactViewSet, basename='boarding-school-contact')
router.register(r'boarding-school-social-links', BoardingSchoolSocialLinkViewSet, basename='boarding-school-social-link')
router.register(r'boarding-school-faqs', BoardingSchoolFAQViewSet, basename='boarding-school-faq')
router.register(r'boarding-school-images', BoardingSchoolImageViewSet, basename='boarding-school-image')

router.register(r'leads', CRMLeadViewSet, basename='lead')
router.register(r'bdm-leads', BDMLeadViewSet, basename='bdm-lead')
router.register(r'lead-stages', LeadStageConfigViewSet, basename='lead-stage')
router.register(r'lead-templates', LeadTemplateViewSet, basename='lead-template')
router.register(r'saved', SavedInstitutionViewSet, basename='saved-institution')
router.register(r'visits', CampusVisitViewSet, basename='campus-visit')
router.register(r'applications', InstitutionApplicationViewSet, basename='institution-application')
router.register(r'reviews', InstitutionReviewViewSet, basename='institution-review')
router.register(r'plans', SubscriptionPlanViewSet, basename='subscription-plan')
router.register(r'subscriptions', InstitutionSubscriptionViewSet, basename='institution-subscription')
router.register(r'payments', PaymentRecordViewSet, basename='payment-record')
router.register(r'invoices', InvoiceRecordViewSet, basename='invoice-record')
router.register(r'refunds', RefundRecordViewSet, basename='refund-record')
router.register(r'payment-gateways', PaymentGatewayViewSet, basename='payment-gateway')

urlpatterns = [
    path('owner/overview/', OwnerOverviewAPIView.as_view(), name='owner_overview'),
    path('claim-info/', ClaimInfoAPIView.as_view(), name='claim_info'),
    path('sales-report/', SalesReportView.as_view(), name='sales_report'),
    path('institution-plans/', InstitutionPlanLifecycleView.as_view(), name='institution_plans'),
    path('search/', SmartSearchAPIView.as_view(), name='smart_search'),
    path('recommendations/', RecommendationsAPIView.as_view(), name='smart_recommendations'),
    path('set-rank/', SetInstitutionRankAPIView.as_view(), name='set_institution_rank'),
    path('parent/children/', ParentChildrenView.as_view(), name='parent_children'),
    path('parent/children/<int:pk>/', ParentChildDetailView.as_view(), name='parent_child_detail'),
    path('parent/active-child/', ParentActiveChildView.as_view(), name='parent_active_child'),
    path('parent/eligibility-check/', ParentEligibilityCheckView.as_view(), name='parent_eligibility_check'),
    path('parent/applications/batch-submit/', ParentBatchSubmitView.as_view(), name='parent_batch_submit'),
    path('parent/applications/<int:pk>/withdraw/', ParentApplicationWithdrawView.as_view(), name='parent_application_withdraw'),
    path('parent/offers/', ParentOffersView.as_view(), name='parent_offers'),
    path('parent/offers/<int:pk>/decide/', ParentOfferDecideView.as_view(), name='parent_offer_decide'),
    path('parent/documents/', ParentDocumentsView.as_view(), name='parent_documents'),
    path('parent/privacy-download/', ParentPrivacyDownloadView.as_view(), name='parent_privacy_download'),
    path('leads-crm/merge/', LeadMergeView.as_view(), name='lead_merge'),
    path('leads-crm/bulk/', LeadBulkActionView.as_view(), name='lead_bulk'),
    path('leads-crm/reports/', LeadReportsView.as_view(), name='lead_reports'),
    path('leads-crm/toggle-owner-plan/', OwnerPlanToggleView.as_view(), name='toggle_owner_plan'),
    path('billing/plan-settings/', PlanSettingsView.as_view(), name='plan_settings'),
    path('billing/subscriptions/<int:pk>/<str:action>/', SubscriptionLifecycleActionView.as_view(), name='sub_lifecycle_action'),
    path('billing/history/', SubscriptionHistoryView.as_view(), name='sub_history'),
    path('billing/coupons/', SubscriptionCouponView.as_view(), name='sub_coupons'),
    path('billing/validate-coupon/', OwnerCouponValidateView.as_view(), name='owner_validate_coupon'),
    path('billing/payments/<int:pk>/refund/', PaymentRefundView.as_view(), name='payment_refund'),
    path('payments/active-gateways/', ActiveGatewaysPublicView.as_view(), name='active_gateways_public'),
    path('payments/create-checkout/', CreateUnifiedCheckoutView.as_view(), name='create_unified_checkout'),
    path('payments/verify/', VerifyUnifiedPaymentView.as_view(), name='verify_unified_payment'),
    path('payments/status/', PaymentStatusView.as_view(), name='payment_status'),
    path('payments/webhook/<str:provider>/', GatewayWebhookView.as_view(), name='payment_gateway_webhook'),
    path('super-admin/payments/<int:pk>/approve-upi/', ApproveManualUpiPaymentView.as_view(), name='approve_manual_upi'),
    path('display-counts/', DisplayCountsView.as_view(), name='display_counts'),
    path('track-view', TrackViewProxyAPIView.as_view(), name='track_view_no_slash'),
    path('track-view/', TrackViewProxyAPIView.as_view(), name='track_view'),
    path('view-settings/', ViewSettingsAPIView.as_view(), name='view_settings'),
    path('all-important-dates/', AllImportantDatesAPIView.as_view(), name='all_important_dates'),
    path('', include(router.urls)),
]
