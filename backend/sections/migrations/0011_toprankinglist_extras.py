from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ('sections', '0010_feetier'),
    ]

    operations = [
        migrations.AddField(
            model_name='toprankinglist',
            name='bottom_content',
            field=models.TextField(blank=True, default=''),
        ),
        migrations.AddField(
            model_name='toprankinglist',
            name='related_tables',
            field=models.JSONField(blank=True, default=list),
        ),
    ]
