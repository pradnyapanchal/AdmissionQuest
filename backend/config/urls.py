from django.urls import path, include
from django.conf import settings
from django.conf.urls.static import static
from rest_framework.response import Response
from rest_framework.views import APIView
from drf_spectacular.views import (
    SpectacularAPIView,
    SpectacularSwaggerView,
    SpectacularRedocView,
)


class HealthCheckAPIView(APIView):
    def get(self, request):
        return Response({
            'status': 'healthy',
            'service': 'AdmissionQuest Django REST API',
            'database': 'PostgreSQL',
            'version': '2.0.0',
        })


urlpatterns = [
    # Health check
    path('health/', HealthCheckAPIView.as_view(), name='api-health'),

    # OpenAPI 3 Schema & Interactive Docs
    path('api/schema/', SpectacularAPIView.as_view(), name='schema'),
    path('api/docs/', SpectacularSwaggerView.as_view(url_name='schema'), name='swagger-ui'),
    path('api/redoc/', SpectacularRedocView.as_view(url_name='schema'), name='redoc'),

    # Domain API routes
    path('api/auth/', include('accounts.urls')),
    path('api/sections/', include('sections.urls')),
    path('api/', include('colleges.urls')),
]

if settings.DEBUG:
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)
