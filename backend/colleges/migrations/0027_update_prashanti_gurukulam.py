from django.db import migrations


def update_prashanti_gurukulam(apps, schema_editor):
    BoardingSchool = apps.get_model('colleges', 'BoardingSchool')
    BoardingSchoolFee = apps.get_model('colleges', 'BoardingSchoolFee')

    school = BoardingSchool.objects.filter(slug='prashanti-gurukulam').first()
    if not school:
        return

    school.cover_image_url = '/media/covers/prashanti-gurukulam_cover.jpg'
    school.save(update_fields=['cover_image_url'])

    # Remove Day School row and keep ONLY Boarding School with clean Class label
    BoardingSchoolFee.objects.filter(school=school, boarding_type='Day School').delete()
    BoardingSchoolFee.objects.filter(school=school, boarding_type='Boarding School').update(
        grade_group='Class 5 - 12'
    )


class Migration(migrations.Migration):

    dependencies = [
        ('colleges', '0026_add_prashanti_gurukulam'),
    ]

    operations = [
        migrations.RunPython(update_prashanti_gurukulam, migrations.RunPython.noop),
    ]
