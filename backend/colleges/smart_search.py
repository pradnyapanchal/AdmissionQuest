import re
import unicodedata
from django.db.models import F, Q
from rest_framework import status, views
from rest_framework.permissions import AllowAny
from rest_framework.response import Response

from accounts.permissions import IsSuperUserOnly
from sections.models import ListingPageSEO
from .models import BoardingSchool, College
from .portal_models_helper import get_user_saved_and_applied_ids


MULTILINGUAL_MAP = {
    # Hindi / Devanagari & Hinglish -> English search concepts
    'इंजीनियरिंग': 'engineering',
    'अभियांत्रिकी': 'engineering',
    'बीटेक': 'btech engineering',
    'प्रबंधन': 'management',
    'मैनेजमेंट': 'management',
    'एमबीए': 'mba management',
    'बोर्डिंग': 'boarding',
    'आवासीय': 'boarding',
    'छात्रावास': 'boarding',
    'स्कूल': 'school',
    'विद्यालय': 'school',
    'कॉलेज': 'college',
    'महाविद्यालय': 'college',
    'विश्वविद्यालय': 'university',
    'सर्वश्रेष्ठ': 'best',
    'बेस्ट': 'best',
    'उत्तम': 'best',
    'टॉप': 'top',
    'शीर्ष': 'top',
    'कम': 'low',
    'सस्ता': 'low fee',
    'फीस': 'fee',
    'शुल्क': 'fee',
    'सरकारी': 'government',
    'प्राइवेट': 'private',
    'निजी': 'private',
    'दिल्ली': 'delhi',
    'नई दिल्ली': 'delhi',
    'पुणे': 'pune',
    'मुंबई': 'mumbai',
    'बेंगलुरु': 'bengaluru',
    'बैंगलोर': 'bangalore',
    'देहरादून': 'dehradun',
    'चेन्नई': 'chennai',
    'कोलकाता': 'kolkata',
    'हैदराबाद': 'hyderabad',
    'जयपुर': 'jaipur',
    'अहमदाबाद': 'ahmedabad',
    'नोएडा': 'noida',
    'गुरुग्राम': 'gurgaon',
    'चंडीगढ़': 'chandigarh',
    'लखनऊ': 'lucknow',
    'मसूरी': 'mussoorie',
    'नैनीताल': 'nainital',
    'शिमला': 'shimla',
    'ऊटी': 'ooty',
    'भारत': 'india',
    # Common regional / Hinglish / abbreviation expansions
    'engg': 'engineering',
    'btech': 'engineering',
    'mtech': 'engineering',
    'pgdm': 'management',
    'mba': 'management',
    'bschool': 'management',
    'b-school': 'management',
    'residential': 'boarding',
    'hostel': 'boarding',
    'cbse': 'cbse',
    'icse': 'icse',
    'ib': 'ib',
}

INTENT_WORDS = {
    'top', 'best', 'good', 'ranked', 'rank', 'no1', 'number', 'leading', 'famous',
    'popular', 'featured', 'college', 'colleges', 'school', 'schools', 'institute',
    'institutes', 'university', 'in', 'of', 'for', 'the', 'and', 'with', 'near',
    'india', 'list', 'low', 'fee', 'fees', 'affordable', 'cheap',
}


def _normalize_query(raw: str) -> str:
    txt = unicodedata.normalize('NFKC', (raw or '').strip()).lower()
    # Replace Devanagari / punctuation separators with space
    for src, dst in MULTILINGUAL_MAP.items():
        if src in txt:
            txt = txt.replace(src, f' {dst} ')
    txt = re.sub(r'[-_/]+', ' ', txt)
    txt = re.sub(r'\s+', ' ', txt).strip()
    return txt


def _serialize_college_hit(c: College) -> dict:
    from .serializers import _apply_aq_display_counts
    rep = {
        'id': c.id,
        'kind': 'college',
        'name': c.name,
        'popular_name': c.popular_name,
        'slug': c.slug,
        'city': c.city,
        'state': c.state,
        'sections': c.sections or [],
        'streams': c.streams or [],
        'rating': c.rating,
        'view_count': int(c.view_count or 0),
        'views': int(c.view_count or 0),
        'manual_rank': c.manual_rank,
        'is_featured': c.is_featured,
        'is_verified': c.is_verified,
        'average_package_lpa': float(c.average_package_lpa) if c.average_package_lpa else None,
        'logo_url': c.logo_url or (c.logo.url if c.logo else None),
        'cover_image_url': c.cover_image_url or (c.cover_image.url if c.cover_image else None),
        'href': f'/college/{c.slug or c.id}',
    }
    _apply_aq_display_counts(rep, 'college', c.id, c)
    rep['views'] = rep.get('view_count', 0)
    return rep


