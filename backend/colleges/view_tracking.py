"""Unique daily view tracking for AdmissionQuest Colleges & Boarding Schools.

Rules enforced:
1. Every visitor receives a persistent 1-year httpOnly cookie named "vid".
2. At most 1 counted view per (entity_type, entity_id, vid, calendar_day).
3. At most N counted views per (entity_type, entity_id, hashed_ip, calendar_day), where N defaults to 20
   and is live-configurable (1..1000) by Super Admin via ViewTrackingSetting with zero server restart.
4. IP addresses are never stored in plaintext — always HMAC-SHA256 hashed with server secret.
5. Row-level locking (select_for_update) + DB UniqueConstraint prevent race-condition bypasses.
6. Proxy-aware real IP extraction works behind Cloudflare and Nginx.
7. Known crawler bots and self-previews by Super Admins or the institution's owner are ignored.
"""
from __future__ import annotations

import datetime
import hashlib
import hmac
import ipaddress
import os
import random
import re
import secrets
from typing import Any

from django.conf import settings
from django.db import IntegrityError, OperationalError, ProgrammingError, transaction
from django.db.models import F, Value
from django.db.models.functions import Coalesce
from django.utils import timezone
from rest_framework import status
from rest_framework.response import Response
from rest_framework.views import APIView

from accounts.permissions import IsSuperUserOnly

VID_COOKIE_NAME = 'vid'
VID_COOKIE_MAX_AGE = 365 * 24 * 60 * 60  # 1 year
SETTING_PK = 'default'
DEFAULT_VIEW_IP_DAILY_LIMIT = 20
MIN_VIEW_IP_DAILY_LIMIT = 1
MAX_VIEW_IP_DAILY_LIMIT = 1000
LOG_RETENTION_DAYS = 30

_VID_RE = re.compile(r'^[A-Za-z0-9_-]{12,64}$')
_BOT_UA_RE = re.compile(
    r'googlebot|bingbot|baiduspider|yandexbot|duckduckbot|slurp|ahrefsbot|'
    r'semrushbot|mj12bot|dotbot|petalbot|bytespider|gptbot|claudebot|oai-searchbot|'
    r'facebookexternalhit|twitterbot|linkedinbot|whatsapp|telegrambot|discordbot|'
    r'applebot|headlesschrome|phantomjs|selenium|puppeteer|playwright|scrapy|lighthouse',
    re.IGNORECASE,
)


def _clean_ip_candidate(raw: str) -> str:
    val = (raw or '').strip()
    if not val:
        return ''
    if val.startswith('['):
        end = val.find(']')
        if end > 1:
            val = val[1:end]
    elif val.count(':') == 1 and '.' in val:
        val = val.split(':', 1)[0]
    try:
        return str(ipaddress.ip_address(val))
    except ValueError:
        return ''


def extract_client_ip(request: Any) -> str:
    """Extract the real visitor IP even behind reverse proxies (Cloudflare, Nginx)."""
    meta = getattr(request, 'META', {}) or {}
    for header in ('HTTP_CF_CONNECTING_IP', 'HTTP_TRUE_CLIENT_IP'):
        ip = _clean_ip_candidate(meta.get(header, ''))
        if ip:
            return ip

    xff = meta.get('HTTP_X_FORWARDED_FOR', '')
    if xff:
        for part in xff.split(','):
            ip = _clean_ip_candidate(part)
            if ip:
                return ip

    for header in ('HTTP_X_REAL_IP', 'REMOTE_ADDR'):
        ip = _clean_ip_candidate(meta.get(header, ''))
        if ip:
            return ip

    return '0.0.0.0'


def hash_ip(ip_address: str, secret_key: str | None = None) -> str:
    """Compute a non-reversible HMAC-SHA256 hex digest of the visitor IP."""
    key = (
        secret_key
        or os.getenv('VIEW_IP_HASH_SECRET')
        or getattr(settings, 'SECRET_KEY', 'fallback-aq-view-secret')
    )
    return hmac.new(
        key.encode('utf-8'),
        f'aq:view-ip:{ip_address}'.encode('utf-8'),
        hashlib.sha256,
    ).hexdigest()


def is_bot_request(request: Any) -> bool:
    meta = getattr(request, 'META', {}) or {}
    ua = (meta.get('HTTP_USER_AGENT') or '').strip()
    if not ua:
        return False
    return bool(_BOT_UA_RE.search(ua))


