from django.conf import settings
from django.db import migrations, models
import django.db.models.deletion


class Migration(migrations.Migration):

    dependencies = [
        ('accounts', '0010_changesnapshot'),
        migrations.swappable_dependency(settings.AUTH_USER_MODEL),
        ('colleges', '0017_paymentgatewayconfig'),
    ]

    operations = [
        migrations.AddField(
            model_name='boardingschool',
            name='district',
            field=models.CharField(blank=True, default='', max_length=120),
        ),
        migrations.AddField(
            model_name='college',
            name='district',
            field=models.CharField(blank=True, default='', max_length=120),
        ),
        migrations.AddIndex(
            model_name='counsellinglead',
            index=models.Index(fields=['college', 'created_at'], name='counselling_college_6b180b_idx'),
        ),
        migrations.AddIndex(
            model_name='counsellinglead',
            index=models.Index(fields=['boarding_school', 'created_at'], name='counselling_boardin_22e8ef_idx'),
        ),
        migrations.AddIndex(
            model_name='counsellinglead',
            index=models.Index(fields=['assigned_owner', 'stage'], name='counselling_assigne_58cf8b_idx'),
        ),
        migrations.AddIndex(
            model_name='institutionsubscription',
            index=models.Index(fields=['owner', 'status', 'expires_at'], name='institution_owner_i_1527ab_idx'),
        ),
        migrations.CreateModel(
            name='OwnerLeadAccess',
            fields=[
                ('id', models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name='ID')),
                ('unique_lead_key', models.CharField(db_index=True, max_length=180)),
                ('created_at', models.DateTimeField(auto_now_add=True, db_index=True)),
                ('accessed_by', models.ForeignKey(blank=True, null=True, on_delete=django.db.models.deletion.SET_NULL, to=settings.AUTH_USER_MODEL)),
                ('lead', models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name='owner_accesses', to='colleges.counsellinglead')),
                ('owner', models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name='lead_accesses', to='accounts.institutionowner')),
                ('subscription', models.ForeignKey(blank=True, null=True, on_delete=django.db.models.deletion.CASCADE, related_name='lead_accesses', to='colleges.institutionsubscription')),
            ],
            options={
                'db_table': 'owner_lead_accesses',
                'ordering': ['-created_at'],
                'indexes': [
                    models.Index(fields=['owner', 'subscription'], name='owner_lead__owner_i_4f5e9a_idx'),
                    models.Index(fields=['owner', 'lead'], name='owner_lead__owner_i_6b4f1d_idx'),
                ],
                'constraints': [
                    models.UniqueConstraint(fields=('owner', 'subscription', 'unique_lead_key'), name='uniq_aq_owner_sub_lead_key'),
                ],
            },
        ),
    ]
