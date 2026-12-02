"""
Recompose 5 thumbs with Thryon.otf — text lifted higher so bottom line stays readable.
"""
from __future__ import annotations

import random
from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = Path(r"f:\Subhan\The Syndicate Website\Frontend-Dashboard")
THRYON = ROOT / "src" / "assets" / "fonts" / "Thryon.otf"
OUT_AI = ROOT / "public" / "assets" / "programs" / "packs courses" / "ai content automation"
OUT_AG = ROOT / "public" / "assets" / "programs" / "packs courses" / "agentic ai"
ASSETS = Path(r"C:\Users\syndi\.cursor\projects\f-Subhan-The-Syndicate-Website\assets")
COMPOSED = ASSETS / "thryon-composed-fixed"

NEON = [
    (0, 255, 255),
    (255, 0, 220),
    (57, 255, 20),
    (255, 140, 0),
    (255, 40, 120),
    (160, 80, 255),
    (255, 230, 0),
    (0, 200, 255),
    (255, 60, 60),
    (0, 255, 180),
    (100, 140, 255),
    (255, 200, 50),
]

# title, filename, blank prefix, dest, forced line breaks (uppercased words)
JOBS = [
    (
        "Agentic Workflow for Businesses",
        "Agentic Workflow for Businesses.jpg",
        "1",
        OUT_AG,
        [["AGENTIC", "WORKFLOW"], ["FOR", "BUSINESSES"]],
    ),
    (
        "Step by Step Youtube Automation",
        "Step by Step Youtube Automation.jpg",
        "0",
        OUT_AI,
        [["STEP", "BY", "STEP"], ["YOUTUBE"], ["AUTOMATION"]],
    ),
    (
        "Viral AI 3D Documentary Videos",
        "Viral AI 3D Documentary Videos.jpg",
        "0",
        OUT_AI,
        [["VIRAL", "AI", "3D"], ["DOCUMENTARY"], ["VIDEOS"]],
    ),
    (
        "Viral Life Advice Videos",
        "Viral Life Advice Videos.jpg",
        "0",
        OUT_AI,
        [["VIRAL", "LIFE"], ["ADVICE", "VIDEOS"]],
    ),
    (
        "Viral Inspirational Videos",
        "Viral Inspirational Videos.jpg",
        "0",
        OUT_AI,
        [["VIRAL"], ["INSPIRATIONAL"], ["VIDEOS"]],
    ),
]


def resolve_blank(prefix: str, fn: str) -> Path | None:
    stem = Path(fn).stem
    # newest matching blank first
    cands = sorted(ASSETS.glob(f"{prefix}_{stem}*.jpg"), key=lambda p: p.stat().st_mtime, reverse=True)
    for c in cands:
        # prefer pure blanks (named with prefix_), skip composed pack dumps without prefix if any
        return c
    exact = ASSETS / f"{prefix}_{fn}"
    return exact if exact.exists() else None


def wrap_words(draw, words, font, max_w):
    lines, cur = [], []
    for w in words:
        trial = cur + [w]
        tw = draw.textbbox((0, 0), " ".join(trial), font=font)[2]
        if cur and tw > max_w:
            lines.append(cur)
            cur = [w]
        else:
            cur = trial
    if cur:
        lines.append(cur)
    return lines


