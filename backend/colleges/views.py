from django.db.models import Q
from rest_framework import viewsets, filters, status, permissions
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.pagination import PageNumberPagination

from .models import (
    College, Contact, Location, Course, Fee, Placement, Cutoff,
    Faculty, Scholarship, GalleryImage, SocialLink, PDFDocument, FAQ, Review, CounsellingLead
)
from .serializers import (
    CollegeListSerializer,
    CollegeDetailSerializer,
    CollegeCreateUpdateSerializer,
    ContactSerializer,
    LocationSerializer,
    CourseSerializer,
    FeeSerializer,
    PlacementSerializer,
    CutoffSerializer,
    FacultySerializer,
    ScholarshipSerializer,
    GalleryImageSerializer,
    SocialLinkSerializer,
    PDFDocumentSerializer,
    FAQSerializer,
    ReviewSerializer,
    CounsellingLeadSerializer,
)
from accounts.permissions import IsSuperUserOrReadOnly


class StandardResultsSetPagination(PageNumberPagination):
    page_size = 12
    page_size_query_param = 'page_size'
    max_page_size = 100


class CollegeViewSet(viewsets.ModelViewSet):
    queryset = College.objects.all().select_related('contact', 'location').prefetch_related('courses', 'placements')
    lookup_field = 'slug'
    permission_classes = [IsSuperUserOrReadOnly]
    pagination_class = StandardResultsSetPagination

    def get_serializer_class(self):
        if self.action == 'list':
            return CollegeListSerializer
        elif self.action == 'retrieve':
            return CollegeDetailSerializer
        return CollegeCreateUpdateSerializer

    def get_queryset(self):
        qs = College.objects.all().select_related('contact', 'location').prefetch_related('courses', 'placements')
        params = self.request.query_params

        # Stream filter
        stream = params.get('stream')
        if stream and stream.lower() != 'all':
            qs = qs.filter(Q(stream__icontains=stream) | Q(streams_offered__icontains=stream))

        # Institution type filter
        inst_type = params.get('institution_type')
        if inst_type:
            qs = qs.filter(institution_type__iexact=inst_type)

        # State filter
        state = params.get('state')
        if state:
            qs = qs.filter(state__iexact=state)

        # City filter
        city = params.get('city')
        if city:
            qs = qs.filter(city__iexact=city)

        # Ownership filter (Public/Govt, Private, etc.)
        ownership = params.get('ownership')
        if ownership:
            qs = qs.filter(ownership__icontains=ownership)

        # Min rating filter
        min_rating = params.get('min_rating')
        if min_rating:
            try:
                qs = qs.filter(rating__gte=float(min_rating))
            except ValueError:
                pass

        # Hostel filter
        hostel = params.get('hostel')
        if hostel in ['true', 'True', '1']:
            qs = qs.filter(hostel=True)

        # Search query
        search = params.get('search')
        if search:
            qs = qs.filter(
                Q(name__icontains=search) |
                Q(short_name__icontains=search) |
                Q(city__icontains=search) |
                Q(state__icontains=search) |
                Q(about__icontains=search)
            )

        # Ordering
        ordering = params.get('ordering', '-rating')
        if ordering:
            if ordering == 'rating_desc':
                qs = qs.order_by('-rating')
            elif ordering == 'rating_asc':
                qs = qs.order_by('rating')
            elif ordering == 'name_asc':
                qs = qs.order_by('name')
            elif ordering == 'name_desc':
                qs = qs.order_by('-name')
            elif ordering == 'newest':
                qs = qs.order_by('-created_at')
            else:
                qs = qs.order_by(ordering)

        return qs

    @action(detail=False, methods=['get'])
    def filter_options(self, request):
        """Returns distinct filter options for Frontend Listing UI"""
        states = list(College.objects.values_list('state', flat=True).distinct().order_by('state'))
        cities = list(College.objects.values_list('city', flat=True).distinct().order_by('city'))
        streams = list(College.objects.values_list('stream', flat=True).distinct().order_by('stream'))
        ownerships = list(College.objects.values_list('ownership', flat=True).distinct().order_by('ownership'))

        return Response({
            'states': [s for s in states if s],
            'cities': [c for c in cities if c],
            'streams': [st for st in streams if st],
            'ownerships': [o for o in ownerships if o],
        })


class ContactViewSet(viewsets.ModelViewSet):
    queryset = Contact.objects.all()
    serializer_class = ContactSerializer
    permission_classes = [IsSuperUserOrReadOnly]


class LocationViewSet(viewsets.ModelViewSet):
    queryset = Location.objects.all()
    serializer_class = LocationSerializer
    permission_classes = [IsSuperUserOrReadOnly]


