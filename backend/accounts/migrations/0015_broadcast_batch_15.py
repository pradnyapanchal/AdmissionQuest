from django.db import migrations


def set_batch_size_15(apps, schema_editor):
    EmailBroadcastSettings = apps.get_model('accounts', 'EmailBroadcastSettings')
    EmailBroadcastSettings.objects.filter(batch_size=20).update(batch_size=15)


class Migration(migrations.Migration):

    dependencies = [
        ('accounts', '0014_owner_verify_and_broadcast_15'),
    ]

    operations = [
        migrations.RunPython(set_batch_size_15, migrations.RunPython.noop),
    ]
