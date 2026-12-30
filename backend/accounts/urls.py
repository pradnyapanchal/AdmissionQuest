from django.urls import path, include
from rest_framework.routers import DefaultRouter
from rest_framework_simplejwt.views import TokenRefreshView
from .views import (
    CustomLoginView,
    MeView,
    DashboardStatsView,
    ExportCollegesCSVView,
    ExportSQLView,
    ImportSQLView,
    UniversalImportView,
    BrokenLinkCheckView,
)
from .email_broadcast_views import (
    BroadcastUnsubscribeView,
    EmailBroadcastAudiencePreviewView,
    EmailBroadcastCampaignViewSet,
    EmailBroadcastSettingsView,
    EmailUnsubscribeManageView,
    TrackBroadcastClickView,
    TrackBroadcastOpenView,
)
from .auth_portal_views import (
    PortalLoginView,
    RegisterView,
    ForgotPasswordView,
    PortalProfileUpdateView,
    UserManagementViewSet,
    InstitutionOwnerViewSet,
    InstitutionRegistrationViewSet,
    SupportTicketViewSet,
    BroadcastMessageViewSet,
    UserNotificationViewSet,
    AuditLogViewSet,
    CommandCenterStatsView,
    SecurityAccountView,
    SessionDetailView,
    ChangePasswordView,
    ChangeEmailView,
    ChangeEmailRequestView,
    ChangeEmailConfirmView,
    SignOutEverywhereView,
    ImpersonateUserView,
)
from .security_team_views import (
    ImageCaptchaView,
    SendOTPView,
    VerifyOTPView,
    StaffRoleViewSet,
    TeamMemberViewSet,
    PermissionRequestViewSet,
    OwnerChangeRequestViewSet,
)
from .email_template_views import EmailTemplateViewSet, EmailSendLogViewSet
from .email_infra_views import (
    EmailChannelsView,
    EmailChannelTestView,
    EmailDbCleanupView,
    EmailDirectSendView,
    EmailDnsHealthView,
    EmailInboxPreviewView,
)
from .category_contact_views import (
    public_category_contact,
    admin_category_contacts,
    admin_category_contact_detail,
    admin_category_contact_visibility,
    admin_settings_contacts,
)
from .change_history_views import ChangeHistoryListView, ChangeSnapshotRevertView
from .field_approvals import (
    FieldApprovalListView,
    FieldApprovalDecideView,
    FieldApprovalResubmitView,
)
from .otp_approvals import (
    OwnerChangeApprovalListCreateView,
    OwnerChangeApprovalVerifyOTPView,
    OwnerChangeApprovalResendOTPView,
    SuperAdminChangeApprovalDecideView,
    SuperAdminNotificationSettingsView,
)

router = DefaultRouter()
router.register(r'users', UserManagementViewSet, basename='admin-user')
router.register(r'owners', InstitutionOwnerViewSet, basename='admin-owner')
router.register(r'registrations', InstitutionRegistrationViewSet, basename='institution-registration')
router.register(r'tickets', SupportTicketViewSet, basename='support-ticket')
router.register(r'broadcasts', BroadcastMessageViewSet, basename='broadcast')
router.register(r'notifications', UserNotificationViewSet, basename='notification')
router.register(r'audit-logs', AuditLogViewSet, basename='audit-log')
router.register(r'staff-roles', StaffRoleViewSet, basename='staff-role')
router.register(r'team-members', TeamMemberViewSet, basename='team-member')
router.register(r'permission-requests', PermissionRequestViewSet, basename='permission-request')
router.register(r'owner-changes', OwnerChangeRequestViewSet, basename='owner-change')
router.register(r'email-templates', EmailTemplateViewSet, basename='email-template')
router.register(r'email-logs', EmailSendLogViewSet, basename='email-log')
router.register(r'email-broadcasts', EmailBroadcastCampaignViewSet, basename='email-broadcast')