def resolve_vid(request: Any) -> tuple[str, bool]:
    """Return (vid, is_new). Accepts valid existing cookie or trusted first-party proxy header."""
    cookies = getattr(request, 'COOKIES', {}) or {}
    raw_cookie = (cookies.get(VID_COOKIE_NAME) or '').strip()
    if _VID_RE.match(raw_cookie):
        return raw_cookie, False

    meta = getattr(request, 'META', {}) or {}
    raw_hdr = (meta.get('HTTP_X_VISITOR_ID') or '').strip()
    if _VID_RE.match(raw_hdr):
        return raw_hdr, False

    return secrets.token_urlsafe(24), True


def parse_ip_limit(raw_value: Any) -> int:
    """Strictly validate a whole integer in [1, 1000]."""
    if isinstance(raw_value, bool):
        raise ValueError('Daily IP limit must be a whole number between 1 and 1000.')
    s = str(raw_value).strip()
    if not s.isdigit():
        raise ValueError('Daily IP limit must be a whole number between 1 and 1000.')
    n = int(s)
    if n < MIN_VIEW_IP_DAILY_LIMIT or n > MAX_VIEW_IP_DAILY_LIMIT:
        raise ValueError(f'Daily IP limit must be between {MIN_VIEW_IP_DAILY_LIMIT} and {MAX_VIEW_IP_DAILY_LIMIT}.')
    return n


def get_view_ip_limit_config() -> dict[str, Any]:
    from .models import ViewTrackingSetting

    try:
        row = ViewTrackingSetting.objects.filter(pk=SETTING_PK).first()
    except (ProgrammingError, OperationalError):
        row = None
    limit = DEFAULT_VIEW_IP_DAILY_LIMIT
    updated_at = None
    updated_by = ''
    if row is not None:
        try:
            limit = parse_ip_limit(row.daily_ip_limit)
        except ValueError:
            limit = DEFAULT_VIEW_IP_DAILY_LIMIT
        if row.updated_at:
            updated_at = row.updated_at.isoformat()
        updated_by = row.updated_by or ''
    return {
        'limit': limit,
        'default_limit': DEFAULT_VIEW_IP_DAILY_LIMIT,
        'min_limit': MIN_VIEW_IP_DAILY_LIMIT,
        'max_limit': MAX_VIEW_IP_DAILY_LIMIT,
        'updated_at': updated_at,
        'updated_by': updated_by,
    }


def set_view_ip_limit(raw_value: Any, updated_by: str = '') -> dict[str, Any]:
    from .models import ViewTrackingSetting

    limit = parse_ip_limit(raw_value)
    row, _ = ViewTrackingSetting.objects.update_or_create(
        key=SETTING_PK,
        defaults={
            'daily_ip_limit': limit,
            'updated_by': (updated_by or '')[:160],
        },
    )
    row.refresh_from_db()
    return {
        'limit': limit,
        'default_limit': DEFAULT_VIEW_IP_DAILY_LIMIT,
        'min_limit': MIN_VIEW_IP_DAILY_LIMIT,
        'max_limit': MAX_VIEW_IP_DAILY_LIMIT,
        'updated_at': row.updated_at.isoformat() if row.updated_at else timezone.now().isoformat(),
        'updated_by': row.updated_by or '',
    }


def _resolve_optional_jwt_user(request: Any):
    """Best-effort JWT decode so staff/owner previews are ignored without ever returning 401 to public visitors."""
    meta = getattr(request, 'META', {}) or {}
    auth_hdr = (meta.get('HTTP_AUTHORIZATION') or '').strip()
    if not auth_hdr.lower().startswith('bearer '):
        return None
    try:
        from rest_framework_simplejwt.authentication import JWTAuthentication

        auth = JWTAuthentication()
        raw_token = auth_hdr.split(' ', 1)[1].strip()
        validated = auth.get_validated_token(raw_token)
        return auth.get_user(validated)
    except Exception:
        return None


def _is_staff_or_institution_owner(request: Any, entity_type: str, obj: Any) -> bool:
    user = _resolve_optional_jwt_user(request)
    if not user or not getattr(user, 'is_authenticated', False):
        return False
    if getattr(user, 'is_superuser', False) or getattr(user, 'is_staff', False):
        return True
    try:
        from accounts.models import InstitutionOwner

        owner = InstitutionOwner.objects.filter(user=user).first()
        if owner is not None:
            if entity_type == 'college' and owner.colleges.filter(pk=obj.pk).exists():
                return True
            if entity_type == 'boarding_school' and owner.boarding_schools.filter(pk=obj.pk).exists():
                return True
    except Exception:
        pass
    return False


