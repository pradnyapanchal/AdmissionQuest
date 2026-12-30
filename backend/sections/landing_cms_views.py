import copy
import re
import uuid
from datetime import datetime, timezone

from django.core.cache import cache
from django.db.models import Avg, Count, Q
from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from accounts.permissions import IsSuperAdmin
from colleges.models import BoardingSchool, College, CollegeCourse, InstitutionReview
from .models import HomepageSection, LandingPageVersion, ListingPageSEO, NewsBlog
from .serializers import ListingPageSEOSerializer

META_STORE_KEY = 'aq_landing_cms_meta_v1'
TEMPLATES_STORE_KEY = 'aq_landing_cms_templates_v1'
GROUPS_STORE_KEY = 'aq_landing_cms_groups_v1'
SHARED_STORE_KEY = 'aq_landing_cms_shared_v1'

SCRIPT_STYLE_RE = re.compile(
    r'<(script|style|iframe|object|embed|form|input|meta|link)\b[^>]*>[\s\S]*?</\1>|<(script|style|iframe|object|embed|form|input|meta|link)\b[^>]*\/?>',
    re.I,
)
EVENT_HANDLER_RE = re.compile(r'\son[a-z]+\s*=\s*(?:"[^"]*"|\'[^\']*\'|[^\s>]+)', re.I)
JS_PROTO_RE = re.compile(r'\b(href|src)\s*=\s*([\'"])\s*(?:javascript|vbscript|data):[\s\S]*?\2', re.I)

DB_FIELD_OPTIONS = {
    'rank': 'Rank',
    'name': 'Institution Name',
    'city': 'City',
    'state': 'State',
    'location': 'Location (City, State)',
    'locality': 'Locality / Area',
    'boardsOrStreams': 'Board / Stream / Affiliation',
    'feeLabel': 'Approx. Annual Fees',
    'studentTeacherRatio': 'Student-Teacher Ratio',
    'founded': 'Year of Establishment',
    'gender': 'Gender / Co-ed Status',
    'category': 'Institution Category',
    'ownership': 'Ownership (Govt / Private)',
    'gradesOrCourses': 'Grades / Courses Offered',
    'rating': 'Genuine Review Rating',
    'reviews': 'Approved Review Count',
    'views': 'Profile Views',
    'admissionsOpen': 'Admissions Status',
    'verified': 'Verification Status',
}

SORT_OPTIONS = [
    {'value': 'highest_rated', 'label': 'Highest Rated (Genuine Reviews)'},
    {'value': 'lowest_fees', 'label': 'Lowest Annual Fees'},
    {'value': 'highest_fees', 'label': 'Highest Annual Fees'},
    {'value': 'most_viewed', 'label': 'Most Viewed / Popular'},
    {'value': 'recently_added', 'label': 'Recently Added'},
    {'value': 'alphabetical', 'label': 'Alphabetical (A – Z)'},
    {'value': 'featured', 'label': 'Featured / Verified First'},
    {'value': 'manual', 'label': 'Manual Selection Order'},
]


def _now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


def _sanitize_html(raw: str) -> str:
    if not raw:
        return ''
    s = SCRIPT_STYLE_RE.sub('', str(raw))
    s = EVENT_HANDLER_RE.sub('', s)
    s = JS_PROTO_RE.sub(r'\1="#"', s)
    return s.strip()


def _safe_url(raw: str) -> str:
    s = str(raw or '').strip()
    if not s:
        return ''
    if s.startswith('/') or s.startswith('https://') or s.startswith('http://') or s.startswith('#'):
        return s
    return ''


def _clean_slug(raw: str) -> str:
    return str(raw or '').strip().lower().strip('/')


def _kv_load(key: str, default):
    row = HomepageSection.objects.filter(section_key=key).first()
    if not row or row.content is None:
        return copy.deepcopy(default)
    return copy.deepcopy(row.content)


def _kv_save(key: str, data):
    obj, _ = HomepageSection.objects.get_or_create(section_key=key, defaults={'title': key, 'content': data})
    obj.content = data
    obj.save()


def _format_fee_inr(fmin: int, fmax: int) -> str:
    a = int(fmin or 0)
    b = int(fmax or 0)
    if a <= 0 and b <= 0:
        return ''
    if a > 0 and b > 0 and b != a:
        return f'₹{a:,} – ₹{b:,}/yr'
    return f'₹{(a or b):,}/yr'


def _sanitize_section(raw: dict, idx: int = 0) -> dict:
    out = copy.deepcopy(raw) if isinstance(raw, dict) else {}
    out['id'] = str(out.get('id') or f'sec-{uuid.uuid4().hex[:8]}')
    out['type'] = str(out.get('type') or 'rich_text').strip()
    out['heading'] = str(out.get('heading') or '').strip()
    out['intro'] = str(out.get('intro') or '').strip()
    out['note'] = str(out.get('note') or '').strip()
    if 'bodyHtml' in out:
        out['bodyHtml'] = _sanitize_html(out.get('bodyHtml') or '')
    out['visible'] = bool(out.get('visible', True))
    out['order'] = int(out.get('order') if out.get('order') is not None else idx + 1)
    out['source'] = str(out.get('source') or 'individual')
    if isinstance(out.get('links'), list):
        clean_links = []
        for lk in out['links']:
            if isinstance(lk, dict) and str(lk.get('label') or '').strip():
                href = _safe_url(lk.get('href') or '')
                if href:
                    clean_links.append({'label': str(lk['label']).strip(), 'href': href})
        out['links'] = clean_links
    if isinstance(out.get('tables'), list):
        clean_tables = []
        for t_idx, tbl in enumerate(out['tables']):
            if not isinstance(tbl, dict):
                continue
            ct = copy.deepcopy(tbl)
            ct['id'] = str(ct.get('id') or f'tbl-{uuid.uuid4().hex[:8]}')
            ct['heading'] = str(ct.get('heading') or f'Table {t_idx + 1}').strip()
            ct['description'] = str(ct.get('description') or '').strip()
            ct['note'] = str(ct.get('note') or '').strip()
            ct['visible'] = bool(ct.get('visible', True))
            ct['mode'] = 'dynamic' if ct.get('mode') == 'dynamic' else 'manual'
            if isinstance(ct.get('rows'), list):
                for row in ct['rows']:
                    if isinstance(row, dict) and isinstance(row.get('cells'), list):
                        for cell in row['cells']:
                            if isinstance(cell, dict) and cell.get('href'):
                                cell['href'] = _safe_url(cell['href'])
            clean_tables.append(ct)
        out['tables'] = clean_tables
    return out


def _normalize_seo_config(raw_seo: dict, obj: ListingPageSEO | None = None) -> dict:
    s = raw_seo if isinstance(raw_seo, dict) else {}
    return {
        'seoTitle': str(s.get('seoTitle') if 'seoTitle' in s else (obj.seo_title if obj else '') or '').strip(),
        'metaDescription': str(s.get('metaDescription') if 'metaDescription' in s else (obj.seo_description if obj else '') or '').strip(),
        'h1': str(s.get('h1') if 'h1' in s else (obj.h1 if obj else '') or '').strip(),
        'focusKeyword': str(s.get('focusKeyword') if 'focusKeyword' in s else (obj.focus_keyword if obj else '') or '').strip(),
        'secondaryKeywords': [str(x).strip() for x in (s.get('secondaryKeywords') or []) if str(x).strip()],
        'canonicalUrl': _safe_url(s.get('canonicalUrl') if 'canonicalUrl' in s else (obj.canonical_url if obj else '') or ''),
        'noIndex': bool(s.get('noIndex') if 'noIndex' in s else (obj.no_index if obj else False)),
        'noFollow': bool(s.get('noFollow', False)),
        'ogTitle': str(s.get('ogTitle') or '').strip(),
        'ogDescription': str(s.get('ogDescription') or '').strip(),
        'ogImage': _safe_url(s.get('ogImage') or ''),
        'schemaTypes': [str(x).strip() for x in (s.get('schemaTypes') or ['BreadcrumbList', 'ItemList', 'FAQPage']) if str(x).strip()],
        'includeInSitemap': bool(s.get('includeInSitemap', True)),
    }


def _seo_status_for(seo_cfg: dict) -> str:
    has_t = bool(seo_cfg.get('seoTitle'))
    has_d = bool(seo_cfg.get('metaDescription'))
    has_h1 = bool(seo_cfg.get('h1'))
    if has_t and has_d and has_h1:
        return 'complete'
    if has_t or has_d or has_h1:
        return 'partial'
    return 'missing'


def _review_stats_for_boarding(ids: list[int]) -> dict[int, tuple[float, int]]:
    if not ids:
        return {}
    rows = (
        InstitutionReview.objects.filter(boarding_school_id__in=ids, status='approved')
        .values('boarding_school_id')
        .annotate(avg_r=Avg('rating'), cnt=Count('id'))
    )
    return {int(r['boarding_school_id']): (round(float(r['avg_r'] or 0.0), 1), int(r['cnt'] or 0)) for r in rows}


def _review_stats_for_colleges(ids: list[int]) -> dict[int, tuple[float, int]]:
    if not ids:
        return {}
    rows = (
        InstitutionReview.objects.filter(college_id__in=ids, status='approved')
        .values('college_id')
        .annotate(avg_r=Avg('rating'), cnt=Count('id'))
    )
    return {int(r['college_id']): (round(float(r['avg_r'] or 0.0), 1), int(r['cnt'] or 0)) for r in rows}


