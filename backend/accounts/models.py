from django.conf import settings
from django.db import models


class UserProfile(models.Model):
    ROLE_CHOICES = [
        ('student', 'Student / Parent'),
        ('owner', 'Institution Owner'),
        ('admin', 'Super Admin'),
    ]
    user = models.OneToOneField(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='profile')
    role = models.CharField(max_length=24, choices=ROLE_CHOICES, default='student', db_index=True)
    phone = models.CharField(max_length=32, blank=True, default='')
    city = models.CharField(max_length=120, blank=True, default='')
    state = models.CharField(max_length=120, blank=True, default='')
    target_category = models.CharField(max_length=64, blank=True, default='engineering')
    is_verified = models.BooleanField(default=False)
    require_captcha_login = models.BooleanField(default=True)
    require_email_otp_login = models.BooleanField(default=False)
    login_alert_email = models.BooleanField(default=False)
    idle_minutes = models.IntegerField(default=30)
    appearance_prefs = models.JSONField(default=dict, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'accounts_user_profile'

    def __str__(self):
        return f"{self.user.username} ({self.role})"


class InstitutionOwner(models.Model):
    STATUS_CHOICES = [
        ('pending', 'Pending Approval'),
        ('approved', 'Approved'),
        ('rejected', 'Rejected'),
        ('suspended', 'Suspended'),
    ]
    user = models.OneToOneField(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='owner_account')
    organization_name = models.CharField(max_length=255)
    phone = models.CharField(max_length=32, blank=True, default='')
    designation = models.CharField(max_length=120, blank=True, default='Director / Admissions Head')
    status = models.CharField(max_length=24, choices=STATUS_CHOICES, default='pending', db_index=True)
    is_verified = models.BooleanField(default=False)
    rejection_reason = models.TextField(blank=True, default='')
    verified_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'accounts_institution_owner'

    def __str__(self):
        return f"{self.organization_name} ({self.user.email})"


class InstitutionRegistration(models.Model):
    KIND_CHOICES = [
        ('college', 'College (Engineering / Management)'),
        ('boarding_school', 'Boarding School'),
    ]
    STATUS_CHOICES = [
        ('pending', 'Pending'),
        ('approved', 'Approved'),
        ('rejected', 'Rejected'),
        ('info_requested', 'Additional Information Requested'),
    ]
    owner = models.ForeignKey(InstitutionOwner, on_delete=models.CASCADE, related_name='registrations')
    kind = models.CharField(max_length=32, choices=KIND_CHOICES, default='college')
    section = models.CharField(max_length=64, default='engineering')  # engineering | management | boarding_school
    college = models.ForeignKey('colleges.College', on_delete=models.SET_NULL, null=True, blank=True, related_name='owner_claims')
    boarding_school = models.ForeignKey('colleges.BoardingSchool', on_delete=models.SET_NULL, null=True, blank=True, related_name='owner_claims')
    institution_name = models.CharField(max_length=255)
    city = models.CharField(max_length=120, blank=True, default='')
    district = models.CharField(max_length=120, blank=True, default='')
    state = models.CharField(max_length=120, blank=True, default='')
    locality = models.CharField(max_length=255, blank=True, default='')
    address = models.TextField(blank=True, default='')
    pincode = models.CharField(max_length=20, blank=True, default='')
    website = models.CharField(max_length=500, blank=True, default='')
    contact_email = models.CharField(max_length=255, blank=True, default='')
    contact_phone = models.CharField(max_length=32, blank=True, default='')
    designation = models.CharField(max_length=120, blank=True, default='')
    proof_documents = models.JSONField(default=list, blank=True)
    is_claim = models.BooleanField(default=False, db_index=True)
    notes = models.TextField(blank=True, default='')
    status = models.CharField(max_length=24, choices=STATUS_CHOICES, default='pending', db_index=True)
    rejection_reason = models.TextField(blank=True, default='')
    reviewed_by = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, blank=True, related_name='reviewed_registrations')
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'accounts_institution_registration'
        ordering = ['-created_at']
        indexes = [
            models.Index(fields=['status', 'created_at']),
            models.Index(fields=['owner', 'status']),
        ]


