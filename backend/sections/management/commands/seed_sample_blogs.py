from django.core.management.base import BaseCommand
from sections.models import NewsBlog


class Command(BaseCommand):
    help = 'Seeds sample education blogs (Campus Life, Exam Tips, Admissions, Study Tips) managed by Super Admin'

    def handle(self, *args, **options):
        blogs = [
            {
                'slug': 'how-to-choose-right-engineering-branch-2027',
                'title': 'How to Choose the Right Engineering Branch After Class 12',
                'category': 'Engineering',
                'snippet': 'Compare Computer Science, Electronics, Mechanical, and AI/Data Science by curriculum, industry demand, and long-term career flexibility.',
                'image_url': 'https://images.unsplash.com/photo-1523050854058-8df90110c9f1?auto=format&fit=crop&w=1200&q=80',
                'banner_url': 'https://images.unsplash.com/photo-1523050854058-8df90110c9f1?auto=format&fit=crop&w=1200&q=80',
                'author': 'AdmissionQuest Editorial Team',
                'read_time': '5 min read',
                'order': 1,
                'content': (
                    '<h2>1. Look Beyond First-Year Cutoff Hype</h2>'
                    '<p>While Computer Science and AI attract top JEE ranks, core branches like Electronics, Electrical, and Mechanical '
                    'offer strong interdisciplinary opportunities when paired with coding and robotics electives.</p>'
                    '<h2>2. Evaluate Lab Infrastructure & Faculty</h2>'
                    '<p>Check accredited labs, active research centres, and industry MoUs before locking your choice order during JoSAA or state counselling.</p>'
                ),
            },
            {
                'slug': 'mba-vs-pgdm-fees-placements-guide',
                'title': 'MBA vs PGDM: Accreditation, Fees & Placement Outcomes Explained',
                'category': 'Management',
                'snippet': 'A practical breakdown of AICTE-approved PGDM programs vs UGC university MBA degrees for 2027 aspirants.',
                'image_url': 'https://images.unsplash.com/photo-1524178232363-1fb2b075b655?auto=format&fit=crop&w=1200&q=80',
                'banner_url': 'https://images.unsplash.com/photo-1524178232363-1fb2b075b655?auto=format&fit=crop&w=1200&q=80',
                'author': 'Dr. Meera Kulkarni',
                'read_time': '6 min read',
                'order': 2,
                'content': (
                    '<h2>Curriculum Agility</h2>'
                    '<p>Autonomous PGDM institutes update syllabi every academic cycle to reflect analytics, fintech, and product management trends, '
                    'while university MBA programs often feature lower tuition fees and strong academic recognition.</p>'
                    '<h2>ROI & Median Salary</h2>'
                    '<p>Always compare median CTC against total two-year tuition plus hostel expenses rather than relying solely on highest-package headlines.</p>'
                ),
            },
            {
                'slug': 'boarding-school-campus-life-parent-checklist',
                'title': 'Boarding School Campus Life: What Parents Should Check Before Admissions',
                'category': 'Boarding Schools',
                'snippet': 'From pastoral care and medical facilities to sports, academics, and weekend routines—a complete campus visit checklist.',
                'image_url': 'https://images.unsplash.com/photo-1541339907198-e08756dedf3f?auto=format&fit=crop&w=1200&q=80',
                'banner_url': 'https://images.unsplash.com/photo-1541339907198-e08756dedf3f?auto=format&fit=crop&w=1200&q=80',
                'author': 'Rohan Deshmukh',
                'read_time': '5 min read',
                'order': 3,
                'content': (
                    '<h2>Student-to-Warden Ratio & Safety</h2>'
                    '<p>Strong residential schools pair academic mentors with dedicated housemasters who live on campus and track student wellbeing daily.</p>'
                    '<h2>Co-Curricular Balance</h2>'
                    '<p>Look for structured evening study hours, arts studios, and outdoor sports alongside CBSE, ICSE, or IB/IGCSE board preparation.</p>'
                ),
            },
            {
                'slug': 'smart-study-tips-entrance-exams-2027',
                'title': '5 Proven Study & Mock-Test Strategies for Entrance Exams',
                'category': 'Admissions & Dates',
                'snippet': 'Active recall, error logs, and timed mock reviews that consistently boost JEE, CAT, and board exam scores.',
                'image_url': 'https://images.unsplash.com/photo-1434030216411-0b793f4b4173?auto=format&fit=crop&w=1200&q=80',
                'banner_url': 'https://images.unsplash.com/photo-1434030216411-0b793f4b4173?auto=format&fit=crop&w=1200&q=80',
                'author': 'AdmissionQuest Academic Desk',
                'read_time': '4 min read',
                'order': 4,
                'content': (
                    '<h2>Maintain a Mistake Notebook</h2>'
                    '<p>After every mock test, spend twice as much time analyzing why questions went wrong—conceptual gap, calculation slip, or time pressure—as you spent taking the test.</p>'
                ),
            },
        ]

        created_count = 0
        for b in blogs:
            _, created = NewsBlog.objects.update_or_create(
                slug=b['slug'],
                defaults={**b, 'is_active': True},
            )
            if created:
                created_count += 1

        self.stdout.write(self.style.SUCCESS(f'Sample blogs synced ({created_count} newly created, {len(blogs)} total).'))
