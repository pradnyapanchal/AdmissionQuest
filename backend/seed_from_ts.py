import os, sys, re, json, uuid
import django

# Setup Django environment
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'config.settings')
django.setup()

from api.models import Institution, Course

ts_file = r'C:\BOARDING-PROJECTS\ADMISSIONQUEST-PROJECTS\AdmissionQuest-PROJECT\frontend\src\data\institutions.ts'
with open(ts_file, 'r', encoding='utf-8') as f:
    content = f.read()

m = re.search(r'export const INSTITUTIONS:\s*Institution\[\]\s*=\s*\[', content)
if not m:
    print('Could not find INSTITUTIONS array')
    sys.exit(1)

start_idx = m.end() - 1
depth = 0
end_idx = -1
for i in range(start_idx, len(content)):
    if content[i] == '[':
        depth += 1
    elif content[i] == ']':
        depth -= 1
        if depth == 0:
            end_idx = i
            break

if end_idx == -1:
    print('Could not match brackets')
    sys.exit(1)

json_str = content[start_idx:end_idx+1]
institutions = json.loads(json_str)
print(f'Successfully parsed {len(institutions)} institutions from frontend TypeScript file.')

existing_slugs = set(Institution.objects.values_list('slug', flat=True))
added = 0

for data in institutions:
    slug = data['slug']
    if slug in existing_slugs:
        continue
    
    inst_id = data.get('id') or f"inst-{uuid.uuid4().hex[:8]}"
    b = data.get('board', '')
    if isinstance(b, str):
        board_list = [x.strip() for x in b.split('/') if x.strip()] if b else []
    else:
        board_list = b or []

    classes_str = ''
    co = data.get('classesOffered', '')
    if isinstance(co, list):
        classes_str = ', '.join(co)
    else:
        classes_str = str(co or '')

    inst = Institution.objects.create(
        id=inst_id,
        slug=slug,
        name=data['name'],
        short_name=data.get('shortName', data['name'][:10]),
        category=data['category'],
        ownership=data.get('ownership', 'Private'),
        established_year=data.get('establishedYear', 2000),
        city=data.get('city', ''),
        state=data.get('state', ''),
        address=data.get('address', f"{data['name']}, {data.get('city','')}, {data.get('state','')}"),
        phone=data.get('phone', '+91 80 1234 5678'),
        email=data.get('email', f"admissions@{slug}.edu.in"),
        website=data.get('website', f"https://www.{slug}.edu.in"),
        rating=data.get('rating', 4.5),
        review_count=data.get('reviewCount', 120),
        rating_breakdown=data.get('ratingBreakdown', {}),
        fee_min=data.get('feeMin', 0),
        fee_max=data.get('feeMax', 0),
        naac_grade=data.get('naacGrade', 'A+'),
        nirf_rank=data.get('nirfRank'),
        aicte_approved=data.get('aicteApproved', True),
        board=board_list,
        gender=data.get('gender', 'Co-ed'),
        classes_offered=classes_str,
        hostel_available=data.get('hostelAvailable', True),
        average_package=data.get('averagePackage', 0),
        highest_package=data.get('highestPackage', 0),
        median_package=data.get('medianPackage', 0),
        placement_percentage=data.get('placementPercentage', 85),
        admissions_open=data.get('admissionsOpen', True),
        verified=data.get('verified', True),
        featured=data.get('featured', False),
        about=data.get('overview', f"Welcome to {data['name']}, a premier institution located in {data.get('city','')}, {data.get('state','')} offering world-class academics and modern campus infrastructure.")
    )

    for i, c in enumerate(data.get('courses', [])):
        course_id = f"{inst.id}-c-{i+1}"
        Course.objects.create(
            id=course_id,
            institution=inst,
            name=c['name'],
            degree=c.get('degree', c['name'].split()[0]),
            level=c.get('level', 'undergraduate'),
            branch=c.get('branch', ''),
            specialisation=c.get('specialization', ''),
            duration=f"{c.get('durationYears', 4)} Years",
            mode=c.get('mode', 'Full-time'),
            annual_fee=c.get('annualFee', 0),
            seats=c.get('seats', 60),
            eligibility=c.get('minEligibility', 'Passed qualifying examination with 50% aggregate marks.'),
            exam_accepted=c.get('examAccepted', [])
        )
    added += 1

print(f'Successfully imported {added} new institutions into PostgreSQL admissionquest_db.')
print(f'Total institutions in DB now: {Institution.objects.count()}')