class SupportTicket(models.Model):
    STATUS_CHOICES = [
        ('open', 'Open'),
        ('in_progress', 'In Progress'),
        ('resolved', 'Resolved'),
    ]
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='support_tickets')
    role = models.CharField(max_length=24, default='student')
    subject = models.CharField(max_length=255)
    category = models.CharField(max_length=80, default='general')
    message = models.TextField()
    status = models.CharField(max_length=24, choices=STATUS_CHOICES, default='open', db_index=True)
    admin_reply = models.TextField(blank=True, default='')
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'accounts_support_ticket'
        ordering = ['-created_at']


class BroadcastMessage(models.Model):
    AUDIENCE_CHOICES = [
        ('all', 'All Users'),
        ('students', 'Students & Parents'),
        ('owners', 'Institution Owners'),
    ]
    title = models.CharField(max_length=255)
    message = models.TextField()
    audience = models.CharField(max_length=24, choices=AUDIENCE_CHOICES, default='all')
    created_by = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'accounts_broadcast'
        ordering = ['-created_at']


class UserNotification(models.Model):
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='notifications')
    title = models.CharField(max_length=255)
    body = models.TextField(blank=True, default='')
    link = models.CharField(max_length=500, blank=True, default='')
    dedup_key = models.CharField(max_length=180, blank=True, default='', db_index=True)
    meta = models.JSONField(default=dict, blank=True)
    is_read = models.BooleanField(default=False, db_index=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'accounts_notification'
        ordering = ['-created_at']
        indexes = [
            models.Index(fields=['user', 'is_read', 'created_at']),
            models.Index(fields=['user', 'dedup_key']),
        ]


class AuditLog(models.Model):
    actor = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, blank=True)
    action = models.CharField(max_length=120, db_index=True)
    target_type = models.CharField(max_length=80, blank=True, default='')
    target_id = models.CharField(max_length=64, blank=True, default='')
    details = models.JSONField(default=dict, blank=True)
    created_at = models.DateTimeField(auto_now_add=True, db_index=True)

    class Meta:
        db_table = 'accounts_audit_log'
        ordering = ['-created_at']


class EmailOTP(models.Model):
    email = models.EmailField(db_index=True)
    code = models.CharField(max_length=12)
    purpose = models.CharField(max_length=32, default='register')  # register | reset
    is_used = models.BooleanField(default=False)
    expires_at = models.DateTimeField()
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'accounts_email_otp'
        ordering = ['-created_at']


class ImageCaptchaChallenge(models.Model):
    token = models.CharField(max_length=64, unique=True)
    code = models.CharField(max_length=12)
    is_used = models.BooleanField(default=False)
    expires_at = models.DateTimeField()
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'accounts_image_captcha'


class StaffRole(models.Model):
    STAFF_TYPE_CHOICES = [
        ('counsellor', 'Counsellor (B2C)'),
        ('bdm', 'BDM (B2B)'),
        ('custom', 'Custom Role'),
    ]
    name = models.CharField(max_length=120, unique=True)
    staff_type = models.CharField(max_length=24, choices=STAFF_TYPE_CHOICES, default='custom')
    allowed_sections = models.JSONField(default=list, blank=True)  # e.g. ['enquiries', 'bdm-leads']
    description = models.TextField(blank=True, default='')
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'accounts_staff_role'
        ordering = ['name']

    def __str__(self):
        return f"{self.name} ({self.staff_type})"


class TeamMember(models.Model):
    SCOPE_CHOICES = [
        ('owner', 'Institution Owner Team'),
        ('admin', 'Super Admin Staff Team'),
    ]
    STAFF_TYPE_CHOICES = [
        ('counsellor', 'Counsellor'),
        ('bdm', 'BDM'),
        ('custom', 'Custom'),
    ]
    scope = models.CharField(max_length=16, choices=SCOPE_CHOICES, default='owner', db_index=True)
    owner = models.ForeignKey(InstitutionOwner, on_delete=models.CASCADE, null=True, blank=True, related_name='team_members')
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, blank=True, related_name='team_memberships')
    name = models.CharField(max_length=150)
    email = models.EmailField(db_index=True)
    mobile = models.CharField(max_length=40, blank=True, default='')
    staff_type = models.CharField(max_length=24, choices=STAFF_TYPE_CHOICES, default='custom')
    staff_role = models.ForeignKey(StaffRole, on_delete=models.SET_NULL, null=True, blank=True, related_name='members')
    role_title = models.CharField(max_length=120, default='Coordinator')
    permissions = models.JSONField(default=list, blank=True)  # e.g. ['enquiries', 'bdm-leads'] or ['view_leads']
    is_approved = models.BooleanField(default=True, db_index=True)
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'accounts_team_member'
        ordering = ['-created_at']


