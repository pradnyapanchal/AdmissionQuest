from django.contrib.auth.models import User
from rest_framework import serializers
from rest_framework_simplejwt.serializers import TokenObtainPairSerializer
from .models import (
    UserProfile, InstitutionOwner, InstitutionRegistration,
    SupportTicket, BroadcastMessage, UserNotification, AuditLog,
    TeamMember, StaffRole, PermissionRequest, OwnerChangeRequest,
)


def _serialize_user_bundle(user):
    try:
        prof = getattr(user, 'profile', None)
    except Exception:
        prof = None
    owner = getattr(user, 'owner_account', None)
    team_rec = TeamMember.objects.select_related('staff_role').filter(user=user, is_active=True).first()
    role = 'admin' if (user.is_superuser or user.is_staff) else (prof.role if prof else ('owner' if owner else 'student'))
    allowed_sections = ['*']
    staff_type = 'superadmin' if user.is_superuser else 'custom'
    staff_role_name = 'Super Admin' if user.is_superuser else ''
    if user.is_staff and not user.is_superuser and team_rec and team_rec.scope == 'admin':
        perms = list(team_rec.permissions or [])
        if not perms and team_rec.staff_role:
            perms = list(team_rec.staff_role.allowed_sections or [])
        allowed_sections = perms
        staff_type = team_rec.staff_type or 'custom'
        staff_role_name = team_rec.staff_role.name if team_rec.staff_role else (team_rec.role_title or 'Staff')
    return {
        'id': user.id,
        'username': user.username,
        'email': user.email,
        'name': f"{user.first_name} {user.last_name}".strip() or user.username,
        'first_name': user.first_name,
        'last_name': user.last_name,
        'is_superuser': user.is_superuser,
        'is_staff': user.is_staff,
        'role': role,
        'allowed_sections': allowed_sections,
        'staff_type': staff_type,
        'staff_role_name': staff_role_name,
        'phone': prof.phone if prof else (owner.phone if owner else ''),
        'city': prof.city if prof else '',
        'state': prof.state if prof else '',
        'target_category': prof.target_category if prof else 'engineering',
        'is_verified': bool(prof.is_verified) if prof else False,
        'student_profile': (prof.appearance_prefs or {}).get('student_profile', {}) if prof else {},
        'owner_id': owner.id if owner else (team_rec.owner_id if team_rec else None),
        'organization_name': owner.organization_name if owner else '',
        'team_member_id': team_rec.id if team_rec else None,
        'team_scope': team_rec.scope if team_rec else None,
        'team_permissions': team_rec.permissions if team_rec else [],
        'owner': {
            'id': owner.id,
            'organization_name': owner.organization_name,
            'status': owner.status,
            'is_verified': owner.is_verified,
        } if owner else None,
    }


class CustomTokenObtainPairSerializer(TokenObtainPairSerializer):
    def validate(self, attrs):
        data = super().validate(attrs)
        if not self.user.is_superuser and not self.user.is_staff:
            raise serializers.ValidationError("Access restricted to Super Admin only.")
        if not self.user.is_superuser:
            tm = TeamMember.objects.filter(user=self.user, scope='admin').first()
            if tm and (not tm.is_approved or not tm.is_active):
                raise serializers.ValidationError("Your staff account is pending approval or disabled.")
        data['user'] = _serialize_user_bundle(self.user)
        return data


class PortalTokenObtainPairSerializer(TokenObtainPairSerializer):
    def validate(self, attrs):
        data = super().validate(attrs)
        data['user'] = _serialize_user_bundle(self.user)
        return data


class UserProfileSerializer(serializers.ModelSerializer):
    role = serializers.SerializerMethodField()
    phone = serializers.SerializerMethodField()
    city = serializers.SerializerMethodField()
    state = serializers.SerializerMethodField()
    target_category = serializers.SerializerMethodField()
    owner = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = [
            'id', 'username', 'email', 'first_name', 'last_name',
            'is_superuser', 'is_staff', 'role', 'phone', 'city', 'state',
            'target_category', 'owner', 'date_joined', 'is_active',
        ]

    def get_role(self, obj):
        return _serialize_user_bundle(obj)['role']

    def get_phone(self, obj):
        return _serialize_user_bundle(obj)['phone']

    def get_city(self, obj):
        return _serialize_user_bundle(obj)['city']

    def get_state(self, obj):
        return _serialize_user_bundle(obj)['state']

    def get_target_category(self, obj):
        return _serialize_user_bundle(obj)['target_category']

    def get_owner(self, obj):
        return _serialize_user_bundle(obj)['owner']


