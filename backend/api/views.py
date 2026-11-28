from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from django.db.models import Q
from .models import Institution, Course, CounsellingLead
from .serializers import InstitutionSerializer, CounsellingLeadSerializer


class ListingsAPIView(APIView):
    """
    Listings and dynamic facet calculation endpoint.
    GET /api/listings?category=engineering_college&level=diploma,doctoral&state=Karnataka&branch=cse&sort=placement&page=1
    """

    def get(self, request):
        category = request.GET.get('category')
        state = request.GET.get('state')
        city = request.GET.get('city')
        level_param = request.GET.get('level')
        doctoral_mode = request.GET.get('doctoralMode')
        branch = request.GET.get('branch')
        programme = request.GET.get('programme')
        exam = request.GET.get('exam')
        board = request.GET.get('board')
        gender = request.GET.get('gender')
        ownership = request.GET.get('ownership')
        min_fee = request.GET.get('minFee')
        max_fee = request.GET.get('maxFee')
        min_rating = request.GET.get('minRating')
        verified_only = request.GET.get('verified') == 'true'
        admissions_open = request.GET.get('admissionsOpen') == 'true'
        hostel_only = request.GET.get('hostel') == 'true'
        search_query = request.GET.get('search') or request.GET.get('q')
        sort_by = request.GET.get('sort', 'relevance')
        page = max(1, int(request.GET.get('page', 1)))
        limit = max(1, min(100, int(request.GET.get('limit', 20))))

        queryset = Institution.objects.prefetch_related('courses', 'faculty', 'reviews').all()

        # 1. Category
        if category:
            queryset = queryset.filter(category=category)

        # 2. State & City
        if state:
            queryset = queryset.filter(state__iexact=state)
        if city:
            queryset = queryset.filter(city__iexact=city)

        # 3. Ownership
        if ownership:
            queryset = queryset.filter(ownership__iexact=ownership)

        # 4. Rating
        if min_rating:
            try:
                queryset = queryset.filter(rating__gte=float(min_rating))
            except ValueError:
                pass

        # 5. Verified
        if verified_only:
            queryset = queryset.filter(verified=True)

        # 6. Admissions Open
        if admissions_open:
            queryset = queryset.filter(admissions_open=True)

        # 7. Hostel
        if hostel_only:
            queryset = queryset.filter(hostel_available=True)

        # 8. Fees
        if min_fee:
            try:
                queryset = queryset.filter(fee_max__gte=int(min_fee))
            except ValueError:
                pass
        if max_fee:
            try:
                queryset = queryset.filter(fee_min__lte=int(max_fee))
            except ValueError:
                pass

        # 9. Search query
        if search_query:
            q = search_query.strip()
            queryset = queryset.filter(
                Q(name__icontains=q) |
                Q(city__icontains=q) |
                Q(state__icontains=q) |
                Q(courses__name__icontains=q) |
                Q(courses__branch__icontains=q)
            ).distinct()

        # 10. Board (for boarding schools)
        if board:
            queryset = queryset.filter(board__icontains=board)

        # 11. Gender
        if gender:
            queryset = queryset.filter(gender__iexact=gender)

        # 12. Level filter ("any of" matching)
        selected_levels = [l.strip().lower() for l in level_param.split(',')] if level_param else []
        if selected_levels:
            queryset = queryset.filter(courses__level__in=selected_levels).distinct()

            # Doctoral mode filter
            if 'doctoral' in selected_levels and doctoral_mode:
                m = doctoral_mode.strip()
                queryset = queryset.filter(
                    courses__level='doctoral',
                    courses__mode__in=[m, 'Both']
                ).distinct()

            # Cross-filter: branch / programme / exam match courses of chosen level only
            if branch:
                queryset = queryset.filter(
                    courses__level__in=selected_levels,
                    courses__branch__icontains=branch
                ).distinct()

            if programme:
                queryset = queryset.filter(
                    courses__level__in=selected_levels,
                    courses__degree__icontains=programme
                ).distinct()

            if exam:
                queryset = queryset.filter(
                    courses__level__in=selected_levels,
                    courses__exam_accepted__icontains=exam
                ).distinct()
        else:
            if branch:
                queryset = queryset.filter(courses__branch__icontains=branch).distinct()
            if programme:
                queryset = queryset.filter(courses__degree__icontains=programme).distinct()
            if exam:
                queryset = queryset.filter(courses__exam_accepted__icontains=exam).distinct()

        # 13. Sorting
        if sort_by == 'fee_asc':
            queryset = queryset.order_by('fee_min')
        elif sort_by == 'fee_desc':
            queryset = queryset.order_by('-fee_max')
        elif sort_by == 'rating':
            queryset = queryset.order_by('-rating')
        elif sort_by == 'ranking':
            queryset = queryset.order_by('nirf_rank')
        elif sort_by == 'placement':
            queryset = queryset.order_by('-average_package')
        else:
            queryset = queryset.order_by('-featured', '-verified', '-rating')

        # Compute facet counts on base dataset for state/category
        base_facets_qs = Institution.objects.all()
        if category:
            base_facets_qs = base_facets_qs.filter(category=category)
        if state:
            base_facets_qs = base_facets_qs.filter(state__iexact=state)

        level_counts = {
            'undergraduate': base_facets_qs.filter(courses__level='undergraduate').distinct().count(),
            'postgraduate': base_facets_qs.filter(courses__level='postgraduate').distinct().count(),
            'diploma': base_facets_qs.filter(courses__level='diploma').distinct().count(),
            'doctoral': base_facets_qs.filter(courses__level='doctoral').distinct().count(),
        }

        states_dict = {}
        for s in base_facets_qs.values_list('state', flat=True):
            states_dict[s] = states_dict.get(s, 0) + 1

        cities_dict = {}
        for c in base_facets_qs.values_list('city', flat=True):
            cities_dict[c] = cities_dict.get(c, 0) + 1

        # Pagination
        total = queryset.count()
        total_pages = max(1, (total + limit - 1) // limit)
        start = (page - 1) * limit
        end = start + limit
        paginated_qs = queryset[start:end]

        serializer = InstitutionSerializer(paginated_qs, many=True)
        serialized_data = serializer.data

        # Course re-ordering: Put courses matching chosen levels first
        if selected_levels:
            for inst in serialized_data:
                courses = inst.get('courses', [])
                primary = [c for c in courses if c.get('level') in selected_levels]
                secondary = [c for c in courses if c.get('level') not in selected_levels]
                inst['courses'] = primary + secondary

        response_data = {
            'institutions': serialized_data,
            'total': total,
            'page': page,
            'limit': limit,
            'totalPages': total_pages,
            'facetCounts': {
                'levels': level_counts,
                'categories': {
                    'boarding_school': Institution.objects.filter(category='boarding_school').count(),
                    'engineering_college': Institution.objects.filter(category='engineering_college').count(),
                    'management_college': Institution.objects.filter(category='management_college').count(),
                },
                'states': states_dict,
                'cities': cities_dict,
                'ownerships': {},
                'boards': {},
                'branches': {}
            }
        }

        response = Response(response_data, status=status.HTTP_200_OK)
        response['Cache-Control'] = 'public, s-maxage=30, stale-while-revalidate=60'
        return response


class InstitutionDetailAPIView(APIView):
    """
    GET /api/institutions/<slug>/
    """

    def get(self, request, slug):
        try:
            inst = Institution.objects.prefetch_related('courses', 'faculty', 'reviews').get(
                Q(slug=slug) | Q(id=slug)
            )
            serializer = InstitutionSerializer(inst)
            return Response(serializer.data, status=status.HTTP_200_OK)
        except Institution.DoesNotExist:
            return Response({'error': 'Institution not found'}, status=status.HTTP_404_NOT_FOUND)


class CounsellingLeadAPIView(APIView):
    """
    POST /api/leads/ -> submit lead
    GET /api/leads/ -> list leads
    """

    def post(self, request):
        serializer = CounsellingLeadSerializer(data=request.data)
        if serializer.is_valid():
            lead = serializer.save()
            return Response({
                'success': True,
                'message': 'Thank you! Your free counselling request has been recorded. Our senior academic counsellor will reach out within 24 hours.',
                'leadId': f"LEAD-{lead.id}"
            }, status=status.HTTP_201_CREATED)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

    def get(self, request):
        leads = CounsellingLead.objects.all().order_by('-created_at')
        serializer = CounsellingLeadSerializer(leads, many=True)
        return Response({
            'totalLeads': leads.count(),
            'leads': serializer.data
        }, status=status.HTTP_200_OK)


class HealthCheckAPIView(APIView):
    def get(self, request):
        return Response({
            'status': 'healthy',
            'framework': 'Django REST Framework',
            'database': 'PostgreSQL'
        }, status=status.HTTP_200_OK)