class PermissionRequest(models.Model):
    STATUS_CHOICES = [
        ('pending', 'Pending'),
        ('approved', 'Approved'),
        ('rejected', 'Rejected'),
    ]
    team_member = models.ForeignKey(TeamMember, on_delete=models.CASCADE, related_name='permission_requests')
    requested_permission = models.CharField(max_length=80)
    reason = models.TextField(blank=True, default='')
    status = models.CharField(max_length=24, choices=STATUS_CHOICES, default='pending', db_index=True)
    review_note = models.TextField(blank=True, default='')
    reviewed_by = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'accounts_permission_request'
        ordering = ['-created_at']


class OwnerChangeRequest(models.Model):
    STATUS_CHOICES = [
        ('pending', 'Pending'),
        ('approved', 'Approved'),
        ('rejected', 'Rejected'),
    ]
    owner = models.ForeignKey(InstitutionOwner, on_delete=models.CASCADE, related_name='change_requests')
    target_type = models.CharField(max_length=48, default='profile')  # profile | college | boarding_school | media | results | announcement
    target_id = models.CharField(max_length=64, blank=True, default='')
    action = models.CharField(max_length=24, default='update')  # create | update | delete
    title = models.CharField(max_length=255)
    payload = models.JSONField(default=dict, blank=True)
    status = models.CharField(max_length=24, choices=STATUS_CHOICES, default='pending', db_index=True)
    rejection_reason = models.TextField(blank=True, default='')
    reviewed_by = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'accounts_owner_change_request'
        ordering = ['-created_at']


class UserSession(models.Model):
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='sessions')
    session_key = models.CharField(max_length=64, unique=True)
    user_agent = models.TextField(blank=True, default='')
    ip_address = models.CharField(max_length=64, blank=True, default='')
    is_active = models.BooleanField(default=True, db_index=True)
    created_at = models.DateTimeField(auto_now_add=True)
    last_active = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'accounts_user_session'
        ordering = ['-last_active']


class EmailTemplate(models.Model):
    STATUS_CHOICES = [
        ('active', 'Active'),
        ('draft', 'Draft'),
        ('archived', 'Archived'),
    ]
    key = models.SlugField(max_length=80, unique=True)
    name = models.CharField(max_length=120)
    category = models.CharField(max_length=48, default='Custom')
    send_to = models.CharField(max_length=48, default='Anyone')
    status = models.CharField(max_length=16, choices=STATUS_CHOICES, default='active', db_index=True)
    subject = models.CharField(max_length=255)
    body_html = models.TextField(blank=True, default='')
    body_text = models.TextField(blank=True, default='')
    width = models.CharField(max_length=16, default='600px')
    version = models.PositiveIntegerField(default=1)
    versions = models.JSONField(default=list, blank=True)
    locked = models.BooleanField(default=False)
    allowed_roles = models.JSONField(default=list, blank=True)
    updated_by = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'accounts_email_template'
        ordering = ['id']


class EmailSendLog(models.Model):
    template_key = models.CharField(max_length=80, blank=True, default='', db_index=True)
    template_name = models.CharField(max_length=120, blank=True, default='')
    to_email = models.CharField(max_length=255, db_index=True)
    subject = models.CharField(max_length=255)
    status = models.CharField(max_length=24, default='sent', db_index=True)
    provider_mode = models.CharField(max_length=32, default='brevo')
    error = models.TextField(blank=True, default='')
    is_test = models.BooleanField(default=False)
    context_preview = models.JSONField(default=dict, blank=True)
    sent_by = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'accounts_email_send_log'
        ordering = ['-created_at']


class CategoryContact(models.Model):
    CATEGORY_CHOICES = [
        ('boarding', 'Boarding Schools'),
        ('engineering', 'Engineering Colleges'),
        ('management', 'Management Colleges'),
    ]
    category = models.CharField(max_length=40, choices=CATEGORY_CHOICES, db_index=True)
    state = models.CharField(max_length=120, blank=True, default='', db_index=True)
    city = models.CharField(max_length=120, blank=True, default='', db_index=True)
    label = models.CharField(max_length=80, default='Admissions Helpline')
    phone = models.CharField(max_length=40, blank=True, default='')
    is_active = models.BooleanField(default=True, db_index=True)
    is_visible = models.BooleanField(default=True, db_index=True)
    show_phone = models.BooleanField(default=True)
    show_on_listing = models.BooleanField(default=True)
    show_on_mobile_sticky = models.BooleanField(default=True)
    show_on_detail = models.BooleanField(default=True)
    visible_from = models.DateTimeField(null=True, blank=True)
    visible_until = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'category_contacts'
        ordering = ['category', '-is_active', '-created_at']