def _query_institutions_for_config(cfg: dict, groups_by_id: dict | None = None) -> tuple[int, list[dict], dict]:
    """Unified strictly parameterized query engine over real BoardingSchool and College models."""
    sel_mode = str(cfg.get('selectionMode') or 'all_matching').strip()
    filters = copy.deepcopy(cfg.get('filters') or {})
    selected_ids = list(cfg.get('selectedSchoolIds') or [])

    if sel_mode == 'group' and cfg.get('groupId') and groups_by_id:
        grp = groups_by_id.get(str(cfg['groupId']))
        if grp:
            sel_mode = grp.get('selectionMode') or 'all_matching'
            filters = copy.deepcopy(grp.get('filters') or {})
            selected_ids = list(grp.get('selectedSchoolIds') or [])

    scope = str(filters.get('institutionScope') or 'boarding_school').strip().lower()
    combinator = str(filters.get('combinator') or 'AND').upper()
    sort_by = str(cfg.get('sortBy') or 'highest_rated').strip()
    limit = max(1, min(100, int(cfg.get('limit') or 10)))

    def _combine(clauses: list[Q]) -> Q:
        if not clauses:
            return Q()
        acc = clauses[0]
        for c in clauses[1:]:
            acc = (acc | c) if combinator == 'OR' else (acc & c)
        return acc

    items: list[dict] = []
    board_counter: dict[str, int] = {}
    ownership_counter: dict[str, int] = {}
    fee_ranges = {'Below ₹1L': 0, '₹1L – ₹3L': 0, '₹3L – ₹6L': 0, 'Above ₹6L': 0}

    # --- Query Boarding Schools ---
    if scope in ('boarding_school', 'all', ''):
        qs = BoardingSchool.objects.filter(status='published')
        if sel_mode == 'manual':
            bs_ids = []
            for x in selected_ids:
                sx = str(x)
                if sx.startswith('bs:'):
                    sx = sx[3:]
                if sx.isdigit():
                    bs_ids.append(int(sx))
            qs = qs.filter(id__in=bs_ids) if bs_ids else qs.none()
        else:
            clauses = []
            if filters.get('states'):
                q_st = Q()
                for st in filters['states']:
                    q_st |= Q(state__iexact=str(st).strip())
                clauses.append(q_st)
            if filters.get('cities'):
                q_ct = Q()
                for ct in filters['cities']:
                    low = str(ct).strip()
                    q_ct |= Q(city__icontains=low)
                    if low.lower() in ('bengaluru', 'bangalore'):
                        q_ct |= Q(city__icontains='Bangalore') | Q(city__icontains='Bengaluru')
                clauses.append(q_ct)
            if filters.get('localities'):
                q_loc = Q()
                for loc in filters['localities']:
                    q_loc |= Q(locality__icontains=str(loc).strip())
                clauses.append(q_loc)
            if filters.get('pincode'):
                clauses.append(Q(pincode__icontains=str(filters['pincode']).strip()))
            if filters.get('boards'):
                q_b = Q()
                for b in filters['boards']:
                    q_b |= Q(boards__icontains=str(b).strip())
                clauses.append(q_b)
            if filters.get('genders'):
                q_g = Q()
                for g in filters['genders']:
                    low = str(g).strip().lower()
                    if 'girl' in low:
                        q_g |= Q(gender_type__icontains='girl')
                    elif 'boy' in low:
                        q_g |= Q(gender_type__icontains='boy')
                    else:
                        q_g |= Q(gender_type__icontains='co')
                clauses.append(q_g)
            if filters.get('categories'):
                q_c = Q()
                for cat in filters['categories']:
                    low = str(cat).strip().lower()
                    if 'international' in low:
                        q_c |= Q(international=True)
                    elif 'government' in low or 'govt' in low:
                        q_c |= Q(ownership__icontains='govt') | Q(ownership__icontains='government') | Q(ownership__icontains='public')
                    elif 'day' in low:
                        q_c |= Q(boarding_type__icontains='day')
                    elif 'full' in low or 'boarding' in low:
                        q_c |= Q(boarding_type__icontains='boarding')
                    elif 'private' in low:
                        q_c |= Q(ownership__icontains='private')
                if q_c:
                    clauses.append(q_c)
            if filters.get('feeMin') not in (None, ''):
                try:
                    clauses.append(Q(annual_fee_max_inr__gte=int(filters['feeMin'])) | Q(annual_fee_min_inr__gte=int(filters['feeMin'])))
                except (TypeError, ValueError):
                    pass
            if filters.get('feeMax') not in (None, ''):
                try:
                    clauses.append(Q(annual_fee_min_inr__gt=0, annual_fee_min_inr__lte=int(filters['feeMax'])))
                except (TypeError, ValueError):
                    pass
            if filters.get('foundedMin') not in (None, ''):
                try:
                    clauses.append(Q(established_year__gte=int(filters['foundedMin'])))
                except (TypeError, ValueError):
                    pass
            if filters.get('foundedMax') not in (None, ''):
                try:
                    clauses.append(Q(established_year__lte=int(filters['foundedMax'])))
                except (TypeError, ValueError):
                    pass
            if filters.get('verifiedOnly'):
                clauses.append(Q(is_verified=True))
            if filters.get('featuredOnly'):
                clauses.append(Q(is_featured=True))
            if filters.get('admissionsOpen'):
                clauses.append(Q(admissions_open=True))
            if filters.get('internationalOnly'):
                clauses.append(Q(international=True))
            if filters.get('hasStr'):
                clauses.append(~Q(student_teacher_ratio='') & ~Q(student_teacher_ratio__isnull=True))
            if filters.get('search'):
                sq = str(filters['search']).strip()
                clauses.append(Q(name__icontains=sq) | Q(city__icontains=sq) | Q(locality__icontains=sq))
            if clauses:
                qs = qs.filter(_combine(clauses))

        bs_list = list(qs[:300])
        rev_map = _review_stats_for_boarding([s.id for s in bs_list])
        for s in bs_list:
            avg_r, rev_cnt = rev_map.get(s.id, (0.0, 0))
            fmin = int(s.annual_fee_min_inr or 0)
            fmax = int(s.annual_fee_max_inr or 0)
            boards = list(s.boards or [])
            for b in boards:
                board_counter[b] = board_counter.get(b, 0) + 1
            if s.ownership:
                ownership_counter[s.ownership] = ownership_counter.get(s.ownership, 0) + 1
            fv = fmin or fmax
            if fv > 0:
                if fv < 100000:
                    fee_ranges['Below ₹1L'] += 1
                elif fv <= 300000:
                    fee_ranges['₹1L – ₹3L'] += 1
                elif fv <= 600000:
                    fee_ranges['₹3L – ₹6L'] += 1
                else:
                    fee_ranges['Above ₹6L'] += 1
            items.append({
                'id': s.id,
                'compositeId': f'bs:{s.id}',
                'entityKind': 'boarding_school',
                'slug': s.slug or str(s.id),
                'name': s.name,
                'href': f'/boarding-schools/{s.slug or s.id}',
                'city': s.city or '',
                'state': s.state or '',
                'location': ', '.join(x for x in (s.city, s.state) if x),
                'locality': s.locality or '',
                'boardsOrStreams': ', '.join(boards),
                'boardsList': boards,
                'feeMin': fmin,
                'feeMax': fmax,
                'feeLabel': _format_fee_inr(fmin, fmax),
                'studentTeacherRatio': (s.student_teacher_ratio or '').strip(),
                'founded': s.established_year or '',
                'gender': s.gender_type or '',
                'category': s.boarding_type or 'Boarding School',
                'ownership': s.ownership or '',
                'gradesOrCourses': s.grades_offered or '',
                'rating': avg_r if rev_cnt > 0 else '',
                'reviews': rev_cnt,
                'views': int(s.view_count or 0),
                'admissionsOpen': 'Open' if s.admissions_open else 'Closed',
                'verified': 'Verified' if s.is_verified else 'Standard',
                'isFeatured': bool(s.is_featured),
                'createdTs': s.created_at.timestamp() if s.created_at else 0,
            })

    # --- Query Colleges (Engineering / Management / All) ---
    if scope in ('college', 'engineering', 'management', 'all'):
        qs = College.objects.filter(status='published')
        if scope in ('engineering', 'management'):
            qs = qs.filter(sections__contains=[scope])
        if sel_mode == 'manual':
            c_ids = []
            for x in selected_ids:
                sx = str(x)
                if sx.startswith('col:'):
                    sx = sx[4:]
                elif sx.startswith('bs:'):
                    continue
                if sx.isdigit():
                    c_ids.append(int(sx))
            qs = qs.filter(id__in=c_ids) if c_ids else qs.none()
        else:
            clauses = []
            if filters.get('states'):
                q_st = Q()
                for st in filters['states']:
                    q_st |= Q(state__iexact=str(st).strip())
                clauses.append(q_st)
            if filters.get('cities'):
                q_ct = Q()
                for ct in filters['cities']:
                    low = str(ct).strip()
                    q_ct |= Q(city__icontains=low)
                    if low.lower() in ('bengaluru', 'bangalore'):
                        q_ct |= Q(city__icontains='Bangalore') | Q(city__icontains='Bengaluru')
                clauses.append(q_ct)
            if filters.get('localities'):
                q_loc = Q()
                for loc in filters['localities']:
                    q_loc |= Q(locality__icontains=str(loc).strip())
                clauses.append(q_loc)
            if filters.get('pincode'):
                clauses.append(Q(pincode__icontains=str(filters['pincode']).strip()))
            if filters.get('boards'):
                q_b = Q()
                for b in filters['boards']:
                    q_b |= Q(sections__icontains=str(b).strip()) | Q(affiliation__icontains=str(b).strip())
                clauses.append(q_b)
            if filters.get('ownership'):
                clauses.append(Q(ownership__icontains=str(filters['ownership']).strip()))
            if filters.get('foundedMin') not in (None, ''):
                try:
                    clauses.append(Q(established_year__gte=int(filters['foundedMin'])))
                except (TypeError, ValueError):
                    pass
            if filters.get('foundedMax') not in (None, ''):
                try:
                    clauses.append(Q(established_year__lte=int(filters['foundedMax'])))
                except (TypeError, ValueError):
                    pass
            if filters.get('verifiedOnly'):
                clauses.append(Q(is_verified=True))
            if filters.get('featuredOnly'):
                clauses.append(Q(is_featured=True))
            if filters.get('search'):
                sq = str(filters['search']).strip()
                clauses.append(Q(name__icontains=sq) | Q(city__icontains=sq))
            if clauses:
                qs = qs.filter(_combine(clauses))

        c_list = list(qs[:300])
        c_ids = [c.id for c in c_list]
        rev_map = _review_stats_for_colleges(c_ids)
        # Aggregate course fees safely
        fee_map = {}
        if c_ids:
            for row in (
                CollegeCourse.objects.filter(college_id__in=c_ids)
                .values('college_id')
                .annotate(fmin=Count('id'))
            ):
                pass
            from django.db.models import Min as DMin, Max as DMax
            for row in (
                CollegeCourse.objects.filter(college_id__in=c_ids, fee_min_inr__gt=0)
                .values('college_id')
                .annotate(fmin=DMin('fee_min_inr'), fmax=DMax('fee_max_inr'))
            ):
                fee_map[int(row['college_id'])] = (int(row['fmin'] or 0), int(row['fmax'] or 0))

        for c in c_list:
            avg_r, rev_cnt = rev_map.get(c.id, (0.0, 0))
            fmin, fmax = fee_map.get(c.id, (0, 0))
            # Respect fee filters on colleges too
            if sel_mode != 'manual':
                if filters.get('feeMin') not in (None, ''):
                    try:
                        if (fmax or fmin) < int(filters['feeMin']):
                            continue
                    except (TypeError, ValueError):
                        pass
                if filters.get('feeMax') not in (None, ''):
                    try:
                        if fmin <= 0 or fmin > int(filters['feeMax']):
                            continue
                    except (TypeError, ValueError):
                        pass
            secs = [s.title() for s in (c.sections or [])]
            for s_lbl in secs:
                board_counter[s_lbl] = board_counter.get(s_lbl, 0) + 1
            if c.ownership:
                ownership_counter[c.ownership] = ownership_counter.get(c.ownership, 0) + 1
            fv = fmin or fmax
            if fv > 0:
                if fv < 100000:
                    fee_ranges['Below ₹1L'] += 1
                elif fv <= 300000:
                    fee_ranges['₹1L – ₹3L'] += 1
                elif fv <= 600000:
                    fee_ranges['₹3L – ₹6L'] += 1
                else:
                    fee_ranges['Above ₹6L'] += 1
            items.append({
                'id': c.id,
                'compositeId': f'col:{c.id}',
                'entityKind': 'college',
                'slug': c.slug or str(c.id),
                'name': c.name,
                'href': f'/colleges/{c.slug or c.id}',
                'city': c.city or '',
                'state': c.state or '',
                'location': ', '.join(x for x in (c.city, c.state) if x),
                'locality': c.locality or '',
                'boardsOrStreams': ', '.join(secs) or (c.affiliation or ''),
                'boardsList': secs,
                'feeMin': fmin,
                'feeMax': fmax,
                'feeLabel': _format_fee_inr(fmin, fmax),
                'studentTeacherRatio': '',
                'founded': c.established_year or '',
                'gender': '',
                'category': c.institution_type or (secs[0] if secs else 'College'),
                'ownership': c.ownership or '',
                'gradesOrCourses': ', '.join(secs),
                'rating': avg_r if rev_cnt > 0 else '',
                'reviews': rev_cnt,
                'views': int(c.view_count or 0),
                'admissionsOpen': 'Open',
                'verified': 'Verified' if c.is_verified else 'Standard',
                'isFeatured': bool(c.is_featured),
                'createdTs': c.created_at.timestamp() if c.created_at else 0,
            })

    total = len(items)

    # Sort items
    if sort_by == 'lowest_fees':
        items.sort(key=lambda x: (x['feeMin'] if x['feeMin'] > 0 else 999999999, x['name']))
    elif sort_by == 'highest_fees':
        items.sort(key=lambda x: (-(x['feeMax'] or x['feeMin']), x['name']))
    elif sort_by == 'most_viewed':
        items.sort(key=lambda x: (-x['views'], -x['reviews'], x['name']))
    elif sort_by == 'recently_added':
        items.sort(key=lambda x: -x['createdTs'])
    elif sort_by == 'alphabetical':
        items.sort(key=lambda x: x['name'].lower())
    elif sort_by == 'featured':
        items.sort(key=lambda x: (0 if x['isFeatured'] else 1, -x['views'], x['name']))
    elif sort_by == 'manual' and selected_ids:
        order_map = {str(v): i for i, v in enumerate(selected_ids)}
        items.sort(key=lambda x: order_map.get(x['compositeId'], order_map.get(str(x['id']), 9999)))
    else:
        items.sort(key=lambda x: (-(float(x['rating'] or 0.0)), -x['reviews'], -x['views'], x['name']))

    sliced = items[:limit]
    for idx, it in enumerate(sliced, 1):
        it['rank'] = idx

    stats = {
        'total': total,
        'boardDistribution': ', '.join(f'{k} ({v})' for k, v in sorted(board_counter.items(), key=lambda kv: -kv[1])[:6]) or 'Not Available',
        'feeBreakdown': ', '.join(f'{k}: {v}' for k, v in fee_ranges.items() if v > 0) or 'Not Available',
        'ownershipBreakdown': ', '.join(f'{k} ({v})' for k, v in sorted(ownership_counter.items(), key=lambda kv: -kv[1])[:4]) or 'Not Available',
    }
    return total, sliced, stats


