from django.conf import settings
from django.db import migrations, models
import django.db.models.deletion


class Migration(migrations.Migration):

    dependencies = [
        migrations.swappable_dependency(settings.AUTH_USER_MODEL),
        ('colleges', '0019_viewtrackingsetting_institutiondailyview'),
        ('accounts', '0011_fieldapprovalrecord_claim_and_notif_fields'),
    ]

    operations = [
        migrations.CreateModel(
            name='NotificationSetting',
            fields=[
                ('id', models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name='ID')),
                ('master_enabled', models.BooleanField(default=True)),
                ('in_app_enabled', models.BooleanField(default=True)),
                ('email_enabled', models.BooleanField(default=True)),
                ('event_preferences', models.JSONField(blank=True, default=dict)),
                ('email_digest', models.CharField(choices=[('instant', 'Instant'), ('daily', 'Daily Digest'), ('weekly', 'Weekly Digest')], default='instant', max_length=16)),
                ('quiet_hours_enabled', models.BooleanField(default=False)),
                ('quiet_start', models.CharField(default='22:00', max_length=5)),
                ('quiet_end', models.CharField(default='07:00', max_length=5)),
                ('updated_at', models.DateTimeField(auto_now=True)),
                ('user', models.OneToOneField(on_delete=django.db.models.deletion.CASCADE, related_name='notification_settings', to=settings.AUTH_USER_MODEL)),
            ],
            options={'db_table': 'accounts_notification_settings'},
        ),
        migrations.CreateModel(
            name='OwnerChangeApprovalRequest',
            fields=[
                ('id', models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name='ID')),
                ('institution_kind', models.CharField(choices=[('college', 'College'), ('boarding_school', 'Boarding School')], default='college', max_length=24)),
                ('institution_name', models.CharField(blank=True, default='', max_length=255)),
                ('old_values', models.JSONField(blank=True, default=dict)),
                ('new_values', models.JSONField(blank=True, default=dict)),
                ('changed_fields', models.JSONField(blank=True, default=list)),
                ('status', models.CharField(choices=[('PENDING_OTP', 'Pending OTP Verification'), ('PENDING_APPROVAL', 'Waiting for Approval'), ('APPROVED', 'Approved'), ('REJECTED', 'Rejected'), ('EXPIRED', 'Expired')], db_index=True, default='PENDING_OTP', max_length=24)),
                ('otp_code_hash', models.CharField(blank=True, default='', max_length=128)),
                ('otp_expires_at', models.DateTimeField(blank=True, null=True)),
                ('otp_attempts', models.PositiveSmallIntegerField(default=0)),
                ('otp_max_attempts', models.PositiveSmallIntegerField(default=5)),
                ('otp_sent_to', models.CharField(blank=True, default='', max_length=255)),
                ('otp_verified_at', models.DateTimeField(blank=True, null=True)),
                ('reviewed_at', models.DateTimeField(blank=True, null=True)),
                ('rejection_reason', models.TextField(blank=True, default='')),
                ('created_at', models.DateTimeField(auto_now_add=True, db_index=True)),
                ('updated_at', models.DateTimeField(auto_now=True)),
                ('boarding_school', models.ForeignKey(blank=True, null=True, on_delete=django.db.models.deletion.CASCADE, related_name='otp_change_requests', to='colleges.boardingschool')),
                ('college', models.ForeignKey(blank=True, null=True, on_delete=django.db.models.deletion.CASCADE, related_name='otp_change_requests', to='colleges.college')),
                ('owner', models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name='otp_change_requests', to='accounts.institutionowner')),
                ('reviewed_by', models.ForeignKey(blank=True, null=True, on_delete=django.db.models.deletion.SET_NULL, related_name='reviewed_otp_changes', to=settings.AUTH_USER_MODEL)),
                ('submitted_by', models.ForeignKey(blank=True, null=True, on_delete=django.db.models.deletion.SET_NULL, related_name='submitted_otp_changes', to=settings.AUTH_USER_MODEL)),
            ],
            options={
                'db_table': 'accounts_owner_change_approval_request',
                'ordering': ['-created_at', '-id'],
            },
        ),
    ]