def attach_vid_cookie(response: Any, request: Any, vid: str) -> None:
    """Attach a 1-year httpOnly vid cookie to the HTTP response."""
    is_secure = bool(
        getattr(request, 'is_secure', lambda: False)()
        or (not getattr(settings, 'DEBUG', True))
        or (getattr(request, 'META', {}).get('HTTP_X_FORWARDED_PROTO', '') == 'https')
    )
    response.set_cookie(
        VID_COOKIE_NAME,
        vid,
        max_age=VID_COOKIE_MAX_AGE,
        httponly=True,
        secure=is_secure,
        samesite='None' if is_secure else 'Lax',
        path='/',
    )


def _opportunistic_cleanup(today: datetime.date) -> None:
    if random.randint(1, 50) != 1:
        return
    from .models import InstitutionDailyView

    cutoff = today - datetime.timedelta(days=LOG_RETENTION_DAYS)
    InstitutionDailyView.objects.filter(view_date__lt=cutoff).delete()


def record_institution_view(request: Any, entity_type: str, obj: Any) -> dict[str, Any]:
    """Apply vid + daily hashed-IP cap rules atomically and increment College/BoardingSchool view_count if eligible."""
    from .models import BoardingSchool, College, InstitutionDailyView

    model_cls = BoardingSchool if entity_type == 'boarding_school' else College
    vid, vid_is_new = resolve_vid(request)
    cfg = get_view_ip_limit_config()
    ip_limit = int(cfg['limit'])

    if is_bot_request(request):
        return {
            'counted': False,
            'reason': 'bot',
            'actual_views': int(obj.view_count or 0),
            'vid': vid,
            'vid_is_new': vid_is_new,
            'ip_limit': ip_limit,
        }

    if _is_staff_or_institution_owner(request, entity_type, obj):
        return {
            'counted': False,
            'reason': 'staff_or_owner',
            'actual_views': int(obj.view_count or 0),
            'vid': vid,
            'vid_is_new': vid_is_new,
            'ip_limit': ip_limit,
        }

    client_ip = extract_client_ip(request)
    ip_hash = hash_ip(client_ip)
    today = timezone.localdate()

    counted = False
    reason = 'counted'

    try:
        with transaction.atomic():
            # Lock the target row so concurrent requests cannot race past the IP cap or vid check.
            locked = model_cls.objects.select_for_update().get(pk=obj.pk)

            ip_views_today = InstitutionDailyView.objects.filter(
                entity_type=entity_type,
                entity_id=locked.pk,
                view_date=today,
                ip_hash=ip_hash,
            ).count()
            if ip_views_today >= ip_limit:
                reason = 'ip_limit_reached'
                actual_views = int(locked.view_count or 0)
            elif InstitutionDailyView.objects.filter(
                entity_type=entity_type,
                entity_id=locked.pk,
                view_date=today,
                vid=vid,
            ).exists():
                reason = 'already_viewed_today'
                actual_views = int(locked.view_count or 0)
            else:
                try:
                    with transaction.atomic():
                        InstitutionDailyView.objects.create(
                            entity_type=entity_type,
                            entity_id=locked.pk,
                            vid=vid,
                            ip_hash=ip_hash,
                            view_date=today,
                        )
                    model_cls.objects.filter(pk=locked.pk).update(
                        view_count=Coalesce(F('view_count'), Value(0)) + 1
                    )
                    locked.refresh_from_db(fields=['view_count'])
                    actual_views = int(locked.view_count or 0)
                    counted = True
                except IntegrityError:
                    reason = 'already_viewed_today'
                    actual_views = int(locked.view_count or 0)

    except (ProgrammingError, OperationalError):
        try:
            model_cls.objects.filter(pk=obj.pk).update(
                view_count=Coalesce(F('view_count'), Value(0)) + 1
            )
            obj.refresh_from_db(fields=['view_count'])
            actual_views = int(obj.view_count or 0)
            counted = True
            reason = 'counted_fallback'
        except Exception:
            reason = 'migration_pending'
            actual_views = int(obj.view_count or 0)
            counted = False

    if counted:
        try:
            _opportunistic_cleanup(today)
        except Exception:
            pass

    return {
        'counted': counted,
        'reason': reason,
        'actual_views': actual_views,
        'vid': vid,
        'vid_is_new': vid_is_new,
        'ip_limit': ip_limit,
    }


