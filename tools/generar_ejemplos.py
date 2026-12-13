"""Genera las imágenes de ejemplo del personalizador (assets/ejemplos/).

- dedicatoria.png : PNG con transparencia (texto manuscrito + corazón + ramita)
Uso: python tools/generar_ejemplos.py   (usa fuentes de Windows; si no están, usa la default)
"""
from pathlib import Path
import math
from PIL import Image, ImageDraw, ImageFont

RAIZ = Path(__file__).resolve().parent.parent
SAL = RAIZ / "assets" / "ejemplos"
SAL.mkdir(parents=True, exist_ok=True)
TINTA = (24, 20, 22, 255)


def fuente(nombres, tam):
    for n in nombres:
        for base in (Path("C:/Windows/Fonts"), Path("/usr/share/fonts")):
            p = base / n
            if p.exists():
                return ImageFont.truetype(str(p), tam)
    return ImageFont.load_default(tam)


def corazon(d, cx, cy, s, ancho):
    pts = []
    for i in range(0, 361, 2):
        t = math.radians(i)
        x = 16 * math.sin(t) ** 3
        y = 13 * math.cos(t) - 5 * math.cos(2 * t) - 2 * math.cos(3 * t) - math.cos(4 * t)
        pts.append((cx + x * s, cy - y * s))
    d.line(pts, fill=TINTA, width=ancho, joint="curve")


def ramita(d, x0, y0, largo, ang, lado):
    a = math.radians(ang)
    x1, y1 = x0 + largo * math.cos(a), y0 + largo * math.sin(a)
    d.line([(x0, y0), (x1, y1)], fill=TINTA, width=5)
    for i in range(1, 6):
        t = i / 6
        px, py = x0 + (x1 - x0) * t, y0 + (y1 - y0) * t
        for sgn in (-1, 1):
            b = a + sgn * math.radians(50)
            L = 46 * (1 - t * 0.5)
            qx, qy = px + L * math.cos(b), py + L * math.sin(b)
            # hoja: dos arcos
            mx, my = (px + qx) / 2, (py + qy) / 2
            nx, ny = -(qy - py) / L * 12, (qx - px) / L * 12
            d.line([(px, py), (mx + nx, my + ny), (qx, qy), (mx - nx, my - ny), (px, py)], fill=TINTA, width=4, joint="curve")


def dedicatoria():
    W, H = 1200, 800
    im = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    script = fuente(["segoesc.ttf", "Gabriola.ttf"], 128)
    chica = fuente(["segoesc.ttf", "Gabriola.ttf"], 64)
    corazon(d, W / 2, 190, 7.5, 9)
    ramita(d, 200, 250, 230, -160, 1)
    ramita(d, 1000, 250, 230, -20, -1)
    txt = "Siempre juntos"
    w = d.textlength(txt, font=script)
    d.text(((W - w) / 2, 345), txt, font=script, fill=TINTA)
    sub = "con amor · 2026"
    w2 = d.textlength(sub, font=chica)
    d.text(((W - w2) / 2, 560), sub, font=chica, fill=TINTA)
    d.line([(W / 2 - 220, 680), (W / 2 + 220, 680)], fill=TINTA, width=4)
    im.save(SAL / "dedicatoria.png", optimize=True)
    print("ok dedicatoria.png", (SAL / "dedicatoria.png").stat().st_size // 1024, "KB")


if __name__ == "__main__":
    dedicatoria()
