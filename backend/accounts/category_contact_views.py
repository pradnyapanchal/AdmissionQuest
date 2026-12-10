from django.core.cache import cache
from django.utils import timezone
from django.utils.dateparse import parse_datetime
from rest_framework import permissions, status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.response import Response

from sections.models import HomepageContent
from .models import AuditLog, CategoryContact


def _is_admin(user):
    return bool(user and user.is_authenticated and (user.is_superuser or user.is_staff))


def _ensure_defaults():
    seeds = [
        ('boarding', '', '', 'Boarding Helpline (All India)', '+91 98100 22001'),
        ('boarding', 'Uttarakhand', '', 'Uttarakhand Boarding Helpline', '+91 98100 22101'),
        ('boarding', 'Uttarakhand', 'Dehradun', 'Dehradun Boarding Desk', '+91 98100 22102'),
        ('engineering', '', '', 'Engineering Helpline (All India)', '+91 98100 22002'),
        ('engineering', 'Karnataka', '', 'Karnataka Engineering Helpline', '+91 98100 22201'),
        ('engineering', 'Karnataka', 'Bengaluru', 'Bengaluru Engineering Desk', '+91 98100 22202'),
        ('engineering', 'Delhi', '', 'Delhi NCR Engineering Helpline', '+91 98100 22203'),
        ('management', '', '', 'Management / MBA Helpline (All India)', '+91 98100 22003'),
        ('management', 'Maharashtra', '', 'Maharashtra MBA Helpline', '+91 98100 22301'),
        ('management', 'Maharashtra', 'Pune', 'Pune Management Desk', '+91 98100 22302'),
        ('management', 'Maharashtra', 'Mumbai', 'Mumbai Management Desk', '+91 98100 22303'),
    ]
    for cat, st, ct, lbl, ph in seeds:
        if not CategoryContact.objects.filter(category=cat, state__iexact=st, city__iexact=ct).exists():
            CategoryContact.objects.create(
                category=cat,
                state=st,
                city=ct,
                label=lbl,
                phone=ph,
                is_active=True,
                is_visible=True,
                show_phone=True,
                show_on_listing=True,
                show_on_mobile_sticky=True,
                show_on_detail=True,
            )


def _contacts_enabled() -> bool:
    hc = HomepageContent.objects.first()
    if not hc or not isinstance(hc.course_images, dict):
        return True
    sc = hc.course_images.get('_site_config') or {}
    return sc.get('contacts_enabled', True) is not False


def _set_contacts_enabled(val: bool):
    hc, _ = HomepageContent.objects.get_or_create(pk=1)
    ci = dict(hc.course_images or {})
    sc = dict(ci.get('_site_config') or {})
    sc['contacts_enabled'] = bool(val)
    ci['_site_config'] = sc
    hc.course_images = ci
    hc.save(update_fields=['course_images'])


def _invalidate_cache(category: str = ''):
    ver = cache.get('aq_cat_contact_ver', 1)
    cache.set('aq_cat_contact_ver', int(ver) + 1, 86400)


def _parse_dt(val):
    if not val:
        return None
    dt = parse_datetime(str(val))
    if dt and timezone.is_naive(dt):
        dt = timezone.make_aware(dt)
    return dt


def _to_json(c: CategoryContact) -> dict:
    return {
        'id': c.id,
        'category': c.category,
        'state': c.state or '',
        'city': c.city or '',
        'label': c.label,
        'phone': c.phone,
        'is_active': c.is_active,
        'is_visible': c.is_visible,
        'show_phone': c.show_phone,
        'show_on_listing': c.show_on_listing,
        'show_on_mobile_sticky': c.show_on_mobile_sticky,
        'show_on_detail': c.show_on_detail,
        'visible_from': c.visible_from.isoformat() if c.visible_from else None,
        'visible_until': c.visible_until.isoformat() if c.visible_until else None,
        'updated_at': c.updated_at.isoformat() if c.updated_at else None,
    }