class ViewSettingsAPIView(APIView):
    """GET/PUT/PATCH /api/view-settings/ — Super Admin control for daily IP view limit (1..1000)."""
    permission_classes = [IsSuperUserOnly]

    def get(self, request):
        from .models import InstitutionDailyView

        cfg = get_view_ip_limit_config()
        today = timezone.localdate()
        cfg['today_unique_views'] = InstitutionDailyView.objects.filter(view_date=today).count()
        resp = Response(cfg)
        resp['Cache-Control'] = 'no-store, no-cache, must-revalidate, max-age=0'
        return resp

    def _update(self, request):
        from .models import InstitutionDailyView

        raw_limit = request.data.get('limit')
        if raw_limit is None:
            raw_limit = request.data.get('daily_ip_limit')
        if raw_limit is None or str(raw_limit).strip() == '':
            return Response(
                {'error': 'Please enter a daily IP limit between 1 and 1000.'},
                status=status.HTTP_400_BAD_REQUEST,
            )
        try:
            actor_label = (
                getattr(request.user, 'email', '')
                or getattr(request.user, 'username', '')
                or 'Super Admin'
            )
            cfg = set_view_ip_limit(raw_limit, updated_by=actor_label)
        except ValueError as exc:
            return Response({'error': str(exc)}, status=status.HTTP_400_BAD_REQUEST)

        try:
            from accounts.models import AuditLog

            AuditLog.objects.create(
                actor=request.user,
                action='update_view_ip_daily_limit',
                target_type='ViewTrackingSetting',
                target_id=SETTING_PK,
                details={'daily_ip_limit': cfg['limit']},
            )
        except Exception:
            pass

        today = timezone.localdate()
        cfg['today_unique_views'] = InstitutionDailyView.objects.filter(view_date=today).count()
        resp = Response(cfg)
        resp['Cache-Control'] = 'no-store, no-cache, must-revalidate, max-age=0'
        return resp

    def put(self, request):
        return self._update(request)

    def patch(self, request):
        return self._update(request)


class TrackViewProxyAPIView(APIView):
    """POST /api/track-view — Django fallback matching Next.js /api/track-view route behind Nginx."""
    permission_classes = []
    authentication_classes = []

    def post(self, request):
        from .models import BoardingSchool, College
        from .serializers import _apply_aq_display_counts, clear_aq_request_display_cache
        from sections.models import SlugRedirect

        d = request.data or {}
        kind = str(d.get('kind') or '').strip()
        slug = str(d.get('slug') or '').strip()
        if kind not in ('college', 'boarding_school') or not slug:
            return Response({'error': 'Invalid institution parameters'}, status=status.HTTP_400_BAD_REQUEST)

        obj = None
        if kind == 'boarding_school':
            obj = BoardingSchool.objects.filter(slug=slug, status='published').first()
            if obj is None:
                r = SlugRedirect.objects.filter(old_path=f'/boarding-school/{slug}', is_active=True).first()
                if r and r.new_path:
                    obj = BoardingSchool.objects.filter(slug=r.new_path.strip('/').split('/')[-1], status='published').first()
        else:
            obj = College.objects.filter(slug=slug, status='published').first()
            if obj is None:
                for pfx in ('/college/', '/engineering-college/', '/management-college/'):
                    r = SlugRedirect.objects.filter(old_path=f'{pfx}{slug}', is_active=True).first()
                    if r and r.new_path:
                        obj = College.objects.filter(slug=r.new_path.strip('/').split('/')[-1], status='published').first()
                        if obj:
                            break
        if obj is None:
            return Response({'error': 'Institution not found'}, status=status.HTTP_404_NOT_FOUND)

        result = record_institution_view(request, kind, obj)
        clear_aq_request_display_cache()
        actual_views = int(result['actual_views'])
        obj.view_count = actual_views
        rep = _apply_aq_display_counts({'view_count': actual_views}, kind, obj.pk, instance=obj)
        resp = Response({
            'view_count': int(rep.get('view_count') or 0),
            'actual_views': actual_views,
            'counted': bool(result['counted']),
        })
        if result['vid_is_new'] or not request.COOKIES.get(VID_COOKIE_NAME):
            attach_vid_cookie(resp, request, result['vid'])
        resp['Cache-Control'] = 'no-store, no-cache, must-revalidate, max-age=0'
        return resp