def _serialize_school_hit(s: BoardingSchool) -> dict:
    from .serializers import _apply_aq_display_counts
    rep = {
        'id': s.id,
        'kind': 'boarding_school',
        'name': s.name,
        'popular_name': s.popular_name or s.name,
        'slug': s.slug,
        'city': s.city,
        'state': s.state,
        'sections': ['boarding_school'],
        'streams': s.boards or [],
        'board': ', '.join(s.boards) if s.boards else '',
        'rating': s.rating,
        'view_count': int(s.view_count or 0),
        'views': int(s.view_count or 0),
        'manual_rank': s.manual_rank,
        'is_featured': s.is_featured,
        'is_verified': s.is_verified,
        'annual_fee_inr': s.annual_fee_min_inr,
        'logo_url': s.logo_url or (s.logo.url if s.logo else None),
        'cover_image_url': s.cover_image_url or (s.cover_image.url if s.cover_image else None),
        'href': f'/boarding-school/{s.slug or s.id}',
    }
    _apply_aq_display_counts(rep, 'boarding_school', s.id, s)
    rep['views'] = rep.get('view_count', 0)
    return rep


class SmartSearchAPIView(views.APIView):
    """
    Multilingual, word-by-word, alphabet-prefix & SEO-intent smart search
    directly backed by PostgreSQL (College, BoardingSchool, ListingPageSEO).
    Returns empty results when nothing in the database matches.
    """
    permission_classes = [AllowAny]

    def get(self, request):
        raw_q = (request.query_params.get('q') or '').strip()
        section = (request.query_params.get('section') or 'all').strip().lower()
        try:
            explicit_limit = int(request.query_params.get('limit') or 0)
        except ValueError:
            explicit_limit = 0

        if not raw_q:
            return Response({
                'query': '',
                'normalized_query': '',
                'intent': {},
                'results': [],
                'seo_pages': [],
                'total': 0,
                'found': False,
                'message': 'Please enter a search term.',
            })

        norm = _normalize_query(raw_q)
        tokens = [t for t in norm.split(' ') if t]

        # Detect "top N" / "top best" / "low fee" intent
        top_n = explicit_limit if explicit_limit > 0 else 20
        m = re.search(r'\btop\s*(\d{1,3})\b', norm)
        if m and explicit_limit <= 0:
            top_n = max(1, min(int(m.group(1)), 50))

        is_top_intent = any(w in tokens for w in ('top', 'best', 'ranked', 'rank', 'leading'))
        is_low_fee = ('low' in tokens and 'fee' in tokens) or 'affordable' in tokens or 'cheap' in tokens

        # Detect section hint from query if section == 'all'
        wants_engineering = 'engineering' in tokens
        wants_management = 'management' in tokens
        wants_boarding = 'boarding' in tokens or ('school' in tokens and not wants_engineering and not wants_management)

        search_colleges = section in ('all', 'engineering', 'management', 'colleges')
        search_boarding = section in ('all', 'boarding_school', 'boarding')
        if section == 'all':
            if wants_boarding and not (wants_engineering or wants_management):
                search_colleges = False
                search_boarding = True
            elif (wants_engineering or wants_management) and not wants_boarding:
                search_colleges = True
                search_boarding = False

        # Non-intent tokens must match DB fields!
        content_tokens = [
            t for t in tokens
            if t not in INTENT_WORDS and not re.fullmatch(r'\d+', t)
        ]

        college_hits = []
        school_hits = []

        if search_colleges:
            c_qs = College.objects.filter(status='published')
            if section == 'engineering' or (section == 'all' and wants_engineering and not wants_management):
                c_qs = c_qs.filter(Q(sections__contains=['engineering']) | Q(streams__overlap=['Engineering', 'engineering']))
            elif section == 'management' or (section == 'all' and wants_management and not wants_engineering):
                c_qs = c_qs.filter(Q(sections__contains=['management']) | Q(streams__overlap=['Management', 'management']))

            for tok in content_tokens:
                if tok in ('engineering', 'management'):
                    c_qs = c_qs.filter(
                        Q(sections__contains=[tok])
                        | Q(streams__overlap=[tok, tok.title(), tok.upper()])
                        | Q(name__icontains=tok)
                        | Q(description__icontains=tok)
                    )
                else:
                    c_qs = c_qs.filter(
                        Q(name__icontains=tok)
                        | Q(popular_name__icontains=tok)
                        | Q(city__icontains=tok)
                        | Q(state__icontains=tok)
                        | Q(locality__icontains=tok)
                        | Q(slug__icontains=tok)
                        | Q(streams__overlap=[tok, tok.title(), tok.upper()])
                        | Q(specialties__overlap=[tok, tok.title(), tok.upper()])
                        | Q(ownership__icontains=tok)
                        | Q(focus_keyword__icontains=tok)
                    )

            # If user ONLY typed intent words like "top 10" or "best", rank by manual_rank & rating
            if content_tokens or is_top_intent:
                c_qs = c_qs.order_by(
                    F('manual_rank').asc(nulls_last=True),
                    '-is_featured',
                    '-rating',
                    '-view_count',
                    'name',
                )[:top_n]
                college_hits = [_serialize_college_hit(c) for c in c_qs]

        if search_boarding:
            s_qs = BoardingSchool.objects.filter(status='published')
            for tok in content_tokens:
                if tok in ('boarding', 'school'):
                    continue
                s_qs = s_qs.filter(
                    Q(name__icontains=tok)
                    | Q(popular_name__icontains=tok)
                    | Q(city__icontains=tok)
                    | Q(state__icontains=tok)
                    | Q(locality__icontains=tok)
                    | Q(slug__icontains=tok)
                    | Q(boards__overlap=[tok, tok.title(), tok.upper()])
                    | Q(boarding_type__icontains=tok)
                    | Q(gender_type__icontains=tok)
                    | Q(categories__overlap=[tok, tok.title(), tok.upper()])
                    | Q(focus_keyword__icontains=tok)
                )

            if content_tokens or is_top_intent:
                if is_low_fee:
                    s_qs = s_qs.order_by(F('annual_fee_min_inr').asc(nulls_last=True), '-rating')[:top_n]
                else:
                    s_qs = s_qs.order_by(
                        F('manual_rank').asc(nulls_last=True),
                        '-is_featured',
                        '-rating',
                        '-view_count',
                        'name',
                    )[:top_n]
                school_hits = [_serialize_school_hit(s) for s in s_qs]

        # Match SEO Landing Pages too (e.g. "top 10 engineering colleges in pune")
        seo_qs = ListingPageSEO.objects.filter(status='published')
        for tok in content_tokens:
            seo_qs = seo_qs.filter(
                Q(url_path__icontains=tok)
                | Q(h1__icontains=tok)
                | Q(seo_title__icontains=tok)
                | Q(city__icontains=tok)
                | Q(state__icontains=tok)
                | Q(board_or_stream__icontains=tok)
                | Q(focus_keyword__icontains=tok)
            )
        seo_pages = [
            {
                'id': p.id,
                'page_key': p.page_key,
                'url_path': p.url_path,
                'h1': p.h1 or p.seo_title,
                'institution_type': p.institution_type,
                'city': p.city,
                'state': p.state,
            }
            for p in seo_qs[:5]
        ]

        combined = college_hits + school_hits
        combined.sort(
            key=lambda x: (
                x['manual_rank'] if x['manual_rank'] is not None else 999999,
                0 if x['is_featured'] else 1,
                -(x['rating'] or 0),
            )
        )
        combined = combined[:top_n]

        found = len(combined) > 0 or len(seo_pages) > 0
        return Response({
            'query': raw_q,
            'normalized_query': norm,
            'intent': {
                'top_n': top_n,
                'is_top_intent': is_top_intent,
                'is_low_fee': is_low_fee,
                'tokens': content_tokens,
            },
            'results': combined,
            'seo_pages': seo_pages,
            'total': len(combined),
            'found': found,
            'message': '' if found else f'No results found for "{raw_q}".',
        })


