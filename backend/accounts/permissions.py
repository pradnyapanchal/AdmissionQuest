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


IsSuperAdminOrReadOnly = IsSuperUserOrReadOnly
IsSuperAdmin = IsSuperUserOnly
