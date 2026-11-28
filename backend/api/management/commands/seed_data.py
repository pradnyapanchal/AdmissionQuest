import os
import django
from django.core.management.base import BaseCommand
from api.models import Institution, Course, FacultyMember, Review

class Command(BaseCommand):
    help = 'Seed all 22 verified institutions and courses into PostgreSQL admissionquest_db'

    def handle(self, *args, **options):
        self.stdout.write("Starting comprehensive database seeding into PostgreSQL admissionquest_db...")

        # Clear previous records to avoid stale references
        Course.objects.all().delete()
        FacultyMember.objects.all().delete()
        Review.objects.all().delete()
        Institution.objects.all().delete()

        RAW_COLLEGES = [
            # 1
            {
                "id": 1, "cat": "eng", "name": "Skyline Institute of Technology", "city": "Bengaluru", "state": "Karnataka",
                "rating": 4.7, "rev": 512, "nirf": 38, "naac": "A++", "nba": True, "avg": 14.2, "high": 52.0, "est": 1998,
                "own": "Private", "hostel": True, "fac": True,
                "courses": [
                    {"l": "ug", "name": "B.Tech", "br": "CSE", "dur": "4 years", "seats": 180, "fee": 3.2, "exam": "JEE Main", "u": "rank"},
                    {"l": "ug", "name": "B.Tech", "br": "ECE", "dur": "4 years", "seats": 120, "fee": 2.9, "exam": "JEE Main", "u": "rank"},
                    {"l": "ug", "name": "B.Tech", "br": "AI/ML", "dur": "4 years", "seats": 90, "fee": 3.4, "exam": "JEE Main", "u": "rank"},
                    {"l": "pg", "name": "M.Tech", "br": "CSE", "dur": "2 years", "seats": 36, "fee": 2.2, "exam": "GATE", "u": "score"},
                    {"l": "pg", "name": "M.Tech", "br": "ECE", "dur": "2 years", "seats": 24, "fee": 2.0, "exam": "GATE", "u": "score"},
                    {"l": "doc", "name": "Ph.D.", "br": "CSE", "dur": "3 to 5 years", "seats": 10, "fee": 0.3, "exam": "GATE / UGC NET", "mode": "Full-time", "areas": "Machine learning, Distributed systems", "stip": "Rs 37,000 per month"},
                    {"l": "doc", "name": "Ph.D.", "br": "ECE", "dur": "3 to 5 years", "seats": 6, "fee": 0.3, "exam": "GATE / UGC NET", "mode": "Part-time", "areas": "VLSI, Signal processing", "stip": "Employer sponsored"}
                ]
            },
            # 2
            {
                "id": 2, "cat": "eng", "name": "Himalayan Institute of Engineering", "city": "Dehradun", "state": "Uttarakhand",
                "rating": 4.4, "rev": 240, "nirf": 92, "naac": "A", "nba": True, "avg": 8.6, "high": 31.0, "est": 2004,
                "own": "Private", "hostel": True, "fac": True,
                "courses": [
                    {"l": "ug", "name": "B.Tech", "br": "CSE", "dur": "4 years", "seats": 120, "fee": 2.4, "exam": "JEE Main", "u": "rank"},
                    {"l": "ug", "name": "B.Tech", "br": "Mechanical", "dur": "4 years", "seats": 90, "fee": 2.1, "exam": "JEE Main", "u": "rank"},
                    {"l": "ug", "name": "B.Tech", "br": "Civil", "dur": "4 years", "seats": 60, "fee": 1.9, "exam": "JEE Main", "u": "rank"},
                    {"l": "pg", "name": "M.Tech", "br": "CSE", "dur": "2 years", "seats": 18, "fee": 1.6, "exam": "GATE", "u": "score"}
                ]
            },
            # 3
            {
                "id": 3, "cat": "eng", "name": "Deccan College of Engineering", "city": "Pune", "state": "Maharashtra",
                "rating": 4.5, "rev": 380, "nirf": 61, "naac": "A+", "nba": True, "avg": 9.8, "high": 42.0, "est": 1962,
                "own": "Government aided", "hostel": True, "fac": True,
                "courses": [
                    {"l": "ug", "name": "B.E.", "br": "CSE", "dur": "4 years", "seats": 150, "fee": 1.1, "exam": "MHT CET / JEE Main", "u": "rank"},
                    {"l": "ug", "name": "B.E.", "br": "Mechanical", "dur": "4 years", "seats": 120, "fee": 1.0, "exam": "MHT CET / JEE Main", "u": "rank"},
                    {"l": "ug", "name": "B.E.", "br": "Civil", "dur": "4 years", "seats": 90, "fee": 0.9, "exam": "MHT CET / JEE Main", "u": "rank"},
                    {"l": "pg", "name": "M.E.", "br": "CSE", "dur": "2 years", "seats": 30, "fee": 0.9, "exam": "GATE", "u": "score"},
                    {"l": "doc", "name": "Ph.D.", "br": "Mechanical", "dur": "3 to 5 years", "seats": 6, "fee": 0.3, "exam": "GATE / UGC NET", "mode": "Full-time", "areas": "Thermal engineering, Design", "stip": "Rs 31,000 per month"}
                ]
            },
            # 4
            {
                "id": 4, "cat": "eng", "name": "Orchard Tech University", "city": "Hyderabad", "state": "Telangana",
                "rating": 4.6, "rev": 430, "nirf": 45, "naac": "A+", "nba": True, "avg": 12.4, "high": 48.0, "est": 2008,
                "own": "Private", "hostel": True, "fac": True,
                "courses": [
                    {"l": "ug", "name": "B.Tech", "br": "CSE", "dur": "4 years", "seats": 240, "fee": 3.6, "exam": "JEE Main / TS EAMCET", "u": "rank"},
                    {"l": "ug", "name": "B.Tech", "br": "AI/ML", "dur": "4 years", "seats": 120, "fee": 3.8, "exam": "JEE Main / TS EAMCET", "u": "rank"},
                    {"l": "ug", "name": "B.Tech", "br": "ECE", "dur": "4 years", "seats": 120, "fee": 3.2, "exam": "JEE Main / TS EAMCET", "u": "rank"},
                    {"l": "pg", "name": "M.Tech", "br": "AI/ML", "dur": "2 years", "seats": 24, "fee": 2.4, "exam": "GATE", "u": "score"},
                    {"l": "doc", "name": "Ph.D.", "br": "CSE", "dur": "3 to 5 years", "seats": 12, "fee": 0.3, "exam": "GATE / UGC NET", "mode": "Full-time", "areas": "AI, Cyber security", "stip": "Rs 40,000 per month"}
                ]
            },
            # 5
            {
                "id": 5, "cat": "eng", "name": "Riverstone Engineering College", "city": "Chennai", "state": "Tamil Nadu",
                "rating": 4.2, "rev": 190, "nirf": 118, "naac": "A", "nba": False, "avg": 6.9, "high": 22.0, "est": 1996,
                "own": "Private", "hostel": True, "fac": True,
                "courses": [
                    {"l": "ug", "name": "B.E.", "br": "ECE", "dur": "4 years", "seats": 120, "fee": 1.4, "exam": "TNEA / JEE Main", "u": "pct"},
                    {"l": "ug", "name": "B.E.", "br": "Electrical", "dur": "4 years", "seats": 90, "fee": 1.3, "exam": "TNEA / JEE Main", "u": "pct"},
                    {"l": "ug", "name": "B.E.", "br": "Mechanical", "dur": "4 years", "seats": 90, "fee": 1.3, "exam": "TNEA / JEE Main", "u": "pct"},
                    {"l": "dip", "name": "Diploma", "br": "Mechanical", "dur": "3 years", "seats": 60, "fee": 0.6, "exam": "State polytechnic test", "u": "pct"},
                    {"l": "dip", "name": "Diploma", "br": "Electrical", "dur": "3 years", "seats": 60, "fee": 0.6, "exam": "State polytechnic test", "u": "pct"}
                ]
            },
            # 6
            {
                "id": 6, "cat": "eng", "name": "Coastal Polytechnic and Engineering", "city": "Mangaluru", "state": "Karnataka",
                "rating": 4.1, "rev": 96, "nirf": None, "naac": "B++", "nba": False, "avg": 4.8, "high": 12.0, "est": 1989,
                "own": "Private", "hostel": True, "fac": False,
                "courses": [
                    {"l": "dip", "name": "Diploma", "br": "Civil", "dur": "3 years", "seats": 60, "fee": 0.5, "exam": "State polytechnic test", "u": "pct"},
                    {"l": "dip", "name": "Diploma", "br": "CSE", "dur": "3 years", "seats": 60, "fee": 0.55, "exam": "State polytechnic test", "u": "pct"},
                    {"l": "dip", "name": "Diploma", "br": "Mechanical", "dur": "3 years", "seats": 60, "fee": 0.5, "exam": "State polytechnic test", "u": "pct"},
                    {"l": "ug", "name": "B.E.", "br": "Civil", "dur": "4 years", "seats": 60, "fee": 1.2, "exam": "KCET", "u": "rank"}
                ]
            },
            # 7
            {
                "id": 7, "cat": "eng", "name": "Kaveri School of Engineering", "city": "Mysuru", "state": "Karnataka",
                "rating": 4.3, "rev": 154, "nirf": 140, "naac": "A", "nba": False, "avg": 7.2, "high": 26.0, "est": 2000,
                "own": "Private", "hostel": True, "fac": True,
                "courses": [
                    {"l": "ug", "name": "B.E.", "br": "CSE", "dur": "4 years", "seats": 120, "fee": 1.8, "exam": "KCET / COMEDK", "u": "rank"},
                    {"l": "ug", "name": "B.E.", "br": "ECE", "dur": "4 years", "seats": 90, "fee": 1.7, "exam": "KCET / COMEDK", "u": "rank"},
                    {"l": "pg", "name": "M.Tech", "br": "ECE", "dur": "2 years", "seats": 18, "fee": 1.2, "exam": "GATE", "u": "score"},
                    {"l": "doc", "name": "Ph.D.", "br": "ECE", "dur": "3 to 5 years", "seats": 4, "fee": 0.3, "exam": "GATE / UGC NET", "mode": "Part-time", "areas": "Embedded systems", "stip": "Self funded"}
                ]
            },
            # 8
            {
                "id": 8, "cat": "eng", "name": "Aravalli Institute of Technology", "city": "Jaipur", "state": "Rajasthan",
                "rating": 3.9, "rev": 70, "nirf": None, "naac": "B+", "nba": False, "avg": 4.4, "high": 14.0, "est": 2010,
                "own": "Private", "hostel": True, "fac": True, "verified": False, "admissions_open": False,
                "courses": [
                    {"l": "ug", "name": "B.Tech", "br": "CSE", "dur": "4 years", "seats": 90, "fee": 1.5, "exam": "JEE Main / REAP", "u": "rank"},
                    {"l": "ug", "name": "B.Tech", "br": "Civil", "dur": "4 years", "seats": 60, "fee": 1.3, "exam": "JEE Main / REAP", "u": "rank"},
                    {"l": "dip", "name": "Diploma", "br": "Civil", "dur": "3 years", "seats": 60, "fee": 0.45, "exam": "State polytechnic test", "u": "pct"}
                ]
            },
            # 9
            {
                "id": 9, "cat": "eng", "name": "Northgate Institute of Technology", "city": "Delhi", "state": "Delhi",
                "rating": 4.5, "rev": 305, "nirf": 52, "naac": "A+", "nba": True, "avg": 11.5, "high": 44.0, "est": 1999,
                "own": "Autonomous", "hostel": True, "fac": True,
                "courses": [
                    {"l": "ug", "name": "B.Tech", "br": "CSE", "dur": "4 years", "seats": 150, "fee": 3.0, "exam": "JEE Main", "u": "rank"},
                    {"l": "ug", "name": "B.Tech", "br": "ECE", "dur": "4 years", "seats": 120, "fee": 2.8, "exam": "JEE Main", "u": "rank"},
                    {"l": "ug", "name": "B.Tech", "br": "Electrical", "dur": "4 years", "seats": 60, "fee": 2.6, "exam": "JEE Main", "u": "rank"},
                    {"l": "pg", "name": "M.Tech", "br": "CSE", "dur": "2 years", "seats": 30, "fee": 2.1, "exam": "GATE", "u": "score"},
                    {"l": "doc", "name": "Ph.D.", "br": "CSE", "dur": "3 to 5 years", "seats": 8, "fee": 0.3, "exam": "GATE / UGC NET", "mode": "Full-time", "areas": "Data science, Networks", "stip": "Rs 35,000 per month"}
                ]
            },
            # 10
            {
                "id": 10, "cat": "eng", "name": "Meadow Technical Campus", "city": "Pune", "state": "Maharashtra",
                "rating": 4.0, "rev": 88, "nirf": None, "naac": "B++", "nba": False, "avg": 5.2, "high": 16.0, "est": 2006,
                "own": "Private", "hostel": True, "fac": True,
                "courses": [
                    {"l": "dip", "name": "Diploma", "br": "Mechanical", "dur": "3 years", "seats": 60, "fee": 0.5, "exam": "State polytechnic test", "u": "pct"},
                    {"l": "dip", "name": "Diploma", "br": "CSE", "dur": "3 years", "seats": 60, "fee": 0.55, "exam": "State polytechnic test", "u": "pct"},
                    {"l": "ug", "name": "B.E.", "br": "Mechanical", "dur": "4 years", "seats": 60, "fee": 1.2, "exam": "MHT CET", "u": "rank"}
                ]
            },
            # 11
            {
                "id": 11, "cat": "mgmt", "name": "Crestview School of Management", "city": "Mumbai", "state": "Maharashtra",
                "rating": 4.6, "rev": 410, "nirf": 24, "naac": "A++", "nba": True, "avg": 18.5, "high": 62.0, "est": 1990,
                "own": "Private", "hostel": True, "fac": True,
                "courses": [
                    {"l": "pg", "name": "MBA", "br": "Marketing", "dur": "2 years", "seats": 90, "fee": 11.0, "exam": "CAT", "u": "pct"},
                    {"l": "pg", "name": "MBA", "br": "Finance", "dur": "2 years", "seats": 90, "fee": 11.0, "exam": "CAT", "u": "pct"},
                    {"l": "pg", "name": "PGDM", "br": "Business Analytics", "dur": "2 years", "seats": 60, "fee": 10.0, "exam": "XAT", "u": "pct"},
                    {"l": "doc", "name": "Doctor of Management", "br": "Management", "dur": "3 to 5 years", "seats": 6, "fee": 0.5, "exam": "UGC NET / GATE", "mode": "Full-time", "areas": "Consumer behaviour, Finance", "stip": "Rs 42,000 per month"}
                ]
            },
            # 12
            {
                "id": 12, "cat": "mgmt", "name": "Harbor Institute of Business", "city": "Bengaluru", "state": "Karnataka",
                "rating": 4.4, "rev": 260, "nirf": 41, "naac": "A+", "nba": True, "avg": 12.4, "high": 38.0, "est": 2002,
                "own": "Private", "hostel": True, "fac": True,
                "courses": [
                    {"l": "ug", "name": "BBA", "br": "General", "dur": "3 years", "seats": 120, "fee": 3.2, "exam": "CUET / IPMAT", "u": "pct"},
                    {"l": "pg", "name": "MBA", "br": "HR", "dur": "2 years", "seats": 60, "fee": 8.0, "exam": "CAT", "u": "pct"},
                    {"l": "pg", "name": "MBA", "br": "Marketing", "dur": "2 years", "seats": 60, "fee": 8.0, "exam": "MAT", "u": "pct"},
                    {"l": "pg", "name": "PGDM", "br": "Finance", "dur": "2 years", "seats": 60, "fee": 9.0, "exam": "CMAT", "u": "pct"}
                ]
            },
            # 13
            {
                "id": 13, "cat": "mgmt", "name": "Silverleaf Management Institute", "city": "Dehradun", "state": "Uttarakhand",
                "rating": 4.1, "rev": 110, "nirf": None, "naac": "A", "nba": False, "avg": 7.1, "high": 20.0, "est": 2009,
                "own": "Private", "hostel": True, "fac": True,
                "courses": [
                    {"l": "ug", "name": "BMS", "br": "General", "dur": "3 years", "seats": 90, "fee": 1.8, "exam": "CUET", "u": "pct"},
                    {"l": "pg", "name": "MBA", "br": "HR", "dur": "2 years", "seats": 60, "fee": 4.5, "exam": "MAT", "u": "pct"},
                    {"l": "pg", "name": "MBA", "br": "Operations", "dur": "2 years", "seats": 60, "fee": 4.5, "exam": "CMAT", "u": "pct"}
                ]
            },
            # 14
            {
                "id": 14, "cat": "mgmt", "name": "Northgate Business Academy", "city": "Delhi", "state": "Delhi",
                "rating": 4.5, "rev": 290, "nirf": 33, "naac": "A+", "nba": True, "avg": 15.2, "high": 48.0, "est": 1995,
                "own": "Private", "hostel": True, "fac": True,
                "courses": [
                    {"l": "ug", "name": "BBA", "br": "General", "dur": "3 years", "seats": 120, "fee": 4.2, "exam": "CUET / IPMAT", "u": "pct"},
                    {"l": "pg", "name": "MBA", "br": "Finance", "dur": "2 years", "seats": 90, "fee": 12.0, "exam": "CAT", "u": "pct"},
                    {"l": "pg", "name": "PGDM", "br": "Marketing", "dur": "2 years", "seats": 60, "fee": 11.0, "exam": "XAT", "u": "pct"},
                    {"l": "doc", "name": "Doctor of Management", "br": "Management", "dur": "3 to 5 years", "seats": 6, "fee": 0.5, "exam": "UGC NET / GATE", "mode": "Full-time", "areas": "Strategy, Operations", "stip": "Rs 38,000 per month"}
                ]
            },
            # 15
            {
                "id": 15, "cat": "mgmt", "name": "Deccan Management Institute", "city": "Pune", "state": "Maharashtra",
                "rating": 4.2, "rev": 140, "nirf": None, "naac": "A", "nba": False, "avg": 9.4, "high": 26.0, "est": 2003,
                "own": "Autonomous", "hostel": True, "fac": True,
                "courses": [
                    {"l": "pg", "name": "MBA", "br": "Business Analytics", "dur": "2 years", "seats": 60, "fee": 7.0, "exam": "CAT", "u": "pct"},
                    {"l": "pg", "name": "MBA", "br": "Operations", "dur": "2 years", "seats": 60, "fee": 6.5, "exam": "CMAT", "u": "pct"},
                    {"l": "ug", "name": "BBA", "br": "General", "dur": "3 years", "seats": 90, "fee": 2.6, "exam": "CUET", "u": "pct"}
                ]
            },
            # 16
            {
                "id": 16, "cat": "mgmt", "name": "Orchard School of Business", "city": "Hyderabad", "state": "Telangana",
                "rating": 4.3, "rev": 200, "nirf": 57, "naac": "A+", "nba": True, "avg": 11.0, "high": 32.0, "est": 2007,
                "own": "Private", "hostel": True, "fac": True,
                "courses": [
                    {"l": "ug", "name": "BBA", "br": "General", "dur": "3 years", "seats": 120, "fee": 3.6, "exam": "CUET / IPMAT", "u": "pct"},
                    {"l": "pg", "name": "MBA", "br": "Marketing", "dur": "2 years", "seats": 90, "fee": 9.0, "exam": "CAT", "u": "pct"},
                    {"l": "pg", "name": "MBA", "br": "Finance", "dur": "2 years", "seats": 60, "fee": 9.5, "exam": "GMAT", "u": "pct"}
                ]
            },
            # 17
            {
                "id": 17, "cat": "board", "name": "Doon Valley Residential School", "city": "Dehradun", "state": "Uttarakhand",
                "rating": 4.7, "rev": 320, "nirf": None, "naac": None, "nba": False, "avg": None, "high": None, "est": 1985,
                "own": "Private", "hostel": True, "fac": True, "board": ["CBSE", "IB"], "gender": "Co-ed", "from": 5, "to": 12,
                "fmin": 4.8, "fmax": 8.2, "fac2": ["Hostel", "Sports", "Swimming pool", "Horse riding", "Labs"], "courses": []
            },
            # 18
            {
                "id": 18, "cat": "board", "name": "Nilgiri Hill School", "city": "Ooty", "state": "Tamil Nadu",
                "rating": 4.5, "rev": 210, "nirf": None, "naac": None, "nba": False, "avg": None, "high": None, "est": 1962,
                "own": "Private", "hostel": True, "fac": True, "board": ["ICSE/ISC", "IGCSE"], "gender": "Boys", "from": 3, "to": 12,
                "fmin": 3.9, "fmax": 6.4, "fac2": ["Hostel", "Sports", "Music", "Labs"], "courses": []
            },
            # 19
            {
                "id": 19, "cat": "board", "name": "Sahyadri Boarding School", "city": "Pune", "state": "Maharashtra",
                "rating": 4.3, "rev": 150, "nirf": None, "naac": None, "nba": False, "avg": None, "high": None, "est": 1998,
                "own": "Private", "hostel": True, "fac": True, "board": ["CBSE", "State"], "gender": "Co-ed", "from": 5, "to": 12,
                "fmin": 2.4, "fmax": 4.1, "fac2": ["Hostel", "Sports", "Labs", "Medical room"], "courses": []
            },
            # 20
            {
                "id": 20, "cat": "board", "name": "Hill Crest Girls Academy", "city": "Dehradun", "state": "Uttarakhand",
                "rating": 4.6, "rev": 180, "nirf": None, "naac": None, "nba": False, "avg": None, "high": None, "est": 1979,
                "own": "Private", "hostel": True, "fac": True, "board": ["ICSE/ISC", "CBSE"], "gender": "Girls", "from": 5, "to": 12,
                "fmin": 3.6, "fmax": 5.8, "fac2": ["Hostel", "Music", "Labs", "Swimming pool"], "courses": []
            },
            # 21
            {
                "id": 21, "cat": "board", "name": "Aravalli Public Boarding School", "city": "Jaipur", "state": "Rajasthan",
                "rating": 4.0, "rev": 84, "nirf": None, "naac": None, "nba": False, "avg": None, "high": None, "est": 2005,
                "own": "Private", "hostel": True, "fac": True, "board": ["CBSE"], "gender": "Boys", "from": 6, "to": 12,
                "fmin": 2.2, "fmax": 3.4, "fac2": ["Hostel", "Sports", "Medical room"], "verified": False, "courses": []
            },
            # 22
            {
                "id": 22, "cat": "board", "name": "Cauvery Residential Academy", "city": "Mysuru", "state": "Karnataka",
                "rating": 4.4, "rev": 126, "nirf": None, "naac": None, "nba": False, "avg": None, "high": None, "est": 2011,
                "own": "Private", "hostel": True, "fac": True, "board": ["IB", "IGCSE"], "gender": "Co-ed", "from": 1, "to": 12,
                "fmin": 5.2, "fmax": 9.0, "fac2": ["Hostel", "Sports", "Music", "Labs", "Swimming pool"], "courses": []
            }
        ]

        def make_slug(name):
            import re
            return re.sub(r'[^a-z0-9]+', '-', name.lower()).strip('-')

        category_map = {
            'eng': 'engineering_college',
            'mgmt': 'management_college',
            'board': 'boarding_school'
        }

        for item in RAW_COLLEGES:
            slug = make_slug(item['name'])
            cat = category_map.get(item['cat'], 'engineering_college')
            
            # calculate fees
            courses_data = item.get('courses', [])
            non_doc_fees = [c['fee'] for c in courses_data if c.get('l') != 'doc']
            if not non_doc_fees:
                non_doc_fees = [c['fee'] for c in courses_data] if courses_data else [item.get('fmin', 2.0)]
            
            fmin = int((item.get('fmin') or min(non_doc_fees)) * 100000)
            fmax = int((item.get('fmax') or max(non_doc_fees)) * 100000)

            inst = Institution.objects.create(
                id=f"inst-{item['id']}",
                slug=slug,
                name=item['name'],
                short_name="".join([w[0] for w in item['name'].split() if w[0].isupper()])[:10],
                category=cat,
                ownership=item.get('own', 'Private'),
                established_year=item.get('est', 2000),
                city=item['city'],
                state=item['state'],
                address=f"{item['name']} Campus, {item['city']}, {item['state']}",
                phone="+91 80 2345 6789",
                email=f"admissions@{slug[:15]}.edu.in",
                website=f"https://www.{slug[:15]}.edu.in",
                rating=item.get('rating', 4.3),
                review_count=item.get('rev', 150),
                rating_breakdown={
                    'academics': round(min(5.0, item.get('rating', 4.3) + 0.2), 1),
                    'placements': round(min(5.0, item.get('rating', 4.3) + 0.1), 1),
                    'faculty': round(item.get('rating', 4.3), 1),
                    'campusLife': round(max(3.8, item.get('rating', 4.3) - 0.2), 1),
                    'valueForMoney': round(min(5.0, item.get('rating', 4.3) + 0.1), 1)
                },
                verified=item.get('verified', True),
                admissions_open=item.get('admissions_open', True),
                featured=item['id'] in [1, 3, 4, 11, 14, 17, 20],
                recommended=item['id'] in [1, 2, 9, 11, 12, 17, 18],
                completeness_score=95,
                approval_status='approved',
                logo='https://images.unsplash.com/photo-1592280771190-3e2e4d571952?w=150&auto=format&fit=crop&q=80',
                cover_image='https://images.unsplash.com/photo-1562774053-701939374585?w=1200&auto=format&fit=crop&q=80',
                gallery=[
                    'https://images.unsplash.com/photo-1562774053-701939374585?w=800&auto=format&fit=crop&q=80',
                    'https://images.unsplash.com/photo-1541339907198-e08756dedf3f?w=800&auto=format&fit=crop&q=80',
                    'https://images.unsplash.com/photo-1523050854058-8df90110c9f1?w=800&auto=format&fit=crop&q=80'
                ],
                naac_grade=item.get('naac'),
                nirf_rank=item.get('nirf'),
                aicte_approved=item['cat'] == 'eng',
                nba_accredited=item.get('nba', False),
                campus_size=f"{35 + item['id'] * 5} Acres",
                affiliated_university=f"State Technical University of {item['state']}",
                hostel_available=item.get('hostel', True),
                hostel_fee_per_year=int((0.9 + (item['id'] % 3) * 0.2) * 100000),
                fee_min=fmin,
                fee_max=fmax,
                average_package=item.get('avg'),
                highest_package=item.get('high'),
                median_package=round(item.get('avg') * 0.9, 1) if item.get('avg') else None,
                placement_percentage=88 if item.get('avg') else None,
                top_recruiters=['Google', 'Microsoft', 'Amazon', 'Deloitte', 'TCS', 'Infosys'] if item['cat'] != 'board' else [],
                board=item.get('board', []),
                gender=item.get('gender', ''),
                classes_offered=f"Class {item.get('from', 1)} to {item.get('to', 12)}" if item['cat'] == 'board' else '',
                about=f"{item['name']} located in {item['city']}, {item['state']} was established in {item.get('est', 2000)}. It is known for its rigorous academic curriculum, state-of-the-art campus, and outstanding student outcomes.",
                highlights=[
                    "Accredited and recognized academic excellence",
                    "Dedicated placement and career advancement cell",
                    "Modern laboratories, digital library, and sports complex",
                    "Industry-aligned multidisciplinary curriculum"
                ],
                facilities=item.get('fac2') if item['cat'] == 'board' else ['Computer labs', 'Central library', 'Hostel', 'Sports complex', 'Wi-Fi campus', 'Incubation centre'],
                admission_process=[
                    {"step": 1, "title": "Online Registration", "description": "Submit application form online."},
                    {"step": 2, "title": "Entrance Examination / Merit", "description": "Qualify entrance or score assessment."},
                    {"step": 3, "title": "Counselling & Verification", "description": "Document verification and seat confirmation."}
                ],
                student_faculty_ratio="1:15"
            )

            # Seed courses
            lvl_map = {'ug': 'undergraduate', 'pg': 'postgraduate', 'dip': 'diploma', 'doc': 'doctoral'}
            for idx, c in enumerate(courses_data):
                lvl = lvl_map.get(c.get('l'), 'undergraduate')
                Course.objects.create(
                    id=f"{inst.id}-c-{idx+1}",
                    institution=inst,
                    name=c['name'],
                    degree=c['name'],
                    level=lvl,
                    branch=c.get('br', 'General'),
                    specialisation=c.get('br', ''),
                    duration=c.get('dur', '4 years'),
                    annual_fee=int(c.get('fee', 1.0) * 100000),
                    seats=c.get('seats', 60),
                    eligibility="Class 12 PCM / Equivalent" if lvl == 'undergraduate' else "Bachelor degree" if lvl == 'postgraduate' else "Master degree, min 60%" if lvl == 'doctoral' else "Class 10 minimum 45%",
                    exam_accepted=[e.strip() for e in c.get('exam', 'Entrance Test').split('/')],
                    mode=c.get('mode', 'Full-time'),
                    research_areas=[c.get('areas', '')] if c.get('areas') else [],
                    fellowship_or_stipend=c.get('stip', ''),
                    supervisor_required=lvl == 'doctoral',
                    intake_per_year=c.get('seats') if lvl == 'doctoral' else None
                )

            # Seed faculty
            FacultyMember.objects.create(
                institution=inst,
                name=f"Dr. Principal of {inst.short_name}",
                role="Principal & Senior Professor",
                qualification="Ph.D., M.Tech / MBA / M.Ed.",
                experience="22+ Years in Higher Education & Research"
            )

            # Seed sample review
            Review.objects.create(
                institution=inst,
                author="Alumni Student",
                role="Class of 2025",
                date="November 2026",
                rating=item.get('rating', 4.5),
                comment="The faculty mentorship, modern facilities, and student community make this institution stand out."
            )

            self.stdout.write(f"  [PostgreSQL] Seeded: #{item['id']} {item['name']} ({cat})")

        self.stdout.write(self.style.SUCCESS(f"Successfully seeded {len(RAW_COLLEGES)} institutions into PostgreSQL admissionquest_db!"))