class CourseViewSet(viewsets.ModelViewSet):
    queryset = Course.objects.all()
    serializer_class = CourseSerializer
    permission_classes = [IsSuperUserOrReadOnly]

    def get_queryset(self):
        qs = super().get_queryset()
        college_id = self.request.query_params.get('college')
        if college_id:
            qs = qs.filter(college_id=college_id)
        return qs


class FeeViewSet(viewsets.ModelViewSet):
    queryset = Fee.objects.all()
    serializer_class = FeeSerializer
    permission_classes = [IsSuperUserOrReadOnly]

    def get_queryset(self):
        qs = super().get_queryset()
        college_id = self.request.query_params.get('college')
        if college_id:
            qs = qs.filter(college_id=college_id)
        return qs


class PlacementViewSet(viewsets.ModelViewSet):
    queryset = Placement.objects.all()
    serializer_class = PlacementSerializer
    permission_classes = [IsSuperUserOrReadOnly]

    def get_queryset(self):
        qs = super().get_queryset()
        college_id = self.request.query_params.get('college')
        if college_id:
            qs = qs.filter(college_id=college_id)
        return qs


class CutoffViewSet(viewsets.ModelViewSet):
    queryset = Cutoff.objects.all()
    serializer_class = CutoffSerializer
    permission_classes = [IsSuperUserOrReadOnly]

    def get_queryset(self):
        qs = super().get_queryset()
        college_id = self.request.query_params.get('college')
        if college_id:
            qs = qs.filter(college_id=college_id)
        return qs


class FacultyViewSet(viewsets.ModelViewSet):
    queryset = Faculty.objects.all()
    serializer_class = FacultySerializer
    permission_classes = [IsSuperUserOrReadOnly]

    def get_queryset(self):
        qs = super().get_queryset()
        college_id = self.request.query_params.get('college')
        if college_id:
            qs = qs.filter(college_id=college_id)
        return qs


class ScholarshipViewSet(viewsets.ModelViewSet):
    queryset = Scholarship.objects.all()
    serializer_class = ScholarshipSerializer
    permission_classes = [IsSuperUserOrReadOnly]

    def get_queryset(self):
        qs = super().get_queryset()
        college_id = self.request.query_params.get('college')
        if college_id:
            qs = qs.filter(college_id=college_id)
        return qs


class GalleryImageViewSet(viewsets.ModelViewSet):
    queryset = GalleryImage.objects.all()
    serializer_class = GalleryImageSerializer
    permission_classes = [IsSuperUserOrReadOnly]

    def get_queryset(self):
        qs = super().get_queryset()
        college_id = self.request.query_params.get('college')
        if college_id:
            qs = qs.filter(college_id=college_id)
        return qs


class SocialLinkViewSet(viewsets.ModelViewSet):
    queryset = SocialLink.objects.all()
    serializer_class = SocialLinkSerializer
    permission_classes = [IsSuperUserOrReadOnly]

    def get_queryset(self):
        qs = super().get_queryset()
        college_id = self.request.query_params.get('college')
        if college_id:
            qs = qs.filter(college_id=college_id)
        return qs


class PDFDocumentViewSet(viewsets.ModelViewSet):
    queryset = PDFDocument.objects.all()
    serializer_class = PDFDocumentSerializer
    permission_classes = [IsSuperUserOrReadOnly]

    def get_queryset(self):
        qs = super().get_queryset()
        college_id = self.request.query_params.get('college')
        if college_id:
            qs = qs.filter(college_id=college_id)
        return qs


class FAQViewSet(viewsets.ModelViewSet):
    queryset = FAQ.objects.all()
    serializer_class = FAQSerializer
    permission_classes = [IsSuperUserOrReadOnly]

    def get_queryset(self):
        qs = super().get_queryset()
        college_id = self.request.query_params.get('college')
        if college_id:
            qs = qs.filter(college_id=college_id)
        return qs


class ReviewViewSet(viewsets.ModelViewSet):
    queryset = Review.objects.all()
    serializer_class = ReviewSerializer
    permission_classes = [IsSuperUserOrReadOnly]

    def get_queryset(self):
        qs = super().get_queryset()
        college_id = self.request.query_params.get('college')
        if college_id:
            qs = qs.filter(college_id=college_id)
        return qs


class CounsellingLeadViewSet(viewsets.ModelViewSet):
    queryset = CounsellingLead.objects.all().order_by('-created_at')
    serializer_class = CounsellingLeadSerializer

    def get_permissions(self):
        # Allow anyone to submit a lead, but only super admin can list/edit/delete
        if self.action == 'create':
            return [permissions.AllowAny()]
        return [IsSuperUserOrReadOnly()]
