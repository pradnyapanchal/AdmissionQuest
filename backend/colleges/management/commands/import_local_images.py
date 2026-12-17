import csv
from pathlib import Path
from django.core.management.base import BaseCommand, CommandError
from colleges.models import BoardingSchool, BoardingSchoolImage, College, CollegeImage


class Command(BaseCommand):
    help = 'Import local JPG images (logos, covers, gallery + manifest.csv) into PostgreSQL using a Hostinger media base URL.'

    def add_arguments(self, parser):
        parser.add_argument(
            '--dir',
            required=True,
            help='Path to the IMAGES directory on the server (e.g. /var/www/admissionquest/backend/media/college_images)',
        )
        parser.add_argument(
            '--base-url',
            default='https://www.admissionquest.com/media/college_images',
            help='Public base URL serving that directory (default: https://www.admissionquest.com/media/college_images)',
        )
        parser.add_argument(
            '--overwrite',
            action='store_true',
            help='Overwrite existing logo_url / cover_image_url values even if already set.',
        )

    def handle(self, *args, **options):
        img_dir = Path(options['dir']).resolve()
        if not img_dir.exists():
            raise CommandError(f'Directory not found: {img_dir}')

        base_url = options['base_url'].rstrip('/')
        overwrite = bool(options['overwrite'])

        colleges_by_slug = {c.slug.lower(): c for c in College.objects.all() if c.slug}
        schools_by_slug = {s.slug.lower(): s for s in BoardingSchool.objects.all() if s.slug}

        entries = []
        manifest_path = img_dir / 'manifest.csv'
        if manifest_path.exists():
            with manifest_path.open('r', encoding='utf-8-sig', newline='') as f:
                reader = csv.DictReader(f)
                for row in reader:
                    if (row.get('status') or 'ok').lower() != 'ok':
                        continue
                    slug = (row.get('college_slug') or '').strip()
                    cat = (row.get('category') or '').strip().lower()
                    raw_path = (row.get('file_path') or '').replace('\\', '/')
                    if not slug or not cat or not raw_path:
                        continue
                    if cat == 'gallery':
                        parts = [p for p in raw_path.split('/') if p]
                        rel = '/'.join(parts[-3:]) if len(parts) >= 3 else f'gallery/{slug}/{parts[-1]}'
                    else:
                        fname = raw_path.split('/')[-1]
                        rel = f'{cat}/{fname}'
                    entries.append((slug, cat, f'{base_url}/{rel}'))
        else:
            for cat in ('logos', 'covers'):
                sub = img_dir / cat
                if sub.exists():
                    for p in sub.glob('*.jpg'):
                        slug = p.stem.replace('_logo', '').replace('_cover', '')
                        entries.append((slug, cat, f'{base_url}/{cat}/{p.name}'))
            gal = img_dir / 'gallery'
            if gal.exists():
                for sub in gal.iterdir():
                    if sub.is_dir():
                        for p in sorted(sub.glob('*.jpg')):
                            entries.append((sub.name, 'gallery', f'{base_url}/gallery/{sub.name}/{p.name}'))

        updated_logos = 0
        updated_covers = 0
        gallery_to_create = []
        bs_gallery_to_create = []
        existing_col_imgs = set(CollegeImage.objects.values_list('college_id', 'url'))
        existing_bs_imgs = set(BoardingSchoolImage.objects.values_list('school_id', 'url'))
        matched_slugs = set()

        for slug, cat, url in entries:
            key = slug.lower()
            col = colleges_by_slug.get(key)
            if col:
                matched_slugs.add(key)
                if cat == 'logos' and (overwrite or not col.logo_url):
                    col.logo_url = url
                    col.save(update_fields=['logo_url'])
                    updated_logos += 1
                elif cat == 'covers' and (overwrite or not col.cover_image_url):
                    col.cover_image_url = url
                    col.save(update_fields=['cover_image_url'])
                    updated_covers += 1
                elif cat == 'gallery' and (col.id, url) not in existing_col_imgs:
                    existing_col_imgs.add((col.id, url))
                    gallery_to_create.append(CollegeImage(college=col, kind='gallery', url=url))
                continue

            bs = schools_by_slug.get(key)
            if bs:
                matched_slugs.add(key)
                if cat == 'logos' and (overwrite or not bs.logo_url):
                    bs.logo_url = url
                    bs.save(update_fields=['logo_url'])
                    updated_logos += 1
                elif cat == 'covers' and (overwrite or not bs.cover_image_url):
                    bs.cover_image_url = url
                    bs.save(update_fields=['cover_image_url'])
                    updated_covers += 1
                elif cat == 'gallery' and (bs.id, url) not in existing_bs_imgs:
                    existing_bs_imgs.add((bs.id, url))
                    bs_gallery_to_create.append(BoardingSchoolImage(school=bs, kind='gallery', url=url))

        if gallery_to_create:
            CollegeImage.objects.bulk_create(gallery_to_create, batch_size=1000)
        if bs_gallery_to_create:
            BoardingSchoolImage.objects.bulk_create(bs_gallery_to_create, batch_size=1000)

        self.stdout.write(
            self.style.SUCCESS(
                f'Done! Matched {len(matched_slugs)} institutions | '
                f'Logos updated: {updated_logos} | Covers updated: {updated_covers} | '
                f'College gallery added: {len(gallery_to_create)} | Boarding gallery added: {len(bs_gallery_to_create)}'
            )
        )
