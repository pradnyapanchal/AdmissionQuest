from datetime import timedelta
import re
from django.db import transaction
from django.db.models import Avg, Count, Q
from django.http import JsonResponse
from django.utils import timezone
from rest_framework import status, views
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response

from accounts.models import (
    AdmissionOffer,
    AuditLog,
    InstitutionOwner,
    StudentChildProfile,
    UserProfile,
)
from accounts.permissions import IsOwnerOrAdmin, IsSuperUserOnly
from .portal_views import resolve_owner_for_user
from .models import (
    BoardingSchool,
    CampusVisit,
    College,
    CounsellingLead,
    InstitutionApplication,
    InstitutionReview,
    InstitutionSubscription,
    InvoiceRecord,
    LeadEvent,
    PaymentRecord,
    PlanSettingsConfig,
    RefundRecord,
    SavedInstitution,
    SubscriptionCoupon,
    SubscriptionHistory,
    SubscriptionPlan,
)


def _is_sa(user):
    return bool(user and user.is_authenticated and (user.is_superuser or user.is_staff))


def _check_eligibility(child: StudentChildProfile, college=None, boarding_school=None):
    """Automatic eligibility check for both Colleges and Boarding Schools."""
    reasons = []
    eligible = True
    child_cls = (child.current_class or '').strip().lower()
    child_stream = (child.stream or '').strip().lower()
    child_gender = (child.gender or '').strip().lower()
    child_age = child.age

    if boarding_school is not None:
        # 1. Gender check
        b_type = (getattr(boarding_school, 'school_type', '') or getattr(boarding_school, 'gender_type', '') or '').lower()
        if 'boys' in b_type and 'girls' not in b_type and child_gender == 'female':
            eligible = False
            reasons.append(f'{boarding_school.name} is a Boys boarding school.')
        elif 'girls' in b_type and 'boys' not in b_type and child_gender == 'male':
            eligible = False
            reasons.append(f'{boarding_school.name} is a Girls boarding school.')

        # 2. Class / Grade check
        offered = (getattr(boarding_school, 'classes_offered', '') or getattr(boarding_school, 'class_range', '') or '').lower()
        m_child = re.search(r'(\d+)', child_cls)
        if m_child and offered:
            c_num = int(m_child.group(1))
            nums = [int(x) for x in re.findall(r'(\d+)', offered)]
            if len(nums) >= 2 and not (min(nums) <= c_num <= max(nums)):
                eligible = False
                reasons.append(f'Class {c_num} is outside offered grades ({offered}).')
        elif 'grad' in child_cls:
            eligible = False
            reasons.append('Boarding schools admit school grades (Nursery–Class 12), not graduates.')

        # 3. Age check if boarding school specifies min age
        if child_age is not None and (child_age < 4 or child_age > 19):
            eligible = False
            reasons.append(f'Age {child_age} is outside typical boarding school range (4–19 yrs).')

        if eligible:
            reasons.append(f'Eligible for {boarding_school.name} ({child.current_class or "School"} admission).')
        return {'eligible': eligible, 'reasons': reasons}

    if college is not None:
        cat = (college.category or '').lower()
        # Graduate / PG check for Management vs UG for Engineering
        is_pg_cat = 'management' in cat or 'mba' in cat or 'pgdm' in cat
        if is_pg_cat:
            if any(k in child_cls for k in ('class 9', 'class 10', 'class 11', 'class 12')) and 'grad' not in child_cls:
                eligible = False
                reasons.append(f'{college.name} ({college.category}) typically requires Graduation (currently {child.current_class}).')
        else:
            if any(k in child_cls for k in ('class 5', 'class 6', 'class 7', 'class 8', 'class 9', 'class 10')):
                eligible = False
                reasons.append(f'{college.name} ({college.category}) requires Class 12 / 10+2 completion.')

        if child.percentage_or_score is not None and child.percentage_or_score < 45:
            eligible = False
            reasons.append(f'Score {child.percentage_or_score}% is below typical 45% minimum eligibility.')

        if child_stream and cat and ('engineering' in cat and 'management' in child_stream):
            reasons.append('Note: Child stream preference is Management; verify Engineering prerequisites.')

        if eligible:
            reasons.append(f'Eligible for {college.name} ({college.category}).')
        return {'eligible': eligible, 'reasons': reasons}

    return {'eligible': True, 'reasons': ['No institution specified.']}


def _serialize_child(c: StudentChildProfile):
    return {
        'id': c.id,
        'name': c.name,
        'dob': c.dob.isoformat() if c.dob else None,
        'age': c.age,
        'gender': c.gender,
        'current_class': c.current_class,
        'stream': c.stream,
        'target_board_or_exam': c.target_board_or_exam,
        'percentage_or_score': c.percentage_or_score,
        'is_active': c.is_active,
        'created_at': c.created_at,
    }


