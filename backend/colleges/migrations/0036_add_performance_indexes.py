from django.contrib.postgres.indexes import GinIndex
from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ('colleges', '0035_lead_billing_trash_plan_alerts'),
    ]

    operations = [
        migrations.AddIndex(
            model_name='college',
            index=models.Index(fields=['view_count'], name='colleges_view_co_a18e2b_idx'),
        ),
        migrations.AddIndex(
            model_name='boardingschool',
            index=models.Index(fields=['view_count'], name='boarding_sc_view_co_8e5a7f_idx'),
        ),
        migrations.AddIndex(
            model_name='boardingschool',
            index=GinIndex(fields=['boards'], name='idx_schools_boards'),
        ),
    ]
