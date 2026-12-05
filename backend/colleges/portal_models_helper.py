from .models import InstitutionApplication, SavedInstitution


def get_user_saved_and_applied_ids(user):
    if not user or not getattr(user, 'is_authenticated', False):
        return [], []
    saved = SavedInstitution.objects.filter(user=user)
    c_ids = [s.college_id for s in saved if s.college_id]
    s_ids = [s.boarding_school_id for s in saved if s.boarding_school_id]
    apps = InstitutionApplication.objects.filter(user=user)
    c_ids.extend([a.college_id for a in apps if a.college_id])
    s_ids.extend([a.boarding_school_id for a in apps if a.boarding_school_id])
    return list(dict.fromkeys(c_ids)), list(dict.fromkeys(s_ids))