class RecommendationsAPIView(views.APIView):
    """
    Personalized recommendations based on user's viewed/saved institutions.
    Falls back to Default Best, Ranked (manual_rank), and Featured institutions
    when no/insufficient user preference history exists.
    """
    permission_classes = [AllowAny]

    def get(self, request):
        section = (request.query_params.get('section') or 'all').strip().lower()
        viewed_colleges_raw = request.query_params.get('viewed_colleges') or ''
        viewed_schools_raw = request.query_params.get('viewed_schools') or ''
        try:
            limit = max(1, min(int(request.query_params.get('limit') or 6), 24))
        except ValueError:
            limit = 6

        viewed_college_ids = [int(x) for x in viewed_colleges_raw.split(',') if x.strip().isdigit()]
        viewed_school_ids = [int(x) for x in viewed_schools_raw.split(',') if x.strip().isdigit()]

        saved_c_ids, saved_s_ids = get_user_saved_and_applied_ids(request.user)
        fav_college_ids = list(dict.fromkeys(viewed_college_ids + saved_c_ids))
        fav_school_ids = list(dict.fromkeys(viewed_school_ids + saved_s_ids))

        from django.core.cache import cache
        cache_key = (
            f"aq_recs_v1_{section}_{limit}_"
            f"{','.join(map(str, fav_college_ids[:10]))}_"
            f"{','.join(map(str, fav_school_ids[:10]))}"
        )
        cached = cache.get(cache_key)
        if cached is not None:
            return Response(cached)

        personalized = False
        results = []

        if section in ('all', 'engineering', 'management', 'colleges'):
            base_c = College.objects.filter(status='published')
            if section in ('engineering', 'management'):
                base_c = base_c.filter(sections__contains=[section])

            if fav_college_ids:
                fav_objs = list(College.objects.filter(id__in=fav_college_ids))
                cities = list({c.city for c in fav_objs if c.city})
                states = list({c.state for c in fav_objs if c.state})
                streams = []
                for c in fav_objs:
                    streams.extend(c.streams or [])
                streams = list({s for s in streams if s})

                pref_q = Q()
                if cities:
                    pref_q |= Q(city__in=cities)
                if states:
                    pref_q |= Q(state__in=states)
                if streams:
                    pref_q |= Q(streams__overlap=streams[:5])

                matched = list(
                    base_c.filter(pref_q)
                    .exclude(id__in=fav_college_ids)
                    .order_by(F('manual_rank').asc(nulls_last=True), '-is_featured', '-rating', '-view_count')[:limit]
                )
                if matched:
                    personalized = True
                    results.extend([_serialize_college_hit(c) for c in matched])

            if len(results) < limit:
                existing_ids = {r['id'] for r in results if r['kind'] == 'college'}
                try:
                    from sections.models import RecommendedInstitution
                    rec_qs = RecommendedInstitution.objects.filter(
                        is_active=True,
                        college__isnull=False,
                        college__status='published',
                    ).select_related('college').order_by('order', 'id')
                    if section in ('engineering', 'management'):
                        rec_qs = rec_qs.filter(section=section)
                    for rec in rec_qs:
                        if len(results) >= limit:
                            break
                        if rec.college_id not in existing_ids:
                            existing_ids.add(rec.college_id)
                            results.append(_serialize_college_hit(rec.college))
                except Exception:
                    pass
            if len(results) < limit:
                existing_ids = {r['id'] for r in results if r['kind'] == 'college'}
                fallback_c = base_c.exclude(id__in=existing_ids).order_by(
                    F('manual_rank').asc(nulls_last=True),
                    '-is_featured',
                    '-rating',
                    '-view_count',
                )[: (limit - len(results))]
                results.extend([_serialize_college_hit(c) for c in fallback_c])

        if section in ('all', 'boarding_school', 'boarding') and (section != 'all' or len(results) < limit):
            base_s = BoardingSchool.objects.filter(status='published')
            need = limit if section != 'all' else max(2, limit - len(results))

            if fav_school_ids:
                fav_s = list(BoardingSchool.objects.filter(id__in=fav_school_ids))
                cities = list({s.city for s in fav_s if s.city})
                boards = []
                for s in fav_s:
                    boards.extend(s.boards or [])
                boards = list({b for b in boards if b})
                pref_sq = Q()
                if cities:
                    pref_sq |= Q(city__in=cities)
                if boards:
                    pref_sq |= Q(boards__overlap=boards[:5])
                matched_s = list(
                    base_s.filter(pref_sq)
                    .exclude(id__in=fav_school_ids)
                    .order_by(F('manual_rank').asc(nulls_last=True), '-is_featured', '-rating', '-view_count')[:need]
                )
                if matched_s:
                    personalized = True
                    results.extend([_serialize_school_hit(s) for s in matched_s])

            if len(results) < limit:
                existing_s_ids = {r['id'] for r in results if r['kind'] == 'boarding_school'}
                try:
                    from sections.models import RecommendedInstitution
                    rec_sqs = RecommendedInstitution.objects.filter(
                        is_active=True,
                        boarding_school__isnull=False,
                        boarding_school__status='published',
                        section='boarding_school',
                    ).select_related('boarding_school').order_by('order', 'id')
                    for rec in rec_sqs:
                        if len(results) >= limit:
                            break
                        if rec.boarding_school_id not in existing_s_ids:
                            existing_s_ids.add(rec.boarding_school_id)
                            results.append(_serialize_school_hit(rec.boarding_school))
                except Exception:
                    pass
            if len(results) < limit:
                existing_s_ids = {r['id'] for r in results if r['kind'] == 'boarding_school'}
                fallback_s = base_s.exclude(id__in=existing_s_ids).order_by(
                    F('manual_rank').asc(nulls_last=True),
                    '-is_featured',
                    '-rating',
                    '-view_count',
                )[: max(0, limit - len(results))]
                results.extend([_serialize_school_hit(s) for s in fallback_s])

        payload = {
            'personalized': personalized,
            'source': 'user_favourites_and_history' if personalized else 'default_best_ranked_featured',
            'results': results[:limit],
        }
        cache.set(cache_key, payload, 60)
        return Response(payload)


