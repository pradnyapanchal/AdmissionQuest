from django.conf import settings
from django.db import migrations, models
import django.db.models.deletion


class Migration(migrations.Migration):

    dependencies = [
        ('colleges', '0017_paymentgatewayconfig'),
        migrations.swappable_dependency(settings.AUTH_USER_MODEL),
        ('accounts', '0010_changesnapshot'),
    ]

    operations = [
        migrations.AddField(
            model_name='institutionregistration',
            name='address',
            field=models.TextField(blank=True, default=''),
        ),
        migrations.AddField(
            model_name='institutionregistration',
            name='designation',
            field=models.CharField(blank=True, default='', max_length=120),
        ),
        migrations.AddField(
            model_name='institutionregistration',
            name='district',
            field=models.CharField(blank=True, default='', max_length=120),
        ),
        migrations.AddField(
            model_name='institutionregistration',
            name='is_claim',
            field=models.BooleanField(db_index=True, default=False),
        ),
        migrations.AddField(
            model_name='institutionregistration',
            name='locality',
            field=models.CharField(blank=True, default='', max_length=255),
        ),
        migrations.AddField(
            model_name='institutionregistration',
            name='pincode',
            field=models.CharField(blank=True, default='', max_length=20),
        ),
        migrations.AddField(
            model_name='institutionregistration',
            name='proof_documents',
            field=models.JSONField(blank=True, default=list),
        ),
        migrations.AlterField(
            model_name='institutionregistration',
            name='status',
            field=models.CharField(
                choices=[
                    ('pending', 'Pending'),
                    ('approved', 'Approved'),
                    ('rejected', 'Rejected'),
                    ('info_requested', 'Additional Information Requested'),
                ],
                db_index=True,
                default='pending',
                max_length=24,
            ),
        ),
        migrations.AddIndex(
            model_name='institutionregistration',
            index=models.Index(fields=['status', 'created_at'], name='accounts_in_status_480964_idx'),
        ),
        migrations.AddIndex(
            model_name='institutionregistration',
            index=models.Index(fields=['owner', 'status'], name='accounts_in_owner_i_1d8033_idx'),
        ),
        migrations.AddField(
            model_name='usernotification',
            name='dedup_key',
            field=models.CharField(blank=True, db_index=True, default='', max_length=180),
        ),
        migrations.AddField(
            model_name='usernotification',
            name='meta',
            field=models.JSONField(blank=True, default=dict),
        ),
        migrations.AddIndex(
            model_name='usernotification',
            index=models.Index(fields=['user', 'is_read', 'created_at'], name='accounts_no_user_id_46218a_idx'),
        ),
        migrations.AddIndex(
            model_name='usernotification',
            index=models.Index(fields=['user', 'dedup_key'], name='accounts_no_user_id_98167c_idx'),
        ),
        migrations.CreateModel(
            name='FieldApprovalRecord',
            fields=[
                ('id', models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name='ID')),
                ('institution_kind', models.CharField(choices=[('college', 'College'), ('boarding_school', 'Boarding School')], db_index=True, default='boarding_school', max_length=32)),
                ('institution_name', models.CharField(blank=True, default='', max_length=255)),
                ('city', models.CharField(blank=True, default='', max_length=120)),
                ('batch_id', models.CharField(blank=True, db_index=True, default='', max_length=64)),
                ('field_name', models.CharField(db_index=True, max_length=120)),
                ('field_label', models.CharField(max_length=160)),
                ('previous_value', models.JSONField(blank=True, null=True)),
                ('submitted_value', models.JSONField(blank=True, null=True)),
                ('revision_number', models.PositiveIntegerField(default=1)),
                ('status', models.CharField(choices=[('pending', 'Pending'), ('approved', 'Approved'), ('rejected', 'Rejected'), ('revision_requested', 'Revision Requested')], db_index=True, default='pending', max_length=24)),
                ('admin_remarks', models.TextField(blank=True, default='')),
                ('submitted_at', models.DateTimeField(auto_now_add=True, db_index=True)),
                ('reviewed_at', models.DateTimeField(blank=True, db_index=True, null=True)),
                ('boarding_school', models.ForeignKey(blank=True, null=True, on_delete=django.db.models.deletion.CASCADE, related_name='field_approvals', to='colleges.boardingschool')),
                ('change_request', models.ForeignKey(blank=True, null=True, on_delete=django.db.models.deletion.SET_NULL, related_name='field_records', to='accounts.ownerchangerequest')),
                ('college', models.ForeignKey(blank=True, null=True, on_delete=django.db.models.deletion.CASCADE, related_name='field_approvals', to='colleges.college')),
                ('owner', models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name='field_approvals', to='accounts.institutionowner')),
                ('reviewed_by', models.ForeignKey(blank=True, null=True, on_delete=django.db.models.deletion.SET_NULL, related_name='reviewed_field_approvals', to=settings.AUTH_USER_MODEL)),
            ],
            options={
                'db_table': 'accounts_field_approval',
                'ordering': ['-submitted_at', '-id'],
                'indexes': [
                    models.Index(fields=['status', 'submitted_at'], name='accounts_fi_status_21a8c0_idx'),
                    models.Index(fields=['owner', 'status'], name='accounts_fi_owner_i_1d5421_idx'),
                    models.Index(fields=['college', 'status'], name='accounts_fi_college_c2be7e_idx'),
                    models.Index(fields=['boarding_school', 'status'], name='accounts_fi_boardin_795e0b_idx'),
                    models.Index(fields=['batch_id', 'status'], name='accounts_fi_batch_i_8c1c4e_idx'),
                ],
            },
        ),
    ]