# ---------------------------------------------------------------------------
# 1. Student / Parent Panel Parity Views
# ---------------------------------------------------------------------------

class ParentChildrenView(views.APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        children = StudentChildProfile.objects.filter(user=request.user)
        return Response({'items': [_serialize_child(c) for c in children]})

    def post(self, request):
        d = request.data
        name = (d.get('name') or '').strip()
        if not name:
            return Response({'error': 'Child / Student name is required.'}, status=status.HTTP_400_BAD_REQUEST)
        make_active = bool(d.get('is_active', False)) or not StudentChildProfile.objects.filter(user=request.user).exists()
        if make_active:
            StudentChildProfile.objects.filter(user=request.user).update(is_active=False)
        child = StudentChildProfile.objects.create(
            user=request.user,
            name=name,
            dob=d.get('dob') or None,
            age=int(d['age']) if d.get('age') not in (None, '') else None,
            gender=(d.get('gender') or '').strip(),
            current_class=(d.get('current_class') or 'Class 12').strip(),
            stream=(d.get('stream') or 'engineering').strip(),
            target_board_or_exam=(d.get('target_board_or_exam') or '').strip(),
            percentage_or_score=float(d['percentage_or_score']) if d.get('percentage_or_score') not in (None, '') else None,
            is_active=make_active,
        )
        return Response(_serialize_child(child), status=status.HTTP_201_CREATED)


class ParentChildDetailView(views.APIView):
    permission_classes = [IsAuthenticated]

    def patch(self, request, pk):
        child = StudentChildProfile.objects.filter(id=pk, user=request.user).first()
        if not child:
            return Response({'error': 'Child profile not found.'}, status=status.HTTP_404_NOT_FOUND)
        d = request.data
        for f in ('name', 'gender', 'current_class', 'stream', 'target_board_or_exam'):
            if f in d:
                setattr(child, f, str(d[f] or '').strip())
        if 'dob' in d:
            child.dob = d['dob'] or None
        if 'age' in d:
            child.age = int(d['age']) if d['age'] not in (None, '') else None
        if 'percentage_or_score' in d:
            child.percentage_or_score = float(d['percentage_or_score']) if d['percentage_or_score'] not in (None, '') else None
        if d.get('is_active'):
            StudentChildProfile.objects.filter(user=request.user).update(is_active=False)
            child.is_active = True
        child.save()
        return Response(_serialize_child(child))

    def delete(self, request, pk):
        child = StudentChildProfile.objects.filter(id=pk, user=request.user).first()
        if not child:
            return Response({'error': 'Child profile not found.'}, status=status.HTTP_404_NOT_FOUND)
        was_active = child.is_active
        child.delete()
        if was_active:
            nxt = StudentChildProfile.objects.filter(user=request.user).first()
            if nxt:
                nxt.is_active = True
                nxt.save(update_fields=['is_active'])
        return Response({'deleted': True})


class ParentActiveChildView(views.APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        cid = request.data.get('child_id')
        child = StudentChildProfile.objects.filter(id=cid, user=request.user).first()
        if not child:
            return Response({'error': 'Child profile not found.'}, status=status.HTTP_404_NOT_FOUND)
        StudentChildProfile.objects.filter(user=request.user).update(is_active=False)
        child.is_active = True
        child.save(update_fields=['is_active'])
        return Response(_serialize_child(child))


class ParentEligibilityCheckView(views.APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        child = StudentChildProfile.objects.filter(user=request.user, is_active=True).first() or StudentChildProfile.objects.filter(user=request.user).first()
        if not child:
            return Response({'active_child': None, 'results': []})
        saved = SavedInstitution.objects.filter(user=request.user).select_related('college', 'boarding_school')
        results = []
        for s in saved:
            res = _check_eligibility(child, college=s.college, boarding_school=s.boarding_school)
            inst_name = s.college.name if s.college else (s.boarding_school.name if s.boarding_school else 'Institution')
            results.append({
                'saved_id': s.id,
                'college_id': s.college_id,
                'boarding_school_id': s.boarding_school_id,
                'institution_name': inst_name,
                'type': 'college' if s.college_id else 'boarding_school',
                **res,
            })
        return Response({'active_child': _serialize_child(child), 'results': results})

    def post(self, request):
        child_id = request.data.get('child_id')
        child = (
            StudentChildProfile.objects.filter(id=child_id, user=request.user).first()
            if child_id
            else StudentChildProfile.objects.filter(user=request.user, is_active=True).first()
        )
        if not child:
            return Response({'error': 'Please create or select a child/student profile first.'}, status=status.HTTP_400_BAD_REQUEST)
        col = College.objects.filter(id=request.data.get('college_id')).first() if request.data.get('college_id') else None
        bs = BoardingSchool.objects.filter(id=request.data.get('boarding_school_id')).first() if request.data.get('boarding_school_id') else None
        res = _check_eligibility(child, college=col, boarding_school=bs)
        return Response({'active_child': _serialize_child(child), **res})


class ParentBatchSubmitView(views.APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        items = request.data.get('items') or []
        saved_ids = request.data.get('saved_ids') or []
        student_name = (request.data.get('student_name') or request.user.get_full_name() or request.user.username).strip()
        phone = (request.data.get('phone') or getattr(getattr(request.user, 'profile', None), 'phone', '') or '').strip()
        email = (request.data.get('email') or request.user.email or '').strip()
        program_name = (request.data.get('program_name') or '').strip()

        if saved_ids and not items:
            for s in SavedInstitution.objects.filter(user=request.user, id__in=saved_ids):
                items.append({'college_id': s.college_id, 'boarding_school_id': s.boarding_school_id})

        if not items:
            return Response({'error': 'Select at least one institution to submit.'}, status=status.HTTP_400_BAD_REQUEST)

        created = []
        for it in items:
            col_id = it.get('college_id')
            bs_id = it.get('boarding_school_id')
            if not col_id and not bs_id:
                continue
            app = InstitutionApplication.objects.create(
                user=request.user,
                college_id=col_id,
                boarding_school_id=bs_id,
                applicant_name=it.get('student_name') or student_name,
                phone=it.get('phone') or phone,
                email=it.get('email') or email,
                target_programme=it.get('program_name') or program_name,
                status='submitted',
            )
            created.append(app.id)
        AuditLog.objects.create(
            actor=request.user,
            action='application_batch_submit',
            target_type='Application',
            target_id=','.join(str(x) for x in created[:20]),
            details={'count': len(created)},
        )
        return Response({'submitted_count': len(created), 'application_ids': created}, status=status.HTTP_201_CREATED)


class ParentApplicationWithdrawView(views.APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request, pk):
        app = InstitutionApplication.objects.filter(id=pk, user=request.user).first()
        if not app:
            return Response({'error': 'Application not found.'}, status=status.HTTP_404_NOT_FOUND)
        app.status = 'withdrawn'
        app.save(update_fields=['status'])
        AuditLog.objects.create(actor=request.user, action='application_withdrawn', target_type='Application', target_id=str(app.id))
        return Response({'id': app.id, 'status': app.status})


class ParentOffersView(views.APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        qs = AdmissionOffer.objects.all() if _is_sa(request.user) else AdmissionOffer.objects.filter(user=request.user)
        return Response({
            'items': [
                {
                    'id': o.id,
                    'institution_name': o.institution_name,
                    'program_or_grade': o.program_or_grade,
                    'scholarship_note': o.scholarship_note,
                    'fee_summary': o.fee_summary,
                    'status': o.status,
                    'decision_note': o.decision_note,
                    'decided_at': o.decided_at,
                    'expires_at': o.expires_at,
                    'created_at': o.created_at,
                }
                for o in qs[:100]
            ]
        })

    def post(self, request):
        owner = resolve_owner_for_user(request.user)
        if not (_is_sa(request.user) or owner):
            return Response({'error': 'Forbidden'}, status=status.HTTP_403_FORBIDDEN)
        d = request.data
        from django.contrib.auth.models import User as DjangoUser
        target_user = DjangoUser.objects.filter(id=d.get('user_id')).first()
        app_id = d.get('application_id')
        if not target_user and app_id:
            app_obj = InstitutionApplication.objects.filter(id=app_id).select_related('user').first()
            if app_obj:
                target_user = app_obj.user
        target_user = target_user or request.user
        exp_days = int(d.get('valid_days') or 14)
        offer = AdmissionOffer.objects.create(
            user=target_user,
            application_id=app_id,
            college_id=d.get('college_id'),
            boarding_school_id=d.get('boarding_school_id'),
            institution_name=(d.get('institution_name') or 'Partner Institution').strip(),
            program_or_grade=(d.get('program_or_grade') or '').strip(),
            scholarship_note=(d.get('scholarship_note') or '').strip(),
            fee_summary=(d.get('fee_summary') or '').strip(),
            expires_at=timezone.now() + timedelta(days=max(1, exp_days)),
            status='pending',
        )
        if target_user and target_user.id != request.user.id:
            from accounts.models import UserNotification
            UserNotification.objects.create(
                user=target_user,
                title=f'Admission Offer Received: {offer.institution_name}',
                body=f'{offer.program_or_grade or "Program"} — please review and respond in My Offers.',
                link='/account/offers',
            )
        return Response({'id': offer.id, 'status': offer.status, 'expires_at': offer.expires_at}, status=status.HTTP_201_CREATED)


class ParentOfferDecideView(views.APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request, pk):
        offer = AdmissionOffer.objects.filter(id=pk, user=request.user).first()
        if not offer:
            return Response({'error': 'Offer not found.'}, status=status.HTTP_404_NOT_FOUND)
        decision = (request.data.get('decision') or '').strip().lower()
        if decision == 'request_time':
            if offer.status != 'pending':
                return Response({'error': 'Only pending offers can be extended.'}, status=status.HTTP_400_BAD_REQUEST)
            base_dt = offer.expires_at if (offer.expires_at and offer.expires_at > timezone.now()) else timezone.now()
            offer.expires_at = base_dt + timedelta(days=3)
            offer.decision_note = (request.data.get('decision_note') or 'Requested 3 extra days to decide.').strip()
            offer.save(update_fields=['expires_at', 'decision_note'])
            AuditLog.objects.create(actor=request.user, action='offer_request_time', target_type='AdmissionOffer', target_id=str(offer.id))
            return Response({'id': offer.id, 'status': offer.status, 'expires_at': offer.expires_at, 'message': 'Extended offer deadline by 3 days.'})
        if decision not in ('accepted', 'declined'):
            return Response({'error': 'Decision must be "accepted", "declined", or "request_time".'}, status=status.HTTP_400_BAD_REQUEST)
        offer.status = decision
        offer.decision_note = (request.data.get('decision_note') or '').strip()
        offer.decided_at = timezone.now()
        offer.save(update_fields=['status', 'decision_note', 'decided_at'])
        AuditLog.objects.create(actor=request.user, action=f'offer_{decision}', target_type='AdmissionOffer', target_id=str(offer.id))
        return Response({'id': offer.id, 'status': offer.status, 'decided_at': offer.decided_at})


class ParentDocumentsView(views.APIView):
    """DB-persisted admission document checklist & uploaded files stored in UserProfile.appearance_prefs."""
    permission_classes = [IsAuthenticated]

    def _get_store(self, user):
        prof, _ = UserProfile.objects.get_or_create(user=user)
        ap = dict(prof.appearance_prefs or {})
        docs = ap.get('student_documents')
        if not isinstance(docs, dict):
            docs = {'checklist': {}, 'files': []}
        docs.setdefault('checklist', {})
        docs.setdefault('files', [])
        return prof, ap, docs

    def get(self, request):
        _, _, docs = self._get_store(request.user)
        return Response(docs)

    def post(self, request):
        import uuid
        prof, ap, docs = self._get_store(request.user)
        if 'checklist' in request.data and isinstance(request.data['checklist'], dict):
            docs['checklist'] = {str(k): bool(v) for k, v in request.data['checklist'].items()}
        if 'toggle_key' in request.data:
            tk = str(request.data['toggle_key']).strip()
            if tk:
                docs['checklist'][tk] = not bool(docs['checklist'].get(tk))
        if request.data.get('file_url'):
            entry = {
                'id': uuid.uuid4().hex[:12],
                'doc_type': str(request.data.get('doc_type') or 'Document').strip()[:80],
                'title': str(request.data.get('title') or request.data.get('doc_type') or 'Uploaded Document').strip()[:160],
                'file_url': str(request.data.get('file_url')).strip()[:500],
                'uploaded_at': timezone.now().isoformat(),
            }
            docs['files'] = [entry, *docs['files']][:50]
        ap['student_documents'] = docs
        prof.appearance_prefs = ap
        prof.save(update_fields=['appearance_prefs'])
        return Response(docs)

    def delete(self, request):
        doc_id = str(request.query_params.get('id') or request.data.get('id') or '').strip()
        prof, ap, docs = self._get_store(request.user)
        docs['files'] = [f for f in docs['files'] if str(f.get('id')) != doc_id]
        ap['student_documents'] = docs
        prof.appearance_prefs = ap
        prof.save(update_fields=['appearance_prefs'])
        return Response(docs)


class ParentPrivacyDownloadView(views.APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        u = request.user
        prof = getattr(u, 'profile', None)
        data = {
            'exported_at': timezone.now().isoformat(),
            'account': {
                'id': u.id,
                'username': u.username,
                'email': u.email,
                'first_name': u.first_name,
                'last_name': u.last_name,
                'phone': getattr(prof, 'phone', ''),
                'city': getattr(prof, 'city', ''),
                'state': getattr(prof, 'state', ''),
                'target_category': getattr(prof, 'target_category', ''),
            },
            'children': [_serialize_child(c) for c in StudentChildProfile.objects.filter(user=u)],
            'saved_institutions': [
                {
                    'id': s.id,
                    'college': s.college.name if s.college else None,
                    'boarding_school': s.boarding_school.name if s.boarding_school else None,
                    'created_at': s.created_at.isoformat(),
                }
                for s in SavedInstitution.objects.filter(user=u).select_related('college', 'boarding_school')
            ],
            'campus_visits': [
                {
                    'id': v.id,
                    'institution': v.college.name if v.college else (v.boarding_school.name if v.boarding_school else ''),
                    'visit_date': v.visit_date.isoformat() if v.visit_date else None,
                    'status': v.status,
                }
                for v in CampusVisit.objects.filter(user=u).select_related('college', 'boarding_school')
            ],
            'applications': [
                {
                    'id': a.id,
                    'institution': a.college.name if a.college else (a.boarding_school.name if a.boarding_school else ''),
                    'program_name': a.target_programme,
                    'status': a.status,
                    'submitted_at': a.created_at.isoformat() if a.created_at else None,
                }
                for a in InstitutionApplication.objects.filter(user=u).select_related('college', 'boarding_school')
            ],
            'offers': [
                {
                    'id': o.id,
                    'institution_name': o.institution_name,
                    'program_or_grade': o.program_or_grade,
                    'status': o.status,
                    'decided_at': o.decided_at.isoformat() if o.decided_at else None,
                }
                for o in AdmissionOffer.objects.filter(user=u)
            ],
            'enquiries': [
                {
                    'id': l.id,
                    'name': l.name,
                    'phone': l.phone,
                    'email': l.email,
                    'stage': l.stage,
                    'created_at': l.created_at.isoformat(),
                }
                for l in CounsellingLead.objects.filter(Q(user=u) | Q(email__iexact=u.email))
            ],
        }
        res = JsonResponse(data, json_dumps_params={'indent': 2})
        res['Content-Disposition'] = f'attachment; filename="admissionquest-personal-data-{u.id}.json"'
        return res


# ---------------------------------------------------------------------------
# 2. Leads & CRM Parity Views (Merge, Bulk, SLA Reports, Free/Paid Toggle)
# ---------------------------------------------------------------------------

def check_is_free_owner(owner: InstitutionOwner | None) -> bool:
    if not owner:
        return True
    active_sub = (
        InstitutionSubscription.objects.filter(owner=owner, status__in=['active', 'trial'])
        .select_related('plan')
        .order_by('-created_at')
        .first()
    )
    if not active_sub or not active_sub.plan:
        return True
    return (active_sub.plan.price_inr or 0) <= 0


class LeadMergeView(views.APIView):
    permission_classes = [IsOwnerOrAdmin]

    @transaction.atomic
    def post(self, request):
        primary_id = request.data.get('primary_id')
        duplicate_ids = request.data.get('duplicate_ids') or []
        primary = CounsellingLead.objects.filter(id=primary_id).first()
        if not primary:
            return Response({'error': 'Primary lead not found.'}, status=status.HTTP_404_NOT_FOUND)
        dups = CounsellingLead.objects.filter(id__in=duplicate_ids).exclude(id=primary.id)
        merged_count = 0
        extra_notes = [primary.notes] if primary.notes else []
        for dup in dups:
            if dup.notes:
                extra_notes.append(f'[Merged #{dup.id}]: {dup.notes}')
            if not primary.email and dup.email:
                primary.email = dup.email
            dup.is_merged = True
            dup.merged_into = primary
            dup.stage = 'merged'
            dup.save(update_fields=['is_merged', 'merged_into', 'stage'])
            LeadEvent.objects.create(lead=dup, actor=request.user, event_type='merged', message=f'Merged into lead #{primary.id}')
            merged_count += 1
        if extra_notes:
            primary.notes = '\n'.join(extra_notes)
            primary.save(update_fields=['notes', 'email'])
        LeadEvent.objects.create(lead=primary, actor=request.user, event_type='merged_primary', message=f'Absorbed {merged_count} duplicate lead(s)')
        AuditLog.objects.create(actor=request.user, action='lead_merge', target_type='CounsellingLead', target_id=str(primary.id), details={'merged_count': merged_count})
        return Response({'primary_id': primary.id, 'merged_count': merged_count})


class LeadBulkActionView(views.APIView):
    permission_classes = [IsOwnerOrAdmin]

    def post(self, request):
        ids = request.data.get('ids') or []
        act = (request.data.get('action') or '').strip()
        qs = CounsellingLead.objects.filter(id__in=ids)
        if not _is_sa(request.user):
            owner = getattr(request.user, 'owner_account', None)
            if not owner:
                return Response({'error': 'Forbidden'}, status=status.HTTP_403_FORBIDDEN)
            qs = qs.filter(assigned_owner=owner)
        now = timezone.now()
        affected = 0
        if act == 'set_stage':
            new_stage = (request.data.get('stage') or '').strip()
            if not new_stage:
                return Response({'error': 'Stage is required.'}, status=status.HTTP_400_BAD_REQUEST)
            for lead in qs:
                lead.stage = new_stage
                if new_stage != 'new' and not lead.first_responded_at:
                    lead.first_responded_at = now
                    lead.first_response_time = max(1, int((now - lead.created_at).total_seconds()))
                lead.save()
                LeadEvent.objects.create(lead=lead, actor=request.user, event_type='stage_change', message=f'Bulk stage set to {new_stage}')
                affected += 1
        elif act == 'assign_owner':
            owner_id = request.data.get('assigned_owner_id')
            affected = qs.update(assigned_owner_id=owner_id or None)
        elif act == 'set_priority':
            prio = (request.data.get('priority') or 'medium').strip()
            affected = qs.update(priority=prio)
        elif act == 'delete':
            if not _is_sa(request.user):
                return Response({'error': 'Only Super Admin can bulk delete leads.'}, status=status.HTTP_403_FORBIDDEN)
            affected, _ = qs.delete()
        else:
            return Response({'error': 'Unknown bulk action.'}, status=status.HTTP_400_BAD_REQUEST)
        AuditLog.objects.create(actor=request.user, action=f'leads_bulk_{act}', target_type='CounsellingLead', target_id=','.join(str(x) for x in ids[:20]), details={'affected': affected})
        return Response({'affected': affected})


class LeadReportsView(views.APIView):
    permission_classes = [IsOwnerOrAdmin]

    def get(self, request):
        qs = CounsellingLead.objects.filter(is_merged=False)
        if not _is_sa(request.user):
            owner = getattr(request.user, 'owner_account', None)
            if owner:
                qs = qs.filter(assigned_owner=owner)
            else:
                qs = qs.none()
        total = qs.count()
        merged_total = CounsellingLead.objects.filter(is_merged=True).count()
        by_stage = list(qs.values('stage').annotate(count=Count('id')).order_by('-count'))
        by_source = list(qs.values('source').annotate(count=Count('id')).order_by('-count'))
        responded = qs.filter(first_response_time__isnull=False)
        avg_rt = responded.aggregate(avg=Avg('first_response_time'))['avg']
        within_15m = responded.filter(first_response_time__lte=900).count()
        within_1h = responded.filter(first_response_time__gt=900, first_response_time__lte=3600).count()
        over_1h = responded.filter(first_response_time__gt=3600).count()
        recent_events = LeadEvent.objects.select_related('lead', 'actor').order_by('-created_at')[:50]
        return Response({
            'total_leads': total,
            'merged_leads': merged_total,
            'responded_count': responded.count(),
            'avg_first_response_seconds': round(avg_rt, 1) if avg_rt is not None else None,
            'sla': {'within_15m': within_15m, 'within_1h': within_1h, 'over_1h': over_1h},
            'by_stage': by_stage,
            'by_source': by_source,
            'history': [
                {
                    'id': e.id,
                    'lead_id': e.lead_id,
                    'lead_name': e.lead.name if e.lead else '',
                    'action': e.event_type,
                    'notes': e.message,
                    'actor': e.actor.email if e.actor else 'System',
                    'created_at': e.created_at,
                }
                for e in recent_events
            ],
        })


class OwnerPlanToggleView(views.APIView):
    permission_classes = [IsSuperUserOnly]

    def post(self, request):
        owner_id = request.data.get('owner_id')
        target_mode = (request.data.get('mode') or '').strip().lower()  # 'free' or 'paid'
        owner = InstitutionOwner.objects.filter(id=owner_id).first()
        if not owner:
            return Response({'error': 'Institution owner not found.'}, status=status.HTTP_404_NOT_FOUND)
        free_plan = SubscriptionPlan.objects.filter(price_inr=0).first() or SubscriptionPlan.objects.create(
            name='Free Listing', slug='free-listing', price_inr=0, billing_cycle='yearly', max_leads=5
        )
        paid_plan = SubscriptionPlan.objects.filter(price_inr__gt=0).order_by('price_inr').first() or SubscriptionPlan.objects.create(
            name='Growth Pro', slug='growth-pro', price_inr=4999, billing_cycle='yearly', max_leads=500, featured_boost=True
        )
        sub = InstitutionSubscription.objects.filter(owner=owner).order_by('-created_at').first()
        prev_name = sub.plan.name if (sub and sub.plan) else 'Free'
        new_plan = free_plan if target_mode == 'free' else paid_plan
        if sub:
            sub.plan = new_plan
            sub.status = 'active'
            sub.expires_at = timezone.now() + timedelta(days=365 if target_mode == 'paid' else 3650)
            sub.save()
        else:
            sub = InstitutionSubscription.objects.create(
                owner=owner,
                plan=new_plan,
                status='active',
                expires_at=timezone.now() + timedelta(days=365 if target_mode == 'paid' else 3650),
            )
        SubscriptionHistory.objects.create(
            subscription=sub,
            institution_name=owner.organization_name,
            action='plan_switched',
            previous_plan=prev_name,
            new_plan=new_plan.name,
            notes=f'Toggled via Leads & CRM to {target_mode.upper()}',
            actor=request.user.email or request.user.username,
        )
        return Response({'owner_id': owner.id, 'is_free': check_is_free_owner(owner), 'plan_name': new_plan.name})


# ---------------------------------------------------------------------------
# 3. Subscriptions & Billing Parity Views
# ---------------------------------------------------------------------------

class PlanSettingsView(views.APIView):
    permission_classes = [IsSuperUserOnly]

    def _get_cfg(self):
        cfg = PlanSettingsConfig.objects.first()
        if not cfg:
            cfg = PlanSettingsConfig.objects.create(reminder_days_before=[7, 3, 1])
        return cfg

    def _serialize(self, cfg: PlanSettingsConfig):
        return {
            'default_tier': cfg.default_tier,
            'default_trial_days': cfg.default_trial_days,
            'grace_period_days': cfg.grace_period_days,
            'reminder_days_before': cfg.reminder_days_before or [7, 3, 1],
            'tax_rate_percent': cfg.tax_rate_percent,
            'tax_label': cfg.tax_label,
            'invoice_prefix': cfg.invoice_prefix,
            'invoice_next_seq': cfg.invoice_next_seq,
            'auto_downgrade_to_free': cfg.auto_downgrade_to_free,
            'updated_at': cfg.updated_at,
            'updated_by': cfg.updated_by,
        }

    def get(self, request):
        return Response(self._serialize(self._get_cfg()))

    def patch(self, request):
        cfg = self._get_cfg()
        d = request.data
        for f in ('default_tier', 'tax_label', 'invoice_prefix'):
            if f in d:
                setattr(cfg, f, str(d[f] or '').strip())
        for f in ('default_trial_days', 'grace_period_days', 'invoice_next_seq'):
            if f in d:
                setattr(cfg, f, int(d[f]))
        if 'tax_rate_percent' in d:
            cfg.tax_rate_percent = float(d['tax_rate_percent'])
        if 'auto_downgrade_to_free' in d:
            cfg.auto_downgrade_to_free = bool(d['auto_downgrade_to_free'])
        if 'reminder_days_before' in d and isinstance(d['reminder_days_before'], list):
            cfg.reminder_days_before = [int(x) for x in d['reminder_days_before']]
        cfg.updated_by = request.user.email or request.user.username
        cfg.save()
        SubscriptionHistory.objects.create(
            action='settings_updated',
            notes=f'Tax {cfg.tax_rate_percent}% {cfg.tax_label}, Trial {cfg.default_trial_days}d, Grace {cfg.grace_period_days}d, Prefix {cfg.invoice_prefix}',
            actor=cfg.updated_by,
        )
        return Response(self._serialize(cfg))


class SubscriptionLifecycleActionView(views.APIView):
    permission_classes = [IsSuperUserOnly]

    def post(self, request, pk, action):
        sub = InstitutionSubscription.objects.filter(id=pk).select_related('owner', 'plan').first()
        if not sub:
            return Response({'error': 'Subscription not found.'}, status=status.HTTP_404_NOT_FOUND)
        days = int(request.data.get('days') or 14)
        notes = (request.data.get('notes') or '').strip()
        actor = request.user.email or request.user.username
        prev_plan = sub.plan.name if sub.plan else 'None'

        if action == 'trial':
            sub.status = 'trial'
            sub.expires_at = timezone.now() + timedelta(days=days)
            sub.save()
            act_name = 'trial_granted'
        elif action == 'extend':
            base = sub.expires_at if (sub.expires_at and sub.expires_at > timezone.now()) else timezone.now()
            sub.expires_at = base + timedelta(days=days)
            sub.status = 'active'
            sub.save()
            act_name = 'extended'
        elif action == 'cancel':
            sub.status = 'cancelled'
            sub.auto_renew = False
            sub.save()
            act_name = 'cancelled'
        else:
            return Response({'error': 'Invalid action.'}, status=status.HTTP_400_BAD_REQUEST)

        SubscriptionHistory.objects.create(
            subscription=sub,
            institution_name=sub.owner.organization_name if sub.owner else '',
            action=act_name,
            previous_plan=prev_plan,
            new_plan=prev_plan if action != 'cancel' else 'Cancelled',
            notes=notes or f'{act_name} ({days} days)',
            actor=actor,
        )
        return Response({'id': sub.id, 'status': sub.status, 'expires_at': sub.expires_at})


class SubscriptionHistoryView(views.APIView):
    permission_classes = [IsSuperUserOnly]

    def get(self, request):
        rows = SubscriptionHistory.objects.all()[:200]
        return Response({
            'items': [
                {
                    'id': h.id,
                    'subscription_id': h.subscription_id,
                    'institution_name': h.institution_name,
                    'action': h.action,
                    'previous_plan': h.previous_plan,
                    'new_plan': h.new_plan,
                    'notes': h.notes,
                    'actor': h.actor,
                    'created_at': h.created_at,
                }
                for h in rows
            ]
        })


class SubscriptionCouponView(views.APIView):
    permission_classes = [IsSuperUserOnly]

    def get(self, request):
        return Response({
            'items': [
                {
                    'id': c.id,
                    'code': c.code,
                    'discount_percent': c.discount_percent,
                    'discount_amount_inr': c.discount_amount_inr,
                    'max_uses': c.max_uses,
                    'used_count': c.used_count,
                    'valid_until': c.valid_until,
                    'is_active': c.is_active,
                }
                for c in SubscriptionCoupon.objects.all()
            ]
        })

    def post(self, request):
        d = request.data
        code = (d.get('code') or '').strip().upper()
        if not code:
            return Response({'error': 'Coupon code is required.'}, status=status.HTTP_400_BAD_REQUEST)
        c, created = SubscriptionCoupon.objects.update_or_create(
            code=code,
            defaults={
                'discount_percent': int(d.get('discount_percent') or 0),
                'discount_amount_inr': int(d.get('discount_amount_inr') or 0),
                'max_uses': int(d.get('max_uses') or 100),
                'is_active': bool(d.get('is_active', True)),
            },
        )
        return Response({'id': c.id, 'code': c.code, 'created': created}, status=status.HTTP_201_CREATED if created else status.HTTP_200_OK)

    def delete(self, request):
        cid = request.query_params.get('id') or request.data.get('id')
        SubscriptionCoupon.objects.filter(id=cid).delete()
        return Response({'deleted': True})


class PaymentRefundView(views.APIView):
    permission_classes = [IsSuperUserOnly]

    def post(self, request, pk):
        pay = PaymentRecord.objects.filter(id=pk).select_related('owner').first()
        if not pay:
            return Response({'error': 'Payment record not found.'}, status=status.HTTP_404_NOT_FOUND)
        amount = int(request.data.get('amount_inr') or pay.amount_inr or 0)
        reason = (request.data.get('reason') or 'Super Admin refund').strip()
        ref = RefundRecord.objects.create(payment=pay, amount_inr=amount, reason=reason, status='processed')
        pay.status = 'refunded'
        pay.save(update_fields=['status'])
        SubscriptionHistory.objects.create(
            institution_name=pay.owner.organization_name if pay.owner else '',
            action='payment_refunded',
            notes=f'Refund ₹{amount} on payment #{pay.id} ({reason})',
            actor=request.user.email or request.user.username,
        )
        return Response({'refund_id': ref.id, 'amount_inr': ref.amount_inr, 'status': ref.status})


class OwnerCouponValidateView(views.APIView):
    """Allow authenticated Owners / users to validate an active SubscriptionCoupon before checkout."""
    permission_classes = [IsAuthenticated]

    def post(self, request):
        from django.utils import timezone
        code = (request.data.get('code') or '').strip().upper()
        base_amount = int(request.data.get('amount_inr') or 0)
        if not code:
            return Response({'valid': False, 'error': 'Coupon code is required.'}, status=status.HTTP_400_BAD_REQUEST)
        coupon = SubscriptionCoupon.objects.filter(code=code, is_active=True).first()
        if not coupon:
            return Response({'valid': False, 'error': 'Invalid or inactive coupon code.'}, status=status.HTTP_404_NOT_FOUND)
        if coupon.valid_until and coupon.valid_until < timezone.now():
            return Response({'valid': False, 'error': 'This coupon has expired.'}, status=status.HTTP_400_BAD_REQUEST)
        if coupon.max_uses and coupon.used_count >= coupon.max_uses:
            return Response({'valid': False, 'error': 'Coupon usage limit reached.'}, status=status.HTTP_400_BAD_REQUEST)

        discount = 0
        if coupon.discount_percent:
            discount = int(round(base_amount * (coupon.discount_percent / 100.0)))
        elif coupon.discount_amount_inr:
            discount = int(coupon.discount_amount_inr)
        final_amount = max(0, base_amount - discount)
        return Response({
            'valid': True,
            'code': coupon.code,
            'discount_percent': coupon.discount_percent,
            'discount_amount_inr': coupon.discount_amount_inr,
            'computed_discount_inr': discount,
            'final_amount_inr': final_amount,
        })
