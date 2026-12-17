from django.db import migrations


def remove_non_boarding_schools(apps, schema_editor):
    BoardingSchool = apps.get_model('colleges', 'BoardingSchool')
    BoardingSchool.objects.filter(boarding_type__iexact='Day School').delete()
    BoardingSchool.objects.filter(boarding_type__iexact='Play School').delete()


class Migration(migrations.Migration):

    dependencies = [
        ('colleges', '0021_import_gurukul_boarding_schools'),
    ]

    operations = [
        migrations.RunPython(remove_non_boarding_schools, migrations.RunPython.noop),
    ]
