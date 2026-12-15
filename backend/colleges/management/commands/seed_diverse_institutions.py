from django.core.management.base import BaseCommand
from colleges.models import College, Course


class Command(BaseCommand):
    help = 'Seeds diverse institutions: Schools, Junior Colleges, Engineering Colleges, Universities, and Coaching Institutes'

    def handle(self, *args, **options):
        items = [
            {
                'slug': 'delhi-public-school-r-k-puram',
                'name': 'Delhi Public School, R.K. Puram',
                'short_name': 'DPS R.K. Puram',
                'stream': 'Management',
                'institution_type': 'School',
                'city': 'New Delhi',
                'state': 'Delhi',
                'ownership': 'Private',
                'established': '1972',
                'rating': 4.7,
                'reviews_count': 142,
                'about': 'Premier senior secondary school offering CBSE curriculum with modern science laboratories, digital library, and national-level sports facilities.',
                'cover_url': 'https://images.unsplash.com/photo-1580582932707-520aed937b7b?auto=format&fit=crop&w=1200&q=80',
                'logo_url': 'https://images.unsplash.com/photo-1562774053-701939374585?auto=format&fit=crop&w=200&q=80',
                'courses': [
                    {'name': 'Class XI–XII Science (PCM/PCB)', 'level': 'Senior Secondary', 'duration': '2 Years', 'fees': '₹ 1.65 L'},
                    {'name': 'Class XI–XII Commerce', 'level': 'Senior Secondary', 'duration': '2 Years', 'fees': '₹ 1.55 L'},
                ],
            },
            {
                'slug': 'fergusson-junior-college-pune',
                'name': 'Fergusson Junior College, Pune',
                'short_name': 'Fergusson JC',
                'stream': 'Engineering',
                'institution_type': 'Junior College',
                'city': 'Pune',
                'state': 'Maharashtra',
                'ownership': 'Public/Govt',
                'established': '1885',
                'rating': 4.6,
                'reviews_count': 98,
                'about': 'Historic junior college known for HSC Science & Arts streams, dedicated NEET/JEE foundation mentoring, and heritage library.',
                'cover_url': 'https://images.unsplash.com/photo-1562774053-701939374585?auto=format&fit=crop&w=1200&q=80',
                'logo_url': 'https://images.unsplash.com/photo-1541339907198-e08756dedf3f?auto=format&fit=crop&w=200&q=80',
                'courses': [
                    {'name': 'FYJC / SYJC Science (HSC)', 'level': 'Junior College', 'duration': '2 Years', 'fees': '₹ 0.38 L'},
                    {'name': 'FYJC / SYJC Arts (HSC)', 'level': 'Junior College', 'duration': '2 Years', 'fees': '₹ 0.28 L'},
                ],
            },
            {
                'slug': 'savitribai-phule-pune-university',
                'name': 'Savitribai Phule Pune University',
                'short_name': 'SPPU',
                'stream': 'Engineering',
                'institution_type': 'University',
                'city': 'Pune',
                'state': 'Maharashtra',
                'ownership': 'Public/Govt',
                'established': '1949',
                'rating': 4.5,
                'reviews_count': 310,
                'about': 'Multidisciplinary public research university offering undergraduate, postgraduate, and doctoral programmes across engineering, management, and sciences.',
                'cover_url': 'https://images.unsplash.com/photo-1541339907198-e08756dedf3f?auto=format&fit=crop&w=1200&q=80',
                'logo_url': 'https://images.unsplash.com/photo-1523050854058-8df90110c9f1?auto=format&fit=crop&w=200&q=80',
                'courses': [
                    {'name': 'M.Tech Computer Science', 'level': 'PG', 'duration': '2 Years', 'fees': '₹ 1.20 L'},
                    {'name': 'MBA Executive & Core', 'level': 'PG', 'duration': '2 Years', 'fees': '₹ 1.80 L'},
                ],
            },
            {
                'slug': 'allen-career-institute-kota',
                'name': 'Allen Career Institute, Kota',
                'short_name': 'Allen Kota',
                'stream': 'Engineering',
                'institution_type': 'Coaching Institute',
                'city': 'Kota',
                'state': 'Rajasthan',
                'ownership': 'Private',
                'established': '1988',
                'rating': 4.6,
                'reviews_count': 420,
                'about': 'Leading competitive exam coaching institute for JEE Main, JEE Advanced, NEET-UG, and Olympiad preparation with structured test series.',
                'cover_url': 'https://images.unsplash.com/photo-1524178232363-1fb2b075b655?auto=format&fit=crop&w=1200&q=80',
                'logo_url': 'https://images.unsplash.com/photo-1434030216411-0b793f4b4173?auto=format&fit=crop&w=200&q=80',
                'courses': [
                    {'name': 'JEE Main + Advanced Classroom Course', 'level': 'Coaching', 'duration': '2 Years', 'fees': '₹ 1.45 L'},
                    {'name': 'NEET-UG Nurture & Enthusiast Batch', 'level': 'Coaching', 'duration': '2 Years', 'fees': '₹ 1.38 L'},
                ],
            },
            {
                'slug': 'rv-college-of-engineering-bengaluru',
                'name': 'R.V. College of Engineering, Bengaluru',
                'short_name': 'RVCE Bengaluru',
                'stream': 'Engineering',
                'institution_type': 'Engineering College',
                'city': 'Bengaluru',
                'state': 'Karnataka',
                'ownership': 'Private',
                'established': '1963',
                'rating': 4.7,
                'reviews_count': 265,
                'about': 'Autonomous engineering college in Bengaluru with strong industry-sponsored R&D labs, high placement ratios, and vibrant technical clubs.',
                'cover_url': 'https://images.unsplash.com/photo-1562774053-701939374585?auto=format&fit=crop&w=1200&q=80',
                'logo_url': 'https://images.unsplash.com/photo-1523050854058-8df90110c9f1?auto=format&fit=crop&w=200&q=80',
                'courses': [
                    {'name': 'B.E. Computer Science & Engineering', 'level': 'UG', 'duration': '4 Years', 'fees': '₹ 3.80 L'},
                    {'name': 'B.E. Electronics & Communication', 'level': 'UG', 'duration': '4 Years', 'fees': '₹ 3.80 L'},
                ],
            },
        ]

        created_count = 0
        for item in items:
            col, created = College.objects.update_or_create(
                slug=item['slug'],
                defaults={
                    'name': item['name'],
                    'short_name': item['short_name'],
                    'stream': item['stream'],
                    'institution_type': item['institution_type'],
                    'city': item['city'],
                    'state': item['state'],
                    'ownership': item['ownership'],
                    'established': item['established'],
                    'rating': item['rating'],
                    'reviews_count': item['reviews_count'],
                    'about': item['about'],
                    'cover_url': item['cover_url'],
                    'logo_url': item['logo_url'],
                },
            )
            if created:
                created_count += 1
            for cr in item['courses']:
                Course.objects.update_or_create(
                    college=col,
                    name=cr['name'],
                    defaults={
                        'level': cr['level'],
                        'stream': item['stream'],
                        'duration': cr['duration'],
                        'fees': cr['fees'],
                    },
                )

        self.stdout.write(self.style.SUCCESS(f'Diverse institutions synced ({created_count} newly created, {len(items)} total).'))
