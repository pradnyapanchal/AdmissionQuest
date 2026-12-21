from django.db import migrations


CITY_TO_STATE = {
    'bangalore': 'Karnataka',
    'bengaluru': 'Karnataka',
    'mysore': 'Karnataka',
    'mangalore': 'Karnataka',
    'mumbai': 'Maharashtra',
    'pune': 'Maharashtra',
    'nagpur': 'Maharashtra',
    'nashik': 'Maharashtra',
    'lonavala': 'Maharashtra',
    'panchgani': 'Maharashtra',
    'chennai': 'Tamil Nadu',
    'coimbatore': 'Tamil Nadu',
    'ooty': 'Tamil Nadu',
    'kodaikanal': 'Tamil Nadu',
    'hyderabad': 'Telangana',
    'secunderabad': 'Telangana',
    'jaipur': 'Rajasthan',
    'udaipur': 'Rajasthan',
    'ajmer': 'Rajasthan',
    'jodhpur': 'Rajasthan',
    'sikar': 'Rajasthan',
    'dehradun': 'Uttarakhand',
    'mussoorie': 'Uttarakhand',
    'nainital': 'Uttarakhand',
    'haridwar': 'Uttarakhand',
    'kolkata': 'West Bengal',
    'darjeeling': 'West Bengal',
    'siliguri': 'West Bengal',
    'lucknow': 'Uttar Pradesh',
    'noida': 'Uttar Pradesh',
    'agra': 'Uttar Pradesh',
    'varanasi': 'Uttar Pradesh',
    'patna': 'Bihar',
    'bhopal': 'Madhya Pradesh',
    'indore': 'Madhya Pradesh',
    'ahmedabad': 'Gujarat',
    'surat': 'Gujarat',
    'vadodara': 'Gujarat',
    'gurugram': 'Haryana',
    'gurgaon': 'Haryana',
    'sonipat': 'Haryana',
    'faridabad': 'Haryana',
    'shimla': 'Himachal Pradesh',
    'solan': 'Himachal Pradesh',
    'chandigarh': 'Chandigarh',
    'kochi': 'Kerala',
    'thiruvananthapuram': 'Kerala',
    'bhubaneswar': 'Odisha',
    'guwahati': 'Assam',
    'ranchi': 'Jharkhand',
    'raipur': 'Chhattisgarh',
    'new delhi': 'Delhi',
}


def clean_boarding_states_and_boards(apps, schema_editor):
    BoardingSchool = apps.get_model('colleges', 'BoardingSchool')
    for s in BoardingSchool.objects.all().only('id', 'state', 'city', 'boards'):
        changed_fields = []
        raw_state = (s.state or '').strip()
        cleaned_state = raw_state.split('|')[0].strip()
        if cleaned_state.lower() in CITY_TO_STATE:
            cleaned_state = CITY_TO_STATE[cleaned_state.lower()]
        if cleaned_state != raw_state:
            s.state = cleaned_state[:100]
            changed_fields.append('state')

        if isinstance(s.boards, list):
            new_boards = [b for b in s.boards if str(b).strip().lower() not in ('', 'boarding')]
            if new_boards != s.boards:
                s.boards = new_boards
                changed_fields.append('boards')

        if changed_fields:
            s.save(update_fields=changed_fields)


class Migration(migrations.Migration):

    dependencies = [
        ('colleges', '0024_paymentgateway_beneficiary'),
    ]

    operations = [
        migrations.RunPython(clean_boarding_states_and_boards, migrations.RunPython.noop),
    ]
