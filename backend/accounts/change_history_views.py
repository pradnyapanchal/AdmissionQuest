import json
from django.contrib.auth.models import User
from django.core.cache import cache
from django.db.models import Q
from django.utils import timezone
from rest_framework import status, views
from rest_framework.response import Response

from .models import AuditLog, CategoryContact, ChangeSnapshot, InstitutionOwner, UserNotification
from .permissions import IsSuperUserOnly

APPEARANCE_ENTITY_TYPES = {'appearance', 'theme', 'admin_appearance', 'owner_appearance', 'student_appearance'}


def record_change_and_notify(
    actor,
    entity_type: str,
    entity_id,
    entity_label: str,
    action: str,
    before_data=None,
    after_data=None,
    notify_owners: bool = False,
    notify_students: bool = False,
    notify_admins: bool = True,
    owner_user_ids=None,
    link: str = '',
    admin_link: str = '',
):
    """Record a revertible ChangeSnapshot + AuditLog and dispatch cross-panel notifications (excluding appearance)."""
    def _safe(v):
        if v is None:
            return None
        d = v if isinstance(v, dict) else {'raw': v}
        return json.loads(json.dumps(d, default=str))

    actor_email = getattr(actor, 'email', None) or getattr(actor, 'username', None) or 'System'
    snap = ChangeSnapshot.objects.create(
        entity_type=entity_type,
        entity_id=str(entity_id),
        entity_label=str(entity_label)[:255],
        action=action,
        before_data=_safe(before_data),
        after_data=_safe(after_data),
        actor_email=actor_email[:200],
    )
    AuditLog.objects.create(
        actor=actor if getattr(actor, 'is_authenticated', False) else None,
        action=f'{entity_type}.{action}',
        target_type=entity_type,
        target_id=str(entity_id),
        details={'label': entity_label, 'snapshot_id': snap.id},
    )

    # Exclude appearance-related changes from cross-panel notifications
    if entity_type.lower() in APPEARANCE_ENTITY_TYPES:
        return snap

    title = f'{entity_type.replace("_", " ").title()} {action.title()}: {entity_label}'[:160]
    body = f'Updated by {actor_email} at {timezone.localtime().strftime("%d %b %Y %I:%M %p")}.'
    notified_ids = set()

    if notify_admins:
        admin_ids = list(
            User.objects.filter(Q(is_superuser=True) | Q(is_staff=True), is_active=True)
            .values_list('id', flat=True)[:200]
        )
        admin_notes = [
            UserNotification(
                user_id=uid,
                title=title,
                body=body,
                link=admin_link or link or '/super-admin?tab=history-revert',
            )
            for uid in admin_ids
            if uid not in notified_ids
        ]
        if admin_notes:
            UserNotification.objects.bulk_create(admin_notes)
            notified_ids.update(admin_ids)

    if owner_user_ids:
        target_owners = [uid for uid in owner_user_ids if uid and uid not in notified_ids]
        if target_owners:
            UserNotification.objects.bulk_create([
                UserNotification(user_id=uid, title=title, body=body, link=link or '/owner/dashboard')
                for uid in target_owners
            ])
            notified_ids.update(target_owners)
    elif notify_owners:
        owner_ids = [
            uid for uid in InstitutionOwner.objects.filter(status='approved', user__isnull=False)
            .values_list('user_id', flat=True)[:200]
            if uid not in notified_ids
        ]
        if owner_ids:
            UserNotification.objects.bulk_create([
                UserNotification(user_id=uid, title=title, body=body, link=link or '/owner/dashboard')
                for uid in owner_ids
            ])
            notified_ids.update(owner_ids)

    if notify_students:
        student_ids = [
            uid for uid in User.objects.filter(
                is_active=True, is_superuser=False, is_staff=False, owner_account__isnull=True
            ).values_list('id', flat=True)[:200]
            if uid not in notified_ids
        ]
        if student_ids:
            UserNotification.objects.bulk_create([
                UserNotification(user_id=uid, title=title, body=body, link=link or '/account')
                for uid in student_ids
            ])
            notified_ids.update(student_ids)
    return snap


