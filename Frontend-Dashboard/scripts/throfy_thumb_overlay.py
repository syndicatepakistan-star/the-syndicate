"""
Composite multi-color Throfy.otf neon titles onto blank Agentic cyberpunk thumbs.
Front-facing text, border glow, light glitch accents. One distinct neon per word.
"""
from __future__ import annotations

import random
from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter, ImageFont, ImageChops

ROOT = Path(r"f:\Subhan\The Syndicate Website\Frontend-Dashboard")
THROFY = ROOT / "src" / "assets" / "fonts" / "Throfy.otf"
# Throfy demo lacks digits / $ / + — fall back to Thryon for those words
THRYON = ROOT / "src" / "assets" / "fonts" / "Thryon.otf"
OUT_AG = ROOT / "public" / "assets" / "programs" / "packs courses" / "agentic ai"
ASSETS = Path(r"C:\Users\syndi\.cursor\projects\f-Subhan-The-Syndicate-Website\assets")
COMPOSED_DIR = ASSETS / "throfy-composed"
FALLBACK_CHARS = set("$+0123456789")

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

AGENTIC = [
    ("N8N Whatsapp Agent", "N8N Whatsapp Agent.jpg"),
    ("Hidden Claude Code Skills", "Hidden Claude Code Skills.jpg"),
    ("$50k+ App Ideas", "$50k+ App Ideas.jpg"),
    ("Claude and N8N Comparison", "Claude and N8N Comparison.jpg"),
    ("Claude Memory Change", "Claude Memory Change.jpg"),
    ("N8N Web Scraping", "N8N Web Scraping.jpg"),
    ("Antigravity Complete Course", "Antigravity Complete Course.jpg"),
    ("Claude Code Advanced Course", "Claude Code Advanced Course.jpg"),
    ("Claude Website Hacks", "Claude Website Hacks.jpg"),
    ("Fixing Claude Context", "Fixing Claude Context.jpg"),
    ("Build a Rag Agent", "Build a Rag Agent.jpg"),
    ("Youtube Automations", "Youtube Automations.jpg"),
    ("N8N Blogging Automation", "N8N Blogging Automation.jpg"),
    ("N8N MCP Servers", "N8N MCP Servers.jpg"),
    ("Gmail Automation", "Gmail Automation.jpg"),
    ("Agentic Workflow for Businesses", "Agentic Workflow for Businesses.jpg"),
]


def needs_fallback(word: str) -> bool:
    return any(ch in FALLBACK_CHARS for ch in word)


def font_for_word(word: str, size: int) -> ImageFont.FreeTypeFont:
    path = THRYON if needs_fallback(word) else THROFY
    return ImageFont.truetype(str(path), size)


def measure_word(draw: ImageDraw.ImageDraw, word: str, size: int) -> tuple[int, int]:
    font = font_for_word(word, size)
    bb = draw.textbbox((0, 0), word, font=font)
    return bb[2] - bb[0], bb[3] - bb[1]