def block_height(draw, lines, font, size):
    gap = max(6, size // 7)
    total = 0
    for i, line in enumerate(lines):
        bb = draw.textbbox((0, 0), " ".join(line), font=font)
        total += bb[3] - bb[1]
        if i < len(lines) - 1:
            total += gap
    return total


def fit_font(draw, words, max_w, max_h):
    lo, hi = 30, 120
    best = ImageFont.truetype(str(THRYON), 56)
    while lo <= hi:
        mid = (lo + hi) // 2
        font = ImageFont.truetype(str(THRYON), mid)
        lines = wrap_words(draw, words, font, max_w)
        h = block_height(draw, lines, font, mid)
        w = max((draw.textbbox((0, 0), " ".join(line), font=font)[2] for line in lines), default=0)
        if w <= max_w and h <= max_h:
            best = font
            lo = mid + 1
        else:
            hi = mid - 1
    return best


def draw_neon_word(base, text, xy, font, color):
    glow = Image.new("RGBA", base.size, (0, 0, 0, 0))
    g = ImageDraw.Draw(glow)
    for r, a in ((18, 50), (10, 95), (5, 145)):
        g.text(xy, text, font=font, fill=(*color, a))
        glow = glow.filter(ImageFilter.GaussianBlur(r))
    base.alpha_composite(glow)
    d = ImageDraw.Draw(base)
    x, y = xy
    for ox, oy in ((-2, 0), (2, 0), (0, -2), (0, 2), (-2, -2), (2, 2), (-2, 2), (2, -2)):
        d.text((x + ox, y + oy), text, font=font, fill=(0, 0, 0, 230))
    d.text(xy, text, font=font, fill=(*color, 255))


def fit_font_for_lines(draw, lines, max_w, max_h):
    flat = [w for line in lines for w in line]
    return fit_font(draw, flat, max_w, max_h)


def compose(blank: Path, lines: list[list[str]], seed: int) -> Image.Image:
    random.seed(seed)
    img = Image.open(blank).convert("RGBA")
    W, H = img.size

    # Upper band only — clears desks / heads / walkways at bottom
    max_w = int(W * 0.92)
    max_h = int(H * 0.28)
    top_pad = int(H * 0.08)
    bottom_limit = int(H * 0.44)

    # Heavy plate kills any leftover blank title text and boosts contrast
    plate = Image.new("RGBA", img.size, (0, 0, 0, 0))
    pd = ImageDraw.Draw(plate)
    pd.rounded_rectangle(
        (int(W * 0.01), int(H * 0.04), int(W * 0.99), int(H * 0.50)),
        radius=24,
        fill=(0, 0, 0, 215),
    )
    plate = plate.filter(ImageFilter.GaussianBlur(18))
    img.alpha_composite(plate)

    overlay = Image.new("RGBA", img.size, (0, 0, 0, 0))
    od = ImageDraw.Draw(overlay)
    font = fit_font_for_lines(od, lines, max_w, max_h)
    # Re-fit against the forced lines specifically
    lo, hi = 28, 110
    best = font
    while lo <= hi:
        mid = (lo + hi) // 2
        f = ImageFont.truetype(str(THRYON), mid)
        h = block_height(od, lines, f, mid)
        w = max(
            (
                sum(od.textbbox((0, 0), ww, font=f)[2] for ww in line)
                + (od.textbbox((0, 0), " ", font=f)[2] * max(0, len(line) - 1))
                for line in lines
            ),
            default=0,
        )
        if w <= max_w and h <= max_h and (top_pad + h) <= bottom_limit:
            best = f
            lo = mid + 1
        else:
            hi = mid - 1
    font = best
    size = font.size
    gap = max(6, size // 8)
    space_w = od.textbbox((0, 0), " ", font=font)[2]
    block_h = block_height(od, lines, font, size)

    y = top_pad + max(0, (bottom_limit - top_pad - block_h) // 3)  # bias upward
    if y + block_h > bottom_limit:
        y = max(top_pad, bottom_limit - block_h)

    start = seed % len(NEON)
    palette = NEON[start:] + NEON[:start]

    word_i = 0
    for line in lines:
        line_w = sum(od.textbbox((0, 0), w, font=font)[2] for w in line) + space_w * (len(line) - 1)
        x = (W - line_w) // 2
        ascent = od.textbbox((0, 0), "Ay", font=font)[3]
        for w in line:
            color = palette[word_i % len(palette)]
            word_i += 1
            draw_neon_word(overlay, w, (x, y), font, color)
            x += od.textbbox((0, 0), w, font=font)[2] + space_w
        y += ascent + gap

    img.alpha_composite(overlay)
    return img.convert("RGB")


def main():
    assert THRYON.exists(), f"Missing {THRYON}"
    COMPOSED.mkdir(parents=True, exist_ok=True)

    ok = 0
    for idx, (title, fn, prefix, dest, lines) in enumerate(JOBS):
        blank = resolve_blank(prefix, fn)
        if blank is None:
            print("MISSING_BLANK", fn)
            continue
        out = compose(blank, lines, seed=9200 + idx)
        dest.mkdir(parents=True, exist_ok=True)
        out.save(COMPOSED / fn, quality=93, optimize=True)
        out.save(dest / fn, quality=93, optimize=True)
        updated = dest / "updated"
        if updated.is_dir():
            out.save(updated / fn, quality=93, optimize=True)
        print(f"OK {title} blank={blank.name}")
        ok += 1
    print(f"composed={ok}")


if __name__ == "__main__":
    main()
