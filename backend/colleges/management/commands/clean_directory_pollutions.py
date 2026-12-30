"""Repair directory pollutions reported during QA:
- Clean BoardingSchool.gender_type when street addresses / non-gender strings exist
- Clean BoardingSchool.boards of broken/foreign/PU tokens
- Strip leading "About Us " / MS Word artifacts from descriptions
- Fix numeric fee strings polluting CollegeCourse.degree
- Fix IIT Madras (B.Tech/M.Tech engineering campus) if erroneously tagged in management or Est. 2008
"""
import re
from django.core.management.base import BaseCommand
from colleges.models import BoardingSchool, College, CollegeCourse

_VALID_GENDERS = {
    'co-ed': 'Co-ed',
    'coed': 'Co-ed',
    'co-educational': 'Co-ed',
    'boys': 'Boys',
    'boys only': 'Boys',
    'girls': 'Girls',
    'girls only': 'Girls',
    'boys & girls': 'Co-ed',
}

_BAD_BOARDS = {'finland', 'pu', 'karnataka pu', 'test', 'dummy', 'other', 'na', 'n/a', 'none'}
_MSO_BLOCK = re.compile(r'<!--\s*\[if[^>]*\]>[\s\S]*?<!\[endif\]-->', re.I)
_XML_BLOCK = re.compile(r'<xml>[\s\S]*?</xml>', re.I)
_FRAG_MARK = re.compile(r'<!--\s*(?:StartFragment|EndFragment)\s*-->|\b(?:StartFragment|EndFragment)\b', re.I)
_ABOUT_PREFIX = re.compile(r'^About\s+Us\s+', re.I)
_DEGREE_GRADE_POLLUTION = re.compile(
    r'\b(b\.?\s*tech|m\.?\s*tech|b\.?\s*e\.?|m\.?\s*e\.?|m\.?\s*eng|mba|pgdm|bba|bbm|bms|mms|bca|mca|b\.?\s*sc|m\.?\s*sc|b\.?\s*des|m\.?\s*des|b\.?\s*arch|diploma|ph\.?\s*d|fellowship|executive|bmlt|mha|m\.?optom)\b',
    re.I,
)


class Command(BaseCommand):
    help = 'Clean polluted BoardingSchool genders/boards, numeric CollegeCourse degrees, and known catalog mismatches.'

    def handle(self, *args, **options):
        g_fixed = 0
        b_fixed = 0
        desc_fixed = 0

        for bs in BoardingSchool.objects.all():
            changed = []
            raw_g = str(bs.gender_type or '').strip()
            norm_g = _VALID_GENDERS.get(raw_g.lower())
            if raw_g and not norm_g:
                name_low = (bs.name or '').lower()
                if 'girls' in name_low:
                    bs.gender_type = 'Girls'
                elif 'boys' in name_low:
                    bs.gender_type = 'Boys'
                else:
                    bs.gender_type = 'Co-ed'
                changed.append('gender_type')
                g_fixed += 1

            raw_boards = list(bs.boards or [])
            cleaned_boards = []
            seen_b = set()
            for item in raw_boards:
                parts = [p.strip(' ()') for p in re.split(r'[&/,]+', str(item or ''))] if ')' in str(item or '') and '(' in str(item or '') and 'caie' in str(item or '').lower() else [str(item or '').strip()]
                for p in parts:
                    pl = p.lower().strip()
                    if not pl or pl in _BAD_BOARDS or p.count('(') != p.count(')') or not re.search(r'[A-Za-z]{2,}', p):
                        continue
                    if pl == 'caie (igcse)' or pl == 'caie':
                        p = 'IGCSE'
                    elif pl == 'ib board':
                        p = 'IB'
                    if p.lower() not in seen_b:
                        seen_b.add(p.lower())
                        cleaned_boards.append(p)
            if cleaned_boards != raw_boards:
                bs.boards = cleaned_boards
                changed.append('boards')
                b_fixed += 1

            for fld in ('description', 'short_description', 'about'):
                val = getattr(bs, fld, '') or ''
                new_val = _FRAG_MARK.sub(' ', _XML_BLOCK.sub(' ', _MSO_BLOCK.sub(' ', val))).strip()
                new_val = ' '.join(_ABOUT_PREFIX.sub('', new_val).split()).strip()
                if new_val != val:
                    setattr(bs, fld, new_val)
                    changed.append(fld)
                    desc_fixed += 1

            raw_bt = str(bs.boarding_type or '').strip()
            if raw_bt and (re.fullmatch(r'[\d,.\s₹$+/-]+', raw_bt) or not re.search(r'[A-Za-z]{2,}', raw_bt)):
                bs.boarding_type = ''
                changed.append('boarding_type')

            raw_gr = str(bs.grades_offered or '').strip()
            if raw_gr.lower() in ('01-dec', '1-dec', 'dec-01'):
                bs.grades_offered = '1 - 12'
                changed.append('grades_offered')
            elif raw_gr and _DEGREE_GRADE_POLLUTION.search(raw_gr):
                bs.grades_offered = ''
                changed.append('grades_offered')

            if changed:
                bs.save(update_fields=list(set(changed)))

        # Remove pure numeric fee strings masquerading as degrees
        num_deg_qs = CollegeCourse.objects.filter(degree__regex=r'^[\d,.\s/-]+$')
        num_deg_count = num_deg_qs.count()
        num_deg_qs.update(degree='')

        # Fix IIT Madras category/year if mis-tagged
        iit_fixed = 0
        for c in College.objects.filter(name__icontains='IIT Madras'):
            upd = []
            if 'management' in (c.sections or []) and 'engineering' in (c.sections or []):
                c.sections = [s for s in c.sections if s != 'management']
                upd.append('sections')
            if c.established_year == 2008 and '1959' in (c.description or ''):
                c.established_year = 1959
                upd.append('established_year')
            if upd:
                c.save(update_fields=upd)
                iit_fixed += 1

        self.stdout.write(
            self.style.SUCCESS(
                f'Cleaned gender_type={g_fixed}, boards={b_fixed}, descriptions={desc_fixed}, numeric_degrees={num_deg_count}, iit_fixes={iit_fixed}'
            )
        )
