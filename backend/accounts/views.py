import csv
import json
from django.http import HttpResponse
from rest_framework import status, views
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from rest_framework_simplejwt.views import TokenObtainPairView
from django.contrib.auth.models import User
from .serializers import CustomTokenObtainPairSerializer, UserProfileSerializer
from .permissions import IsSuperUserOnly
from colleges.models import (
    College, Course, Fee, Placement, Cutoff, Faculty, Scholarship, GalleryImage, CounsellingLead
)
from sections.models import (
    FeaturedCollege, TransparentRanking, TopColleges, Trending, Testimonial, NewsBlog
)


class CustomLoginView(TokenObtainPairView):
    serializer_class = CustomTokenObtainPairSerializer


class MeView(views.APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        serializer = UserProfileSerializer(request.user)
        return Response(serializer.data)


class DashboardStatsView(views.APIView):
    permission_classes = [IsSuperUserOnly]

    def get(self, request):
        stats = {
            'colleges_count': College.objects.count(),
            'engineering_colleges': College.objects.filter(stream__iexact='Engineering').count(),
            'management_colleges': College.objects.filter(stream__iexact='Management').count(),
            'courses_count': Course.objects.count(),
            'fees_count': Fee.objects.count(),
            'placements_count': Placement.objects.count(),
            'cutoffs_count': Cutoff.objects.count(),
            'faculty_count': Faculty.objects.count(),
            'scholarships_count': Scholarship.objects.count(),
            'gallery_count': GalleryImage.objects.count(),
            'leads_count': CounsellingLead.objects.count(),
            'featured_sections_count': FeaturedCollege.objects.count(),
            'transparent_ranking_count': TransparentRanking.objects.count(),
            'top_colleges_count': TopColleges.objects.count(),
            'trending_count': Trending.objects.count(),
            'testimonials_count': Testimonial.objects.count(),
            'blogs_count': NewsBlog.objects.count(),
        }
        return Response(stats)


class ExportCollegesCSVView(views.APIView):
    permission_classes = [IsSuperUserOnly]

    def get(self, request):
        response = HttpResponse(content_type='text/csv')
        response['Content-Disposition'] = 'attachment; filename="colleges_export.csv"'

        writer = csv.writer(response)
        writer.writerow([
            'ID', 'Name', 'Short Name', 'Slug', 'Stream', 'Institution Type',
            'City', 'State', 'Ownership', 'Established', 'Rating', 'Reviews Count',
            'NIRF Listing', 'Careers360 Rating', 'NAAC Grade', 'Hostel', 'Created At'
        ])

        for c in College.objects.all().order_by('name'):
            writer.writerow([
                c.id, c.name, c.short_name, c.slug, c.stream, c.institution_type,
                c.city, c.state, c.ownership, c.established, c.rating, c.reviews_count,
                c.nirf_listing, c.careers360_rating, c.naac_grade, c.hostel, c.created_at
            ])

        return response


class BulkJSONImportView(views.APIView):
    permission_classes = [IsSuperUserOnly]

    def post(self, request):
        if 'file' not in request.FILES and 'data' not in request.data:
            return Response({'error': 'Please provide a JSON file or JSON data payload.'}, status=status.HTTP_400_BAD_REQUEST)

        try:
            if 'file' in request.FILES:
                uploaded_file = request.FILES['file']
                payload = json.loads(uploaded_file.read().decode('utf-8'))
            else:
                payload = request.data.get('data')
                if isinstance(payload, str):
                    payload = json.loads(payload)

            from colleges.management.commands.import_colleges import Command as ImportCommand
            cmd = ImportCommand()
            imported_count = cmd.import_data(payload)
            return Response({'message': f'Successfully imported {imported_count} college(s).', 'count': imported_count})
        except Exception as e:
            return Response({'error': str(e)}, status=status.HTTP_400_BAD_REQUEST)