class LoginAttempt(models.Model):
    email = models.CharField(max_length=200, blank=True, default='', db_index=True)
    ip_address = models.CharField(max_length=64, blank=True, default='', db_index=True)
    succeeded = models.BooleanField(default=False, db_index=True)
    reason = models.CharField(max_length=120, blank=True, default='')
    created_at = models.DateTimeField(auto_now_add=True, db_index=True)

    class Meta:
        db_table = 'accounts_login_attempt'
        ordering = ['-created_at']


class StudentChildProfile(models.Model):
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='child_profiles')
    name = models.CharField(max_length=160)
    dob = models.DateField(null=True, blank=True)
    age = models.IntegerField(null=True, blank=True)
    gender = models.CharField(max_length=24, blank=True, default='')
    current_class = models.CharField(max_length=64, blank=True, default='Class 12')
    stream = models.CharField(max_length=64, blank=True, default='engineering')
    target_board_or_exam = models.CharField(max_length=120, blank=True, default='')
    percentage_or_score = models.FloatField(null=True, blank=True)
    is_active = models.BooleanField(default=False, db_index=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'accounts_student_child_profile'
        ordering = ['-is_active', '-created_at']


class AdmissionOffer(models.Model):
    STATUS_CHOICES = [
        ('pending', 'Pending Decision'),
        ('accepted', 'Accepted'),
        ('declined', 'Declined'),
        ('expired', 'Expired'),
    ]
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='admission_offers')
    application_id = models.IntegerField(null=True, blank=True)
    college_id = models.IntegerField(null=True, blank=True)
    boarding_school_id = models.IntegerField(null=True, blank=True)
    institution_name = models.CharField(max_length=255, default='')
    program_or_grade = models.CharField(max_length=160, blank=True, default='')
    scholarship_note = models.CharField(max_length=255, blank=True, default='')
    fee_summary = models.CharField(max_length=255, blank=True, default='')
    status = models.CharField(max_length=24, choices=STATUS_CHOICES, default='pending', db_index=True)
    decision_note = models.TextField(blank=True, default='')
    decided_at = models.DateTimeField(null=True, blank=True)
    expires_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'accounts_admission_offer'
        ordering = ['-created_at']


class ChangeSnapshot(models.Model):
    entity_type = models.CharField(max_length=64, db_index=True)
    entity_id = models.CharField(max_length=128, db_index=True)
    entity_label = models.CharField(max_length=255, blank=True, default='')
    action = models.CharField(max_length=32, default='update', db_index=True)
    before_data = models.JSONField(default=dict, blank=True, null=True)
    after_data = models.JSONField(default=dict, blank=True, null=True)
    actor_email = models.CharField(max_length=200, blank=True, default='Super Admin')
    reverted = models.BooleanField(default=False, db_index=True)
    reverted_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True, db_index=True)

    class Meta:
        db_table = 'accounts_change_snapshot'
        ordering = ['-created_at']


