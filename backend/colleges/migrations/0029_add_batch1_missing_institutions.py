from django.db import migrations


def add_batch1_institutions(apps, schema_editor):
    College = apps.get_model('colleges', 'College')
    CollegeCourse = apps.get_model('colleges', 'CollegeCourse')
    CourseFee = apps.get_model('colleges', 'CourseFee')
    BoardingSchool = apps.get_model('colleges', 'BoardingSchool')
    BoardingSchoolFee = apps.get_model('colleges', 'BoardingSchoolFee')
    BoardingSchoolFacility = apps.get_model('colleges', 'BoardingSchoolFacility')

    colleges_data = [
        {
            'slug': 'hindusthan-college-of-engineering-and-technology',
            'canonical_key': 'aq-batch1-hindusthan-college-of-engineering-and-technology',
            'name': 'Hindusthan College of Engineering and Technology',
            'popular_name': 'HiCET Coimbatore',
            'state': 'Tamil Nadu',
            'city': 'Coimbatore',
            'address': 'Valley Campus, Pollachi Highway, Othakalmandapam, Coimbatore, Tamil Nadu 641032',
            'pincode': '641032',
            'phone': '0422-4242424, +91 80983 33333, +91 99439 15566',
            'email': 'principal@hicet.ac.in',
            'website': 'https://hicet.ac.in',
            'sections': ['engineering', 'management'],
            'streams': ['Engineering', 'Management', 'Computer Applications'],
            'institution_type': 'Private Autonomous College',
            'ownership': 'Private',
            'affiliation': 'Anna University, Chennai',
            'accreditation': ['NAAC', 'NBA', 'AICTE'],
            'description': (
                'Hindusthan College of Engineering and Technology (HiCET), Coimbatore is an autonomous engineering and '
                'management institution affiliated to Anna University and approved by AICTE. It offers B.E./B.Tech, '
                'M.E./M.Tech, MBA, and MCA programmes across core and emerging disciplines including AI & Data Science, '
                'Aeronautical, Computer Science, Electronics, Mechanical, and Civil Engineering.'
            ),
            'cover_image_url': '/media/covers/hindusthan-college-of-engineering-and-technology_cover.jpg',
            'seo_title': 'Hindusthan College of Engineering and Technology, Coimbatore : Admission Open for 2027-28 Session - Apply Now | AdmissionQuest',
            'seo_description': "Make the right choice for your child's education by applying now to Hindusthan College of Engineering and Technology, Coimbatore for the 2027-28 academic year. With a focus on individualized learning and student success, we ensure every child reaches their full potential. Updated 15 September 2026",
            'focus_keyword': 'Hindusthan College of Engineering and Technology, Coimbatore,- Admission, Reviews, Fees 2026-27 only at AdmissionQuest.com , Hindusthan College of Engineering and Technology, Coimbatore Updated 15 September 2026',
            'courses': [
                ('B.E. / B.Tech', 'Computer Science, AI & DS, ECE, EEE, Mechanical, Civil, IT, Aeronautical, Automobile, Biomedical, Biotech, Chemical, Food Tech, Mechatronics, Petrochemical', 'UG', 'Engineering', '4 Years', 72000, 120000),
                ('M.E. / M.Tech', 'Engineering & Technology Specializations', 'PG', 'Engineering', '2 Years', 50000, 85000),
                ('MBA', 'Master of Business Administration', 'PG', 'Management', '2 Years', 70000, 110000),
                ('MCA', 'Master of Computer Applications', 'PG', 'Computer Applications', '2 Years', 60000, 95000),
            ],
        },
        {
            'slug': 'aarya-veer-college-of-engineering-and-technology',
            'canonical_key': 'aq-batch1-aarya-veer-college-of-engineering-and-technology',
            'name': 'Aarya-Veer College of Engineering and Technology',
            'popular_name': 'AVCET Rajkot',
            'state': 'Gujarat',
            'city': 'Rajkot',
            'address': 'Kuvadva - Sardhar Road, NH-8B, Kuvadva, Rajkot, Gujarat 360001',
            'pincode': '360001',
            'phone': '+91-7575808506, +91-7575808551',
            'email': '',
            'website': 'http://www.aaryaveercampus.edu.in/',
            'sections': ['engineering'],
            'streams': ['Engineering'],
            'institution_type': 'Private Engineering College',
            'ownership': 'Private',
            'affiliation': 'Gujarat Technological University (GTU)',
            'accreditation': ['AICTE'],
            'description': (
                'Aarya-Veer College of Engineering and Technology (AVCET), Rajkot is affiliated to Gujarat Technological '
                'University (GTU) and approved by AICTE. Located on NH-8B Kuvadva-Sardhar Road, the college offers '
                'undergraduate B.E./B.Tech programmes in Civil, Mechanical, Chemical, Electrical, and Automobile Engineering.'
            ),
            'cover_image_url': '/media/covers/aarya-veer-college-of-engineering-and-technology_cover.jpg',
            'seo_title': 'Aarya - Veer College of Engineering & Technology, Rajkot : Admission Open for 2027-28 Session - Apply Now | AdmissionQuest',
            'seo_description': "Make the right choice for your child's education by applying now to Aarya - Veer College of Engineering & Technology, Rajkot for the 2027-28 academic year. With a focus on individualized learning and student success, we ensure every child reaches their full potential. Updated 15 September 2026",
            'focus_keyword': 'Aarya - Veer College of Engineering & Technology, Rajkot,- Admission, Reviews, Fees 2026-27 only at AdmissionQuest.com , Aarya - Veer College of Engineering & Technology, Rajkot Updated 15 September 2026',
            'courses': [
                ('B.E. / B.Tech', 'Civil, Mechanical, Chemical, Electrical, Automobile Engineering', 'UG', 'Engineering', '4 Years', 58000, 58000),
            ],
        },
        {
            'slug': 'abacus-institute-of-engineering-and-management',
            'canonical_key': 'aq-batch1-abacus-institute-of-engineering-and-management',
            'name': 'Abacus Institute of Engineering and Management',
            'popular_name': 'AIEM Hooghly',
            'state': 'West Bengal',
            'city': 'Hooghly',
            'address': 'Village Natungram, PO & PS Mogra, Dist. Hooghly, West Bengal 712148',
            'pincode': '712148',
            'phone': '+91 9073683913, +91 6291977706',
            'email': 'admission.aiem@jisgroup.org',
            'website': 'https://www.abacusinstitute.org/',
            'sections': ['engineering'],
            'streams': ['Engineering', 'Computer Applications', 'Management'],
            'institution_type': 'Private Engineering College',
            'ownership': 'Private',
            'affiliation': 'Maulana Abul Kalam Azad University of Technology (MAKAUT)',
            'accreditation': ['AICTE'],
            'description': (
                'Abacus Institute of Engineering and Management (AIEM), Mogra, Hooghly is an AICTE-approved technical '
                'institution affiliated to MAKAUT under JIS Group. It offers B.Tech programmes in Computer Science, '
                'Electronics & Communication, Electrical, Mechanical, and Civil Engineering along with Diploma, BCA, and BBA.'
            ),
            'cover_image_url': '/media/covers/abacus-institute-of-engineering-and-management_cover.jpg',
            'seo_title': 'Abacus Institute of Engineering and Management, Hooghly : Admission Open for 2027-28 Session - Apply Now | AdmissionQuest',
            'seo_description': "Make the right choice for your child's education by applying now to Abacus Institute of Engineering and Management, Hooghly for the 2027-28 academic year. With a focus on individualized learning and student success, we ensure every child reaches their full potential. Updated 15 September 2026",
            'focus_keyword': 'Abacus Institute of Engineering and Management, Hooghly,- Admission, Reviews, Fees 2026-27 only at AdmissionQuest.com , Abacus Institute of Engineering and Management, Hooghly Updated 15 September 2026',
            'courses': [
                ('B.Tech', 'CSE, ECE, EE, ME, CE', 'UG', 'Engineering', '4 Years', 92000, 124600),
                ('Diploma', 'Engineering Diploma', 'Diploma', 'Engineering', '3 Years', 36000, 54000),
                ('BCA / BBA', 'Computer Applications & Business Administration', 'UG', 'Management', '3 Years', 45000, 65000),
            ],
        },
        {
            'slug': 'abs-academy-of-polytechnic',
            'canonical_key': 'aq-batch1-abs-academy-of-polytechnic',
            'name': 'ABS Academy of Polytechnic',
            'popular_name': 'ABS Polytechnic Durgapur',
            'state': 'West Bengal',
            'city': 'Durgapur',
            'address': 'Jadabendra Panja Avenue, Sagarbhanga, Durgapur, West Bengal 713211',
            'pincode': '713211',
            'phone': '+91-9434789201, +91-9434789202',
            'email': 'info@absacademy.com',
            'website': 'https://absacademy.com',
            'sections': ['engineering'],
            'streams': ['Engineering', 'Polytechnic'],
            'institution_type': 'Private Polytechnic College',
            'ownership': 'Private',
            'affiliation': 'WBSCTE&VE&SD',
            'accreditation': ['AICTE'],
            'description': (
                'ABS Academy of Polytechnic, Durgapur is an AICTE-approved polytechnic institute located in Sagarbhanga, '
                'Durgapur, West Bengal. It offers 3-year Diploma in Engineering programmes across Mechanical, Electrical, '
                'Civil, Computer Science & Technology, Electronics & Telecommunication, and Mining Engineering.'
            ),
            'cover_image_url': '/media/covers/abs-academy-of-polytechnic_cover.jpg',
            'seo_title': 'ABS Academy of Polytechnic, Durgapur : Admission Open for 2027-28 Session - Apply Now | AdmissionQuest',
            'seo_description': "Make the right choice for your child's education by applying now to ABS Academy of Polytechnic, Durgapur for the 2027-28 academic year. With a focus on individualized learning and student success, we ensure every child reaches their full potential. Updated 15 September 2026",
            'focus_keyword': 'ABS Academy of Polytechnic, Durgapur,- Admission, Reviews, Fees 2026-27 only at AdmissionQuest.com , ABS Academy of Polytechnic, Durgapur Updated 15 September 2026',
            'courses': [
                ('Diploma in Engineering', 'Mechanical, Electrical, Civil, CST, ETC, Mining Engineering', 'Diploma', 'Engineering', '3 Years', 18000, 31000),
            ],
        },
    ]

    for c in colleges_data:
        courses = c.pop('courses')
        obj, _ = College.objects.update_or_create(
            slug=c['slug'],
            defaults={
                **c,
                'country': 'India',
                'status': 'published',
                'is_verified': True,
                'meta_robots': 'index, follow',
            },
        )
        for deg, spec, lvl, strm, dur, fmin, fmax in courses:
            CollegeCourse.objects.get_or_create(
                college=obj,
                degree=deg,
                defaults={
                    'specialization': spec,
                    'display_name': f'{deg} ({spec})'[:200],
                    'level': lvl,
                    'stream': strm,
                    'duration': dur,
                    'fee_min_inr': fmin,
                    'fee_max_inr': fmax,
                    'fee_period': 'Annual',
                },
            )
            CourseFee.objects.get_or_create(
                college=obj,
                fee_type='Tuition',
                label=f'{deg} Annual Tuition Fee',
                defaults={
                    'period': 'Annual',
                    'annual_fee_min_inr': fmin,
                    'annual_fee_max_inr': fmax,
                    'amount_min_inr': fmin,
                    'amount_max_inr': fmax,
                },
            )

    schools_data = [
        {
            'slug': 'aachi-international-school',
            'canonical_key': 'aq-batch1-aachi-international-school',
            'name': 'Aachi International School',
            'state': 'Tamil Nadu',
            'city': 'Madurai',
            'address': 'Sri Aachi Nagar, Theni Main Road, Thottappanayakkanur, Usilampatti, Madurai, Tamil Nadu 625532',
            'pincode': '625532',
            'phone': '+91 8220464444, +91 9788464444',
            'email': '',
            'website': 'http://aachiinternationalschool.com/',
            'boards': ['CISCE', 'ICSE', 'ISC'],
            'boarding_type': 'Boarding & Day School',
            'gender_type': 'Co-ed',
            'grades_offered': 'Nursery - Class 12',
            'annual_fee_min_inr': 160000,
            'annual_fee_max_inr': 200000,
            'description': (
                'Aachi International School near Usilampatti, Madurai is a CISCE-affiliated (ICSE & ISC) co-educational '
                'residential and day school offering classes from Nursery to Class 12 with modern boarding hostels, '
                'academic labs, and sports grounds.'
            ),
            'cover_image_url': '/media/covers/aachi-international-school_cover.jpg',
            'seo_title': 'Aachi International School : Admission Open for 2027-28 Session - Apply Now | AdmissionQuest',
            'seo_description': "Make the right choice for your child's education by applying now to Aachi International School for the 2027-28 academic year. With a focus on individualized learning and student success, we ensure every child reaches their full potential. Updated 15 September 2026",
            'focus_keyword': 'Aachi International School,- Admission, Reviews, Fees 2026-27 only at AdmissionQuest.com , Aachi International School Updated 15 September 2026',
            'fees': [
                ('Boarding (Nursery - Class 12)', 'boarding', 160000, 200000, 'Annual'),
                ('Day Scholar (Nursery - Class 12)', 'day', 50000, 100000, 'Annual'),
            ],
            'facilities': ['Residential Hostel', 'Science & Computer Labs', 'Library', 'Sports Ground'],
        },
        {
            'slug': 'aadharshila-academy',
            'canonical_key': 'aq-batch1-aadharshila-academy',
            'name': 'Aadharshila Academy',
            'state': 'Madhya Pradesh',
            'city': 'Ujjain',
            'address': 'Mahaveer Tapobhumi, Sanwer Road, Nanakheda, Ujjain, Madhya Pradesh 456001',
            'pincode': '456001',
            'phone': '+91-7342981221, +91-9039065565',
            'email': 'aadharshilaacademy@yahoo.com',
            'website': 'http://aadharshilaacademy.com/',
            'boards': ['CBSE'],
            'boarding_type': 'Day-cum-Boarding School',
            'gender_type': 'Co-ed',
            'grades_offered': 'Nursery - Class 12',
            'annual_fee_min_inr': 130000,
            'annual_fee_max_inr': 155000,
            'description': (
                'Aadharshila Academy, Ujjain is a CBSE-affiliated co-educational day-cum-boarding school located at '
                'Mahaveer Tapobhumi, Sanwer Road, offering Nursery to Class 12 education with residential hostel facilities.'
            ),
            'cover_image_url': '/media/covers/aadharshila-academy_cover.jpg',
            'seo_title': 'Aadharshila Academy : Admission Open for 2027-28 Session - Apply Now | AdmissionQuest',
            'seo_description': "Make the right choice for your child's education by applying now to Aadharshila Academy for the 2027-28 academic year. With a focus on individualized learning and student success, we ensure every child reaches their full potential. Updated 15 September 2026",
            'focus_keyword': 'Aadharshila Academy,- Admission, Reviews, Fees 2026-27 only at AdmissionQuest.com , Aadharshila Academy Updated 15 September 2026',
            'fees': [
                ('Boarding (Nursery - Class 12)', 'boarding', 130000, 155000, 'Annual'),
            ],
            'facilities': ['Boarding Hostel', 'Smart Classrooms', 'Science Labs', 'Sports & Athletics'],
        },
        {
            'slug': 'aadharshila-knowledge-valley',
            'canonical_key': 'aq-batch1-aadharshila-knowledge-valley',
            'name': 'Aadharshila Knowledge Valley',
            'state': 'Gujarat',
            'city': 'Gandhinagar',
            'address': 'Near Pancheshwar Mahadev Temple, At. Valad, NH-8, Dist. Gandhinagar, Gujarat 382355',
            'pincode': '382355',
            'phone': '+91 76228 01100, 079-23277488',
            'email': '',
            'website': 'https://www.aadharshila.edu.in',
            'boards': ['CBSE'],
            'boarding_type': 'Day-cum-Boarding School',
            'gender_type': 'Co-ed',
            'grades_offered': 'Nursery - Class 12',
            'annual_fee_min_inr': 50000,
            'annual_fee_max_inr': 85000,
            'description': (
                'Aadharshila Knowledge Valley near Valad, Gandhinagar (NH-8) is a CBSE day-cum-boarding school offering '
                'education from Nursery to Class 12 with residential facilities, computer and science labs, and sports.'
            ),
            'cover_image_url': '/media/covers/aadharshila-knowledge-valley_cover.jpg',
            'seo_title': 'Aadharshila knowledge valley : Admission Open for 2027-28 Session - Apply Now | AdmissionQuest',
            'seo_description': "Make the right choice for your child's education by applying now to Aadharshila knowledge valley for the 2027-28 academic year. With a focus on individualized learning and student success, we ensure every child reaches their full potential. Updated 15 September 2026",
            'focus_keyword': 'Aadharshila knowledge valley,- Admission, Reviews, Fees 2026-27 only at AdmissionQuest.com , Aadharshila knowledge valley Updated 15 September 2026',
            'fees': [
                ('Boarding (Nursery - Class 12)', 'boarding', 50000, 85000, 'Annual'),
            ],
            'facilities': ['Residential Campus', 'Computer Lab', 'Library', 'Sports Facilities'],
        },
        {
            'slug': 'abdul-salam-rafi-residential-school',
            'canonical_key': 'aq-batch1-abdul-salam-rafi-residential-school',
            'name': 'Abdul Salam Rafi Residential Senior Secondary School',
            'state': 'Kerala',
            'city': 'Thiruvananthapuram',
            'address': 'Nettayam, Kanchani, Thiruvananthapuram, Kerala 695013',
            'pincode': '695013',
            'phone': '0471-2364085, 8078562890, 7306522077',
            'email': '',
            'website': 'https://www.arrschool.edu.in',
            'boards': ['CBSE'],
            'boarding_type': 'Boarding School',
            'gender_type': 'Co-ed',
            'grades_offered': 'Class 1 - Class 12',
            'annual_fee_min_inr': 36000,
            'annual_fee_max_inr': 64000,
            'description': (
                'Abdul Salam Rafi Residential Senior Secondary School (ARR School), Thiruvananthapuram is a CBSE-affiliated '
                '(Affiliation No. 930171) residential school in Nettayam offering classes from Class 1 to Class 12.'
            ),
            'cover_image_url': '/media/covers/abdul-salam-rafi-residential-school_cover.jpg',
            'seo_title': 'Abdul Salam Rafi Residential School : Admission Open for 2027-28 Session - Apply Now | AdmissionQuest',
            'seo_description': "Make the right choice for your child's education by applying now to Abdul Salam Rafi Residential School for the 2027-28 academic year. With a focus on individualized learning and student success, we ensure every child reaches their full potential. Updated 15 September 2026",
            'focus_keyword': 'Abdul Salam Rafi Residential School,- Admission, Reviews, Fees 2026-27 only at AdmissionQuest.com , Abdul Salam Rafi Residential School Updated 15 September 2026',
            'fees': [
                ('Residential Tuition & Boarding (Class 1 - Class 12)', 'boarding', 36000, 64000, 'Annual'),
            ],
            'facilities': ['Residential Hostel', 'Science Labs', 'Library', 'Playground'],
        },
        {
            'slug': 'abhyasa-residential-public-school',
            'canonical_key': 'aq-batch1-abhyasa-residential-public-school',
            'name': 'Abhyasa International Residential Public School',
            'state': 'Telangana',
            'city': 'Medak',
            'address': 'Toopran, Dist. Medak, Telangana 502334',
            'pincode': '502334',
            'phone': '+91 91000 90333',
            'email': 'relations@abhyasaschool.com',
            'website': 'https://abhyasaschool.com',
            'boards': ['CISCE', 'ICSE', 'ISC'],
            'boarding_type': 'Boarding School',
            'gender_type': 'Co-ed',
            'grades_offered': 'Class 4 - Class 12',
            'annual_fee_min_inr': 550000,
            'annual_fee_max_inr': 660000,
            'description': (
                'Abhyasa International Residential Public School at Toopran, Medak, Telangana is a CISCE-affiliated '
                '(ICSE & ISC) full-boarding residential school offering holistic academics, sports, and residential '
                'life for students from Class 4 to Class 12.'
            ),
            'cover_image_url': '/media/covers/abhyasa-residential-public-school_cover.jpg',
            'seo_title': 'Abhyasa Residential Public School : Admission Open for 2027-28 Session - Apply Now | AdmissionQuest',
            'seo_description': "Make the right choice for your child's education by applying now to Abhyasa Residential Public School for the 2027-28 academic year. With a focus on individualized learning and student success, we ensure every child reaches their full potential. Updated 15 September 2026",
            'focus_keyword': 'Abhyasa Residential Public School,- Admission, Reviews, Fees 2026-27 only at AdmissionQuest.com , Abhyasa Residential Public School Updated 15 September 2026',
            'fees': [
                ('Residential Boarding & Tuition (Class 4 - Class 12)', 'boarding', 550000, 660000, 'Annual'),
            ],
            'facilities': ['Full Residential Hostels', 'Dining Hall', 'Sports Complex', 'Science & IT Labs'],
        },
    ]

    for s in schools_data:
        fees = s.pop('fees')
        facilities = s.pop('facilities')
        obj, _ = BoardingSchool.objects.update_or_create(
            slug=s['slug'],
            defaults={
                **s,
                'section': 'boarding_school',
                'country': 'India',
                'status': 'published',
                'is_verified': True,
                'meta_robots': 'index, follow',
            },
        )
        for grade, btype, fmin, fmax, freq in fees:
            BoardingSchoolFee.objects.get_or_create(
                school=obj,
                grade_group=grade,
                boarding_type=btype,
                defaults={
                    'amount_min_inr': fmin,
                    'amount_max_inr': fmax,
                    'annual_fee_inr': fmin,
                    'period': 'per_year',
                    'session': '2027-28',
                },
            )
        for fac in facilities:
            BoardingSchoolFacility.objects.get_or_create(
                school=obj,
                facility=fac,
                defaults={'category': 'Campus'},
            )


class Migration(migrations.Migration):

    dependencies = [
        ('colleges', '0028_import_464_missing_boarding_schools'),
    ]

    operations = [
        migrations.RunPython(add_batch1_institutions, migrations.RunPython.noop),
    ]