def _map_items_to_table_rows(items: list[dict], columns: list[dict], missing_label: str = 'Not Available') -> tuple[list[dict], list[str]]:
    rows = []
    missing_counts: dict[str, int] = {}
    for idx, it in enumerate(items, 1):
        cells = []
        for col in columns:
            fld = str(col.get('field') or 'name')
            val = it.get(fld)
            if val in (None, '', []):
                text = missing_label
                missing_counts[col.get('label') or fld] = missing_counts.get(col.get('label') or fld, 0) + 1
            else:
                text = str(val)
            cell = {'text': text}
            if fld == 'name' and it.get('href'):
                cell['href'] = it['href']
            cells.append(cell)
        rows.append({'id': f'dyn-{it["compositeId"]}-{idx}', 'cells': cells})
    warnings = [f'{cnt} row(s) missing "{lbl}"' for lbl, cnt in missing_counts.items()]
    return rows, warnings


def _default_aq_templates() -> list[dict]:
    return [
        {
            'id': 'tpl-aq-top-10-fees',
            'name': 'Top 10 Institutions with Fees Structure',
            'description': 'Dynamic Top 10 table with fees, board/stream, STR, and year established.',
            'sectionType': 'top_schools_table',
            'heading': 'Top 10 Institutions with Fees Structure (2027-28)',
            'intro': 'Compare verified annual fees, affiliations, and campus metrics.',
            'note': 'Fees shown are approximate annual figures and subject to official confirmation.',
            'tableMode': 'dynamic',
            'selectionMode': 'all_matching',
            'filters': {'combinator': 'AND', 'institutionScope': 'boarding_school'},
            'sortBy': 'highest_rated',
            'limit': 10,
            'missingValueLabel': 'Not Available',
            'columns': [
                {'id': 'c1', 'label': 'Institution Name', 'field': 'name'},
                {'id': 'c2', 'label': 'Board / Stream', 'field': 'boardsOrStreams'},
                {'id': 'c3', 'label': 'Approx. Annual Fees', 'field': 'feeLabel'},
                {'id': 'c4', 'label': 'Student-Teacher Ratio', 'field': 'studentTeacherRatio'},
                {'id': 'c5', 'label': 'Year Est.', 'field': 'founded'},
            ],
            'updatedAt': _now_iso()[:10],
        },
        {
            'id': 'tpl-aq-eng-top10',
            'name': 'Top 10 Engineering Colleges Table',
            'description': 'Dynamic engineering colleges ranked by verified reviews & popularity.',
            'sectionType': 'school_category_table',
            'heading': 'Top Engineering Colleges with Fees & Ownership',
            'intro': 'Verified B.Tech / B.E. colleges with real database fee & ownership details.',
            'tableMode': 'dynamic',
            'selectionMode': 'all_matching',
            'filters': {'combinator': 'AND', 'institutionScope': 'engineering'},
            'sortBy': 'highest_rated',
            'limit': 10,
            'missingValueLabel': 'Not Available',
            'columns': [
                {'id': 'c1', 'label': 'College Name', 'field': 'name'},
                {'id': 'c2', 'label': 'City', 'field': 'city'},
                {'id': 'c3', 'label': 'Ownership', 'field': 'ownership'},
                {'id': 'c4', 'label': 'Approx. Annual Fees', 'field': 'feeLabel'},
                {'id': 'c5', 'label': 'Year Est.', 'field': 'founded'},
            ],
            'updatedAt': _now_iso()[:10],
        },
        {
            'id': 'tpl-aq-mgmt-top10',
            'name': 'Top Management / MBA Colleges Table',
            'description': 'Dynamic management colleges table with fee & ownership columns.',
            'sectionType': 'school_category_table',
            'heading': 'Top Management & MBA Colleges',
            'intro': 'Compare verified MBA, PGDM, and BBA colleges.',
            'tableMode': 'dynamic',
            'selectionMode': 'all_matching',
            'filters': {'combinator': 'AND', 'institutionScope': 'management'},
            'sortBy': 'highest_rated',
            'limit': 10,
            'missingValueLabel': 'Not Available',
            'columns': [
                {'id': 'c1', 'label': 'College Name', 'field': 'name'},
                {'id': 'c2', 'label': 'City', 'field': 'city'},
                {'id': 'c3', 'label': 'Ownership', 'field': 'ownership'},
                {'id': 'c4', 'label': 'Approx. Annual Fees', 'field': 'feeLabel'},
                {'id': 'c5', 'label': 'Genuine Rating', 'field': 'rating'},
            ],
            'updatedAt': _now_iso()[:10],
        },
        {
            'id': 'tpl-aq-cbse-boarding',
            'name': 'Top CBSE Boarding Schools',
            'description': 'CBSE-affiliated boarding schools with fees and gender status.',
            'sectionType': 'school_category_table',
            'heading': 'Top CBSE Boarding Schools',
            'intro': 'Verified CBSE residential campuses across the region.',
            'tableMode': 'dynamic',
            'selectionMode': 'all_matching',
            'filters': {'combinator': 'AND', 'institutionScope': 'boarding_school', 'boards': ['CBSE']},
            'sortBy': 'highest_rated',
            'limit': 10,
            'missingValueLabel': 'Not Available',
            'columns': [
                {'id': 'c1', 'label': 'School Name', 'field': 'name'},
                {'id': 'c2', 'label': 'Board', 'field': 'boardsOrStreams'},
                {'id': 'c3', 'label': 'Annual Fees', 'field': 'feeLabel'},
                {'id': 'c4', 'label': 'Gender', 'field': 'gender'},
            ],
            'updatedAt': _now_iso()[:10],
        },
        {
            'id': 'tpl-aq-affordable',
            'name': 'Affordable Institutions (Under ₹2L/yr)',
            'description': 'Value-for-money verified institutions sorted by lowest fees.',
            'sectionType': 'school_category_table',
            'heading': 'Affordable Institutions with Low Fees',
            'intro': 'Quality verified campuses with annual fees under ₹2,00,000.',
            'tableMode': 'dynamic',
            'selectionMode': 'all_matching',
            'filters': {'combinator': 'AND', 'institutionScope': 'boarding_school', 'feeMax': 200000},
            'sortBy': 'lowest_fees',
            'limit': 10,
            'missingValueLabel': 'Not Available',
            'columns': [
                {'id': 'c1', 'label': 'Institution Name', 'field': 'name'},
                {'id': 'c2', 'label': 'City', 'field': 'city'},
                {'id': 'c3', 'label': 'Annual Fees', 'field': 'feeLabel'},
                {'id': 'c4', 'label': 'Board / Stream', 'field': 'boardsOrStreams'},
            ],
            'updatedAt': _now_iso()[:10],
        },
    ]


