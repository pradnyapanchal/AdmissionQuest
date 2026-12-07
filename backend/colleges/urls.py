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
    SalesReportView,
    InstitutionPlanLifecycleView,
)
from .smart_search import (
    SmartSearchAPIView,
    RecommendationsAPIView,
    SetInstitutionRankAPIView,
)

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

urlpatterns = [
    path('owner/overview/', OwnerOverviewAPIView.as_view(), name='owner_overview'),
    path('sales-report/', SalesReportView.as_view(), name='sales_report'),
    path('institution-plans/', InstitutionPlanLifecycleView.as_view(), name='institution_plans'),
    path('search/', SmartSearchAPIView.as_view(), name='smart_search'),
    path('recommendations/', RecommendationsAPIView.as_view(), name='smart_recommendations'),
    path('set-rank/', SetInstitutionRankAPIView.as_view(), name='set_institution_rank'),
    path('', include(router.urls)),
]
