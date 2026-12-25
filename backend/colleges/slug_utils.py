import re
from django.utils.text import slugify


def build_city_state_slug(name: str, city: str = '', state: str = '', area: str = '', fallback: str = 'institution') -> str:
    """Build `<name>[-<area>]-<city>-<state>` slug without repeating city or state tokens."""
    parts = [p for p in (name or '', area or '') if str(p).strip()]
    base_slug = slugify(' '.join(parts)) or fallback
    city_slug = slugify(city or '')
    state_slug = slugify(state or '')

    def _has_token(full_slug: str, token: str) -> bool:
        if not token:
            return True
        return bool(re.search(rf'(?:^|-){re.escape(token)}(?:$|-)', full_slug))

    cur = base_slug
    if city_slug and not _has_token(cur, city_slug):
        cur = f'{cur}-{city_slug}'
    if state_slug and state_slug != city_slug and not _has_token(cur, state_slug):
        cur = f'{cur}-{state_slug}'
    return cur[:240].strip('-')


def get_college_route_prefix(sections) -> str:
    """Return 'engineering-college' or 'management-college' based on sections list."""
    secs = [str(s or '').strip().lower() for s in (sections or [])]
    if any('engineering' in s or s in ('btech', 'mtech') for s in secs):
        return 'engineering-college'
    if any('management' in s or s in ('mba', 'pgdm', 'bba') for s in secs):
        return 'management-college'
    return 'engineering-college'
