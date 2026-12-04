"""ByteFront brand asset generator — original vector/raster assets, no third-party imagery.
Outputs: logo SVGs, favicon (ico/png), OG default image, social profile + cover graphics,
and a featured-image template renderer used by the pipeline.
"""
from PIL import Image, ImageDraw, ImageFont
import os, math

OUT = os.path.join(os.path.dirname(__file__), "out")
os.makedirs(OUT, exist_ok=True)

# ---- Palette -------------------------------------------------------------
INK      = (11, 18, 32)      # #0B1220 near-black navy  (text / dark bg)
PAPER    = (255, 255, 255)
FRONT    = (47, 91, 255)     # #2F5BFF  "Front Blue"  primary accent
SIGNAL   = (0, 212, 170)     # #00D4AA  "Signal Teal" secondary accent
SLATE    = (100, 116, 139)   # #64748B  muted text
MIST     = (241, 245, 249)   # #F1F5F9  surfaces

FONT_DIR = "/usr/share/fonts/opentype/inter"
def font(weight="Bold", size=40, display=True):
    name = f"InterDisplay-{weight}.otf" if display else f"Inter-{weight}.otf"
    return ImageFont.truetype(os.path.join(FONT_DIR, name), size)

# ---- Logo mark (SVG) -----------------------------------------------------
# Mark concept: a forward chevron "front edge" cut out of a rounded square,
# with a bright "byte" dot — reads as a play/forward arrow and a "B" counter.
MARK_SVG = """<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="{w}" height="{h}" role="img" aria-label="ByteFront mark">
  <rect x="2" y="2" width="60" height="60" rx="16" fill="{bg}"/>
  <path d="M22 17 L40 32 L22 47 Z" fill="{fg}"/>
  <path d="M34 17 L52 32 L34 47 Z" fill="{fg}" opacity="0.35"/>
  <circle cx="16" cy="32" r="4" fill="{dot}"/>
</svg>"""

def mark_svg(bg="#2F5BFF", fg="#FFFFFF", dot="#00D4AA", w=64, h=64):
    return MARK_SVG.format(bg=bg, fg=fg, dot=dot, w=w, h=h)

WORDMARK_SVG = """<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 420 72" width="{w}" height="{h}" role="img" aria-label="ByteFront">
  <g transform="translate(4 4)">
    <rect x="0" y="0" width="64" height="64" rx="16" fill="{bg}"/>
    <path d="M20 15 L38 32 L20 49 Z" fill="{fg}"/>
    <path d="M32 15 L50 32 L32 49 Z" fill="{fg}" opacity="0.35"/>
    <circle cx="14" cy="32" r="4" fill="{dot}"/>
  </g>
  <text x="84" y="52" font-family="Inter, 'Inter Display', system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif" font-weight="800" font-size="46" letter-spacing="-1.5" fill="{text}">Byte<tspan fill="{accent}">Front</tspan></text>
</svg>"""

def wordmark_svg(theme="light", w=420, h=72):
    if theme == "light":
        return WORDMARK_SVG.format(bg="#2F5BFF", fg="#FFFFFF", dot="#00D4AA", text="#0B1220", accent="#2F5BFF", w=w, h=h)
    return WORDMARK_SVG.format(bg="#2F5BFF", fg="#FFFFFF", dot="#00D4AA", text="#FFFFFF", accent="#8FA8FF", w=w, h=h)

for name, svg in [
    ("bytefront-mark.svg", mark_svg()),
    ("bytefront-mark-dark.svg", mark_svg(bg="#0B1220", fg="#FFFFFF", dot="#00D4AA")),
    ("bytefront-wordmark-light.svg", wordmark_svg("light")),
    ("bytefront-wordmark-dark.svg", wordmark_svg("dark")),
]:
    with open(os.path.join(OUT, name), "w") as f:
        f.write(svg)

