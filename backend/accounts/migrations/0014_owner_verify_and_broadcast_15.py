from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ('accounts', '0013_emailbroadcastcampaign_emailbroadcastrecipient_and_more'),
    ]

    operations = [
        migrations.AddField(
            model_name='institutionowner',
            name='rejection_reason',
            field=models.TextField(blank=True, default=''),
        ),
        migrations.AddField(
            model_name='institutionowner',
            name='verified_at',
            field=models.DateTimeField(blank=True, null=True),
        ),
        migrations.AlterField(
            model_name='institutionowner',
            name='status',
            field=models.CharField(
                choices=[
                    ('pending', 'Pending Approval'),
                    ('approved', 'Approved'),
                    ('rejected', 'Rejected'),
                    ('suspended', 'Suspended'),
                ],
                db_index=True,
                default='pending',
                max_length=24,
            ),
        ),
        migrations.AlterField(
            model_name='emailbroadcastsettings',
            name='batch_size',
            field=models.PositiveIntegerField(default=15),
        ),
    ]
