from rest_framework import permissions


class IsSuperUserOrReadOnly(permissions.BasePermission):
    """
    Allow public read access (GET, HEAD, OPTIONS).
    Restrict write operations (POST, PUT, PATCH, DELETE) to super administrators.
    """
    def has_permission(self, request, view):
        if request.method in permissions.SAFE_METHODS:
            return True
        return bool(request.user and request.user.is_authenticated and (request.user.is_superuser or request.user.is_staff))


class IsSuperUserOnly(permissions.BasePermission):
    """
    Strictly require superuser or staff authentication for all methods.
    """
    def has_permission(self, request, view):
        return bool(request.user and request.user.is_authenticated and (request.user.is_superuser or request.user.is_staff))


class IsOwnerOrAdmin(permissions.BasePermission):
    """
    Allow authenticated institution owners (profile.role == 'owner' or owner_account) or super admins.
    """
    def has_permission(self, request, view):
        u = request.user
        if not u or not u.is_authenticated:
            return False
        if u.is_superuser or u.is_staff:
            return True
        prof = getattr(u, 'profile', None)
        return bool((prof and prof.role == 'owner') or hasattr(u, 'owner_account'))


def user_has_section(user, section_key: str) -> bool:
    """Return True if user is a superuser, legacy full staff admin, or an approved staff member with section_key."""
    if not user or not user.is_authenticated:
        return False
    if user.is_superuser:
        return True
    if not user.is_staff:
        return False
    from .models import TeamMember
    tm = TeamMember.objects.select_related('staff_role').filter(user=user, scope='admin').first()
    if not tm:
        # Legacy staff admin account created without TeamMember restrictions
        return True
    if not tm.is_active or not tm.is_approved:
        return False
    perms = list(tm.permissions or [])
    if not perms and tm.staff_role:
        perms = list(tm.staff_role.allowed_sections or [])
    if '*' in perms or 'all' in perms:
        return True
    aliases = {
        'enquiries': ('enquiries', 'leads', 'counsellor-leads'),
        'leads': ('enquiries', 'leads', 'counsellor-leads'),
        'plans': ('plans', 'plans-billing'),
        'plans-billing': ('plans', 'plans-billing'),
        'tickets': ('tickets', 'support-tickets'),
        'support-tickets': ('tickets', 'support-tickets'),
    }
    accepted = aliases.get(section_key, (section_key,))
    return any(k in perms for k in accepted)


def HasSectionPermission(section_key: str):
    """DRF permission class factory enforcing section-level RBAC for Super Admin staff."""
    class _SectionPermission(permissions.BasePermission):
        def has_permission(self, request, view):
            return user_has_section(request.user, section_key)
    _SectionPermission.__name__ = f"HasSectionPermission_{section_key}"
    return _SectionPermission


IsSuperAdminOrReadOnly = IsSuperUserOrReadOnly
IsSuperAdmin = IsSuperUserOnly
