from django.db import migrations


def add_prashanti_gurukulam(apps, schema_editor):
    BoardingSchool = apps.get_model('colleges', 'BoardingSchool')
    BoardingSchoolFee = apps.get_model('colleges', 'BoardingSchoolFee')
    BoardingSchoolFacility = apps.get_model('colleges', 'BoardingSchoolFacility')

    school, _ = BoardingSchool.objects.update_or_create(
        slug='prashanti-gurukulam',
        defaults={
            'canonical_key': 'aq-prashanti-gurukulam-kanchipuram',
            'name': 'Prashanti Gurukulam',
            'popular_name': 'Prashanti Gurukulam CBSE Boarding School',
            'section': 'boarding_school',
            'country': 'India',
            'state': 'Tamil Nadu',
            'district': 'Kanchipuram',
            'city': 'Kanchipuram',
            'locality': 'Prashanti Grama, Aasur Village (Via Walajabad)',
            'address': 'Prashanti Grama, Aasur Village & Post, Walajabad Taluk, Kanchipuram District, Tamil Nadu - 631605',
            'pincode': '631605',
            'website': 'https://www.prashantigurukulam.org',
            'phone': '+91-8144489101, +91-9003375555',
            'email': 'principalprashantigurukulam@gmail.com',
            'boards': ['CBSE'],
            'boarding_type': 'Boarding School',
            'gender_type': 'Co-ed',
            'grades_offered': 'KG - 12',
            'min_grade': 'KG',
            'max_grade': '12',
            'medium_of_instruction': 'English',
            'established_year': 2010,
            'student_teacher_ratio': '30:1',
            'annual_fee_min_inr': 95000,
            'annual_fee_max_inr': 150000,
            'admission_fee_inr': 10000,
            'affiliation_no': '1930253',
            'academic_session': '2027-28',
            'languages': ['English', 'Tamil', 'Hindi'],
            'food_options': 'Vegetarian & Non-Vegetarian Meals',
            'hostel': True,
            'admissions_open': True,
            'status': 'published',
            'description': (
                'Prashanti Gurukulam is a co-educational CBSE residential and day-cum-boarding school '
                'located in Prashanti Grama, Aasur Village, Kanchipuram, Tamil Nadu. Established in 2010 '
                'and affiliated with CBSE New Delhi (Affiliation No. 1930253), the school blends modern '
                'academic excellence with value-based integral education from Kindergarten to Class 12.'
            ),
            'about': (
                'Prashanti Gurukulam offers structured CBSE academics alongside AC and Non-AC residential '
                'hostel facilities for boys and girls, nutritious dining, medical care, and comprehensive '
                'indoor and outdoor sports infrastructure.'
            ),
            'highlights': [
                'CBSE Affiliated Co-educational Boarding School (Affiliation No. 1930253)',
                'Classes from Kindergarten to Class 12 (Boarding from Class V to XII)',
                'Separate Boys & Girls Hostels with AC and Non-AC Room Options',
                'Average Class Size of ~30 Students for Individual Attention',
                'Wholesome Vegetarian & Non-Vegetarian Dining + On-Campus Infirmary',
            ],
            'fees_note': (
                'Annual boarding fee starts around Rs. 95,000/year. First-year total typically ranges '
                'between Rs. 1,25,000 and Rs. 1,50,000 including one-time admission fee (Rs. 7,000-10,000), '
                'registration charges (Rs. 5,000-20,000), and refundable security deposit (Rs. 10,000-20,000).'
            ),
            'admission_steps': [
                'Submit the online or offline Enquiry and Registration Form for the 2027-28 session.',
                'Appear for the Parent-Student Interaction and Academic Assessment session.',
                'Complete Document Verification (Birth Certificate, Report Card, Transfer Certificate).',
                'Confirm seat allotment by paying the admission fee, refundable deposit, and first-term boarding fee.',
            ],
            'documents_required': [
                'Student Birth Certificate',
                'Previous Academic Year Report Card / Marksheet',
                'Original Transfer Certificate (TC)',
                'Passport-size Photographs (Student & Parents)',
                'Aadhaar Card / ID Proof',
            ],
            'seo_title': 'PRASHANTI GURUKULAM : Admission Open for 2027-28 Session - Apply Now | AdmissionQuest',
            'seo_description': (
                "Make the right choice for your child's education by applying now to PRASHANTI GURUKULAM "
                'for the 2027-28 academic year. With a focus on individualized learning and student success, '
                'we ensure every child reaches their full potential.'
            ),
            'focus_keyword': (
                'PRASHANTI GURUKULAM, Prashanti Gurukulam Kanchipuram, CBSE boarding school Tamil Nadu, '
                'Prashanti Gurukulam fees, Prashanti Gurukulam admission 2027-28'
            ),
            'canonical_url': 'https://www.admissionquest.com/boarding-school/prashanti-gurukulam',
            'meta_robots': 'index, follow',
            'latest_fee_session': '2027-28',
            'current_admission_session': '2027-28',
        },
    )

    if not BoardingSchoolFee.objects.filter(school=school).exists():
        fee_rows = [
            ('Class 5 - 6', 95000, 10000, 125000, 0, [
                {'fee_type': 'Annual Boarding & Tuition Fees', 'amount': 95000, 'frequency': 'Annually', 'refundable': 'No'},
                {'fee_type': 'Admission Fees', 'amount': 10000, 'frequency': 'Onetime', 'refundable': 'No'},
                {'fee_type': 'Registration & Amenities', 'amount': 10000, 'frequency': 'Onetime', 'refundable': 'No'},
                {'fee_type': 'Security Deposit', 'amount': 10000, 'frequency': 'Onetime', 'refundable': 'Yes'},
            ]),
            ('Class 7 - 8', 105000, 10000, 135000, 1, [
                {'fee_type': 'Annual Boarding & Tuition Fees', 'amount': 105000, 'frequency': 'Annually', 'refundable': 'No'},
                {'fee_type': 'Admission Fees', 'amount': 10000, 'frequency': 'Onetime', 'refundable': 'No'},
                {'fee_type': 'Registration & Amenities', 'amount': 10000, 'frequency': 'Onetime', 'refundable': 'No'},
                {'fee_type': 'Security Deposit', 'amount': 10000, 'frequency': 'Onetime', 'refundable': 'Yes'},
            ]),
            ('Class 9 - 10', 115000, 10000, 145000, 2, [
                {'fee_type': 'Annual Boarding & Tuition Fees', 'amount': 115000, 'frequency': 'Annually', 'refundable': 'No'},
                {'fee_type': 'Admission Fees', 'amount': 10000, 'frequency': 'Onetime', 'refundable': 'No'},
                {'fee_type': 'Registration & Amenities', 'amount': 10000, 'frequency': 'Onetime', 'refundable': 'No'},
                {'fee_type': 'Security Deposit', 'amount': 10000, 'frequency': 'Onetime', 'refundable': 'Yes'},
            ]),
            ('Class 11 - 12', 120000, 10000, 150000, 3, [
                {'fee_type': 'Annual Boarding & Tuition Fees', 'amount': 120000, 'frequency': 'Annually', 'refundable': 'No'},
                {'fee_type': 'Admission Fees', 'amount': 10000, 'frequency': 'Onetime', 'refundable': 'No'},
                {'fee_type': 'Registration & Amenities', 'amount': 10000, 'frequency': 'Onetime', 'refundable': 'No'},
                {'fee_type': 'Security Deposit', 'amount': 10000, 'frequency': 'Onetime', 'refundable': 'Yes'},
            ]),
        ]
        for grade_group, ann, onetime, total, order, items in fee_rows:
            BoardingSchoolFee.objects.create(
                school=school,
                fee_type='tuition',
                grade_group=grade_group,
                boarding_type='Boarding School',
                period='per_year',
                session='2027-28',
                amount_min_inr=ann,
                annual_fee_inr=ann,
                one_time_fee_inr=onetime,
                first_year_total=total,
                is_open=True,
                sort_order=order,
                items=items,
            )

    if not BoardingSchoolFacility.objects.filter(school=school).exists():
        facilities = [
            ('hostel', 'Boys Hostel'),
            ('hostel', 'Girls Hostel'),
            ('hostel', 'AC & Non-AC Boarding Rooms'),
            ('general', 'Meals (Veg & Non-Veg)'),
            ('general', 'Cafeteria'),
            ('safety', 'Medical Facility / Infirmary'),
            ('campus', 'Wi-Fi Campus'),
            ('campus', 'Auditorium'),
            ('campus', 'Gym'),
            ('academic', 'Library'),
            ('academic', 'Computer Lab'),
            ('academic', 'Science Laboratories'),
            ('sports', 'Cricket'),
            ('sports', 'Football'),
            ('sports', 'Basketball'),
            ('sports', 'Volleyball'),
            ('sports', 'Kabaddi'),
            ('sports', 'Kho-Kho'),
            ('sports', 'Badminton'),
            ('sports', 'Chess & Carrom'),
        ]
        for cat, fac in facilities:
            BoardingSchoolFacility.objects.create(school=school, category=cat, facility=fac)


class Migration(migrations.Migration):

    dependencies = [
        ('colleges', '0025_clean_boarding_states'),
    ]

    operations = [
        migrations.RunPython(add_prashanti_gurukulam, migrations.RunPython.noop),
    ]
