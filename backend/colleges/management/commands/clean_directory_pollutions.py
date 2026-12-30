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
_ABOUT_PREFIX = re.compile(r'^About\s+Us\s+', re.I)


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
                    if not pl or pl in _BAD_BOARDS or p.count('(') != p.count(')'):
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

            for fld in ('description', 'short_description'):
                val = getattr(bs, fld, '') or ''
                new_val = _XML_BLOCK.sub(' ', _MSO_BLOCK.sub(' ', val)).strip()
                new_val = _ABOUT_PREFIX.sub('', new_val).strip()
                if new_val != val:
                    setattr(bs, fld, new_val)
                    changed.append(fld)
                    desc_fixed += 1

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