class FieldApprovalRecord(models.Model):
    """Individual field-level change approval record with permanent revision history."""

    STATUS_CHOICES = [
        ('pending', 'Pending'),
        ('approved', 'Approved'),
        ('rejected', 'Rejected'),
        ('revision_requested', 'Revision Requested'),
    ]
    KIND_CHOICES = [
        ('college', 'College'),
        ('boarding_school', 'Boarding School'),
    ]

    owner = models.ForeignKey(InstitutionOwner, on_delete=models.CASCADE, related_name='field_approvals')
    college = models.ForeignKey('colleges.College', on_delete=models.CASCADE, null=True, blank=True, related_name='field_approvals')
    boarding_school = models.ForeignKey('colleges.BoardingSchool', on_delete=models.CASCADE, null=True, blank=True, related_name='field_approvals')
    change_request = models.ForeignKey(OwnerChangeRequest, on_delete=models.SET_NULL, null=True, blank=True, related_name='field_records')
    institution_kind = models.CharField(max_length=32, choices=KIND_CHOICES, default='boarding_school', db_index=True)
    institution_name = models.CharField(max_length=255, blank=True, default='')
    city = models.CharField(max_length=120, blank=True, default='')
    batch_id = models.CharField(max_length=64, blank=True, default='', db_index=True)
    field_name = models.CharField(max_length=120, db_index=True)
    field_label = models.CharField(max_length=160)
    previous_value = models.JSONField(null=True, blank=True)
    submitted_value = models.JSONField(null=True, blank=True)
    revision_number = models.PositiveIntegerField(default=1)
    status = models.CharField(max_length=24, choices=STATUS_CHOICES, default='pending', db_index=True)
    admin_remarks = models.TextField(blank=True, default='')
    reviewed_by = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, blank=True, related_name='reviewed_field_approvals')
    submitted_at = models.DateTimeField(auto_now_add=True, db_index=True)
    reviewed_at = models.DateTimeField(null=True, blank=True, db_index=True)

    class Meta:
        db_table = 'accounts_field_approval'
        ordering = ['-submitted_at', '-id']
        indexes = [
            models.Index(fields=['status', 'submitted_at']),
            models.Index(fields=['owner', 'status']),
            models.Index(fields=['college', 'status']),
            models.Index(fields=['boarding_school', 'status']),
            models.Index(fields=['batch_id', 'status']),
        ]


class OwnerChangeApprovalRequest(models.Model):
    """OTP-verified owner profile/institution change request with strict status workflow."""

    STATUS_CHOICES = [
        ('PENDING_OTP', 'Pending OTP Verification'),
        ('PENDING_APPROVAL', 'Waiting for Approval'),
        ('APPROVED', 'Approved'),
        ('REJECTED', 'Rejected'),
        ('EXPIRED', 'Expired'),
    ]
    KIND_CHOICES = [
        ('college', 'College'),
        ('boarding_school', 'Boarding School'),
    ]

    owner = models.ForeignKey(InstitutionOwner, on_delete=models.CASCADE, related_name='otp_change_requests')
    submitted_by = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, blank=True, related_name='submitted_otp_changes')
    institution_kind = models.CharField(max_length=24, choices=KIND_CHOICES, default='college')
    college = models.ForeignKey('colleges.College', on_delete=models.CASCADE, null=True, blank=True, related_name='otp_change_requests')
    boarding_school = models.ForeignKey('colleges.BoardingSchool', on_delete=models.CASCADE, null=True, blank=True, related_name='otp_change_requests')
    institution_name = models.CharField(max_length=255, blank=True, default='')

    old_values = models.JSONField(default=dict, blank=True)
    new_values = models.JSONField(default=dict, blank=True)
    changed_fields = models.JSONField(default=list, blank=True)

    status = models.CharField(max_length=24, choices=STATUS_CHOICES, default='PENDING_OTP', db_index=True)

    otp_code_hash = models.CharField(max_length=128, blank=True, default='')
    otp_expires_at = models.DateTimeField(null=True, blank=True)
    otp_attempts = models.PositiveSmallIntegerField(default=0)
    otp_max_attempts = models.PositiveSmallIntegerField(default=5)
    otp_sent_to = models.CharField(max_length=255, blank=True, default='')
    otp_verified_at = models.DateTimeField(null=True, blank=True)

    reviewed_by = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, blank=True, related_name='reviewed_otp_changes')
    reviewed_at = models.DateTimeField(null=True, blank=True)
    rejection_reason = models.TextField(blank=True, default='')

    created_at = models.DateTimeField(auto_now_add=True, db_index=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'accounts_owner_change_approval_request'
        ordering = ['-created_at', '-id']


class NotificationSetting(models.Model):
    """Per-Super-Admin notification channel, event, digest, and quiet-hours controls."""

    DIGEST_CHOICES = [
        ('instant', 'Instant'),
        ('daily', 'Daily Digest'),
        ('weekly', 'Weekly Digest'),
    ]

    user = models.OneToOneField(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='notification_settings')
    master_enabled = models.BooleanField(default=True)
    in_app_enabled = models.BooleanField(default=True)
    email_enabled = models.BooleanField(default=True)
    event_preferences = models.JSONField(default=dict, blank=True)
    email_digest = models.CharField(max_length=16, choices=DIGEST_CHOICES, default='instant')
    quiet_hours_enabled = models.BooleanField(default=False)
    quiet_start = models.CharField(max_length=5, default='22:00')
    quiet_end = models.CharField(max_length=5, default='07:00')
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'accounts_notification_settings'


class EmailBroadcastSettings(models.Model):
    """Configurable rate-limit and provider daily-cap settings for bulk email broadcasts."""

    batch_size = models.PositiveIntegerField(default=15)
    batch_delay_minutes = models.PositiveIntegerField(default=5)
    daily_limit = models.PositiveIntegerField(default=300)
    max_retries = models.PositiveIntegerField(default=3)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'accounts_email_broadcast_settings'


class EmailBroadcastCampaign(models.Model):
    """Rate-limited Super Admin email broadcast campaign to institution owners."""

    STATUS_CHOICES = [
        ('draft', 'Draft'),
        ('scheduled', 'Scheduled'),
        ('running', 'Running'),
        ('paused', 'Paused'),
        ('completed', 'Completed'),
        ('cancelled', 'Cancelled'),
        ('failed', 'Failed'),
    ]

    title = models.CharField(max_length=180)
    subject = models.CharField(max_length=255)
    body_html = models.TextField()
    body_text = models.TextField(blank=True, default='')
    banner_url = models.URLField(max_length=500, blank=True, default='')
    attachment_url = models.URLField(max_length=500, blank=True, default='')
    template_key = models.CharField(max_length=80, blank=True, default='')
    audience_filters = models.JSONField(default=dict, blank=True)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='draft', db_index=True)
    scheduled_at = models.DateTimeField(null=True, blank=True, db_index=True)
    batch_size = models.PositiveIntegerField(default=15)
    batch_delay_minutes = models.PositiveIntegerField(default=5)
    total_recipients = models.PositiveIntegerField(default=0)
    sent_count = models.PositiveIntegerField(default=0)
    failed_count = models.PositiveIntegerField(default=0)
    skipped_count = models.PositiveIntegerField(default=0)
    open_count = models.PositiveIntegerField(default=0)
    click_count = models.PositiveIntegerField(default=0)
    bounce_count = models.PositiveIntegerField(default=0)
    next_run_at = models.DateTimeField(null=True, blank=True, db_index=True)
    started_at = models.DateTimeField(null=True, blank=True)
    completed_at = models.DateTimeField(null=True, blank=True)
    created_by = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'accounts_email_broadcast_campaign'
        ordering = ['-created_at', '-id']