def _default_aq_groups() -> list[dict]:
    return [
        {
            'id': 'grp-aq-blr-boarding',
            'name': 'Bengaluru Boarding Schools',
            'description': 'Published boarding schools in Bengaluru / Bangalore.',
            'selectionMode': 'all_matching',
            'filters': {'combinator': 'AND', 'institutionScope': 'boarding_school', 'cities': ['Bengaluru']},
            'selectedSchoolIds': [],
            'updatedAt': _now_iso()[:10],
        },
        {
            'id': 'grp-aq-blr-eng',
            'name': 'Bengaluru Engineering Colleges',
            'description': 'Published engineering colleges in Bengaluru.',
            'selectionMode': 'all_matching',
            'filters': {'combinator': 'AND', 'institutionScope': 'engineering', 'cities': ['Bengaluru']},
            'selectedSchoolIds': [],
            'updatedAt': _now_iso()[:10],
        },
        {
            'id': 'grp-aq-top-mba',
            'name': 'Top Management & MBA Colleges',
            'description': 'Verified management institutions nationwide.',
            'selectionMode': 'all_matching',
            'filters': {'combinator': 'AND', 'institutionScope': 'management', 'verifiedOnly': True},
            'selectedSchoolIds': [],
            'updatedAt': _now_iso()[:10],
        },
        {
            'id': 'grp-aq-featured',
            'name': 'Featured Verified Institutions',
            'description': 'Featured boarding schools and colleges.',
            'selectionMode': 'all_matching',
            'filters': {'combinator': 'AND', 'institutionScope': 'all', 'featuredOnly': True},
            'selectedSchoolIds': [],
            'updatedAt': _now_iso()[:10],
        },
    ]


def _default_bengaluru_aq_sections() -> list[dict]:
    cols_std = [
        {'id': 'c1', 'label': 'School Name', 'field': 'name'},
        {'id': 'c2', 'label': 'Board', 'field': 'boardsOrStreams'},
        {'id': 'c3', 'label': 'Approx. Annual Fees', 'field': 'feeLabel'},
        {'id': 'c4', 'label': 'Student-Teacher Ratio', 'field': 'studentTeacherRatio'},
        {'id': 'c5', 'label': 'Year Est.', 'field': 'founded'},
    ]
    return [
        {
            'id': 'aq-blr-top10',
            'type': 'top_schools_table',
            'heading': 'Top 10 Boarding Schools in Bengaluru with Fees Structure (2027-28)',
            'intro': 'Compare verified Bengaluru boarding schools across board affiliation, approximate annual fees, student-teacher ratio, and year of establishment.',
            'note': 'Fees shown are approximate annual figures and subject to school confirmation.',
            'visible': True,
            'order': 1,
            'source': 'individual',
            'tables': [
                {
                    'id': 'tbl-aq-blr-top10',
                    'heading': 'Top 10 Bengaluru Boarding Schools — Fees & Key Metrics',
                    'mode': 'dynamic',
                    'selectionMode': 'all_matching',
                    'filters': {'combinator': 'AND', 'institutionScope': 'boarding_school', 'cities': ['Bengaluru']},
                    'sortBy': 'highest_rated',
                    'limit': 10,
                    'missingValueLabel': 'Not Available',
                    'columns': cols_std,
                    'visible': True,
                }
            ],
        },
        {
            'id': 'aq-blr-highlights',
            'type': 'key_highlights',
            'heading': 'Key Highlights of Boarding Schools in Bengaluru',
            'intro': 'Live database snapshot of verified Bengaluru campuses.',
            'visible': True,
            'order': 2,
            'source': 'individual',
            'filters': {'combinator': 'AND', 'institutionScope': 'boarding_school', 'cities': ['Bengaluru']},
            'highlightsRows': [
                {'id': 'h1', 'category': 'Total Verified Schools', 'details': '{{total_institutions}}'},
                {'id': 'h2', 'category': 'Boards Available', 'details': '{{board_distribution}}'},
                {'id': 'h3', 'category': 'Fee Range Breakdown', 'details': '{{fee_breakdown}}'},
                {'id': 'h4', 'category': 'Ownership Breakdown', 'details': '{{ownership_breakdown}}'},
                {'id': 'h5', 'category': 'Top Schools in Bengaluru', 'details': '{{top_institutions}}'},
            ],
        },
        {
            'id': 'aq-blr-facts',
            'type': 'quick_facts',
            'heading': 'Quick Facts about Bengaluru Schools',
            'visible': True,
            'order': 3,
            'source': 'individual',
            'quickFacts': [
                {'id': 'f1', 'label': 'Admission Window', 'value': 'September – February', 'note': 'International boards open earlier'},
                {'id': 'f2', 'label': 'Major Boards', 'value': 'CBSE, ICSE, IB, IGCSE', 'note': 'Verified affiliations'},
                {'id': 'f3', 'label': 'Key Campuses Belt', 'value': 'Sarjapur, Whitefield, Devanahalli, Kanakapura', 'note': 'Spacious residential corridors'},
            ],
        },
        {
            'id': 'aq-blr-pop',
            'type': 'top_popularity',
            'heading': 'Top 5 Bengaluru Schools by Popularity',
            'intro': 'Ranked using genuine database profile views and approved parent reviews.',
            'visible': True,
            'order': 4,
            'source': 'individual',
            'tables': [
                {
                    'id': 'tbl-aq-blr-pop',
                    'heading': 'Most Viewed Bengaluru Campuses',
                    'mode': 'dynamic',
                    'selectionMode': 'all_matching',
                    'filters': {'combinator': 'AND', 'institutionScope': 'boarding_school', 'cities': ['Bengaluru']},
                    'sortBy': 'most_viewed',
                    'limit': 5,
                    'missingValueLabel': 'Not Available',
                    'columns': [
                        {'id': 'c1', 'label': 'Rank', 'field': 'rank'},
                        {'id': 'c2', 'label': 'School Name', 'field': 'name'},
                        {'id': 'c3', 'label': 'Board', 'field': 'boardsOrStreams'},
                        {'id': 'c4', 'label': 'Annual Fees', 'field': 'feeLabel'},
                        {'id': 'c5', 'label': 'Profile Views', 'field': 'views'},
                    ],
                    'visible': True,
                }
            ],
        },
        {
            'id': 'aq-blr-cbse',
            'type': 'school_category_table',
            'heading': 'Top CBSE Boarding Schools in Bengaluru',
            'intro': 'CBSE residential schools in Bengaluru for JEE, NEET, and holistic academics.',
            'visible': True,
            'order': 5,
            'source': 'individual',
            'tables': [
                {
                    'id': 'tbl-aq-blr-cbse',
                    'heading': 'Bengaluru CBSE Boarding Schools',
                    'mode': 'dynamic',
                    'selectionMode': 'all_matching',
                    'filters': {'combinator': 'AND', 'institutionScope': 'boarding_school', 'cities': ['Bengaluru'], 'boards': ['CBSE']},
                    'sortBy': 'highest_rated',
                    'limit': 10,
                    'missingValueLabel': 'Not Available',
                    'columns': cols_std,
                    'visible': True,
                }
            ],
        },
        {
            'id': 'aq-blr-coed',
            'type': 'school_category_table',
            'heading': 'Top Co-ed & International Schools in Bengaluru',
            'intro': 'Co-educational and IB/IGCSE residential schools across Bengaluru.',
            'visible': True,
            'order': 6,
            'source': 'individual',
            'tables': [
                {
                    'id': 'tbl-aq-blr-coed',
                    'heading': 'Co-ed Boarding Schools in Bengaluru',
                    'mode': 'dynamic',
                    'selectionMode': 'all_matching',
                    'filters': {'combinator': 'AND', 'institutionScope': 'boarding_school', 'cities': ['Bengaluru'], 'genders': ['Co-ed']},
                    'sortBy': 'highest_rated',
                    'limit': 10,
                    'missingValueLabel': 'Not Available',
                    'columns': [
                        {'id': 'c1', 'label': 'School Name', 'field': 'name'},
                        {'id': 'c2', 'label': 'Gender', 'field': 'gender'},
                        {'id': 'c3', 'label': 'Board', 'field': 'boardsOrStreams'},
                        {'id': 'c4', 'label': 'Annual Fees', 'field': 'feeLabel'},
                    ],
                    'visible': True,
                }
            ],
        },
        {
            'id': 'aq-blr-why',
            'type': 'why_popular',
            'heading': 'Why Boarding Schools in Bengaluru Are Popular',
            'bodyHtml': '<p>Bengaluru combines India\'s strongest STEM and global innovation ecosystem with spacious green residential campuses along Sarjapur, Whitefield, and Devanahalli. Families choose Bengaluru for its IB, IGCSE, CBSE, and ICSE options, cosmopolitan peer groups, and modern sports and hostel facilities.</p>',
            'visible': True,
            'order': 7,
            'source': 'individual',
        },
        {
            'id': 'aq-blr-adm',
            'type': 'admission_process',
            'heading': 'Admission Process & Required Documents',
            'intro': 'Standard admission workflow for Bengaluru boarding schools.',
            'visible': True,
            'order': 8,
            'source': 'individual',
            'admissionSteps': [
                {'id': 's1', 'stepNumber': 1, 'title': 'Enquiry & Application Form', 'description': 'Shortlist campuses and submit online enquiry or registration.', 'timeline': 'Sept – Dec'},
                {'id': 's2', 'stepNumber': 2, 'title': 'Campus Visit & Interaction', 'description': 'Tour hostels, labs, and complete student assessment.', 'timeline': 'Nov – Feb'},
                {'id': 's3', 'stepNumber': 3, 'title': 'Document Verification & Seat Confirmation', 'description': 'Submit academic transcripts and complete admission formalities.', 'timeline': 'Jan – Mar'},
            ],
            'documentsRequired': ['Birth Certificate', 'Last 2 Years Academic Report Cards', 'Transfer Certificate (TC)', 'Medical Fitness & Vaccination Record', 'Student & Parent ID Proofs'],
        },
        {
            'id': 'aq-blr-choose',
            'type': 'how_to_choose',
            'heading': 'How to Choose the Right School in Bengaluru',
            'bodyHtml': '<ul><li><strong>Curriculum alignment:</strong> Match CBSE/ICSE vs IB/IGCSE to higher education plans.</li><li><strong>Pastoral care & hostels:</strong> Check warden ratios, dining nutrition, and infirmary support.</li><li><strong>Fee clarity:</strong> Verify tuition, boarding, caution deposit, and annual escalation policies.</li></ul>',
            'visible': True,
            'order': 9,
            'source': 'individual',
        },
        {
            'id': 'aq-blr-method',
            'type': 'ranking_methodology',
            'heading': 'Our Ranking & Verification Methodology',
            'bodyHtml': '<p>AdmissionQuest displays strictly verified institutional records, published fee disclosures, and genuine approved parent/student reviews. We never publish fabricated ratings or synthetic scores.</p>',
            'visible': True,
            'order': 10,
            'source': 'individual',
        },
        {
            'id': 'aq-blr-desk',
            'type': 'editorial_desk',
            'heading': 'Expert Editorial & Research Desk',
            'visible': True,
            'order': 11,
            'source': 'individual',
            'editorialAuthor': {
                'name': 'AdmissionQuest Editorial & Research Desk',
                'role': 'Institution Data & Admissions Verification Team',
                'badge': 'Verified Research Desk',
                'updatedDate': _now_iso()[:10],
                'bio': 'Compiled from verified institution submissions, board records, and genuine published reviews.',
            },
        },
        {
            'id': 'aq-blr-compare',
            'type': 'interactive_comparison',
            'heading': 'Compare Bengaluru Boarding Schools Side by Side',
            'intro': 'Search, filter by board or fee range, and sort verified campuses live.',
            'visible': True,
            'order': 12,
            'source': 'individual',
            'comparisonConfig': {
                'selectionMode': 'all_matching',
                'filters': {'combinator': 'AND', 'institutionScope': 'boarding_school', 'cities': ['Bengaluru']},
                'sortBy': 'highest_rated',
                'limit': 30,
                'enableSearch': True,
                'enableBoardFilter': True,
                'enableFeeFilter': True,
                'enableSort': True,
            },
        },
        {
            'id': 'aq-blr-reviews',
            'type': 'verified_reviews',
            'heading': 'Verified Parent & Student Reviews',
            'intro': 'Only genuine approved reviews from our database are displayed here.',
            'visible': True,
            'order': 13,
            'source': 'individual',
            'filters': {'combinator': 'AND', 'institutionScope': 'boarding_school', 'cities': ['Bengaluru']},
            'maxReviews': 6,
        },
        {
            'id': 'aq-blr-faqs',
            'type': 'faqs',
            'heading': 'Frequently Asked Questions — Bengaluru Boarding Schools',
            'visible': True,
            'order': 14,
            'source': 'individual',
            'enableFaqSchema': True,
        },
        {
            'id': 'aq-blr-blogs',
            'type': 'related_blogs',
            'heading': 'Related Admissions Guides & Articles',
            'visible': True,
            'order': 15,
            'source': 'individual',
            'selectedBlogIds': [],
        },
    ]


