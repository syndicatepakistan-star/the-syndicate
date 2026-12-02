"""
Composite multi-color Thryon.otf neon titles onto blank cyberpunk thumbnails.
Each word gets a different neon color. Front-facing (straight) text.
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
BLANK_DIR = ASSETS / "thryon-blanks"
COMPOSED_DIR = ASSETS / "thryon-composed"

NEON = [
    (0, 255, 255),  # cyan
    (255, 0, 220),  # magenta
    (57, 255, 20),  # lime
    (255, 140, 0),  # orange
    (255, 40, 120),  # hot pink
    (160, 80, 255),  # purple
    (255, 230, 0),  # yellow
    (0, 200, 255),  # sky
    (255, 60, 60),  # red
    (0, 255, 180),  # mint
    (100, 140, 255),  # blue
    (255, 200, 50),  # gold
]

# Attached batch: remaining AI Content + Agentic modules
AI_CONTENT = [
    ("Viral 3D FERN Videos", "Viral 3D FERN Videos.jpg"),
    ("Viral Philosophy Videos", "Viral Philosophy Videos.jpg"),
    ("AI Motion Graphics", "AI Motion Graphics.jpg"),
    ("Banned Youtube Niches", "Banned Youtube Niches.jpg"),
    ("Creating Bulk Shorts", "Creating Bulk Shorts.jpg"),
    ("50 Faceless Niches", "50 Faceless Niches.jpg"),
    ("High RPM Finance Videos", "High RPM Finance Videos.jpg"),
    ("New Shorts Niche", "New Shorts Niche.jpg"),
    ("AI Workflow for Youtube", "AI Workflow for Youtube.jpg"),
    ("Viral Stickman Videos", "Viral Stickman Videos.jpg"),
    ("Viral Geography Videos", "Viral Geography Videos.jpg"),
]

AGENTIC = [
    ("N8N Alternatives", "N8N Alternatives.jpg"),
    ("Claude Marketing", "Claude-Marketing.jpg"),
    ("27 Claude Tips", "27 Claude Tips.jpg"),
    ("N8N Blog Writing Agent", "N8N Blog Writing Agent.jpg"),
    ("Vibe Coding Masterclass", "Vibe Coding Masterclass.jpg"),
    ("37 N8N Tips", "37 N8N Tips.jpg"),
    ("Automated Facless Shorts", "Automated Facless Shorts.jpg"),
    ("Claude Cowork Automations", "Claude Cowork Automations.jpg"),
    ("Build and Sell with Claude", "Build and Sell with Claude.jpg"),
]


def fit_font(draw: ImageDraw.ImageDraw, words: list[str], max_w: int, max_h: int) -> ImageFont.FreeTypeFont:
    # Binary search size so wrapped lines fit
    lo, hi = 28, 140
    best = ImageFont.truetype(str(THRYON), 64)
    while lo <= hi:
        mid = (lo + hi) // 2
        font = ImageFont.truetype(str(THRYON), mid)
        lines = wrap_words(draw, words, font, max_w)
        h = line_block_height(draw, lines, font, mid)
        w = max((draw.textbbox((0, 0), " ".join(line), font=font)[2] for line in lines), default=0)
        if w <= max_w and h <= max_h:
            best = font
            lo = mid + 1
        else:
            hi = mid - 1
    return best


def wrap_words(draw: ImageDraw.ImageDraw, words: list[str], font: ImageFont.ImageFont, max_w: int) -> list[list[str]]:
    lines: list[list[str]] = []
    cur: list[str] = []
    for w in words:
        trial = (cur + [w])
        tw = draw.textbbox((0, 0), " ".join(trial), font=font)[2]
        if cur and tw > max_w:
            lines.append(cur)
            cur = [w]
        else:
            cur = trial
    if cur:
        lines.append(cur)
    return lines


def line_block_height(draw: ImageDraw.ImageDraw, lines: list[list[str]], font: ImageFont.ImageFont, size: int) -> int:
    gap = max(8, size // 6)
    total = 0
    for i, line in enumerate(lines):
        bb = draw.textbbox((0, 0), " ".join(line), font=font)
        total += bb[3] - bb[1]
        if i < len(lines) - 1:
            total += gap
    return total


def draw_neon_word(base: Image.Image, text: str, xy: tuple[int, int], font: ImageFont.FreeTypeFont, color: tuple[int, int, int]):
    # Soft outer glow + hard core
    glow = Image.new("RGBA", base.size, (0, 0, 0, 0))
    g = ImageDraw.Draw(glow)
    for r, a in ((18, 50), (10, 90), (5, 140)):
        g.text(xy, text, font=font, fill=(*color, a))
        glow = glow.filter(ImageFilter.GaussianBlur(r))
    base.alpha_composite(glow)
    d = ImageDraw.Draw(base)
    # dark outline for readability
    x, y = xy
    for ox, oy in ((-2, 0), (2, 0), (0, -2), (0, 2), (-2, -2), (2, 2), (-2, 2), (2, -2)):
        d.text((x + ox, y + oy), text, font=font, fill=(0, 0, 0, 220))
    d.text(xy, text, font=font, fill=(*color, 255))


def compose(blank_path: Path, title: str, angle_deg: float, seed: int) -> Image.Image:
    random.seed(seed)
    img = Image.open(blank_path).convert("RGBA")
    W, H = img.size
    max_w = int(W * 0.88)
    max_h = int(H * 0.42)

    # Display text: keep $50k style readable
    display = title.upper() if not title.startswith("$") else title.upper()
    words = display.replace("  ", " ").split(" ")

    # Dark plate behind title so residual blank text never shows through
    plate = Image.new("RGBA", img.size, (0, 0, 0, 0))
    pd = ImageDraw.Draw(plate)
    cy = int(H * 0.42)
    pd.rounded_rectangle(
        (int(W * 0.03), cy - int(H * 0.28), int(W * 0.97), cy + int(H * 0.28)),
        radius=32,
        fill=(0, 0, 0, 185),
    )
    plate = plate.filter(ImageFilter.GaussianBlur(14))
    img.alpha_composite(plate)

    overlay = Image.new("RGBA", img.size, (0, 0, 0, 0))
    od = ImageDraw.Draw(overlay)
    font = fit_font(od, words, max_w, max_h)
    size = font.size
    gap = max(8, size // 6)
    space_w = od.textbbox((0, 0), " ", font=font)[2]

    lines = wrap_words(od, words, font, max_w)
    block_h = line_block_height(od, lines, font, size)
    y = int(H * 0.42 - block_h / 2)

    # Rotate palette per title so neighboring words are always distinct hues
    start = seed % len(NEON)
    palette = NEON[start:] + NEON[:start]

    word_i = 0
    for line in lines:
        line_w = sum(od.textbbox((0, 0), w, font=font)[2] for w in line) + space_w * (len(line) - 1)
        x = int((W - line_w) / 2)
        ascent = od.textbbox((0, 0), "Ay", font=font)[3]
        for w in line:
            color = palette[word_i % len(palette)]
            word_i += 1
            draw_neon_word(overlay, w, (x, y), font, color)
            x += od.textbbox((0, 0), w, font=font)[2] + space_w
        y += ascent + gap

    if abs(angle_deg) > 0.05:
        overlay = overlay.rotate(angle_deg, resample=Image.Resampling.BICUBIC, expand=False, fillcolor=(0, 0, 0, 0))

    img.alpha_composite(overlay)
    return img.convert("RGB")


def run_pack(jobs: list[tuple[str, str]], pack_prefix: str, dest_dir: Path, seed_base: int) -> tuple[int, list[str]]:
    ok = 0
    missing_blank: list[str] = []
    dest_dir.mkdir(parents=True, exist_ok=True)
    for idx, (title, fn) in enumerate(jobs):
        blank = ASSETS / f"{pack_prefix}_{fn}"
        if not blank.exists():
            blank = BLANK_DIR / f"{pack_prefix}_{fn}"
        if not blank.exists():
            missing_blank.append(str(ASSETS / f"{pack_prefix}_{fn}"))
            continue
        out = compose(blank, title, angle_deg=0, seed=seed_base + idx)
        out.save(COMPOSED_DIR / fn, quality=92, optimize=True)
        out.save(dest_dir / fn, quality=92, optimize=True)
        ok += 1
        print(f"OK {fn}")
    return ok, missing_blank


def main():
    assert THRYON.exists(), f"Missing font: {THRYON}"
    BLANK_DIR.mkdir(parents=True, exist_ok=True)
    COMPOSED_DIR.mkdir(parents=True, exist_ok=True)

    ok_ai, miss_ai = run_pack(AI_CONTENT, "0", OUT_AI, seed_base=5200)
    ok_ag, miss_ag = run_pack(AGENTIC, "1", OUT_AG, seed_base=6200)

    # Keep legacy spaced Claude Marketing path in sync with hyphenated catalog file
    hyphen = OUT_AG / "Claude-Marketing.jpg"
    spaced = OUT_AG / "Claude Marketing.jpg"
    if hyphen.exists():
        spaced.write_bytes(hyphen.read_bytes())
        print("OK Claude Marketing.jpg (mirror)")

    print(f"composed={ok_ai + ok_ag} missing_blanks={len(miss_ai) + len(miss_ag)}")
    for m in miss_ai + miss_ag:
        print("MISSING_BLANK", m)


if __name__ == "__main__":
    main()