class SetInstitutionRankAPIView(views.APIView):
    """
    Super Admin endpoint to set/clear manual_rank and is_featured on any College or BoardingSchool.
    """
    permission_classes = [IsSuperUserOnly]

    def post(self, request):
        kind = (request.data.get('kind') or 'college').strip().lower()
        inst_id = request.data.get('id')
        rank_val = request.data.get('manual_rank')
        is_featured = request.data.get('is_featured')

        if not inst_id:
            return Response({'error': 'Institution id is required.'}, status=status.HTTP_400_BAD_REQUEST)

        parsed_rank = None
        if rank_val not in (None, '', 'null'):
            try:
                parsed_rank = int(rank_val)
                if parsed_rank < 1:
                    return Response({'error': 'Rank must be >= 1.'}, status=status.HTTP_400_BAD_REQUEST)
            except (TypeError, ValueError):
                return Response({'error': 'Rank must be an integer.'}, status=status.HTTP_400_BAD_REQUEST)

        model_cls = BoardingSchool if kind in ('boarding', 'boarding_school', 'school') else College
        obj = model_cls.objects.filter(id=inst_id).first()
        if not obj:
            return Response({'error': 'Institution not found.'}, status=status.HTTP_404_NOT_FOUND)

        if parsed_rank is not None:
            conflict = model_cls.objects.filter(manual_rank=parsed_rank).exclude(id=obj.id).first()
            if conflict:
                return Response(
                    {'error': f'Rank #{parsed_rank} is already assigned to "{conflict.name}". Remove or change that rank first.'},
                    status=status.HTTP_400_BAD_REQUEST,
                )

        update_fields = ['manual_rank']
        obj.manual_rank = parsed_rank
        if is_featured is not None:
            obj.is_featured = bool(is_featured)
            update_fields.append('is_featured')
        obj.save(update_fields=update_fields)

        # Sync with Homepage FeaturedInstitution & TransparentRanking so changes show on Homepage immediately
        try:
            from sections.models import FeaturedInstitution, TransparentRanking
            is_bs = model_cls is BoardingSchool
            target_secs = ['boarding_school'] if is_bs else (
                [s for s in (obj.sections or []) if s in ('management', 'engineering')] or ['engineering']
            )
            if is_featured is not None:
                if obj.is_featured:
                    for idx, sec in enumerate(target_secs):
                        lookup = {'boarding_school': obj, 'section': sec} if is_bs else {'college': obj, 'section': sec}
                        FeaturedInstitution.objects.update_or_create(
                            **lookup,
                            defaults={
                                'badge': 'Featured',
                                'order': parsed_rank if parsed_rank is not None else 10 + idx,
                                'is_active': True,
                            },
                        )
                else:
                    if is_bs:
                        FeaturedInstitution.objects.filter(boarding_school=obj).delete()
                    else:
                        FeaturedInstitution.objects.filter(college=obj).delete()

            if parsed_rank is not None:
                for sec in target_secs:
                    lookup = {'boarding_school': obj, 'section': sec} if is_bs else {'college': obj, 'section': sec}
                    TransparentRanking.objects.update_or_create(
                        **lookup,
                        defaults={
                            'rank_display': f'#{parsed_rank}',
                            'order': parsed_rank,
                            'is_active': True,
                        },
                    )
            else:
                if is_bs:
                    TransparentRanking.objects.filter(boarding_school=obj).delete()
                else:
                    TransparentRanking.objects.filter(college=obj).delete()
        except Exception:
            pass

        return Response({
            'id': obj.id,
            'kind': kind,
            'name': obj.name,
            'manual_rank': obj.manual_rank,
            'is_featured': obj.is_featured,
        })
