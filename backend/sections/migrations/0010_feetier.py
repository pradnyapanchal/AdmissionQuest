from django.db import migrations, models


def seed_tiers(apps, schema_editor):
    FeeTier = apps.get_model('sections', 'FeeTier')
    FeeTier.objects.get_or_create(slug='low', defaults=dict(name='Low', min_lakh=0, max_lakh=2, sort_order=1))
    FeeTier.objects.get_or_create(slug='average', defaults=dict(name='Average', min_lakh=2, max_lakh=5, sort_order=2))
    FeeTier.objects.get_or_create(slug='elite', defaults=dict(name='Elite', min_lakh=5, max_lakh=None, sort_order=3))


class Migration(migrations.Migration):

    dependencies = [
        ('sections', '0009_newsblog_banner_url_newsblog_external_links_and_more'),
    ]

    operations = [
        migrations.CreateModel(
            name='FeeTier',
            fields=[
                ('id', models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name='ID')),
                ('name', models.CharField(max_length=50)),
                ('slug', models.SlugField(max_length=50, unique=True)),
                ('min_lakh', models.DecimalField(decimal_places=2, default=0, max_digits=8)),
                ('max_lakh', models.DecimalField(blank=True, decimal_places=2, max_digits=8, null=True)),
                ('sort_order', models.PositiveIntegerField(default=0)),
                ('is_active', models.BooleanField(default=True)),
            ],
            options={'ordering': ['sort_order', 'min_lakh']},
        ),
        migrations.RunPython(seed_tiers, migrations.RunPython.noop),
    ]
