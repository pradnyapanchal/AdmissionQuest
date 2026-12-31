"""Cross-worker cache epoch helper backed by HomepageSection + Django cache.
Ensures cache invalidation propagates across multi-worker Gunicorn even when REDIS_URL is unset."""
import time
from django.core.cache import cache

_LOCAL_KEY = 'aq_cache_epoch_v1'
_SECTION_KEY = 'cache_epoch_v1'


def get_cache_epoch() -> str:
    cached = cache.get(_LOCAL_KEY)
    if cached is not None:
        return str(cached)
    val = '1'
    try:
        from sections.models import HomepageSection
        sec = HomepageSection.objects.filter(section_key=_SECTION_KEY).first()
        if sec and isinstance(sec.content, dict) and sec.content.get('epoch'):
            val = str(sec.content['epoch']).strip() or '1'
    except Exception:
        pass
    cache.set(_LOCAL_KEY, val, timeout=5)
    return val


def bump_cache_epoch() -> str:
    val = str(int(time.time() * 1000))
    try:
        from sections.models import HomepageSection
        HomepageSection.objects.update_or_create(
            section_key=_SECTION_KEY,
            defaults={'content': {'epoch': val}},
        )
    except Exception:
        pass
    cache.set(_LOCAL_KEY, val, timeout=5)
    return val
