from django.db import migrations, models
import django.utils.timezone


class Migration(migrations.Migration):

    dependencies = [
        ('colleges', '0018_ownerleadaccess_and_indexes'),
    ]

    operations = [
        migrations.CreateModel(
            name='ViewTrackingSetting',
            fields=[
                ('key', models.CharField(default='default', max_length=64, primary_key=True, serialize=False)),
                ('daily_ip_limit', models.PositiveIntegerField(default=20)),
                ('updated_by', models.CharField(blank=True, default='', max_length=160)),
                ('updated_at', models.DateTimeField(auto_now=True)),
            ],
            options={
                'db_table': 'view_tracking_settings',
            },
        ),
        migrations.CreateModel(
            name='InstitutionDailyView',
            fields=[
                ('id', models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name='ID')),
                ('entity_type', models.CharField(db_index=True, max_length=24)),
                ('entity_id', models.PositiveIntegerField(db_index=True)),
                ('vid', models.CharField(db_index=True, max_length=64)),
                ('ip_hash', models.CharField(db_index=True, max_length=64)),
                ('view_date', models.DateField(db_index=True, default=django.utils.timezone.localdate)),
                ('created_at', models.DateTimeField(auto_now_add=True)),
            ],
            options={
                'db_table': 'institution_daily_views',
            },
        ),
        migrations.AddConstraint(
            model_name='institutiondailyview',
            constraint=models.UniqueConstraint(
                fields=('entity_type', 'entity_id', 'vid', 'view_date'),
                name='uniq_aq_inst_daily_vid',
            ),
        ),
        migrations.AddIndex(
            model_name='institutiondailyview',
            index=models.Index(
                fields=['entity_type', 'entity_id', 'view_date', 'ip_hash'],
                name='idv_ent_date_ip_idx',
            ),
        ),
        migrations.AddIndex(
            model_name='institutiondailyview',
            index=models.Index(
                fields=['view_date'],
                name='idv_view_date_idx',
            ),
        ),
    ]