class InstitutionOwnerSerializer(serializers.ModelSerializer):
    email = serializers.EmailField(source='user.email')
    first_name = serializers.CharField(source='user.first_name', required=False, allow_blank=True)
    is_active = serializers.BooleanField(source='user.is_active', required=False)
    username = serializers.CharField(source='user.username', read_only=True)
    full_name = serializers.SerializerMethodField()

    class Meta:
        model = InstitutionOwner
        fields = [
            'id', 'user', 'username', 'email', 'first_name', 'full_name',
            'organization_name', 'phone', 'designation', 'status', 'is_active',
            'is_verified', 'created_at',
        ]
        read_only_fields = ['user']

    def get_full_name(self, obj):
        return f"{obj.user.first_name} {obj.user.last_name}".strip() or obj.user.username

    def update(self, instance, validated_data):
        user_data = validated_data.pop('user', {})
        for attr, val in validated_data.items():
            setattr(instance, attr, val)
        if 'status' in validated_data:
            if validated_data['status'] in ('suspended', 'rejected'):
                instance.is_verified = False
                if 'is_active' not in user_data:
                    user_data['is_active'] = False
            elif validated_data['status'] == 'approved':
                if 'is_active' not in user_data:
                    user_data['is_active'] = True
        instance.save()
        if user_data and instance.user:
            u = instance.user
            for uf in ('first_name', 'email', 'is_active'):
                if uf in user_data and user_data[uf] is not None:
                    setattr(u, uf, user_data[uf])
            if 'email' in user_data and user_data['email']:
                u.username = str(user_data['email']).strip().lower()
            u.save()
        return instance


class InstitutionRegistrationSerializer(serializers.ModelSerializer):
    owner_name = serializers.CharField(source='owner.organization_name', read_only=True)
    owner_full_name = serializers.CharField(source='owner.user.first_name', read_only=True)
    owner_email = serializers.EmailField(source='owner.user.email', read_only=True)
    owner_phone = serializers.CharField(source='owner.phone', read_only=True)
    owner_designation = serializers.CharField(source='owner.designation', read_only=True)
    owner_status = serializers.CharField(source='owner.status', read_only=True)

    class Meta:
        model = InstitutionRegistration
        fields = '__all__'
        read_only_fields = ['owner', 'reviewed_by']


class SupportTicketSerializer(serializers.ModelSerializer):
    username = serializers.CharField(source='user.username', read_only=True)

    class Meta:
        model = SupportTicket
        fields = '__all__'
        read_only_fields = ['user', 'role']


class BroadcastMessageSerializer(serializers.ModelSerializer):
    class Meta:
        model = BroadcastMessage
        fields = '__all__'
        read_only_fields = ['created_by']


class UserNotificationSerializer(serializers.ModelSerializer):
    class Meta:
        model = UserNotification
        fields = '__all__'
        read_only_fields = ['user']


class AuditLogSerializer(serializers.ModelSerializer):
    actor_name = serializers.CharField(source='actor.username', read_only=True, default='system')

    class Meta:
        model = AuditLog
        fields = '__all__'


class StaffRoleSerializer(serializers.ModelSerializer):
    member_count = serializers.SerializerMethodField()

    class Meta:
        model = StaffRole
        fields = '__all__'

    def get_member_count(self, obj):
        return obj.members.filter(is_active=True).count()


class TeamMemberSerializer(serializers.ModelSerializer):
    owner_name = serializers.CharField(source='owner.organization_name', read_only=True, default='')
    staff_role_name = serializers.CharField(source='staff_role.name', read_only=True, default='')
    username = serializers.CharField(source='user.username', read_only=True, default='')

    class Meta:
        model = TeamMember
        fields = '__all__'
        read_only_fields = ['owner', 'user']


class PermissionRequestSerializer(serializers.ModelSerializer):
    member_name = serializers.CharField(source='team_member.name', read_only=True)
    member_email = serializers.CharField(source='team_member.email', read_only=True)
    scope = serializers.CharField(source='team_member.scope', read_only=True)

    class Meta:
        model = PermissionRequest
        fields = '__all__'
        read_only_fields = ['team_member', 'reviewed_by', 'status']


class OwnerChangeRequestSerializer(serializers.ModelSerializer):
    owner_name = serializers.CharField(source='owner.organization_name', read_only=True)
    owner_email = serializers.EmailField(source='owner.user.email', read_only=True)

    class Meta:
        model = OwnerChangeRequest
        fields = '__all__'
        read_only_fields = ['owner', 'reviewed_by']
