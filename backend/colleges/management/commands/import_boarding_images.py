import csv
from pathlib import Path
from django.core.management.base import BaseCommand
from django.core.cache import cache
from django.conf import settings
from colleges.models import BoardingSchool, BoardingSchoolImage


class Command(BaseCommand):
    help = "Import compressed boarding school cover and gallery images from boarding_manifest.csv"

    def add_arguments(self, parser):
        parser.add_argument(
            "--manifest",
            default=str(Path(settings.BASE_DIR) / "boarding_manifest.csv"),
            help="Path to boarding_manifest.csv",
        )

    def handle(self, *args, **options):
        manifest_path = Path(options["manifest"])
        if not manifest_path.exists():
            self.stderr.write(self.style.ERROR(f"Manifest not found: {manifest_path}"))
            return

        updated = 0
        gallery_added = 0
        missing = 0

        with open(manifest_path, "r", encoding="utf-8") as f:
            reader = csv.DictReader(f)
            for row in reader:
                slug = (row.get("slug") or "").strip()
                cover_url = (row.get("cover_url") or "").strip()
                gallery_raw = (row.get("gallery_urls") or "").strip()
                if not slug:
                    continue

                school = BoardingSchool.objects.filter(slug=slug).first()
                if not school:
                    missing += 1
                    continue

                if cover_url:
                    school.cover_image_url = cover_url
                    school.save(update_fields=["cover_image_url"])

                if gallery_raw:
                    urls = [u.strip() for u in gallery_raw.split("|") if u.strip()]
                    existing = set(
                        BoardingSchoolImage.objects.filter(school=school).values_list("image_url", flat=True)
                    )
                    new_objs = [
                        BoardingSchoolImage(school=school, image_url=u, caption=f"{school.name} Campus")
                        for u in urls
                        if u not in existing
                    ]
                    if new_objs:
                        BoardingSchoolImage.objects.bulk_create(new_objs)
                        gallery_added += len(new_objs)

                updated += 1

        cache.clear()
        self.stdout.write(
            self.style.SUCCESS(
                f"Done! Updated {updated} boarding schools, added {gallery_added} gallery images, missing slugs: {missing}."
            )
        )
