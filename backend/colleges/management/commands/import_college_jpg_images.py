import json
from pathlib import Path
from django.core.management.base import BaseCommand
from django.db import transaction
from colleges.models import College


class Command(BaseCommand):
    help = "Update College cover_image_url and logo_url from college_images_import.json"

    def add_arguments(self, parser):
        default_json = Path(__file__).resolve().parents[2] / "data" / "college_images_import.json"
        parser.add_argument("--json", default=str(default_json), help="Path to college_images_import.json")

    @transaction.atomic
    def handle(self, *args, **options):
        json_path = Path(options["json"])
        if not json_path.exists():
            self.stderr.write(self.style.ERROR(f"Missing {json_path}"))
            return

        rows = json.loads(json_path.read_text(encoding="utf-8-sig"))
        by_slug = {}
        for r in rows:
            slug = str(r.get("slug") or "").strip()
            kind = str(r.get("kind") or "").strip()
            rel_url = str(r.get("rel_url") or "").strip()
            if not slug or not rel_url:
                continue
            by_slug.setdefault(slug, {})[kind] = rel_url

        updated = 0
        for slug, urls in by_slug.items():
            col = College.objects.filter(slug=slug).first()
            if not col:
                continue
            fields = []
            if urls.get("cover") and col.cover_image_url != urls["cover"]:
                col.cover_image_url = urls["cover"]
                fields.append("cover_image_url")
            if urls.get("logo") and col.logo_url != urls["logo"]:
                col.logo_url = urls["logo"]
                fields.append("logo_url")
            if fields:
                col.save(update_fields=fields)
                updated += 1

        self.stdout.write(self.style.SUCCESS(f"Updated {updated} colleges with compressed JPG URLs."))
