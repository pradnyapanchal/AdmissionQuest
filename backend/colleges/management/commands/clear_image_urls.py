from django.core.management.base import BaseCommand
from colleges.models import BoardingSchool, BoardingSchoolImage, College, CollegeImage


class Command(BaseCommand):
    help = 'Remove image URLs (logo_url, cover_image_url, gallery image rows) from AdmissionQuest PostgreSQL database.'

    def add_arguments(self, parser):
        parser.add_argument(
            '--target',
            choices=['all', 'colleges', 'boarding_schools'],
            default='all',
            help='Which tables to clear (default: all)',
        )
        parser.add_argument(
            '--external-only',
            action='store_true',
            help='Only clear external http(s) URLs that are NOT served from /media/ or admissionquest.com',
        )
        parser.add_argument(
            '--dry-run',
            action='store_true',
            help='Show counts without modifying the database.',
        )

    def _is_external(self, url: str) -> bool:
        u = (url or '').strip().lower()
        if not u:
            return False
        if u.startswith('/media/') or 'admissionquest.com/media/' in u:
            return False
        return u.startswith('http://') or u.startswith('https://')

    def handle(self, *args, **options):
        target = options['target']
        external_only = bool(options['external_only'])
        dry_run = bool(options['dry_run'])

        col_logos = col_covers = col_imgs = 0
        bs_logos = bs_covers = bs_imgs = 0

        if target in ('all', 'colleges'):
            for c in College.objects.exclude(logo_url__isnull=True).exclude(logo_url=''):
                if not external_only or self._is_external(c.logo_url):
                    col_logos += 1
                    if not dry_run:
                        College.objects.filter(pk=c.pk).update(logo_url='')
            for c in College.objects.exclude(cover_image_url__isnull=True).exclude(cover_image_url=''):
                if not external_only or self._is_external(c.cover_image_url):
                    col_covers += 1
                    if not dry_run:
                        College.objects.filter(pk=c.pk).update(cover_image_url='')
            qs_ci = CollegeImage.objects.all()
            for img in qs_ci:
                if not external_only or self._is_external(img.url):
                    col_imgs += 1
                    if not dry_run:
                        img.delete()

        if target in ('all', 'boarding_schools'):
            for s in BoardingSchool.objects.exclude(logo_url__isnull=True).exclude(logo_url=''):
                if not external_only or self._is_external(s.logo_url):
                    bs_logos += 1
                    if not dry_run:
                        BoardingSchool.objects.filter(pk=s.pk).update(logo_url=None)
            for s in BoardingSchool.objects.exclude(cover_image_url__isnull=True).exclude(cover_image_url=''):
                if not external_only or self._is_external(s.cover_image_url):
                    bs_covers += 1
                    if not dry_run:
                        BoardingSchool.objects.filter(pk=s.pk).update(cover_image_url=None)
            qs_bsi = BoardingSchoolImage.objects.all()
            for img in qs_bsi:
                if not external_only or self._is_external(img.url):
                    bs_imgs += 1
                    if not dry_run:
                        img.delete()

        prefix = '[DRY RUN] ' if dry_run else ''
        self.stdout.write(
            self.style.SUCCESS(
                f'{prefix}Colleges -> logos: {col_logos}, covers: {col_covers}, gallery: {col_imgs} | '
                f'Boarding Schools -> logos: {bs_logos}, covers: {bs_covers}, gallery: {bs_imgs}'
            )
        )