def _ensure_aq_starter_seed():
    """Non-destructively seed starter templates, groups, and Bengaluru example page."""
    if not _kv_load(TEMPLATES_STORE_KEY, []):
        _kv_save(TEMPLATES_STORE_KEY, _default_aq_templates())
    if not _kv_load(GROUPS_STORE_KEY, []):
        _kv_save(GROUPS_STORE_KEY, _default_aq_groups())

    meta = _kv_load(META_STORE_KEY, {})
    if not isinstance(meta, dict):
        meta = {}

    example_key = 'boarding-schools-in-bengaluru'
    obj, created = ListingPageSEO.objects.get_or_create(
        page_key=example_key,
        defaults={
            'url_path': example_key,
            'live_href': '/boarding-schools?city=Bengaluru',
            'status': 'published',
            'city': 'Bengaluru',
            'state': 'Karnataka',
            'institution_type': 'boarding_school',
            'seo_title': 'Top Boarding Schools in Bengaluru (2027-28) | Fees, Admissions & Reviews',
            'seo_description': 'Compare verified boarding schools in Bengaluru with annual fee structures, CBSE/ICSE/IB/IGCSE boards, admission dates, and genuine parent reviews.',
            'focus_keyword': 'boarding schools in bengaluru',
            'h1': 'Best Boarding Schools in Bengaluru (2027-28)',
            'intro_paragraph': 'Explore verified residential schools in Bengaluru with fee structures, board affiliations, and genuine reviews.',
            'custom_faqs': [
                {
                    'id': 'aq-faq-1',
                    'question': 'What is the average annual fee for boarding schools in Bengaluru?',
                    'answer': 'Annual fees generally range from ₹2.5 Lakh to ₹12+ Lakh depending on CBSE, ICSE, IB, or IGCSE curriculum and residential tier.',
                    'status': 'active',
                    'order': 1,
                },
                {
                    'id': 'aq-faq-2',
                    'question': 'When do Bengaluru boarding school admissions open?',
                    'answer': 'Most campuses open enquiries between September and February for the upcoming academic session.',
                    'status': 'active',
                    'order': 2,
                },
            ],
        },
    )
    if example_key not in meta:
        meta[example_key] = {
            'pageName': 'Boarding Schools in Bengaluru',
            'sections': _default_bengaluru_aq_sections(),
            'seoConfig': _normalize_seo_config({}, obj),
            'draftSections': None,
            'draftSeoConfig': None,
            'hasDraftChanges': False,
        }
        _kv_save(META_STORE_KEY, meta)


def _resolve_sections_live(sections: list[dict], page_ctx: dict) -> list[dict]:
    groups = _kv_load(GROUPS_STORE_KEY, [])
    groups_by_id = {str(g.get('id')): g for g in groups if isinstance(g, dict)}
    default_scope = page_ctx.get('institution_type') or 'boarding_school'

    all_blogs = []
    if any(s.get('type') == 'related_blogs' for s in sections if isinstance(s, dict)):
        all_blogs = list(NewsBlog.objects.filter(is_active=True).order_by('-published_at')[:40])

    resolved = []
    for sec in sorted([s for s in sections if isinstance(s, dict)], key=lambda x: x.get('order', 0)):
        out = copy.deepcopy(sec)
        stype = out.get('type')

        if isinstance(out.get('tables'), list):
            hydrated = []
            for tbl in out['tables']:
                t = copy.deepcopy(tbl)
                if t.get('mode') == 'dynamic':
                    eff_filters = copy.deepcopy(t.get('filters') or {})
                    if not eff_filters.get('institutionScope'):
                        eff_filters['institutionScope'] = default_scope
                    if not eff_filters.get('cities') and page_ctx.get('city'):
                        eff_filters['cities'] = [page_ctx['city']]
                    if not eff_filters.get('states') and page_ctx.get('state'):
                        eff_filters['states'] = [page_ctx['state']]
                    total, items, _st = _query_institutions_for_config(
                        {
                            'selectionMode': t.get('selectionMode') or 'all_matching',
                            'filters': eff_filters,
                            'selectedSchoolIds': t.get('selectedSchoolIds') or [],
                            'groupId': t.get('groupId') or '',
                            'sortBy': t.get('sortBy') or 'highest_rated',
                            'limit': t.get('limit') or 10,
                        },
                        groups_by_id,
                    )
                    cols = t.get('columns') or [
                        {'id': 'c1', 'label': 'Institution Name', 'field': 'name'},
                        {'id': 'c2', 'label': 'Board / Stream', 'field': 'boardsOrStreams'},
                        {'id': 'c3', 'label': 'Annual Fees', 'field': 'feeLabel'},
                    ]
                    rows, warnings = _map_items_to_table_rows(items, cols, t.get('missingValueLabel') or 'Not Available')
                    t['resolvedRows'] = rows
                    t['totalMatching'] = total
                    t['missingWarnings'] = warnings
                    t['refreshedAt'] = _now_iso()
                else:
                    t['resolvedRows'] = t.get('rows') or []
                    t['totalMatching'] = len(t['resolvedRows'])
                hydrated.append(t)
            out['tables'] = hydrated

        if stype == 'key_highlights':
            eff_filters = copy.deepcopy(out.get('filters') or {})
            if not eff_filters.get('institutionScope'):
                eff_filters['institutionScope'] = default_scope
            if not eff_filters.get('cities') and page_ctx.get('city'):
                eff_filters['cities'] = [page_ctx['city']]
            total, top_items, stats = _query_institutions_for_config({'selectionMode': 'all_matching', 'filters': eff_filters, 'limit': 5}, groups_by_id)
            top_names = ', '.join(x['name'] for x in top_items[:5]) or 'Not Available'
            repl = {
                '{{total_institutions}}': f'{total} Verified Institutions',
                '{{total_schools}}': f'{total} Verified Institutions',
                '{{board_distribution}}': stats['boardDistribution'],
                '{{fee_breakdown}}': stats['feeBreakdown'],
                '{{ownership_breakdown}}': stats['ownershipBreakdown'],
                '{{top_institutions}}': top_names,
                '{{top_schools}}': top_names,
            }
            out['resolvedHighlights'] = [
                {
                    'id': r.get('id'),
                    'category': r.get('category', ''),
                    'details': _apply_tokens(str(r.get('details') or ''), repl),
                }
                for r in (out.get('highlightsRows') or [])
            ]

        if stype == 'interactive_comparison':
            cc = out.get('comparisonConfig') if isinstance(out.get('comparisonConfig'), dict) else {}
            eff_filters = copy.deepcopy(cc.get('filters') or {})
            if not eff_filters.get('institutionScope'):
                eff_filters['institutionScope'] = default_scope
            if not eff_filters.get('cities') and page_ctx.get('city'):
                eff_filters['cities'] = [page_ctx['city']]
            total, items, _st = _query_institutions_for_config(
                {
                    'selectionMode': cc.get('selectionMode') or 'all_matching',
                    'filters': eff_filters,
                    'selectedSchoolIds': cc.get('selectedSchoolIds') or [],
                    'groupId': cc.get('groupId') or '',
                    'sortBy': cc.get('sortBy') or 'highest_rated',
                    'limit': cc.get('limit') or 30,
                },
                groups_by_id,
            )
            out['comparisonSchools'] = items
            out['comparisonTotal'] = total

        if stype == 'verified_reviews':
            eff_filters = copy.deepcopy(out.get('filters') or {})
            if not eff_filters.get('institutionScope'):
                eff_filters['institutionScope'] = default_scope
            if not eff_filters.get('cities') and page_ctx.get('city'):
                eff_filters['cities'] = [page_ctx['city']]
            _tot, matched, _st = _query_institutions_for_config({'selectionMode': 'all_matching', 'filters': eff_filters, 'limit': 100}, groups_by_id)
            bs_ids = [x['id'] for x in matched if x['entityKind'] == 'boarding_school']
            col_ids = [x['id'] for x in matched if x['entityKind'] == 'college']
            rev_qs = InstitutionReview.objects.filter(status='approved').filter(
                Q(boarding_school_id__in=bs_ids) | Q(college_id__in=col_ids)
            ).select_related('boarding_school', 'college').order_by('-created_at')
            rev_total = rev_qs.count()
            agg_avg = round(float(rev_qs.aggregate(a=Avg('rating'))['a'] or 0.0), 1) if rev_total > 0 else 0.0
            max_rev = max(1, min(20, int(out.get('maxReviews') or 6)))
            rev_items = []
            for rv in rev_qs[:max_rev]:
                inst = rv.boarding_school or rv.college
                inst_href = (
                    f'/boarding-schools/{rv.boarding_school.slug or rv.boarding_school.id}'
                    if rv.boarding_school_id
                    else f'/colleges/{rv.college.slug or rv.college.id}' if rv.college_id else ''
                )
                rev_items.append({
                    'id': rv.id,
                    'author': rv.reviewer_name or 'Verified User',
                    'role': rv.reviewer_role or 'Parent / Student',
                    'rating': rv.rating,
                    'text': rv.comment or '',
                    'schoolName': inst.name if inst else '',
                    'schoolHref': inst_href,
                    'createdAt': rv.created_at.isoformat()[:10] if rv.created_at else '',
                })
            out['resolvedReviews'] = rev_items
            out['reviewsCount'] = rev_total
            out['reviewsAverage'] = agg_avg

        if stype == 'related_blogs':
            sel_ids = [str(x) for x in (out.get('selectedBlogIds') or []) if str(x).strip()]
            by_id = {str(b.id): b for b in all_blogs}
            picked = [by_id[i] for i in sel_ids if i in by_id] or all_blogs[:4]
            out['resolvedBlogs'] = [
                {
                    'id': str(b.id),
                    'slug': b.slug,
                    'title': b.title,
                    'excerpt': b.snippet or '',
                    'category': b.category or 'Admissions',
                    'publishedAt': b.published_at.isoformat()[:10] if b.published_at else '',
                }
                for b in picked
            ]

        resolved.append(out)
    return resolved


