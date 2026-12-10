"""Genera los PNG/ICO de identidad (favicon, iconos y og-image) en public/.
Uso: python scripts/make-images.py   (requiere Pillow)
"""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont, ImageFilter

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "public"
TEAL = (45, 225, 194)
BLUE = (37, 99, 235)
NAVY = (7, 18, 38)


def gradient(size, c1, c2):
    w, h = size
    img = Image.new("RGB", size)
    px = img.load()
    for y in range(h):
        for x in range(w):
            t = (x / w + y / h) / 2
            px[x, y] = tuple(int(c1[i] + (c2[i] - c1[i]) * t) for i in range(3))
    return img


def mark(size):
    """Dibuja el isotipo (burbuja de chat con la A) a escala 64 -> size."""
    S = 8  # supersampling
    big = size * S
    k = big / 64
    mask = Image.new("L", (big, big), 0)
    d = ImageDraw.Draw(mask)
    d.rounded_rectangle([5 * k, 5 * k, 59 * k, 53 * k], radius=10 * k, fill=255)
    d.polygon([(17 * k, 50 * k), (17 * k, 61 * k), (31 * k, 50 * k)], fill=255)
    grad = gradient((big, big), TEAL, BLUE)
    img = Image.new("RGBA", (big, big), (0, 0, 0, 0))
    img.paste(grad, (0, 0), mask)
    d = ImageDraw.Draw(img)
    w = int(5 * k)
    d.line([(21 * k, 43 * k), (32 * k, 17 * k), (43 * k, 43 * k)], fill="white", width=w, joint="curve")
    for p in [(21, 43), (43, 43)]:
        d.ellipse([(p[0] - 2.5) * k, (p[1] - 2.5) * k, (p[0] + 2.5) * k, (p[1] + 2.5) * k], fill="white")
    d.line([(25.6 * k, 34.5 * k), (38.4 * k, 34.5 * k)], fill="white", width=int(4.2 * k))
    for x in (25.6, 38.4):
        d.ellipse([(x - 2.1) * k, (34.5 - 2.1) * k, (x + 2.1) * k, (34.5 + 2.1) * k], fill="white")
    d.ellipse([27.8 * k, 11.8 * k, 36.2 * k, 20.2 * k], fill="white")
    d.ellipse([42.4 * k, 14.4 * k, 47.6 * k, 19.6 * k], fill=(185, 255, 243))
    return img.resize((size, size), Image.LANCZOS)


def font(bold, px):
    name = "segoeuib.ttf" if bold else "segoeui.ttf"
    for base in (Path("C:/Windows/Fonts"), Path("/usr/share/fonts/truetype/dejavu")):
        f = base / name
        if f.exists():
            return ImageFont.truetype(str(f), px)
    return ImageFont.load_default()


def main():
    assets = OUT / "assets"
    assets.mkdir(parents=True, exist_ok=True)
    for s in (192, 512):
        mark(s).save(assets / f"logo-{s}.png")
    # apple-touch-icon con fondo sólido
    touch = Image.new("RGBA", (180, 180), (255, 255, 255, 255))
    m = mark(148)
    touch.alpha_composite(m, (16, 16))
    touch.convert("RGB").save(assets / "apple-touch-icon.png")
    mark(256).save(OUT / "favicon.ico", sizes=[(16, 16), (32, 32), (48, 48)])

    # Imagen para redes sociales 1200x630
    W, H = 1200, 630
    og = gradient((W, H), (6, 15, 34), (10, 37, 78)).convert("RGBA")
    glow = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    g = ImageDraw.Draw(glow)
    g.ellipse([760, -120, 1320, 440], fill=(45, 225, 194, 70))
    g.ellipse([-200, 380, 380, 900], fill=(37, 99, 235, 80))
    og.alpha_composite(glow.filter(ImageFilter.GaussianBlur(90)))
    layer = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    grid = ImageDraw.Draw(layer)
    for x in range(0, W, 48):
        grid.line([(x, 0), (x, H)], fill=(255, 255, 255, 12))
    for y in range(0, H, 48):
        grid.line([(0, y), (W, y)], fill=(255, 255, 255, 12))
    og.alpha_composite(layer)
    og.alpha_composite(mark(150), (90, 110))
    d = ImageDraw.Draw(og)
    d.text((270, 128), "API", font=font(True, 92), fill="white")
    api_w = d.textlength("API", font=font(True, 92))
    d.text((270 + api_w, 128), "TECH", font=font(True, 92), fill=TEAL)
    d.text((92, 320), "Inteligencia artificial y automatización", font=font(True, 50), fill="white")
    d.text((92, 385), "sobre la API oficial de WhatsApp Business", font=font(False, 44), fill=(190, 214, 240))
    d.text((92, 490), "Asistentes virtuales · Agendamiento inteligente · Software a la medida",
           font=font(False, 30), fill=(150, 235, 222))
    og.convert("RGB").save(assets / "og-image.png", optimize=True)
    print("Imágenes generadas en", OUT)


if __name__ == "__main__":
    main()
