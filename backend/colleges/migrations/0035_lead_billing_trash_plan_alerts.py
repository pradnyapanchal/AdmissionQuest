from django.conf import settings
from django.db import migrations, models
import django.db.models.deletion


class Migration(migrations.Migration):

    dependencies = [
        ('accounts', '0014_owner_verify_and_broadcast_15'),
        ('colleges', '0034_add_batch6_985_institutions'),
        migrations.swappable_dependency(settings.AUTH_USER_MODEL),
    ]

    operations = [
        migrations.AddField(
            model_name='counsellinglead',
            name='admission_proof',
            field=models.CharField(blank=True, default='', max_length=500),
        ),
        migrations.AddField(
            model_name='counsellinglead',
            name='billing_type',
            field=models.CharField(db_index=True, default='subscription', max_length=24),
        ),
        migrations.AddField(
            model_name='counsellinglead',
            name='commission_amount_inr',
            field=models.IntegerField(default=0),
        ),
        migrations.AddField(
            model_name='counsellinglead',
            name='commission_rate',
            field=models.DecimalField(decimal_places=2, default=0, max_digits=5),
        ),
        migrations.AddField(
            model_name='counsellinglead',
            name='commission_reversal_reason',
            field=models.TextField(blank=True, default=''),
        ),
        migrations.AddField(
            model_name='counsellinglead',
            name='commission_status',
            field=models.CharField(db_index=True, default='none', max_length=24),
        ),
        migrations.AddField(
            model_name='counsellinglead',
            name='deleted_at',
            field=models.DateTimeField(blank=True, db_index=True, null=True),
        ),
        migrations.AddField(
            model_name='counsellinglead',
            name='deleted_by',
            field=models.ForeignKey(blank=True, null=True, on_delete=django.db.models.deletion.SET_NULL, related_name='deleted_leads', to=settings.AUTH_USER_MODEL),
        ),
        migrations.AddField(
            model_name='counsellinglead',
            name='is_profile_counselling',
            field=models.BooleanField(db_index=True, default=False),
        ),
        migrations.AddField(
            model_name='counsellinglead',
            name='lead_price_inr',
            field=models.IntegerField(default=0),
        ),
        migrations.AddField(
            model_name='counsellinglead',
            name='referral_reward',
            field=models.CharField(blank=True, default='', max_length=120),
        ),
        migrations.AddField(
            model_name='counsellinglead',
            name='referrer_name',
            field=models.CharField(blank=True, default='', max_length=120),
        ),
        migrations.AddField(
            model_name='subscriptionplan',
            name='export_allowed',
            field=models.BooleanField(default=True),
        ),
        migrations.AddField(
            model_name='subscriptionplan',
            name='max_staff_accounts',
            field=models.IntegerField(default=3),
        ),
        migrations.AddField(
            model_name='subscriptionplan',
            name='trial_days',
            field=models.IntegerField(default=0),
        ),
        migrations.AddField(
            model_name='institutionsubscription',
            name='custom_max_leads',
            field=models.IntegerField(blank=True, null=True),
        ),
        migrations.AddField(
            model_name='institutionsubscription',
            name='is_trial',
            field=models.BooleanField(default=False),
        ),
        migrations.CreateModel(
            name='PlanAlertLog',
            fields=[
                ('id', models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name='ID')),
                ('alert_key', models.CharField(db_index=True, max_length=64)),
                ('sent_at', models.DateTimeField(auto_now_add=True)),
                ('owner', models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name='plan_alerts', to='accounts.institutionowner')),
                ('subscription', models.ForeignKey(blank=True, null=True, on_delete=django.db.models.deletion.CASCADE, related_name='plan_alerts', to='colleges.institutionsubscription')),
            ],
            options={
                'db_table': 'plan_alert_logs',
                'constraints': [
                    models.UniqueConstraint(fields=('owner', 'subscription', 'alert_key'), name='uniq_owner_sub_alert_key'),
                ],
            },
        ),
    ]