@api_view(['GET'])
@permission_classes([permissions.AllowAny])
def public_category_contact(request):
    _ensure_defaults()
    cat = (request.GET.get('category') or 'boarding').strip().lower()
    if 'board' in cat:
        cat = 'boarding'
    elif 'eng' in cat:
        cat = 'engineering'
    elif 'manag' in cat or 'mba' in cat:
        cat = 'management'
    st = (request.GET.get('state') or '').strip()
    ct = (request.GET.get('city') or '').strip()
    placement = (request.GET.get('placement') or 'listing').strip().lower()
    if placement not in ('listing', 'mobile_sticky', 'detail'):
        placement = 'listing'

    if not _contacts_enabled():
        return Response({'visible': False})

    ver = cache.get('aq_cat_contact_ver', 1)
    ck = f'aq_cat_contact:{ver}:{cat}:{st.lower()}:{ct.lower()}:{placement}'
    cached = cache.get(ck)
    if cached is not None:
        return Response(cached)

    c = None
    if st and ct:
        c = CategoryContact.objects.filter(category=cat, state__iexact=st, city__iexact=ct, is_active=True).first()
    if not c and st:
        c = CategoryContact.objects.filter(category=cat, state__iexact=st, city='', is_active=True).first()
    if not c and ct:
        c = CategoryContact.objects.filter(category=cat, state='', city__iexact=ct, is_active=True).first()
    if not c:
        c = CategoryContact.objects.filter(category=cat, state='', city='', is_active=True).first()

    if not c or not c.is_visible:
        cache.set(ck, {'visible': False}, 60)
        return Response({'visible': False})

    now = timezone.now()
    if c.visible_from and now < c.visible_from:
        return Response({'visible': False})
    if c.visible_until and now > c.visible_until:
        return Response({'visible': False})

    pl_ok = (
        (placement == 'listing' and c.show_on_listing)
        or (placement == 'mobile_sticky' and c.show_on_mobile_sticky)
        or (placement == 'detail' and c.show_on_detail)
    )
    if not pl_ok or not c.show_phone or not (c.phone or '').strip():
        cache.set(ck, {'visible': False}, 60)
        return Response({'visible': False})

    payload = {'visible': True, 'category': c.category, 'state': c.state or '', 'city': c.city or '', 'label': c.label, 'phone': c.phone}
    cache.set(ck, payload, 60)
    return Response(payload)


@api_view(['GET', 'POST'])
def admin_category_contacts(request):
    if not _is_admin(request.user):
        return Response({'error': 'Forbidden'}, status=status.HTTP_403_FORBIDDEN)
    _ensure_defaults()
    if request.method == 'GET':
        return Response({
            'items': [_to_json(c) for c in CategoryContact.objects.all()],
            'contacts_enabled': _contacts_enabled(),
        })
    b = request.data
    cat = str(b.get('category') or 'boarding').strip().lower()
    st = str(b.get('state') or '').strip()[:120]
    ct = str(b.get('city') or '').strip()[:120]
    is_active = bool(b.get('is_active', True))
    if is_active:
        CategoryContact.objects.filter(category=cat, state__iexact=st, city__iexact=ct, is_active=True).update(is_active=False)
    c = CategoryContact.objects.create(
        category=cat,
        state=st,
        city=ct,
        label=str(b.get('label') or 'Admissions Helpline')[:80],
        phone=str(b.get('phone') or '').strip()[:40],
        is_active=is_active,
        is_visible=bool(b.get('is_visible', True)),
        show_phone=bool(b.get('show_phone', True)),
        show_on_listing=bool(b.get('show_on_listing', True)),
        show_on_mobile_sticky=bool(b.get('show_on_mobile_sticky', True)),
        show_on_detail=bool(b.get('show_on_detail', True)),
        visible_from=_parse_dt(b.get('visible_from')),
        visible_until=_parse_dt(b.get('visible_until')),
    )
    _invalidate_cache(cat)
    AuditLog.objects.create(actor=request.user, action='create_category_contact', target_type='CategoryContact', target_id=str(c.id), details=_to_json(c))
    from .change_history_views import record_change_and_notify
    record_change_and_notify(request.user, 'category_contact', c.id, f'{c.category} {c.state} {c.city}'.strip(), 'create', None, _to_json(c), notify_owners=True)
    return Response(_to_json(c), status=status.HTTP_201_CREATED)


