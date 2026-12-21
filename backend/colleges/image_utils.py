import io
import os
from pathlib import Path
from typing import Optional

from django.conf import settings
from PIL import Image, ImageDraw, ImageFont, ImageOps


def _load_font(px_size: int) -> ImageFont.FreeTypeFont | ImageFont.ImageFont:
    candidates = [
        'C:/Windows/Fonts/arialbd.ttf',
        'C:/Windows/Fonts/arial.ttf',
        '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',
        '/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf',
    ]
    for path in candidates:
        if os.path.exists(path):
            try:
                return ImageFont.truetype(path, max(12, px_size))
            except Exception:
                pass
    return ImageFont.load_default()


def _parse_hex_color(hex_color: str) -> tuple[int, int, int]:
    clean = (hex_color or '#ffffff').strip().lstrip('#')
    if len(clean) == 3:
        clean = ''.join(c * 2 for c in clean)
    if len(clean) != 6:
        return (255, 255, 255)
    try:
        return (int(clean[0:2], 16), int(clean[2:4], 16), int(clean[4:6], 16))
    except ValueError:
        return (255, 255, 255)


def open_sharp_image(src_path: str | Path, max_width: int = 1600) -> Image.Image:
    """Open image, fix EXIF orientation, and downscale only if larger than max_width using LANCZOS."""
    with Image.open(src_path) as im:
        im = ImageOps.exif_transpose(im)
        if im.mode not in ('RGB', 'RGBA'):
            im = im.convert('RGBA' if 'A' in im.getbands() else 'RGB')
        w, h = im.size
        if max_width > 0 and w > max_width:
            new_h = max(1, int(round(h * (max_width / float(w)))))
            im = im.resize((max_width, new_h), Image.Resampling.LANCZOS)
        return im.copy()


def apply_watermark(
    im: Image.Image,
    text: str = 'ADMISSIONQUEST',
    style: str = 'diagonal',
    color: str = '#ffffff',
    opacity: int = 60,
    size_pct: int = 70,
) -> Image.Image:
    """Apply crisp anti-aliased watermark text without degrading underlying photo sharpness."""
    wm_text = (text or '').strip()
    if not wm_text or opacity <= 0:
        return im

    base = im.convert('RGBA')
    w, h = base.size
    overlay = Image.new('RGBA', (w, h), (0, 0, 0, 0))
    draw = ImageDraw.Draw(overlay)

    alpha = max(10, min(255, int(round((opacity / 100.0) * 255))))
    r, g, b = _parse_hex_color(color)
    fill = (r, g, b, alpha)
    shadow_alpha = max(8, int(alpha * 0.45))
    shadow = (10, 20, 45, shadow_alpha)

    scale = max(25, min(140, int(size_pct or 70))) / 100.0
    font_px = max(14, int(round(min(w, h) * 0.065 * scale)))
    font = _load_font(font_px)

    bbox = draw.textbbox((0, 0), wm_text, font=font)
    tw = bbox[2] - bbox[0]
    th = bbox[3] - bbox[1]

    style_norm = (style or 'diagonal').strip().lower()
    if style_norm == 'diagonal':
        txt_layer = Image.new('RGBA', (tw + 24, th + 24), (0, 0, 0, 0))
        td = ImageDraw.Draw(txt_layer)
        td.text((13, 13), wm_text, font=font, fill=shadow)
        td.text((12, 12), wm_text, font=font, fill=fill)
        rotated = txt_layer.rotate(28, resample=Image.Resampling.BICUBIC, expand=True)
        rw, rh = rotated.size
        overlay.alpha_composite(rotated, (max(0, (w - rw) // 2), max(0, (h - rh) // 2)))
    elif style_norm == 'center':
        x = max(8, (w - tw) // 2)
        y = max(8, (h - th) // 2)
        draw.text((x + 1, y + 1), wm_text, font=font, fill=shadow)
        draw.text((x, y), wm_text, font=font, fill=fill)
    elif style_norm == 'bottom_left':
        x = max(14, int(w * 0.03))
        y = max(8, h - th - max(14, int(h * 0.04)))
        draw.text((x + 1, y + 1), wm_text, font=font, fill=shadow)
        draw.text((x, y), wm_text, font=font, fill=fill)
    else:
        # bottom_right or fallback
        x = max(8, w - tw - max(14, int(w * 0.03)))
        y = max(8, h - th - max(14, int(h * 0.04)))
        draw.text((x + 1, y + 1), wm_text, font=font, fill=shadow)
        draw.text((x, y), wm_text, font=font, fill=fill)

    composited = Image.alpha_composite(base, overlay)
    return composited.convert('RGB') if im.mode == 'RGB' else composited


def save_sharp_webp(im: Image.Image, dest_path: Path, quality: int = 85) -> int:
    dest_path.parent.mkdir(parents=True, exist_ok=True)
    out = im.convert('RGBA') if im.mode == 'RGBA' else im.convert('RGB')
    buf = io.BytesIO()
    out.save(buf, format='WEBP', quality=quality, method=4)
    data = buf.getvalue()
    dest_path.write_bytes(data)
    return len(data)


def get_watermark_params() -> Optional[dict]:
    try:
        from sections.models import WatermarkSettings
        ws = WatermarkSettings.objects.first()
        if not ws or not ws.enabled:
            return None
        return {
            'text': ws.text or 'ADMISSIONQUEST',
            'style': ws.style or 'diagonal',
            'color': ws.color or '#ffffff',
            'opacity': int(ws.opacity if ws.opacity is not None else 60),
            'size_pct': int(ws.size if ws.size is not None else 70),
        }
    except Exception:
        return {
            'text': 'ADMISSIONQUEST',
            'style': 'diagonal',
            'color': '#ffffff',
            'opacity': 60,
            'size_pct': 70,
        }


def originals_path_for(rel_media_path: str) -> Path:
    media_root = Path(settings.MEDIA_ROOT)
    return media_root / 'watermark_originals' / rel_media_path
