from pathlib import Path
from django.conf import settings
from django.core.management.base import BaseCommand

from colleges.image_utils import apply_watermark, open_sharp_image, originals_path_for, save_sharp_webp
from colleges.models import BoardingSchool, BoardingSchoolImage
from sections.models import WatermarkSettings


class Command(BaseCommand):
    help = "Apply active Super Admin watermark to all BoardingSchool covers and gallery images."

    def handle(self, *args, **options):
        obj, _ = WatermarkSettings.objects.get_or_create(id=1)
        media_root = Path(settings.MEDIA_ROOT)

        rel_targets = []
        seen = set()

        def add_rel(raw_val):
            s = str(raw_val or "").strip()
            if not s or s.startswith("http://") or s.startswith("https://"):
                return
            if s.startswith("/media/"):
                s = s[len("/media/") :]
            s = s.lstrip("/")
            if s and s not in seen:
                seen.add(s)
                rel_targets.append(s)

        for b in BoardingSchool.objects.only("cover_image", "cover_image_url"):
            add_rel(b.cover_image)
            add_rel(b.cover_image_url)
        for bi in BoardingSchoolImage.objects.exclude(kind="logo").only("image", "url"):
            add_rel(bi.image)
            add_rel(bi.url)

        processed = 0
        skipped = 0
        for rel_path in rel_targets:
            live_file = media_root / rel_path
            orig_file = originals_path_for(rel_path)
            if not live_file.exists() and not orig_file.exists():
                skipped += 1
                continue
            try:
                if not orig_file.exists() and live_file.exists():
                    im_orig = open_sharp_image(live_file, max_width=1600)
                    save_sharp_webp(im_orig, orig_file, quality=85)
                src = orig_file if orig_file.exists() else live_file
                im = open_sharp_image(src, max_width=1600)
                stamped = (
                    apply_watermark(
                        im,
                        text=obj.text or "ADMISSIONQUEST",
                        style=obj.style or "diagonal",
                        color=obj.color or "#ffffff",
                        opacity=int(obj.opacity if obj.opacity is not None else 60),
                        size_pct=int(obj.size if obj.size is not None else 70),
                    )
                    if obj.enabled
                    else im
                )
                save_sharp_webp(stamped, live_file, quality=85)
                processed += 1
            except Exception as exc:
                skipped += 1
                self.stderr.write(f"Failed {rel_path}: {exc}")

        self.stdout.write(
            self.style.SUCCESS(
                f"Done! Watermarked {processed} boarding school images (skipped {skipped}, total targets {len(rel_targets)})."
            )
        )