@api_view(['PATCH', 'PUT', 'DELETE'])
def admin_category_contact_detail(request, pk):
    if not _is_admin(request.user):
        return Response({'error': 'Forbidden'}, status=status.HTTP_403_FORBIDDEN)
    c = CategoryContact.objects.filter(pk=pk).first()
    if not c:
        return Response({'error': 'Not found'}, status=status.HTTP_404_NOT_FOUND)
    if request.method == 'DELETE':
        cat = c.category
        before = _to_json(c)
        lbl = f'{c.category} {c.state} {c.city}'.strip()
        c.delete()
        _invalidate_cache(cat)
        AuditLog.objects.create(actor=request.user, action='delete_category_contact', target_type='CategoryContact', target_id=str(pk), details={'category': cat})
        from .change_history_views import record_change_and_notify
        record_change_and_notify(request.user, 'category_contact', pk, lbl, 'delete', before, None, notify_owners=True)
        return Response({'deleted': True})
    before = _to_json(c)
    b = request.data
    new_cat = str(b.get('category', c.category) or c.category).strip().lower()
    new_st = str(b.get('state', c.state) or '').strip()[:120]
    new_ct = str(b.get('city', c.city) or '').strip()[:120]
    if b.get('is_active') and not c.is_active:
        CategoryContact.objects.filter(category=new_cat, state__iexact=new_st, city__iexact=new_ct, is_active=True).exclude(pk=c.id).update(is_active=False)
    for fld in ('category', 'state', 'city', 'label', 'phone'):
        if fld in b:
            setattr(c, fld, str(b[fld] or '').strip())
    for bf in ('is_active', 'is_visible', 'show_phone', 'show_on_listing', 'show_on_mobile_sticky', 'show_on_detail'):
        if bf in b:
            setattr(c, bf, bool(b[bf]))
    if 'visible_from' in b:
        c.visible_from = _parse_dt(b['visible_from'])
    if 'visible_until' in b:
        c.visible_until = _parse_dt(b['visible_until'])
    c.save()
    _invalidate_cache(c.category)
    AuditLog.objects.create(actor=request.user, action='update_category_contact', target_type='CategoryContact', target_id=str(c.id), details=_to_json(c))
    from .change_history_views import record_change_and_notify
    record_change_and_notify(request.user, 'category_contact', c.id, f'{c.category} {c.state} {c.city}'.strip(), 'update', before, _to_json(c), notify_owners=True)
    return Response(_to_json(c))


@api_view(['PATCH'])
def admin_category_contact_visibility(request, pk):
    if not _is_admin(request.user):
        return Response({'error': 'Forbidden'}, status=status.HTTP_403_FORBIDDEN)
    c = CategoryContact.objects.filter(pk=pk).first()
    if not c:
        return Response({'error': 'Not found'}, status=status.HTTP_404_NOT_FOUND)
    new_vis = bool(request.data.get('is_visible', not c.is_visible))
    other_visible = CategoryContact.objects.filter(category=c.category, is_visible=True).exclude(pk=c.id).exists()
    c.is_visible = new_vis
    c.save(update_fields=['is_visible', 'updated_at'])
    _invalidate_cache(c.category)
    AuditLog.objects.create(actor=request.user, action='toggle_category_contact_visibility', target_type='CategoryContact', target_id=str(c.id), details={'category': c.category, 'is_visible': new_vis})
    return Response({**_to_json(c), 'last_visible_hidden': (not new_vis and not other_visible)})


@api_view(['GET', 'PATCH'])
def admin_settings_contacts(request):
    if not _is_admin(request.user):
        return Response({'error': 'Forbidden'}, status=status.HTTP_403_FORBIDDEN)
    if request.method == 'GET':
        return Response({'contacts_enabled': _contacts_enabled()})
    enabled = bool(request.data.get('contacts_enabled', True))
    _set_contacts_enabled(enabled)
    _invalidate_cache()
    AuditLog.objects.create(actor=request.user, action='toggle_global_contacts', target_type='SiteSetting', target_id='contacts_enabled', details={'contacts_enabled': enabled})
    return Response({'contacts_enabled': enabled})