def _apply_tokens(text: str, repl: dict[str, str]) -> str:
    for k, v in repl.items():
        text = text.replace(k, v)
    return text


def resolve_cms_sections_for_listing_seo(page_obj: ListingPageSEO | None, cat: str = '', city: str = '', state: str = '') -> tuple[list[dict], list[dict]]:
    """Called by public ListingPageSEOViewSet.resolve() to attach live hydrated CMS sections + FAQs."""
    _ensure_aq_starter_seed()
    meta_map = _kv_load(META_STORE_KEY, {})
    shared_map = _kv_load(SHARED_STORE_KEY, {})

    entry = meta_map.get(page_obj.page_key, {}) if page_obj else {}
    page_secs = list(entry.get('sections') or [])
    existing_keys = {str(s.get('sharedSourceId') or s.get('id')) for s in page_secs if isinstance(s, dict)}

    scope_cat = f'shared_{cat}' if cat else ''
    for scope_key in (scope_cat, 'shared_all'):
        if not scope_key:
            continue
        for s in (shared_map.get(scope_key, {}).get('sharedSections') or []):
            if not isinstance(s, dict) or not s.get('visible', True):
                continue
            sid = str(s.get('id') or '')
            if sid and sid not in existing_keys:
                cloned = copy.deepcopy(s)
                cloned['source'] = scope_key
                cloned['sharedSourceId'] = sid
                page_secs.append(cloned)
                existing_keys.add(sid)

    if not page_secs:
        return [], (page_obj.custom_faqs if page_obj and isinstance(page_obj.custom_faqs, list) else [])

    page_ctx = {
        'city': (page_obj.city if page_obj and page_obj.city else city),
        'state': (page_obj.state if page_obj and page_obj.state else state),
        'institution_type': (page_obj.institution_type if page_obj and page_obj.institution_type else cat or 'boarding_school'),
    }
    resolved = _resolve_sections_live(page_secs, page_ctx)
    faqs = page_obj.custom_faqs if page_obj and isinstance(page_obj.custom_faqs, list) else []
    return resolved, faqs


def _serialize_cms_page(obj: ListingPageSEO, meta_map: dict) -> dict:
    m = meta_map.get(obj.page_key, {}) if isinstance(meta_map, dict) else {}
    seo_cfg = _normalize_seo_config(m.get('seoConfig') or {}, obj)
    sections = m.get('sections') if isinstance(m.get('sections'), list) else []
    draft_sections = m.get('draftSections') if isinstance(m.get('draftSections'), list) else None
    draft_seo = _normalize_seo_config(m['draftSeoConfig'], obj) if isinstance(m.get('draftSeoConfig'), dict) else None
    return {
        'id': obj.page_key,
        'dbId': obj.id,
        'pageKey': obj.page_key,
        'pageName': m.get('pageName') or obj.h1 or obj.seo_title or obj.page_key.replace('-', ' ').title(),
        'urlPath': obj.url_path or obj.page_key,
        'liveHref': obj.live_href or f'/{obj.url_path or obj.page_key}',
        'status': 'draft' if obj.status == 'draft' else 'published',
        'city': obj.city or '',
        'state': obj.state or '',
        'type': obj.institution_type or '',
        'board': obj.board_or_stream or '',
        'schoolCount': obj.institution_count or 0,
        'seoStatus': _seo_status_for(seo_cfg),
        'seoConfig': seo_cfg,
        'draftSeoConfig': draft_seo,
        'sections': sections,
        'draftSections': draft_sections,
        'hasDraftChanges': bool(draft_sections is not None or draft_seo is not None),
        'customFaqs': obj.custom_faqs if isinstance(obj.custom_faqs, list) else [],
        'updatedAt': obj.updated_at.isoformat()[:10] if obj.updated_at else _now_iso()[:10],
    }


def _collect_filter_options() -> dict:
    bs_states = set(BoardingSchool.objects.filter(status='published').exclude(state='').values_list('state', flat=True))
    col_states = set(College.objects.filter(status='published').exclude(state='').values_list('state', flat=True))
    bs_cities = set(BoardingSchool.objects.filter(status='published').exclude(city='').values_list('city', flat=True))
    col_cities = set(College.objects.filter(status='published').exclude(city='').values_list('city', flat=True))
    boards = {'CBSE', 'ICSE', 'CISCE', 'IB', 'IGCSE', 'Cambridge', 'State Board', 'Engineering', 'Management'}
    for blist in BoardingSchool.objects.filter(status='published').values_list('boards', flat=True)[:500]:
        for b in (blist or []):
            if b:
                boards.add(str(b).strip())
    return {
        'states': sorted(bs_states | col_states),
        'cities': sorted(bs_cities | col_cities)[:250],
        'boards': sorted(boards),
        'categories': ['Boarding School', 'Full Boarding', 'Day Boarding', 'International', 'Government', 'Private'],
        'genders': ['Co-ed', 'Girls', 'Boys'],
        'scopes': [
            {'value': 'boarding_school', 'label': 'Boarding Schools'},
            {'value': 'engineering', 'label': 'Engineering Colleges'},
            {'value': 'management', 'label': 'Management / MBA Colleges'},
            {'value': 'college', 'label': 'All Colleges'},
            {'value': 'all', 'label': 'All Institutions (Schools + Colleges)'},
        ],
    }


class AQLandingCmsPagesView(APIView):
    permission_classes = [IsSuperAdmin]

    def get(self, request):
        _ensure_aq_starter_seed()
        meta_map = _kv_load(META_STORE_KEY, {})
        templates = _kv_load(TEMPLATES_STORE_KEY, [])
        groups = _kv_load(GROUPS_STORE_KEY, [])
        shared_map = _kv_load(SHARED_STORE_KEY, {})

        # Build shared entries combining ListingPageSEO shared_* rows + sharedSections
        shared_combined = {}
        for scope_key in ('shared_all', 'shared_engineering', 'shared_management', 'shared_boarding_school', 'shared_colleges'):
            row = ListingPageSEO.objects.filter(page_key=scope_key).first()
            shared_combined[scope_key] = {
                'overviewText': row.overview_text if row else '',
                'whyPopularText': row.why_popular_text if row else '',
                'admissionProcessText': row.admission_process_text if row else '',
                'howToChooseText': row.how_to_choose_text if row else '',
                'methodologyText': row.methodology_text if row else '',
                'bottomText': row.bottom_text if row else '',
                'authorName': row.author_name if row else '',
                'authorRole': row.author_role if row else '',
                'authorBio': row.author_bio if row else '',
                'sharedSections': shared_map.get(scope_key, {}).get('sharedSections', []),
            }

        # Live matching counts for groups
        enriched_groups = []
        for g in groups:
            if not isinstance(g, dict):
                continue
            eg = copy.deepcopy(g)
            cnt, _, _ = _query_institutions_for_config(
                {'selectionMode': g.get('selectionMode') or 'all_matching', 'filters': g.get('filters') or {}, 'selectedSchoolIds': g.get('selectedSchoolIds') or [], 'limit': 1},
            )
            eg['matchingCount'] = cnt
            enriched_groups.append(eg)

        non_shared = ListingPageSEO.objects.exclude(page_key__startswith='shared_').order_by('-updated_at')
        pages = [_serialize_cms_page(o, meta_map) for o in non_shared]

        versions = [
            {
                'id': str(v.id),
                'pageId': v.landing_page.page_key,
                'urlPath': v.landing_page.url_path or v.landing_page.page_key,
                'action': v.note or 'Saved snapshot',
                'savedAt': v.created_at.isoformat()[:16].replace('T', ' '),
            }
            for v in LandingPageVersion.objects.select_related('landing_page').order_by('-created_at')[:60]
        ]

        return Response({
            'pages': pages,
            'templates': templates,
            'schoolGroups': enriched_groups,
            'sharedBelow': shared_combined,
            'versions': versions,
            'filterOptions': _collect_filter_options(),
            'dbFieldOptions': DB_FIELD_OPTIONS,
            'sortOptions': SORT_OPTIONS,
        })

    def post(self, request):
        _ensure_aq_starter_seed()
        body = request.data if isinstance(request.data, dict) else {}
        action = str(body.get('cmsAction') or 'publish').strip().lower()
        meta_map = _kv_load(META_STORE_KEY, {})

        if action == 'duplicate':
            src_key = str(body.get('sourceId') or '').strip()
            src_obj = ListingPageSEO.objects.filter(page_key=src_key).first()
            if not src_obj:
                return Response({'error': 'Source page not found.'}, status=404)
            new_key = f'{src_obj.page_key}-copy-{uuid.uuid4().hex[:4]}'
            dup = ListingPageSEO.objects.create(
                page_key=new_key,
                url_path=new_key,
                live_href=f'/{new_key}',
                status='draft',
                city=src_obj.city,
                state=src_obj.state,
                institution_type=src_obj.institution_type,
                board_or_stream=src_obj.board_or_stream,
                seo_title=f'{src_obj.seo_title} (Copy)' if src_obj.seo_title else '',
                seo_description=src_obj.seo_description,
                focus_keyword=src_obj.focus_keyword,
                h1=f'{src_obj.h1} (Copy)' if src_obj.h1 else '',
                custom_faqs=copy.deepcopy(src_obj.custom_faqs or []),
            )
            src_meta = copy.deepcopy(meta_map.get(src_key, {}))
            src_meta['pageName'] = f'{src_meta.get("pageName") or src_obj.h1 or src_key} (Copy)'
            meta_map[new_key] = src_meta
            _kv_save(META_STORE_KEY, meta_map)
            return Response({'page': _serialize_cms_page(dup, meta_map), 'pages': self._all_pages(meta_map)})

        page_key = _clean_slug(body.get('pageKey') or body.get('id') or body.get('urlPath') or '')
        if not page_key:
            return Response({'error': 'URL slug / page key is required.'}, status=400)

        obj = ListingPageSEO.objects.filter(page_key=page_key).first()
        if not obj:
            obj = ListingPageSEO.objects.create(
                page_key=page_key,
                url_path=_clean_slug(body.get('urlPath') or page_key),
                live_href=str(body.get('liveHref') or f'/{page_key}'),
                status='draft' if body.get('status') == 'draft' else 'published',
                city=str(body.get('city') or '').strip(),
                state=str(body.get('state') or '').strip(),
                institution_type=str(body.get('type') or '').strip(),
                board_or_stream=str(body.get('board') or '').strip(),
            )

        entry = copy.deepcopy(meta_map.get(obj.page_key, {}))
        if body.get('pageName'):
            entry['pageName'] = str(body['pageName']).strip()

        clean_secs = [_sanitize_section(s, i) for i, s in enumerate(body.get('sections') or []) if isinstance(s, dict)]
        seo_cfg = _normalize_seo_config(body.get('seoConfig') or {}, obj)

        if action == 'save_draft':
            entry['draftSections'] = clean_secs
            entry['draftSeoConfig'] = seo_cfg
            entry['hasDraftChanges'] = True
            meta_map[obj.page_key] = entry
            _kv_save(META_STORE_KEY, meta_map)
            LandingPageVersion.objects.create(
                landing_page=obj,
                saved_by=getattr(request.user, 'username', 'Super Admin'),
                note='Saved Draft via Advanced CMS',
                snapshot={'sections': clean_secs, 'seoConfig': seo_cfg, 'customFaqs': body.get('customFaqs') or obj.custom_faqs},
            )
            return Response({'page': _serialize_cms_page(obj, meta_map), 'pages': self._all_pages(meta_map)})

        if action == 'discard_draft':
            entry['draftSections'] = None
            entry['draftSeoConfig'] = None
            entry['hasDraftChanges'] = False
            meta_map[obj.page_key] = entry
            _kv_save(META_STORE_KEY, meta_map)
            return Response({'page': _serialize_cms_page(obj, meta_map), 'pages': self._all_pages(meta_map)})

        # Publish Live
        entry['sections'] = clean_secs
        entry['seoConfig'] = seo_cfg
        entry['draftSections'] = None
        entry['draftSeoConfig'] = None
        entry['hasDraftChanges'] = False
        meta_map[obj.page_key] = entry
        _kv_save(META_STORE_KEY, meta_map)

        obj.status = 'draft' if body.get('status') == 'draft' else 'published'
        if body.get('urlPath'):
            obj.url_path = _clean_slug(body['urlPath'])
        if body.get('liveHref'):
            obj.live_href = str(body['liveHref']).strip()
        if 'city' in body:
            obj.city = str(body.get('city') or '').strip()
        if 'state' in body:
            obj.state = str(body.get('state') or '').strip()
        if 'type' in body:
            obj.institution_type = str(body.get('type') or '').strip()
        if 'board' in body:
            obj.board_or_stream = str(body.get('board') or '').strip()
        obj.seo_title = seo_cfg['seoTitle']
        obj.seo_description = seo_cfg['metaDescription']
        obj.h1 = seo_cfg['h1']
        obj.focus_keyword = seo_cfg['focusKeyword']
        obj.canonical_url = seo_cfg['canonicalUrl']
        obj.no_index = seo_cfg['noIndex']
        if isinstance(body.get('customFaqs'), list):
            clean_faqs = []
            for idx, f in enumerate(body['customFaqs']):
                if isinstance(f, dict) and str(f.get('question') or '').strip():
                    clean_faqs.append({
                        'id': str(f.get('id') or f'faq-{idx + 1}'),
                        'question': str(f['question']).strip(),
                        'answer': _sanitize_html(f.get('answer') or ''),
                        'linkLabel': str(f.get('linkLabel') or '').strip(),
                        'linkHref': _safe_url(f.get('linkHref') or ''),
                        'status': 'disabled' if f.get('status') == 'disabled' else 'active',
                        'order': idx + 1,
                    })
            obj.custom_faqs = clean_faqs
        obj.save()
        cache.delete('aq_homepage_aggregate')
        cache.delete('aq_homepage_aggregate_v1')

        LandingPageVersion.objects.create(
            landing_page=obj,
            saved_by=getattr(request.user, 'username', 'Super Admin'),
            note=f'Published Live ({len(clean_secs)} sections)',
            snapshot={'sections': clean_secs, 'seoConfig': seo_cfg, 'customFaqs': obj.custom_faqs},
        )
        return Response({'page': _serialize_cms_page(obj, meta_map), 'pages': self._all_pages(meta_map)})

    def _all_pages(self, meta_map):
        qs = ListingPageSEO.objects.exclude(page_key__startswith='shared_').order_by('-updated_at')
        return [_serialize_cms_page(o, meta_map) for o in qs]


