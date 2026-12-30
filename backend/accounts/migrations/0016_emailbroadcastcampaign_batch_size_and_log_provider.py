from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ('accounts', '0015_broadcast_batch_15'),
    ]

    operations = [
        migrations.AlterField(
            model_name='emailbroadcastcampaign',
            name='batch_size',
            field=models.PositiveIntegerField(default=15),
        ),
        migrations.AlterField(
            model_name='emailsendlog',
            name='provider_mode',
            field=models.CharField(default='smtp', max_length=32),
        ),
    ]