urlpatterns = [
    path('captcha/', ImageCaptchaView.as_view(), name='auth_captcha'),
    path('send-otp/', SendOTPView.as_view(), name='auth_send_otp'),
    path('verify-otp/', VerifyOTPView.as_view(), name='auth_verify_otp'),
    path('login/', CustomLoginView.as_view(), name='auth_login'),
    path('portal-login/', PortalLoginView.as_view(), name='portal_login'),
    path('register/', RegisterView.as_view(), name='auth_register'),
    path('forgot-password/', ForgotPasswordView.as_view(), name='auth_forgot_password'),
    path('profile/', PortalProfileUpdateView.as_view(), name='auth_profile_update'),
    path('refresh/', TokenRefreshView.as_view(), name='auth_refresh'),
    path('me/', MeView.as_view(), name='auth_me'),
    path('dashboard-stats/', DashboardStatsView.as_view(), name='dashboard_stats'),
    path('command-center/', CommandCenterStatsView.as_view(), name='command_center'),
    path('security-account/', SecurityAccountView.as_view(), name='security_account'),
    path('sessions/<int:pk>/', SessionDetailView.as_view(), name='session_detail'),
    path('change-password/', ChangePasswordView.as_view(), name='change_password'),
    path('change-email/', ChangeEmailView.as_view(), name='change_email'),
    path('change-email/request/', ChangeEmailRequestView.as_view(), name='change_email_request'),
    path('change-email/confirm/', ChangeEmailConfirmView.as_view(), name='change_email_confirm'),
    path('sign-out-everywhere/', SignOutEverywhereView.as_view(), name='sign_out_everywhere'),
    path('impersonate/', ImpersonateUserView.as_view(), name='auth_impersonate'),
    path('export-csv/', ExportCollegesCSVView.as_view(), name='export_csv'),
    path('export-sql/', ExportSQLView.as_view(), name='export_sql'),
    path('import-sql/', ImportSQLView.as_view(), name='import_sql'),
    path('bulk-import/', UniversalImportView.as_view(), name='bulk_import'),
    path('universal-import/', UniversalImportView.as_view(), name='universal_import'),
    path('check-broken-links/', BrokenLinkCheckView.as_view(), name='check_broken_links'),
    path('contact/', public_category_contact, name='public_category_contact'),
    path('admin/category-contacts/', admin_category_contacts, name='admin_category_contacts'),
    path('admin/category-contacts/<int:pk>/', admin_category_contact_detail, name='admin_category_contact_detail'),
    path('admin/category-contacts/<int:pk>/visibility/', admin_category_contact_visibility, name='admin_category_contact_visibility'),
    path('admin/settings/contacts/', admin_settings_contacts, name='admin_settings_contacts'),
    path('change-history/', ChangeHistoryListView.as_view(), name='change_history_list'),
    path('change-history/<int:pk>/revert/', ChangeSnapshotRevertView.as_view(), name='change_history_revert'),
    path('field-approvals/', FieldApprovalListView.as_view(), name='field_approval_list'),
    path('field-approvals/decide/', FieldApprovalDecideView.as_view(), name='field_approval_decide'),
    path('field-approvals/<int:pk>/resubmit/', FieldApprovalResubmitView.as_view(), name='field_approval_resubmit'),
    path('otp-change-requests/', OwnerChangeApprovalListCreateView.as_view(), name='otp_change_requests'),
    path('otp-change-requests/<int:pk>/verify-otp/', OwnerChangeApprovalVerifyOTPView.as_view(), name='otp_change_verify'),
    path('otp-change-requests/<int:pk>/resend-otp/', OwnerChangeApprovalResendOTPView.as_view(), name='otp_change_resend'),
    path('otp-change-requests/<int:pk>/decide/', SuperAdminChangeApprovalDecideView.as_view(), name='otp_change_decide'),
    path('notification-settings/', SuperAdminNotificationSettingsView.as_view(), name='notification_settings'),
    path('broadcasts/settings/', EmailBroadcastSettingsView.as_view(), name='broadcast_settings'),
    path('broadcasts/audience-preview/', EmailBroadcastAudiencePreviewView.as_view(), name='broadcast_audience_preview'),
    path('broadcasts/unsubscribes/', EmailUnsubscribeManageView.as_view(), name='broadcast_unsubscribes'),
    path('broadcasts/track/open/<str:token>.gif', TrackBroadcastOpenView.as_view(), name='broadcast_track_open'),
    path('broadcasts/track/click/<str:token>/', TrackBroadcastClickView.as_view(), name='broadcast_track_click'),
    path('broadcasts/unsubscribe/<str:token>/', BroadcastUnsubscribeView.as_view(), name='broadcast_unsubscribe'),
    path('email-dns-check/', EmailDnsHealthView.as_view(), name='email_dns_check'),
    path('email-direct-send/', EmailDirectSendView.as_view(), name='email_direct_send'),
    path('email-inbox-preview/', EmailInboxPreviewView.as_view(), name='email_inbox_preview'),
    path('email-db-cleanup/', EmailDbCleanupView.as_view(), name='email_db_cleanup'),
    path('email-channels/', EmailChannelsView.as_view(), name='email_channels'),
    path('email-channels/test/', EmailChannelTestView.as_view(), name='email_channel_test'),
    path('', include(router.urls)),
]