class AQLandingCmsPageDetailView(APIView):
    permission_classes = [IsSuperAdmin]

    def get(self, request, page_key: str):
        _ensure_aq_starter_seed()
        obj = ListingPageSEO.objects.filter(page_key=page_key).first()
        if not obj:
            return Response({'error': 'Landing page not found.'}, status=404)
        meta_map = _kv_load(META_STORE_KEY, {})
        serialized = _serialize_cms_page(obj, meta_map)
        use_draft = request.GET.get('draft') == '1'
        secs = serialized['draftSections'] if (use_draft and serialized['draftSections'] is not None) else serialized['sections']
        resolved = _resolve_sections_live(secs, {'city': obj.city, 'state': obj.state, 'institution_type': obj.institution_type or 'boarding_school'})
        return Response({'page': serialized, 'resolvedSections': resolved})

    def patch(self, request, page_key: str):
        obj = ListingPageSEO.objects.filter(page_key=page_key).first()
        if not obj:
            return Response({'error': 'Landing page not found.'}, status=404)
        body = request.data if isinstance(request.data, dict) else {}
        meta_map = _kv_load(META_STORE_KEY, {})
        entry = copy.deepcopy(meta_map.get(page_key, {}))
        if 'pageName' in body:
            entry['pageName'] = str(body['pageName'] or '').strip()
            obj.h1 = entry['pageName'] or obj.h1
        if 'urlPath' in body and str(body['urlPath']).strip():
            obj.url_path = _clean_slug(body['urlPath'])
        if 'liveHref' in body:
            obj.live_href = str(body['liveHref'] or '').strip()
        if 'city' in body:
            obj.city = str(body['city'] or '').strip()
        if 'state' in body:
            obj.state = str(body['state'] or '').strip()
        if 'type' in body:
            obj.institution_type = str(body['type'] or '').strip()
        if 'board' in body:
            obj.board_or_stream = str(body['board'] or '').strip()
        if 'status' in body:
            obj.status = 'draft' if body['status'] == 'draft' else 'published'
        obj.save()
        meta_map[page_key] = entry
        _kv_save(META_STORE_KEY, meta_map)
        all_pages = [_serialize_cms_page(o, meta_map) for o in ListingPageSEO.objects.exclude(page_key__startswith='shared_').order_by('-updated_at')]
        return Response({'page': _serialize_cms_page(obj, meta_map), 'pages': all_pages})

    def delete(self, request, page_key: str):
        obj = ListingPageSEO.objects.filter(page_key=page_key).first()
        if not obj:
            return Response({'error': 'Landing page not found.'}, status=404)
        meta_map = _kv_load(META_STORE_KEY, {})
        meta_map.pop(page_key, None)
        _kv_save(META_STORE_KEY, meta_map)
        obj.delete()
        all_pages = [_serialize_cms_page(o, meta_map) for o in ListingPageSEO.objects.exclude(page_key__startswith='shared_').order_by('-updated_at')]
        return Response({'deleted': True, 'pages': all_pages})


class AQLandingCmsInstitutionsPickerView(APIView):
    permission_classes = [IsSuperAdmin]

    def get(self, request):
        q = (request.GET.get('q') or '').strip()
        scope = (request.GET.get('scope') or 'all').strip().lower()
        city = (request.GET.get('city') or '').strip()
        state = (request.GET.get('state') or '').strip()
        filters = {'institutionScope': scope}
        if q:
            filters['search'] = q
        if city:
            filters['cities'] = [city]
        if state:
            filters['states'] = [state]
        total, items, _ = _query_institutions_for_config({'selectionMode': 'all_matching', 'filters': filters, 'limit': 60})
        return Response({'total': total, 'schools': items})


class AQLandingCmsBlogsPickerView(APIView):
    permission_classes = [IsSuperAdmin]

    def get(self, request):
        blogs = [
            {
                'id': str(b.id),
                'slug': b.slug,
                'title': b.title,
                'category': b.category or 'Admissions',
                'publishedAt': b.published_at.isoformat()[:10] if b.published_at else '',
            }
            for b in NewsBlog.objects.filter(is_active=True).order_by('-published_at')[:60]
        ]
        return Response({'blogs': blogs})


class AQLandingCmsFilterPreviewView(APIView):
    permission_classes = [IsSuperAdmin]

    def post(self, request):
        body = request.data if isinstance(request.data, dict) else {}
        groups = _kv_load(GROUPS_STORE_KEY, [])
        groups_by_id = {str(g.get('id')): g for g in groups if isinstance(g, dict)}
        total, items, stats = _query_institutions_for_config(body, groups_by_id)
        columns = body.get('columns') if isinstance(body.get('columns'), list) and body.get('columns') else [
            {'id': 'c1', 'label': 'Institution Name', 'field': 'name'},
            {'id': 'c2', 'label': 'Board / Stream', 'field': 'boardsOrStreams'},
            {'id': 'c3', 'label': 'Approx. Annual Fees', 'field': 'feeLabel'},
            {'id': 'c4', 'label': 'Year Est.', 'field': 'founded'},
        ]
        rows, warnings = _map_items_to_table_rows(items, columns, str(body.get('missingValueLabel') or 'Not Available'))
        return Response({
            'totalMatching': total,
            'schools': items,
            'rows': rows,
            'missingWarnings': warnings,
            'stats': stats,
        })


class AQLandingCmsTemplatesView(APIView):
    permission_classes = [IsSuperAdmin]

    def get(self, request):
        _ensure_aq_starter_seed()
        return Response({'templates': _kv_load(TEMPLATES_STORE_KEY, [])})

    def post(self, request):
        _ensure_aq_starter_seed()
        body = request.data if isinstance(request.data, dict) else {}
        name = str(body.get('name') or '').strip()
        if not name:
            return Response({'error': 'Template name is required.'}, status=400)
        tpl_id = str(body.get('id') or f'tpl-aq-{uuid.uuid4().hex[:8]}')
        item = {
            'id': tpl_id,
            'name': name,
            'description': str(body.get('description') or '').strip(),
            'sectionType': str(body.get('sectionType') or 'school_category_table').strip(),
            'heading': str(body.get('heading') or name).strip(),
            'intro': str(body.get('intro') or '').strip(),
            'note': str(body.get('note') or '').strip(),
            'tableMode': 'manual' if body.get('tableMode') == 'manual' else 'dynamic',
            'selectionMode': str(body.get('selectionMode') or 'all_matching'),
            'groupId': str(body.get('groupId') or ''),
            'selectedSchoolIds': list(body.get('selectedSchoolIds') or []),
            'filters': body.get('filters') if isinstance(body.get('filters'), dict) else {},
            'sortBy': str(body.get('sortBy') or 'highest_rated'),
            'limit': max(1, min(100, int(body.get('limit') or 10))),
            'missingValueLabel': str(body.get('missingValueLabel') or 'Not Available'),
            'columns': body.get('columns') if isinstance(body.get('columns'), list) else [],
            'updatedAt': _now_iso()[:10],
        }
        templates = _kv_load(TEMPLATES_STORE_KEY, [])
        idx = next((i for i, t in enumerate(templates) if t.get('id') == tpl_id), -1)
        if idx >= 0:
            templates[idx] = item
        else:
            templates.insert(0, item)
        _kv_save(TEMPLATES_STORE_KEY, templates)
        return Response({'template': item, 'templates': templates})