def wrap_words(draw: ImageDraw.ImageDraw, words: list[str], size: int, max_w: int) -> list[list[str]]:
    lines: list[list[str]] = []
    cur: list[str] = []
    space = measure_word(draw, " ", size)[0] or max(8, size // 5)
    for w in words:
        trial = cur + [w]
        tw = sum(measure_word(draw, x, size)[0] for x in trial) + space * (len(trial) - 1)
        if cur and tw > max_w:
            lines.append(cur)
            cur = [w]
        else:
            cur = trial
    if cur:
        lines.append(cur)
    return lines


def line_block_height(draw: ImageDraw.ImageDraw, lines: list[list[str]], size: int) -> int:
    gap = max(10, size // 5)
    total = 0
    for i, line in enumerate(lines):
        total += max((measure_word(draw, w, size)[1] for w in line), default=size)
        if i < len(lines) - 1:
            total += gap
    return total


def fit_size(draw: ImageDraw.ImageDraw, words: list[str], max_w: int, max_h: int) -> int:
    lo, hi = 36, 168
    best = 72
    while lo <= hi:
        mid = (lo + hi) // 2
        lines = wrap_words(draw, words, mid, max_w)
        h = line_block_height(draw, lines, mid)
        space = measure_word(draw, " ", mid)[0] or max(8, mid // 5)
        w = 0
        for line in lines:
            lw = sum(measure_word(draw, x, mid)[0] for x in line) + space * (len(line) - 1)
            w = max(w, lw)
        if w <= max_w and h <= max_h:
            best = mid
            lo = mid + 1
        else:
            hi = mid - 1
    return best


def draw_neon_word(base: Image.Image, text: str, xy: tuple[int, int], font: ImageFont.FreeTypeFont, color: tuple[int, int, int]):
    """Border glow + dark stroke + bright fill."""
    glow = Image.new("RGBA", base.size, (0, 0, 0, 0))
    g = ImageDraw.Draw(glow)
    for r, a in ((22, 45), (12, 85), (6, 140)):
        g.text(xy, text, font=font, fill=(*color, a))
        glow = glow.filter(ImageFilter.GaussianBlur(r))
    base.alpha_composite(glow)

    d = ImageDraw.Draw(base)
    x, y = xy
    # Thick dark border for readability
    for ox, oy in (
        (-3, 0), (3, 0), (0, -3), (0, 3),
        (-3, -3), (3, 3), (-3, 3), (3, -3),
        (-2, -3), (2, -3), (-2, 3), (2, 3),
        (-3, -2), (3, -2), (-3, 2), (3, 2),
    ):
        d.text((x + ox, y + oy), text, font=font, fill=(0, 0, 0, 230))
    # Colored border ring
    for ox, oy in ((-2, 0), (2, 0), (0, -2), (0, 2), (-1, -2), (1, 2), (-2, 1), (2, -1)):
        d.text((x + ox, y + oy), text, font=font, fill=(*color, 200))
    d.text(xy, text, font=font, fill=(255, 255, 255, 245))
    # Soft color wash on fill
    wash = Image.new("RGBA", base.size, (0, 0, 0, 0))
    ImageDraw.Draw(wash).text(xy, text, font=font, fill=(*color, 90))
    base.alpha_composite(wash)


def apply_light_glitch(overlay: Image.Image, seed: int) -> Image.Image:
    """Few light RGB-shift + slice glitches on the text layer only."""
    random.seed(seed)
    w, h = overlay.size
    out = overlay.copy()

    # Mild chromatic aberration
    r, g, b, a = out.split()
    shift = random.randint(2, 4)
    r = ImageChops.offset(r, shift, 0)
    b = ImageChops.offset(b, -shift, 0)
    out = Image.merge("RGBA", (r, g, b, a))

    # 2–3 thin horizontal slice offsets
    n_slices = random.randint(2, 3)
    for _ in range(n_slices):
        y0 = random.randint(int(h * 0.25), int(h * 0.75))
        sh = random.randint(3, 8)
        dx = random.choice([-14, -10, -7, 7, 10, 14])
        band = out.crop((0, y0, w, min(h, y0 + sh)))
        clear = Image.new("RGBA", band.size, (0, 0, 0, 0))
        out.paste(clear, (0, y0))
        out.paste(band, (dx, y0), band)

    return out


def compose(blank_path: Path, title: str, seed: int) -> Image.Image:
    random.seed(seed)
    img = Image.open(blank_path).convert("RGBA")
    W, H = img.size
    max_w = int(W * 0.90)
    max_h = int(H * 0.44)

    display = title.upper()
    words = display.replace("  ", " ").split(" ")

    plate = Image.new("RGBA", img.size, (0, 0, 0, 0))
    pd = ImageDraw.Draw(plate)
    cy = int(H * 0.40)
    pd.rounded_rectangle(
        (int(W * 0.03), cy - int(H * 0.28), int(W * 0.97), cy + int(H * 0.28)),
        radius=32,
        fill=(0, 0, 0, 175),
    )
    plate = plate.filter(ImageFilter.GaussianBlur(14))
    img.alpha_composite(plate)

    overlay = Image.new("RGBA", img.size, (0, 0, 0, 0))
    od = ImageDraw.Draw(overlay)
    size = fit_size(od, words, max_w, max_h)
    gap = max(10, size // 5)
    space_w = measure_word(od, " ", size)[0] or max(8, size // 5)

    lines = wrap_words(od, words, size, max_w)
    block_h = line_block_height(od, lines, size)
    y = int(H * 0.40 - block_h / 2)

    start = seed % len(NEON)
    palette = NEON[start:] + NEON[:start]

    word_i = 0
    for line in lines:
        line_w = sum(measure_word(od, w, size)[0] for w in line) + space_w * (len(line) - 1)
        x = int((W - line_w) / 2)
        line_h = max((measure_word(od, w, size)[1] for w in line), default=size)
        for w in line:
            color = palette[word_i % len(palette)]
            word_i += 1
            font = font_for_word(w, size)
            draw_neon_word(overlay, w, (x, y), font, color)
            x += measure_word(od, w, size)[0] + space_w
        y += line_h + gap

    overlay = apply_light_glitch(overlay, seed=seed + 17)
    img.alpha_composite(overlay)
    return img.convert("RGB")


def resolve_blank(fn: str) -> Path | None:
    # Prefer newest GenerateImage outputs like 1_<name>-4.jpg
    stem = Path(fn).stem
    candidates = sorted(ASSETS.glob(f"1_{stem}*.jpg"), key=lambda p: p.stat().st_mtime, reverse=True)
    for c in candidates:
        return c
    exact = ASSETS / f"1_{fn}"
    if exact.exists():
        return exact
    return None


def main():
    assert THROFY.exists(), f"Missing font: {THROFY}"
    assert THRYON.exists(), f"Missing fallback font: {THRYON}"
    COMPOSED_DIR.mkdir(parents=True, exist_ok=True)
    OUT_AG.mkdir(parents=True, exist_ok=True)

    ok = 0
    missing = []
    for idx, (title, fn) in enumerate(AGENTIC):
        blank = resolve_blank(fn)
        if blank is None:
            missing.append(fn)
            continue
        out = compose(blank, title, seed=3400 + idx)
        out.save(COMPOSED_DIR / fn, quality=92, optimize=True)
        out.save(OUT_AG / fn, quality=92, optimize=True)
        ok += 1
        print(f"OK {fn} blank={blank.name}")

    print(f"composed={ok} missing_blanks={len(missing)}")
    for m in missing:
        print("MISSING_BLANK", m)


if __name__ == "__main__":
    main()
