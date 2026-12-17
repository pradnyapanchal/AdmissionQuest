from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ('colleges', '0023_import_ezy_boarding_schools'),
    ]

    operations = [
        migrations.AddField(
            model_name='paymentgatewayconfig',
            name='account_number',
            field=models.CharField(blank=True, default='', max_length=64),
        ),
        migrations.AddField(
            model_name='paymentgatewayconfig',
            name='bank_name',
            field=models.CharField(blank=True, default='', max_length=120),
        ),
        migrations.AddField(
            model_name='paymentgatewayconfig',
            name='beneficiary_name',
            field=models.CharField(blank=True, default='', max_length=160),
        ),
        migrations.AddField(
            model_name='paymentgatewayconfig',
            name='beneficiary_type',
            field=models.CharField(
                choices=[
                    ('platform', 'AdmissionQuest Platform'),
                    ('institution', 'Institution / School Account'),
                    ('split', 'Platform + Institution Split'),
                ],
                default='platform',
                max_length=24,
            ),
        ),
        migrations.AddField(
            model_name='paymentgatewayconfig',
            name='gstin',
            field=models.CharField(blank=True, default='', max_length=24),
        ),
        migrations.AddField(
            model_name='paymentgatewayconfig',
            name='ifsc_code',
            field=models.CharField(blank=True, default='', max_length=24),
        ),
        migrations.AddField(
            model_name='paymentgatewayconfig',
            name='settlement_cycle',
            field=models.CharField(blank=True, default='T+2', max_length=32),
        ),
        migrations.AddField(
            model_name='paymentgatewayconfig',
            name='supported_methods',
            field=models.JSONField(blank=True, default=list),
        ),
    ]
