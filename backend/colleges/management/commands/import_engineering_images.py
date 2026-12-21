import csv
import re
from concurrent.futures import ThreadPoolExecutor, as_completed
from pathlib import Path

from django.conf import settings
from django.core.management.base import BaseCommand
from django.db import transaction

from colleges.image_utils import (
    apply_watermark,
    get_watermark_params,
    open_sharp_image,
    originals_path_for,
    save_sharp_webp,
)
from colleges.models import BoardingSchool, BoardingSchoolImage, College, CollegeImage


def _norm(s: str) -> str:
    return re.sub(r'[^a-z0-9]+', '', (s or '').lower())


class Command(BaseCommand):
    help = 'Import and sharply compress logos, covers, and gallery photos from manifest.csv into MEDIA_ROOT.'

    def add_arguments(self, parser):
        parser.add_argument(
            '--manifest',
            default=r'E:\bordingedu-projects\ADMISSIONQUEST-ALL-FILES\ENGINEERING-ALL-FILES\ALL-DATAS\IMAGES\manifest.csv',
            help='Path to manifest.csv',
        )
        parser.add_argument('--apply', action='store_true', help='Actually write compressed images and update DB.')
        parser.add_argument('--prepare-media', action='store_true', help='Compress & watermark images into MEDIA_ROOT without requiring DB connection.')
        parser.add_argument('--link-only', action='store_true', help='Link already-prepared MEDIA_ROOT files into PostgreSQL without re-compressing.')
        parser.add_argument('--no-watermark', action='store_true', help='Skip applying Super Admin watermark on covers/gallery.')
        parser.add_argument('--limit', type=int, default=0, help='Optional limit of rows to process (0 = all).')

    def handle(self, *args, **options):
        manifest_path = Path(options['manifest'])
        if not manifest_path.exists():
            self.stderr.write(self.style.ERROR(f'Manifest not found: {manifest_path}'))
            return

        apply_changes = bool(options['apply'])
        prepare_media = bool(options['prepare_media'])
        link_only = bool(options['link_only'])
        skip_wm = bool(options['no_watermark'])
        limit = int(options['limit'] or 0)

        colleges_by_slug = {}
        colleges_by_norm = {}
        schools_by_slug = {}
        schools_by_norm = {}

        if not prepare_media:
            for c in College.objects.all().only('id', 'slug', 'name'):
                colleges_by_slug[c.slug.lower()] = c
                colleges_by_norm[_norm(c.slug)] = c
                colleges_by_norm.setdefault(_norm(c.name), c)

            for s in BoardingSchool.objects.all().only('id', 'slug', 'name'):
                schools_by_slug[s.slug.lower()] = s
                schools_by_norm[_norm(s.slug)] = s
                schools_by_norm.setdefault(_norm(s.name), s)

        wm = None if skip_wm else (
            {'text': 'ADMISSIONQUEST', 'style': 'diagonal', 'color': '#ffffff', 'opacity': 60, 'size_pct': 70}
            if prepare_media
            else get_watermark_params()
        )
        media_root = Path(settings.MEDIA_ROOT)

        stats = {
            'total_rows': 0,
            'matched_college': 0,
            'matched_school': 0,
            'unmatched': 0,
            'missing_file': 0,
            'logos': 0,
            'covers': 0,
            'gallery': 0,
            'original_bytes': 0,
            'compressed_bytes': 0,
            'errors': 0,
        }
        unmatched_slugs = set()

        with manifest_path.open('r', encoding='utf-8-sig', newline='') as f:
            reader = csv.DictReader(f)
            rows = list(reader)

        if limit > 0:
            rows = rows[:limit]

        self.stdout.write(f"Loaded {len(rows)} manifest rows | mode={'PREPARE-MEDIA' if prepare_media else 'LINK-ONLY' if link_only else 'APPLY' if apply_changes else 'DRY-RUN'}")

        if prepare_media:
            def _prep_one(row):
                raw_slug = (row.get('college_slug') or '').strip()
                cat = (row.get('category') or '').strip().lower()
                src_file = Path((row.get('file_path') or '').strip())
                if not src_file.exists():
                    return ('missing', 0, 0, cat)
                slug_key = raw_slug.lower()
                orig_size = src_file.stat().st_size
                if cat in ('logos', 'logo'):
                    rel_path = f'logos/{slug_key}_logo.webp'
                    dest = media_root / rel_path
                    if dest.exists():
                        return ('ok', orig_size, dest.stat().st_size, 'logos')
                    im = open_sharp_image(src_file, max_width=512)
                    out_bytes = save_sharp_webp(im, dest, quality=88)
                    return ('ok', orig_size, out_bytes, 'logos')
                elif cat in ('covers', 'cover'):
                    rel_path = f'covers/{slug_key}_cover.webp'
                    dest = media_root / rel_path
                    orig_dest = originals_path_for(rel_path)
                    if dest.exists() and orig_dest.exists():
                        return ('ok', orig_size, dest.stat().st_size, 'covers')
                    im = open_sharp_image(src_file, max_width=1600)
                    save_sharp_webp(im, orig_dest, quality=85)
                    final_im = apply_watermark(im, **wm) if wm else im
                    out_bytes = save_sharp_webp(final_im, dest, quality=85)
                    return ('ok', orig_size, out_bytes, 'covers')
                else:
                    rel_path = f'gallery/{slug_key}/{src_file.stem}.webp'
                    dest = media_root / rel_path
                    orig_dest = originals_path_for(rel_path)
                    if dest.exists() and orig_dest.exists():
                        return ('ok', orig_size, dest.stat().st_size, 'gallery')
                    im = open_sharp_image(src_file, max_width=1600)
                    save_sharp_webp(im, orig_dest, quality=85)
                    final_im = apply_watermark(im, **wm) if wm else im
                    out_bytes = save_sharp_webp(final_im, dest, quality=85)
                    return ('ok', orig_size, out_bytes, 'gallery')

            with ThreadPoolExecutor(max_workers=8) as pool:
                futs = [pool.submit(_prep_one, r) for r in rows]
                for i, fut in enumerate(as_completed(futs), start=1):
                    stats['total_rows'] += 1
                    try:
                        status_k, ob, cb, c_k = fut.result()
                        if status_k == 'missing':
                            stats['missing_file'] += 1
                        else:
                            stats[c_k] += 1
                            stats['original_bytes'] += ob
                            stats['compressed_bytes'] += cb
                    except Exception:
                        stats['errors'] += 1
                    if i % 2000 == 0:
                        self.stdout.write(f'Prepared {i}/{len(rows)}...', ending='\n')
                        self.stdout.flush()
            self.stdout.write(self.style.SUCCESS(f'Summary: {stats}'))
            return

        for idx, row in enumerate(rows, start=1):
            stats['total_rows'] += 1
            raw_slug = (row.get('college_slug') or '').strip()
            cat = (row.get('category') or '').strip().lower()
            src_file = Path((row.get('file_path') or '').strip())
            if not link_only and not src_file.exists():
                stats['missing_file'] += 1
                continue

            slug_key = raw_slug.lower()
            norm_key = _norm(raw_slug)

            if prepare_media:
                college = None
                school = None
                target_slug = slug_key
            else:
                college = colleges_by_slug.get(slug_key) or colleges_by_norm.get(norm_key)
                school = None if college else (schools_by_slug.get(slug_key) or schools_by_norm.get(norm_key))
                if not college and not school:
                    stats['unmatched'] += 1
                    unmatched_slugs.add(raw_slug)
                    continue
                target_slug = college.slug if college else school.slug

            if college:
                stats['matched_college'] += 1
            elif school:
                stats['matched_school'] += 1

            if cat in ('logos', 'logo'):
                stats['logos'] += 1
            elif cat in ('covers', 'cover'):
                stats['covers'] += 1
            else:
                stats['gallery'] += 1

            if not apply_changes and not prepare_media and not link_only:
                continue

            try:
                if prepare_media or (apply_changes and not link_only):
                    orig_size = src_file.stat().st_size
                    stats['original_bytes'] += orig_size

                if cat in ('logos', 'logo'):
                    rel_dir = 'logos' if (college or prepare_media) else 'school_logos'
                    rel_path = f'{rel_dir}/{target_slug}_logo.webp'
                    if link_only:
                        if not (media_root / rel_path).exists():
                            alt = f'{rel_dir}/{slug_key}_logo.webp'
                            if (media_root / alt).exists():
                                rel_path = alt
                            else:
                                stats['missing_file'] += 1
                                continue
                    else:
                        im = open_sharp_image(src_file, max_width=512)
                        out_bytes = save_sharp_webp(im, media_root / rel_path, quality=88)
                        stats['compressed_bytes'] += out_bytes
                    if not prepare_media:
                        if college:
                            College.objects.filter(pk=college.pk).update(logo=rel_path, logo_url=f'/media/{rel_path}')
                        else:
                            BoardingSchool.objects.filter(pk=school.pk).update(logo=rel_path, logo_url=f'/media/{rel_path}')

                elif cat in ('covers', 'cover'):
                    rel_dir = 'covers' if (college or prepare_media) else 'school_covers'
                    rel_path = f'{rel_dir}/{target_slug}_cover.webp'
                    if link_only:
                        if not (media_root / rel_path).exists():
                            alt = f'{rel_dir}/{slug_key}_cover.webp'
                            if (media_root / alt).exists():
                                rel_path = alt
                            else:
                                stats['missing_file'] += 1
                                continue
                    else:
                        im = open_sharp_image(src_file, max_width=1600)
                        save_sharp_webp(im, originals_path_for(rel_path), quality=85)
                        final_im = apply_watermark(im, **wm) if wm else im
                        out_bytes = save_sharp_webp(final_im, media_root / rel_path, quality=85)
                        stats['compressed_bytes'] += out_bytes
                    if not prepare_media:
                        if college:
                            College.objects.filter(pk=college.pk).update(cover_image=rel_path, cover_image_url=f'/media/{rel_path}')
                        else:
                            BoardingSchool.objects.filter(pk=school.pk).update(cover_image=rel_path, cover_image_url=f'/media/{rel_path}')

                else:
                    rel_dir = 'gallery' if (college or prepare_media) else 'school_gallery'
                    stem = src_file.stem
                    rel_path = f'{rel_dir}/{target_slug}/{stem}.webp'
                    if link_only:
                        if not (media_root / rel_path).exists():
                            alt = f'{rel_dir}/{slug_key}/{stem}.webp'
                            if (media_root / alt).exists():
                                rel_path = alt
                            else:
                                stats['missing_file'] += 1
                                continue
                    else:
                        im = open_sharp_image(src_file, max_width=1600)
                        save_sharp_webp(im, originals_path_for(rel_path), quality=85)
                        final_im = apply_watermark(im, **wm) if wm else im
                        out_bytes = save_sharp_webp(final_im, media_root / rel_path, quality=85)
                        stats['compressed_bytes'] += out_bytes
                    if not prepare_media:
                        if college:
                            CollegeImage.objects.update_or_create(
                                college=college,
                                url=f'/media/{rel_path}',
                                defaults={'kind': 'gallery', 'image': rel_path, 'caption': college.name},
                            )
                        else:
                            BoardingSchoolImage.objects.update_or_create(
                                school=school,
                                url=f'/media/{rel_path}',
                                defaults={'kind': 'gallery', 'image': rel_path, 'caption': school.name},
                            )

                if idx % 500 == 0:
                    self.stdout.write(f'Processed {idx}/{len(rows)} rows...')
            except Exception as exc:
                stats['errors'] += 1
                if stats['errors'] <= 10:
                    self.stderr.write(f'Error on {raw_slug} ({src_file}): {exc}')

        self.stdout.write(self.style.SUCCESS(f'Summary: {stats}'))
        if unmatched_slugs:
            sample = sorted(unmatched_slugs)[:20]
            self.stdout.write(f'Unique unmatched slugs ({len(unmatched_slugs)}). Sample: {sample}')