class AQLandingCmsTemplateDetailView(APIView):
    permission_classes = [IsSuperAdmin]

    def delete(self, request, tpl_id: str):
        templates = [t for t in _kv_load(TEMPLATES_STORE_KEY, []) if t.get('id') != tpl_id]
        _kv_save(TEMPLATES_STORE_KEY, templates)
        return Response({'deleted': True, 'templates': templates})


class AQLandingCmsApplyTemplateView(APIView):
    permission_classes = [IsSuperAdmin]

    def post(self, request):
        _ensure_aq_starter_seed()
        body = request.data if isinstance(request.data, dict) else {}
        tpl_id = str(body.get('templateId') or '').strip()
        templates = _kv_load(TEMPLATES_STORE_KEY, [])
        tpl = next((t for t in templates if t.get('id') == tpl_id), None)
        if not tpl:
            return Response({'error': 'Template not found.'}, status=404)

        target_mode = str(body.get('targetMode') or 'selected')
        page_ids = {str(x) for x in (body.get('pageIds') or [])}
        pf = body.get('pageFilter') if isinstance(body.get('pageFilter'), dict) else {}
        apply_mode = str(body.get('mode') or 'add')
        preserve_custom = bool(body.get('preserveCustom', True))
        dry_run = bool(body.get('dryRun', False))

        meta_map = _kv_load(META_STORE_KEY, {})
        all_objs = list(ListingPageSEO.objects.exclude(page_key__startswith='shared_'))
        targets = []
        for o in all_objs:
            if target_mode == 'all':
                targets.append(o)
            elif target_mode == 'selected' and o.page_key in page_ids:
                targets.append(o)
            elif target_mode == 'matching':
                if pf.get('city') and (o.city or '').lower() != str(pf['city']).lower():
                    continue
                if pf.get('state') and (o.state or '').lower() != str(pf['state']).lower():
                    continue
                if pf.get('type') and (o.institution_type or '').lower() != str(pf['type']).lower():
                    continue
                if pf.get('board') and (o.board_or_stream or '').lower() != str(pf['board']).lower():
                    continue
                targets.append(o)

        preview = []
        applied = 0
        skipped = 0
        for o in targets:
            entry = copy.deepcopy(meta_map.get(o.page_key, {}))
            secs = list(entry.get('sections') or [])
            has_custom = any(
                s.get('type') == tpl['sectionType'] and s.get('source') in ('individual', 'override') and not s.get('templateId')
                for s in secs
            )
            if preserve_custom and has_custom:
                skipped += 1
                preview.append({'id': o.page_key, 'pageName': entry.get('pageName') or o.h1 or o.page_key, 'urlPath': o.url_path or o.page_key, 'action': 'skipped (custom preserved)'})
                continue
            preview.append({'id': o.page_key, 'pageName': entry.get('pageName') or o.h1 or o.page_key, 'urlPath': o.url_path or o.page_key, 'action': apply_mode})
            if not dry_run:
                new_sec = {
                    'id': f'sec-{uuid.uuid4().hex[:8]}',
                    'type': tpl['sectionType'],
                    'heading': tpl['heading'],
                    'intro': tpl.get('intro') or '',
                    'note': tpl.get('note') or '',
                    'visible': True,
                    'order': len(secs) + 1,
                    'source': 'individual',
                    'templateId': tpl['id'],
                    'tables': [
                        {
                            'id': f'tbl-{uuid.uuid4().hex[:8]}',
                            'heading': tpl['heading'],
                            'visible': True,
                            'mode': tpl.get('tableMode') or 'dynamic',
                            'selectionMode': tpl.get('selectionMode') or 'all_matching',
                            'groupId': tpl.get('groupId') or '',
                            'selectedSchoolIds': tpl.get('selectedSchoolIds') or [],
                            'filters': copy.deepcopy(tpl.get('filters') or {}),
                            'sortBy': tpl.get('sortBy') or 'highest_rated',
                            'limit': tpl.get('limit') or 10,
                            'missingValueLabel': tpl.get('missingValueLabel') or 'Not Available',
                            'columns': copy.deepcopy(tpl.get('columns') or []),
                        }
                    ],
                }
                if apply_mode == 'replace':
                    secs = [s for s in secs if s.get('type') != tpl['sectionType']]
                secs.append(new_sec)
                entry['sections'] = secs
                meta_map[o.page_key] = entry
                applied += 1

        if dry_run:
            return Response({'matchedPages': len(targets) - skipped, 'wouldSkip': skipped, 'preview': preview})

        _kv_save(META_STORE_KEY, meta_map)
        all_pages = [_serialize_cms_page(o, meta_map) for o in ListingPageSEO.objects.exclude(page_key__startswith='shared_').order_by('-updated_at')]
        return Response({'appliedCount': applied, 'pages': all_pages})


class AQLandingCmsGroupsView(APIView):
    permission_classes = [IsSuperAdmin]

    def get(self, request):
        _ensure_aq_starter_seed()
        groups = _kv_load(GROUPS_STORE_KEY, [])
        out = []
        for g in groups:
            eg = copy.deepcopy(g)
            cnt, _, _ = _query_institutions_for_config(
                {'selectionMode': g.get('selectionMode') or 'all_matching', 'filters': g.get('filters') or {}, 'selectedSchoolIds': g.get('selectedSchoolIds') or [], 'limit': 1},
            )
            eg['matchingCount'] = cnt
            out.append(eg)
        return Response({'schoolGroups': out})

    def post(self, request):
        _ensure_aq_starter_seed()
        body = request.data if isinstance(request.data, dict) else {}
        name = str(body.get('name') or '').strip()
        if not name:
            return Response({'error': 'Group name is required.'}, status=400)
        gid = str(body.get('id') or f'grp-aq-{uuid.uuid4().hex[:8]}')
        item = {
            'id': gid,
            'name': name,
            'description': str(body.get('description') or '').strip(),
            'selectionMode': 'manual' if body.get('selectionMode') == 'manual' else 'all_matching',
            'filters': body.get('filters') if isinstance(body.get('filters'), dict) else {},
            'selectedSchoolIds': list(body.get('selectedSchoolIds') or []),
            'updatedAt': _now_iso()[:10],
        }
        groups = _kv_load(GROUPS_STORE_KEY, [])
        idx = next((i for i, g in enumerate(groups) if g.get('id') == gid), -1)
        if idx >= 0:
            groups[idx] = item
        else:
            groups.insert(0, item)
        _kv_save(GROUPS_STORE_KEY, groups)
        return self.get(request)


class AQLandingCmsGroupDetailView(APIView):
    permission_classes = [IsSuperAdmin]

    def delete(self, request, group_id: str):
        groups = [g for g in _kv_load(GROUPS_STORE_KEY, []) if g.get('id') != group_id]
        _kv_save(GROUPS_STORE_KEY, groups)
        return Response({'deleted': True, 'schoolGroups': groups})


class AQLandingCmsSharedView(APIView):
    permission_classes = [IsSuperAdmin]

    def post(self, request):
        body = request.data if isinstance(request.data, dict) else {}
        scope = str(body.get('scope') or 'shared_all').strip()
        if not scope.startswith('shared_'):
            scope = f'shared_{scope}'

        row, _ = ListingPageSEO.objects.get_or_create(page_key=scope, defaults={'status': 'published'})
        row.overview_text = _sanitize_html(body.get('overviewText') or '')
        row.why_popular_text = _sanitize_html(body.get('whyPopularText') or '')
        row.admission_process_text = _sanitize_html(body.get('admissionProcessText') or '')
        row.how_to_choose_text = _sanitize_html(body.get('howToChooseText') or '')
        row.methodology_text = _sanitize_html(body.get('methodologyText') or '')
        row.bottom_text = _sanitize_html(body.get('bottomText') or '')
        row.author_name = str(body.get('authorName') or '').strip() or 'AdmissionQuest Editorial Team'
        row.author_role = str(body.get('authorRole') or '').strip() or 'Education Research Desk'
        row.author_bio = str(body.get('authorBio') or '').strip()
        row.save()

        shared_map = _kv_load(SHARED_STORE_KEY, {})
        secs = [_sanitize_section(s, i) for i, s in enumerate(body.get('sharedSections') or []) if isinstance(s, dict)]
        shared_map[scope] = {'sharedSections': secs, 'updatedAt': _now_iso()[:10]}
        _kv_save(SHARED_STORE_KEY, shared_map)
        cache.delete('aq_homepage_aggregate')
        cache.delete('aq_homepage_aggregate_v1')
        return Response({'saved': True, 'scope': scope})


class AQLandingCmsRestoreVersionView(APIView):
    permission_classes = [IsSuperAdmin]

    def post(self, request):
        body = request.data if isinstance(request.data, dict) else {}
        vid = str(body.get('versionId') or '').strip()
        ver = LandingPageVersion.objects.filter(id=vid).select_related('landing_page').first()
        if not ver:
            return Response({'error': 'Version snapshot not found.'}, status=404)
        obj = ver.landing_page
        snap = ver.snapshot if isinstance(ver.snapshot, dict) else {}
        meta_map = _kv_load(META_STORE_KEY, {})
        entry = copy.deepcopy(meta_map.get(obj.page_key, {}))
        if isinstance(snap.get('sections'), list):
            entry['sections'] = snap['sections']
        if isinstance(snap.get('seoConfig'), dict):
            entry['seoConfig'] = snap['seoConfig']
            obj.seo_title = snap['seoConfig'].get('seoTitle', obj.seo_title)
            obj.seo_description = snap['seoConfig'].get('metaDescription', obj.seo_description)
            obj.h1 = snap['seoConfig'].get('h1', obj.h1)
        if isinstance(snap.get('customFaqs'), list):
            obj.custom_faqs = snap['customFaqs']
        entry['draftSections'] = None
        entry['draftSeoConfig'] = None
        entry['hasDraftChanges'] = False
        meta_map[obj.page_key] = entry
        _kv_save(META_STORE_KEY, meta_map)
        obj.save()
        all_pages = [_serialize_cms_page(o, meta_map) for o in ListingPageSEO.objects.exclude(page_key__startswith='shared_').order_by('-updated_at')]
        return Response({'restored': True, 'page': _serialize_cms_page(obj, meta_map), 'pages': all_pages})
