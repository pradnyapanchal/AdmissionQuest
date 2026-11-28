from django.urls import path
from .views import (
    ListingsAPIView,
    InstitutionDetailAPIView,
    CounsellingLeadAPIView,
    HealthCheckAPIView
)

urlpatterns = [
    path('listings/', ListingsAPIView.as_view(), name='listings'),
    path('institutions/<str:slug>/', InstitutionDetailAPIView.as_view(), name='institution-detail'),
    path('leads/', CounsellingLeadAPIView.as_view(), name='leads'),
    path('health/', HealthCheckAPIView.as_view(), name='health'),
]
