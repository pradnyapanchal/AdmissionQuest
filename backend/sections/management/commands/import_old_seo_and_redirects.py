import json
from pathlib import Path
from django.core.management.base import BaseCommand
from django.db import transaction
from sections.models import ListingPageSEO, SlugRedirect


class Command(BaseCommand):
    help = "Import legacy AdmissionQuest 867 state/city SEO pages and 31 301-redirect rules."

    def add_arguments(self, parser):
        default_data_dir = Path(__file__).resolve().parents[2] / "data"
        parser.add_argument(
            "--seo-json",
            default=str(default_data_dir / "seo_pages_867.json"),
            help="Path to seo_pages_867.json",
        )
        parser.add_argument(
            "--redirects-json",
            default=str(default_data_dir / "redirects_301.json"),
            help="Path to redirects_301.json",
        )

    @transaction.atomic
    def handle(self, *args, **options):
        seo_path = Path(options["seo_json"])
        redirects_path = Path(options["redirects_json"])

        if not seo_path.exists():
            self.stderr.write(self.style.ERROR(f"Missing {seo_path}"))
            return
        if not redirects_path.exists():
            self.stderr.write(self.style.ERROR(f"Missing {redirects_path}"))
            return

        seo_items = json.loads(seo_path.read_text(encoding="utf-8-sig"))
        redirect_items = json.loads(redirects_path.read_text(encoding="utf-8-sig"))

        seo_created = 0
        seo_updated = 0
        for item in seo_items:
            _, created = ListingPageSEO.objects.update_or_create(
                page_key=item["page_key"][:120],
                defaults={
                    "url_path": item["url_path"][:255],
                    "live_href": item["live_href"][:255],
                    "status": item.get("status", "published"),
                    "city": item.get("city", "")[:120],
                    "state": item.get("state", "")[:120],
                    "institution_type": item.get("institution_type", "")[:64],
                    "h1": item.get("h1", "")[:255],
                    "seo_title": item.get("seo_title", "")[:255],
                    "seo_description": item.get("seo_description", ""),
                    "focus_keyword": item.get("focus_keyword", "")[:150],
                    "canonical_url": item.get("canonical_url", "")[:500],
                    "meta_robots": item.get("meta_robots", "index, follow")[:64],
                },
            )
            if created:
                seo_created += 1
            else:
                seo_updated += 1

        red_created = 0
        red_updated = 0
        for r in redirect_items:
            _, created = SlugRedirect.objects.update_or_create(
                old_path=r["old_path"][:500],
                defaults={
                    "new_path": r["new_path"][:500],
                    "status_code": int(r.get("status_code", 301)),
                },
            )
            if created:
                red_created += 1
            else:
                red_updated += 1

        self.stdout.write(
            self.style.SUCCESS(
                f"Done! ListingPageSEO: {seo_created} created, {seo_updated} updated. "
                f"SlugRedirect: {red_created} created, {red_updated} updated."
            )
        )