class ChangeHistoryListView(views.APIView):
    permission_classes = [IsSuperUserOnly]

    def get(self, request):
        qs = ChangeSnapshot.objects.all()
        etype = (request.query_params.get('entity_type') or '').strip()
        q = (request.query_params.get('search') or '').strip()
        if etype:
            qs = qs.filter(entity_type=etype)
        if q:
            qs = qs.filter(
                Q(entity_label__icontains=q)
                | Q(entity_type__icontains=q)
                | Q(actor_email__icontains=q)
            )
        items = [
            {
                'id': s.id,
                'entity_type': s.entity_type,
                'entity_id': s.entity_id,
                'entity_label': s.entity_label,
                'action': s.action,
                'before_data': s.before_data,
                'after_data': s.after_data,
                'actor_email': s.actor_email,
                'reverted': s.reverted,
                'reverted_at': s.reverted_at,
                'created_at': s.created_at,
            }
            for s in qs[:200]
        ]
        resp = Response({'items': items})
        resp['Cache-Control'] = 'no-store, no-cache, must-revalidate, max-age=0'
        return resp


class ChangeSnapshotRevertView(views.APIView):
    permission_classes = [IsSuperUserOnly]

    def post(self, request, pk):
        snap = ChangeSnapshot.objects.filter(id=pk).first()
        if not snap:
            return Response({'error': 'Change snapshot not found.'}, status=status.HTTP_404_NOT_FOUND)
        if snap.reverted:
            return Response({'error': 'This change has already been reverted.'}, status=status.HTTP_400_BAD_REQUEST)

        before = snap.before_data
        if not before and snap.action != 'create':
            return Response({'error': 'No previous snapshot data available to revert.'}, status=status.HTTP_400_BAD_REQUEST)

        et = snap.entity_type
        eid = snap.entity_id
        try:
            if et == 'redirect':
                from sections.models import SlugRedirect
                if snap.action == 'create':
                    SlugRedirect.objects.filter(id=eid).delete()
                else:
                    SlugRedirect.objects.update_or_create(
                        id=int(eid) if str(eid).isdigit() else None,
                        defaults={
                            'old_path': before.get('old_path', ''),
                            'new_path': before.get('new_path', '/'),
                            'status_code': before.get('status_code', 301),
                            'is_active': before.get('is_active', True),
                        },
                    )
            elif et == 'blog':
                from sections.models import NewsBlog
                if snap.action == 'create':
                    NewsBlog.objects.filter(Q(id=eid) if str(eid).isdigit() else Q(slug=eid)).delete()
                else:
                    obj = NewsBlog.objects.filter(Q(id=eid) if str(eid).isdigit() else Q(slug=eid)).first()
                    if not obj:
                        obj = NewsBlog(slug=before.get('slug') or f'restored-{eid}')
                    for f in ('title', 'slug', 'category', 'snippet', 'content', 'image_url', 'banner_url', 'author', 'read_time', 'seo_title', 'seo_description', 'focus_keyword', 'is_active', 'tags', 'related_slugs', 'internal_links', 'external_links'):
                        if f in before:
                            setattr(obj, f, before[f])
                    obj.save()
            elif et == 'watermark':
                from sections.models import WatermarkSettings
                wm = WatermarkSettings.objects.first() or WatermarkSettings()
                for f in ('enabled', 'text', 'style', 'color', 'opacity', 'size'):
                    if f in before:
                        setattr(wm, f, before[f])
                wm.save()
            elif et in ('editorial', 'legal', 'faq'):
                from sections.models import EditorialContent
                obj = EditorialContent.objects.filter(id=eid).first()
                if obj:
                    for f in ('title', 'slug', 'summary', 'body', 'is_published'):
                        if f in before:
                            setattr(obj, f, before[f])
                    obj.save()
            elif et == 'category_contact':
                if snap.action == 'create':
                    CategoryContact.objects.filter(id=eid).delete()
                else:
                    CategoryContact.objects.update_or_create(
                        id=int(eid) if str(eid).isdigit() else None,
                        defaults={
                            k: v for k, v in before.items()
                            if k in ('category', 'state', 'city', 'label', 'phone', 'is_active', 'is_visible', 'show_phone', 'show_on_listing', 'show_on_mobile_sticky', 'show_on_detail')
                        },
                    )
            elif et == 'site_settings':
                from sections.models import HomepageContent
                hc = HomepageContent.objects.filter(id=eid).first() or HomepageContent.objects.first()
                if hc:
                    for k, v in before.items():
                        if hasattr(hc, k) and k not in ('id', 'created_at', 'updated_at'):
                            setattr(hc, k, v)
                    hc.save()
                cache.delete('aq_homepage_aggregate')
            elif et == 'payment_gateway':
                from colleges.models import PaymentGatewayConfig
                if snap.action == 'create':
                    PaymentGatewayConfig.objects.filter(id=eid).delete()
                else:
                    gw = PaymentGatewayConfig.objects.filter(id=eid).first()
                    if gw:
                        for f in ('display_name', 'is_active', 'is_sandbox', 'key_id', 'upi_id', 'validation_status'):
                            if f in before:
                                setattr(gw, f, before[f])
                        gw.save()
            elif et == 'display_counts':
                from sections.models import HomepageSection
                sec, _ = HomepageSection.objects.get_or_create(
                    section_key='display_counts',
                    defaults={'title': 'Display Counts', 'content': {}},
                )
                sec.content = before if isinstance(before, dict) else {}
                sec.save()
                cache.delete('aq_display_counts')
                cache.delete('aq_homepage_aggregate')
            elif et == 'featured_config':
                from sections.models import HomepageSection
                sec, _ = HomepageSection.objects.get_or_create(
                    section_key='featured_schools_config',
                    defaults={'title': 'Featured Schools Ordering & Display Settings', 'content': {'items': {}}},
                )
                sec.content = before if isinstance(before, dict) else {'items': {}}
                sec.save()
                cache.delete('aq_display_counts')
                cache.delete('aq_homepage_aggregate')
            elif et == 'featured_institution':
                from colleges.models import College, BoardingSchool
                from sections.models import FeaturedInstitution, HomepageSection
                kind = before.get('kind') or 'college'
                inst_id = before.get('id')
                was_feat = bool(before.get('is_featured', False))
                if kind == 'boarding_school' and inst_id:
                    obj = BoardingSchool.objects.filter(id=inst_id).first()
                    if obj:
                        obj.is_featured = was_feat
                        obj.save(update_fields=['is_featured'])
                        if was_feat:
                            FeaturedInstitution.objects.get_or_create(
                                boarding_school=obj,
                                defaults={'section': 'boarding_school', 'badge': 'Featured', 'is_active': True},
                            )
                        else:
                            FeaturedInstitution.objects.filter(boarding_school=obj).delete()
                elif inst_id:
                    obj = College.objects.filter(id=inst_id).first()
                    if obj:
                        obj.is_featured = was_feat
                        obj.save(update_fields=['is_featured'])
                        if was_feat:
                            sec_val = (obj.sections or ['engineering'])[0]
                            FeaturedInstitution.objects.get_or_create(
                                college=obj,
                                defaults={'section': sec_val if sec_val in ('engineering', 'management', 'boarding_school') else 'engineering', 'badge': 'Featured', 'is_active': True},
                            )
                        else:
                            FeaturedInstitution.objects.filter(college=obj).delete()
                if 'override' in before and inst_id:
                    sec, _ = HomepageSection.objects.get_or_create(
                        section_key='display_counts',
                        defaults={'title': 'Display Counts', 'content': {}},
                    )
                    cur_ov = dict(sec.content) if isinstance(sec.content, dict) else {}
                    ov_key = f'{kind}:{inst_id}'
                    if before['override'] is None:
                        cur_ov.pop(ov_key, None)
                    elif isinstance(before['override'], dict):
                        cur_ov[ov_key] = before['override']
                    sec.content = cur_ov
                    sec.save()
                cache.delete('aq_display_counts')
                cache.delete('aq_featured_keys')
                cache.delete('aq_homepage_aggregate')
            elif et == 'top_ranking_list':
                from sections.models import TopRankingList
                if snap.action == 'create':
                    TopRankingList.objects.filter(id=eid).delete()
                else:
                    obj = TopRankingList.objects.filter(id=eid).first()
                    if obj and isinstance(before, dict):
                        for k, v in before.items():
                            if hasattr(obj, k) and k not in ('id', 'created_at', 'updated_at'):
                                setattr(obj, k, v)
                        obj.save()
                cache.delete('aq_homepage_aggregate')
            elif et == 'ranking_system':
                from sections.models import HomepageSection
                sec, _ = HomepageSection.objects.get_or_create(
                    section_key='ranking_system_config',
                    defaults={'title': 'Top 20 Ranking System Config', 'content': {}},
                )
                sec.content = before if isinstance(before, dict) else {}
                sec.save()
                cache.delete('aq_homepage_aggregate')
            elif et == 'listing_seo':
                from sections.models import ListingPageSEO
                if snap.action == 'create':
                    ListingPageSEO.objects.filter(id=eid).delete()
                else:
                    obj = ListingPageSEO.objects.filter(id=eid).first()
                    if obj and isinstance(before, dict):
                        for k, v in before.items():
                            if hasattr(obj, k) and k not in ('id', 'created_at', 'updated_at'):
                                setattr(obj, k, v)
                        obj.save()
            elif et == 'review':
                from colleges.models import InstitutionReview, BoardingSchool
                if snap.action == 'create':
                    rv = InstitutionReview.objects.filter(id=eid).first()
                    bs_id = rv.boarding_school_id if rv else (before.get('boarding_school_id') if isinstance(before, dict) else None)
                    if rv:
                        rv.delete()
                    if bs_id:
                        BoardingSchool.objects.filter(id=bs_id).update(
                            reviews_count=InstitutionReview.objects.filter(boarding_school_id=bs_id, status='approved').count()
                        )
                elif isinstance(before, dict):
                    rv = InstitutionReview.objects.filter(id=eid).first()
                    bs_id = before.get('boarding_school_id') or (rv.boarding_school_id if rv else None)
                    if rv:
                        for f in ('reviewer_name', 'reviewer_role', 'rating', 'title', 'comment', 'pros', 'cons', 'status', 'owner_reply'):
                            if f in before:
                                setattr(rv, f, before[f])
                        rv.save()
                    else:
                        InstitutionReview.objects.create(
                            college_id=before.get('college_id'),
                            boarding_school_id=bs_id,
                            reviewer_name=before.get('reviewer_name') or 'Student',
                            reviewer_role=before.get('reviewer_role') or 'Student',
                            rating=float(before.get('rating') or 5.0),
                            title=before.get('title') or '',
                            comment=before.get('comment') or '',
                            pros=before.get('pros') or '',
                            cons=before.get('cons') or '',
                            status=before.get('status') or 'approved',
                        )
                    if bs_id:
                        BoardingSchool.objects.filter(id=bs_id).update(
                            reviews_count=InstitutionReview.objects.filter(boarding_school_id=bs_id, status='approved').count()
                        )
                cache.delete('aq_homepage_aggregate')
            elif et == 'college':
                from colleges.models import College
                obj = College.objects.filter(id=eid).first()
                if obj:
                    for k, v in before.items():
                        if hasattr(obj, k) and k not in ('id', 'created_at', 'updated_at'):
                            setattr(obj, k, v)
                    obj.save()
                cache.delete('aq_homepage_aggregate')
            elif et == 'boarding_school':
                from colleges.models import BoardingSchool
                obj = BoardingSchool.objects.filter(id=eid).first()
                if obj:
                    for k, v in before.items():
                        if hasattr(obj, k) and k not in ('id', 'created_at', 'updated_at'):
                            setattr(obj, k, v)
                    obj.save()
                cache.delete('aq_homepage_aggregate')
            else:
                return Response({'error': f'Revert not supported for entity_type "{et}".'}, status=status.HTTP_400_BAD_REQUEST)
        except Exception as exc:
            return Response({'error': f'Revert failed: {exc}'}, status=status.HTTP_400_BAD_REQUEST)

        snap.reverted = True
        snap.reverted_at = timezone.now()
        snap.save(update_fields=['reverted', 'reverted_at'])
        record_change_and_notify(
            request.user,
            et,
            eid,
            f'Reverted: {snap.entity_label}',
            'restore',
            before_data=snap.after_data,
            after_data=before,
            notify_owners=True,
            notify_admins=True,
        )
        resp = Response({'reverted': True, 'id': snap.id, 'entity_type': et, 'entity_id': eid})
        resp['Cache-Control'] = 'no-store, no-cache, must-revalidate, max-age=0'
        return resp