class EmailBroadcastRecipient(models.Model):
    """Per-recipient delivery, retry, open/click tracking, and error log."""

    STATUS_CHOICES = [
        ('pending', 'Pending'),
        ('sent', 'Sent'),
        ('failed', 'Failed'),
        ('skipped', 'Skipped'),
        ('bounced', 'Bounced'),
        ('unsubscribed', 'Unsubscribed'),
    ]

    campaign = models.ForeignKey(EmailBroadcastCampaign, on_delete=models.CASCADE, related_name='recipients')
    owner_id = models.IntegerField(null=True, blank=True)
    email = models.CharField(max_length=255, db_index=True)
    owner_name = models.CharField(max_length=160, blank=True, default='')
    school_name = models.CharField(max_length=255, blank=True, default='')
    city = models.CharField(max_length=120, blank=True, default='')
    category = models.CharField(max_length=80, blank=True, default='')
    plan_name = models.CharField(max_length=80, blank=True, default='')
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='pending', db_index=True)
    attempts = models.PositiveIntegerField(default=0)
    last_error = models.TextField(blank=True, default='')
    tracking_token = models.CharField(max_length=64, unique=True, db_index=True)
    opened_at = models.DateTimeField(null=True, blank=True)
    clicked_at = models.DateTimeField(null=True, blank=True)
    sent_at = models.DateTimeField(null=True, blank=True)
    next_retry_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'accounts_email_broadcast_recipient'
        unique_together = [('campaign', 'email')]
        ordering = ['id']


class EmailUnsubscribe(models.Model):
    """Global opt-out list respected on all broadcast sends."""

    email = models.CharField(max_length=255, unique=True, db_index=True)
    reason = models.CharField(max_length=255, blank=True, default='user_unsubscribe')
    source_campaign_id = models.IntegerField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'accounts_email_unsubscribe'
        ordering = ['-created_at']




