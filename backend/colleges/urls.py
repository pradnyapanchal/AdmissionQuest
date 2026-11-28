from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import (
    CollegeViewSet, ContactViewSet, LocationViewSet, CourseViewSet, FeeViewSet,
    PlacementViewSet, CutoffViewSet, FacultyViewSet, ScholarshipViewSet,
    GalleryImageViewSet, SocialLinkViewSet, PDFDocumentViewSet, FAQViewSet,
    ReviewViewSet, CounsellingLeadViewSet
)

router = DefaultRouter()
router.register(r'colleges', CollegeViewSet, basename='college')
router.register(r'contacts', ContactViewSet, basename='contact')
router.register(r'locations', LocationViewSet, basename='location')
router.register(r'courses', CourseViewSet, basename='course')
router.register(r'fees', FeeViewSet, basename='fee')
router.register(r'placements', PlacementViewSet, basename='placement')
router.register(r'cutoffs', CutoffViewSet, basename='cutoff')
router.register(r'faculty', FacultyViewSet, basename='faculty')
router.register(r'scholarships', ScholarshipViewSet, basename='scholarship')
router.register(r'gallery', GalleryImageViewSet, basename='gallery')
router.register(r'social-links', SocialLinkViewSet, basename='social-link')
router.register(r'pdf-documents', PDFDocumentViewSet, basename='pdf-document')
router.register(r'faqs', FAQViewSet, basename='faq')
router.register(r'reviews', ReviewViewSet, basename='review')
router.register(r'leads', CounsellingLeadViewSet, basename='lead')

urlpatterns = [
    path('', include(router.urls)),
]