# ---- Raster mark (PIL) ---------------------------------------------------
def draw_mark(size, bg=FRONT, fg=PAPER, dot=SIGNAL, radius_ratio=0.25):
    s = size
    img = Image.new("RGBA", (s, s), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    d.rounded_rectangle([0, 0, s - 1, s - 1], radius=int(s * radius_ratio), fill=bg)
    u = s / 64
    d.polygon([(20*u, 15*u), (38*u, 32*u), (20*u, 49*u)], fill=fg)
    fg2 = tuple(list(fg[:3]) + [90])
    overlay = Image.new("RGBA", (s, s), (0, 0, 0, 0))
    ImageDraw.Draw(overlay).polygon([(32*u, 15*u), (50*u, 32*u), (32*u, 49*u)], fill=fg2)
    img = Image.alpha_composite(img, overlay)
    d = ImageDraw.Draw(img)
    r = 4 * u
    d.ellipse([14*u - r, 32*u - r, 14*u + r, 32*u + r], fill=dot)
    return img

# Favicon set
for s in (16, 32, 48, 64, 180, 192, 512):
    draw_mark(s).save(os.path.join(OUT, f"favicon-{s}.png"))
ico = draw_mark(64)
ico.save(os.path.join(OUT, "favicon.ico"), sizes=[(16, 16), (32, 32), (48, 48), (64, 64)])

# ---- Wordmark raster helper --------------------------------------------
def draw_wordmark(canvas, x, y, height, theme="light"):
    """Draw mark + 'ByteFront' text at (x, y) with given mark height. Returns right edge x."""
    m = draw_mark(height)
    canvas.alpha_composite(m, (x, y))
    d = ImageDraw.Draw(canvas)
    f = font("ExtraBold", int(height * 0.72))
    tx = x + height + int(height * 0.3)
    ty = y + int(height * 0.12)
    text_col = INK if theme == "light" else PAPER
    accent = FRONT if theme == "light" else (143, 168, 255)
    d.text((tx, ty), "Byte", font=f, fill=text_col)
    w1 = d.textlength("Byte", font=f)
    d.text((tx + w1, ty), "Front", font=f, fill=accent)
    return int(tx + w1 + d.textlength("Front", font=f))

# ---- OG default image (1200x630) ----------------------------------------
def gradient_bg(w, h, c1, c2):
    img = Image.new("RGB", (w, h), c1)
    px = img.load()
    for yy in range(h):
        t = yy / (h - 1)
        for xx in range(w):
            tt = (t * 0.6 + (xx / (w - 1)) * 0.4)
            px[xx, yy] = tuple(int(c1[i] + (c2[i] - c1[i]) * tt) for i in range(3))
    return img

def grid_overlay(img, step=48, alpha=22):
    ov = Image.new("RGBA", img.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(ov)
    w, h = img.size
    for x in range(0, w, step):
        d.line([(x, 0), (x, h)], fill=(255, 255, 255, alpha))
    for y in range(0, h, step):
        d.line([(0, y), (w, y)], fill=(255, 255, 255, alpha))
    return Image.alpha_composite(img.convert("RGBA"), ov)

og = gradient_bg(1200, 630, INK, (18, 34, 74))
og = grid_overlay(og)
d = ImageDraw.Draw(og)
# accent beam
d.polygon([(760, 0), (1200, 0), (1200, 630), (1000, 630)], fill=(47, 91, 255, 60))
draw_wordmark(og, 80, 80, 72, theme="dark")
d = ImageDraw.Draw(og)
d.text((80, 230), "AI, technology and the tools\nthat move your work forward.", font=font("SemiBold", 54), fill=PAPER, spacing=10)
d.text((80, 520), "bytefront.blogspot.com", font=font("Medium", 28, display=False), fill=(170, 184, 210))
og.convert("RGB").save(os.path.join(OUT, "og-default.png"), optimize=True)

# ---- Social profile (1024x1024) and cover (1500x500 / 1640x624) ---------
pf = Image.new("RGBA", (1024, 1024), FRONT)
pf.alpha_composite(draw_mark(1024, bg=FRONT), (0, 0))
pf.convert("RGB").save(os.path.join(OUT, "social-profile-1024.png"), optimize=True)

for (w, h, name) in [(1500, 500, "social-cover-x-1500x500.png"), (1640, 624, "social-cover-fb-1640x624.png"), (1128, 191, "social-cover-linkedin-1128x191.png")]:
    cv = gradient_bg(w, h, INK, (18, 34, 74))
    cv = grid_overlay(cv, step=40)
    d = ImageDraw.Draw(cv)
    mh = int(h * 0.28)
    xr = draw_wordmark(cv, int(w * 0.06), int(h * 0.2), mh, theme="dark")
    d = ImageDraw.Draw(cv)
    d.text((int(w * 0.06), int(h * 0.2) + mh + int(h * 0.08)), "AI & technology, explained for people who use it.", font=font("Medium", int(h * 0.075), display=False), fill=(190, 200, 225))
    cv.convert("RGB").save(os.path.join(OUT, name), optimize=True)

# ---- Featured image template (used by pipeline) -------------------------
CATEGORY_COLORS = {
    "AI Tools": (47, 91, 255), "Free AI Tools": (0, 212, 170), "Tutorials": (255, 176, 32),
    "AI News": (239, 68, 68), "Technology News": (239, 68, 68), "Reviews": (168, 85, 247),
    "Comparisons": (14, 165, 233), "Productivity": (34, 197, 94), "Emerging Tech": (236, 72, 153),
    "Cybersecurity": (249, 115, 22), "Guides": (255, 176, 32),
}

def wrap(d, text, f, max_w):
    words, lines, cur = text.split(), [], ""
    for wd in words:
        t = (cur + " " + wd).strip()
        if d.textlength(t, font=f) <= max_w:
            cur = t
        else:
            lines.append(cur); cur = wd
    if cur: lines.append(cur)
    return lines

def featured_image(title, category, out_path, w=1200, h=675):
    accent = CATEGORY_COLORS.get(category, FRONT)
    img = gradient_bg(w, h, INK, (16, 28, 60))
    img = grid_overlay(img, step=44, alpha=16)
    d = ImageDraw.Draw(img)
    # abstract topic-neutral geometry: layered chevrons in accent
    ov = Image.new("RGBA", img.size, (0, 0, 0, 0))
    od = ImageDraw.Draw(ov)
    for i, a in enumerate((110, 70, 40)):
        off = i * 90
        od.polygon([(w - 420 + off, 80), (w - 120 + off, h // 2), (w - 420 + off, h - 80)], fill=accent + (a,))
    img = Image.alpha_composite(img, ov)
    d = ImageDraw.Draw(img)
    # category pill
    pf_ = font("SemiBold", 24, display=False)
    tw = d.textlength(category.upper(), font=pf_)
    d.rounded_rectangle([72, 72, 72 + tw + 40, 72 + 46], radius=23, fill=accent)
    d.text((92, 80), category.upper(), font=pf_, fill=PAPER)
    # title
    tf = font("Bold", 58)
    lines = wrap(d, title, tf, w - 560)
    y = 150
    for ln in lines[:4]:
        d.text((72, y), ln, font=tf, fill=PAPER); y += 70
    # footer wordmark
    draw_wordmark(img, 72, h - 120, 48, theme="dark")
    img.convert("RGB").save(out_path, optimize=True, quality=85)

if __name__ == "__main__":
    featured_image("How to Use Claude Projects to Organize Your Work (Step-by-Step)", "Tutorials", os.path.join(OUT, "sample-featured.jpg"))
    print("assets written to", OUT, os.listdir(OUT))
