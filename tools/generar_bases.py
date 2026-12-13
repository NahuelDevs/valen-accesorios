"""Genera las fotos base DEMO de las piezas del personalizador (sin grabar).

Son muestras sintéticas para probar el editor mientras no haya fotos reales
de cada pieza sin grabar. Reemplazalas por fotos reales en js/config.js
(campo `foto` de cada pieza) y ajustá su `area`.

Uso:  python tools/generar_bases.py
Salida: assets/base/{mate,madera,dije,matera}-demo.jpg + áreas impresas en consola.
"""
from pathlib import Path
import json
import math
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

RAIZ = Path(__file__).resolve().parent.parent
SALIDA = RAIZ / "assets" / "base"
W, H = 1000, 1250
rng = np.random.default_rng(7)


# ---------------------------------------------------------------- utilidades
def ruido(h, w, gy, gx, seed):
    r = np.random.default_rng(seed).random((max(2, gy), max(2, gx))).astype(np.float32)
    im = Image.fromarray((r * 255).astype(np.uint8)).resize((w, h), Image.BICUBIC)
    return np.asarray(im, np.float32) / 255.0


def fbm(h, w, base=4, oct=5, seed=0, aspecto=1.0):
    acc = np.zeros((h, w), np.float32)
    amp, tot = 1.0, 0.0
    for o in range(oct):
        g = base * 2 ** o
        acc += amp * ruido(h, w, int(g * aspecto), g, seed + o)
        tot += amp
        amp *= 0.5
    return acc / tot


def smooth(e0, e1, x):
    t = np.clip((x - e0) / (e1 - e0), 0, 1)
    return t * t * (3 - 2 * t)


def fondo_lino(tinte=(240, 232, 225)):
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    n = fbm(H, W, 3, 4, 11)
    fino = ruido(H, W, H // 2, W // 2, 12)
    trama = 0.5 + 0.25 * np.sin(xx * 1.9) * np.sin(yy * 1.7)
    hilo = ruido(H, W, H // 3, 8, 13) * 0.5 + ruido(H, W, 8, W // 3, 14) * 0.5
    base = np.array(tinte, np.float32)[None, None, :]
    v = (n - 0.5) * 14 + (fino - 0.5) * 7 + (trama - 0.5) * 5 + (hilo - 0.5) * 9
    # luz cálida desde arriba a la izquierda + viñeta
    luz = 1.04 - 0.10 * ((xx / W) * 0.6 + (yy / H) * 0.8)
    d = np.sqrt(((xx - W * 0.5) / W) ** 2 + ((yy - H * 0.45) / H) ** 2)
    vin = 1 - 0.22 * smooth(0.25, 0.75, d)
    img = (base + v[..., None]) * (luz * vin)[..., None]
    return img


def sombra(img, mascara, dx, dy, blur, fuerza):
    m = Image.fromarray((mascara * 255).astype(np.uint8))
    m = m.transform(m.size, Image.AFFINE, (1, 0, -dx, 0, 1, -dy))
    m = m.filter(ImageFilter.GaussianBlur(blur))
    s = np.asarray(m, np.float32) / 255.0
    return img * (1 - fuerza * s)[..., None]


def componer(img, capa, alfa):
    return img * (1 - alfa[..., None]) + capa * alfa[..., None]


def guardar(img, nombre):
    SALIDA.mkdir(parents=True, exist_ok=True)
    im = Image.fromarray(np.clip(img, 0, 255).astype(np.uint8))
    im.save(SALIDA / nombre, "JPEG", quality=86, optimize=True, progressive=True)
    print("ok", nombre, (SALIDA / nombre).stat().st_size // 1024, "KB")


def homografia(src, dst):
    A, b = [], []
    for (x, y), (u, v) in zip(src, dst):
        A.append([x, y, 1, 0, 0, 0, -u * x, -u * y]); b.append(u)
        A.append([0, 0, 0, x, y, 1, -v * x, -v * y]); b.append(v)
    h = np.linalg.solve(np.array(A, float), np.array(b, float))
    return np.append(h, 1).reshape(3, 3)


def aplicar_h(Hm, pts):
    out = []
    for x, y in pts:
        p = Hm @ np.array([x, y, 1.0])
        out.append([round(p[0] / p[2], 1), round(p[1] / p[2], 1)])
    return out


def cilindro_inverso(xx, yy, cx, r_de, k, iters=4):
    """Para cada píxel resuelve la altura h y el seno del ángulo sobre un cilindro
    visto levemente desde arriba: x = cx + r(h) sinθ ; y = h + k r(h) (cosθ - 1)."""
    h = yy.copy()
    s = np.zeros_like(xx)
    for _ in range(iters):
        r = r_de(h)
        s = (xx - cx) / r
        c = np.sqrt(np.clip(1 - s * s, 0, 1))
        h = yy - k * r * (c - 1)
    return h, s


# ---------------------------------------------------------------- MATE
def mate():
    img = fondo_lino((241, 233, 226))
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    cx, y_top, y_bot, r_top, r_bot, k = 500.0, 455.0, 1095.0, 250.0, 214.0, 0.15

    def r_de(h):
        t = np.clip((h - y_top) / (y_bot - y_top), 0, 1)
        return r_top + (r_bot - r_top) * t + 10 * np.sin(t * math.pi)  # leve panza

    h, s = cilindro_inverso(xx, yy, cx, r_de, k)
    r = r_de(h)
    aa = 1.2 / r  # antialias en el borde en unidades de s
    cuerpo = smooth(1.0 + aa, 1.0 - aa, np.abs(s)) * smooth(y_top - 1, y_top + 1, h) * smooth(y_bot + 1, y_bot - 1, h)

    # sombra al apoyar
    m_sombra = np.zeros((H, W), np.float32)
    Ims = Image.new("L", (W, H), 0)
    ImageDraw.Draw(Ims).ellipse([cx - 270, y_bot - 40, cx + 300, y_bot + 55], fill=255)
    m_sombra = np.asarray(Ims, np.float32) / 255
    img = sombra(img, m_sombra, 30, 8, 28, 0.45)
    img = sombra(img, cuerpo, 40, 30, 45, 0.18)

    # pintura negra-ciruela mate con luz cilíndrica
    th = np.arcsin(np.clip(s, -1, 1))
    nx, nz = np.sin(th), np.cos(th)
    L = np.array([-0.55, -0.25, 0.80]); L /= np.linalg.norm(L)
    dif = np.clip(nx * L[0] + nz * L[2], 0, 1)
    espec = 0.55 * np.exp(-((s + 0.42) / 0.09) ** 2) + 0.18 * np.exp(-((s - 0.62) / 0.06) ** 2)
    borde = 0.20 * smooth(0.82, 1.0, s)  # luz de rebote a la derecha
    poro = (ruido(H, W, H // 2, W // 2, 21) - 0.5) * 0.05 + (fbm(H, W, 6, 3, 22) - 0.5) * 0.05
    vert = 1 - 0.25 * np.clip((h - y_top) / (y_bot - y_top), 0, 1)
    albedo = np.array([46, 36, 41], np.float32)
    val = (0.35 + 0.95 * dif) * vert + poro
    col = albedo[None, None, :] * val[..., None] + (espec + borde)[..., None] * np.array([150, 140, 150])
    img = componer(img, col, cuerpo)

    # virola de acero pulido (banda + superficie superior + boca)
    rv = r_top + 10
    band_top, band_h = y_top - 58, 58
    hv, sv = cilindro_inverso(xx, yy, cx, lambda q: np.full_like(q, rv), k)
    virola = smooth(1.0 + 0.005, 0.995, np.abs(sv)) * smooth(band_top - 1, band_top + 1, hv) * smooth(band_top + band_h + 1, band_top + band_h - 1, hv)
    thv = np.arcsin(np.clip(sv, -1, 1))
    env = 0.62 + 0.30 * np.cos(thv * 2.2 + 0.9) + 0.35 * np.exp(-((sv + 0.35) / 0.05) ** 2) - 0.25 * np.exp(-((sv - 0.15) / 0.12) ** 2)
    env += (ruido(H, W, H // 3, 6, 31) - 0.5) * 0.05
    acero = np.clip(env, 0, 1.2)[..., None] * np.array([214, 214, 218]) + np.array([12, 10, 12])
    img = componer(img, acero, virola)
    # cara superior: anillo elíptico
    cyv = band_top - 0  # el borde superior de la banda es la elipse de la boca
    ex = (xx - cx) / rv
    ey = (yy - (cyv - k * rv)) / (k * rv)
    d_ext = np.sqrt(ex ** 2 + ey ** 2)
    ri = (rv - 26) / rv
    ex2 = (xx - cx) / (rv - 26)
    ey2 = (yy - (cyv - k * rv + 2)) / (k * (rv - 26))
    d_int = np.sqrt(ex2 ** 2 + ey2 ** 2)
    sup = smooth(1.006, 0.994, d_ext) * smooth(0.99, 1.01, d_int)
    tono_sup = 0.80 + 0.25 * np.cos(np.arctan2(ey, ex) * 2 + 2.2)
    img = componer(img, tono_sup[..., None] * np.array([228, 228, 232]), sup)
    boca = smooth(1.01, 0.99, d_int)
    yerba = fbm(H, W, 40, 3, 41)
    interior = np.array([58, 70, 38])[None, None, :] * (0.55 + 0.6 * yerba)[..., None] * (0.55 + 0.45 * np.clip(-ey2, 0, 1))[..., None]
    img = componer(img, interior, boca)

    # bombilla de acero
    pil = Image.fromarray(np.clip(img, 0, 255).astype(np.uint8))
    dr = ImageDraw.Draw(pil)
    x0, y0, x1, y1 = cx + 70, cyv - k * rv + 6, cx + 205, 95
    for i, w in enumerate(range(15, 0, -1)):
        t = i / 15
        g = int(120 + 120 * math.sin(t * math.pi * 0.9))
        dr.line([(x0, y0), (x1, y1)], fill=(g, g, g + 4), width=w)
    dr.line([(x0 - 3, y0), (x1 - 3, y1)], fill=(250, 250, 252), width=2)
    img = np.asarray(pil, np.float32)
    # re-dibujar el borde de la boca por delante de la bombilla
    frente = sup * (yy > (cyv - k * rv)).astype(np.float32)
    img = componer(img, tono_sup[..., None] * np.array([228, 228, 232]), frente)
    guardar(img, "mate-demo.jpg")
    area = {"tipo": "cilindro", "cx": cx, "yTop": 600, "yBottom": 1010, "rTop": None, "rBottom": None,
            "perfil": {"yTop": y_top, "yBottom": y_bot, "rTop": r_top, "rBottom": r_bot, "panza": 10},
            "k": k, "arco": 112}
    return area


# ---------------------------------------------------------------- MADERA
def madera():
    img = fondo_lino((238, 231, 224))
    bw, bh = 700, 940
    yy, xx = np.mgrid[0:bh, 0:bw].astype(np.float32)
    warp = fbm(bh, bw, 2, 3, 51, aspecto=0.6)
    warp2 = fbm(bh, bw, 3, 3, 52, aspecto=0.5)
    espaciado = 40 + 18 * fbm(bh, bw, 3, 2, 56, aspecto=0.3)
    fase = xx / espaciado + 1.3 * warp + 0.25 * warp2 + ((yy - 600) / 520) ** 2 * 1.6
    anillo = 0.5 + 0.5 * np.sin(2 * math.pi * fase)
    anillo = anillo ** 2.6
    fibra = ruido(bh, bw, bh // 70, bw // 2, 53)
    poros = (ruido(bh, bw, bh // 25, bw // 2, 54) > 0.78).astype(np.float32) * 0.5
    t = np.clip(0.42 * anillo + 0.20 * fbm(bh, bw, 3, 3, 55) + 0.26 * fibra + 0.08 * poros, 0, 1)
    claro = np.array([226, 190, 146], np.float32)
    oscuro = np.array([168, 116, 72], np.float32)
    tex = claro * (1 - t[..., None]) + oscuro * t[..., None]
    luz = 1.05 - 0.10 * (xx / bw) - 0.06 * (yy / bh)
    tex *= luz[..., None]
    # máscara tabla con esquinas redondeadas y agujero para colgar
    m = Image.new("L", (bw, bh), 0)
    d = ImageDraw.Draw(m)
    d.rounded_rectangle([0, 0, bw - 1, bh - 1], radius=46, fill=255)
    d.ellipse([bw / 2 - 26, 58, bw / 2 + 26, 110], fill=0)
    mk = np.asarray(m.filter(ImageFilter.GaussianBlur(0.8)), np.float32) / 255
    # bisel
    er = np.asarray(m.filter(ImageFilter.MinFilter(13)).filter(ImageFilter.GaussianBlur(4)), np.float32) / 255
    bisel = (mk - er)
    gx = np.gradient(er, axis=1); gy = np.gradient(er, axis=0)
    tex = tex * (1 - 0.18 * bisel[..., None]) + (np.clip(gx + gy, 0, None) * 10)[..., None] * 0
    tex += (bisel * (0.5 - (xx / bw * 0.5 + yy / bh * 0.5)))[..., None] * 50
    tabla = np.dstack([np.clip(tex, 0, 255), mk * 255]).astype(np.uint8)
    tabla_im = Image.fromarray(tabla, "RGBA")

    src = [(0, 0), (bw, 0), (bw, bh), (0, bh)]
    dst = [(168, 150), (842, 182), (866, 1086), (140, 1108)]
    Hm = homografia(src, dst)        # tabla -> imagen
    Hinv = np.linalg.inv(Hm)         # PIL pide imagen -> tabla
    coef = (Hinv / Hinv[2, 2]).flatten()[:8]
    capa = tabla_im.transform((W, H), Image.PERSPECTIVE, tuple(coef), Image.BICUBIC)
    capa_np = np.asarray(capa, np.float32)
    alfa = capa_np[..., 3] / 255

    # canto (espesor) y sombra
    img = sombra(img, alfa, 34, 40, 40, 0.38)
    canto = Image.fromarray((alfa * 255).astype(np.uint8)).transform((W, H), Image.AFFINE, (1, 0, -9, 0, 1, -13))
    canto = np.asarray(canto, np.float32) / 255
    img = componer(img, np.full_like(img, 0) + np.array([132, 88, 52]), canto)
    img = componer(img, capa_np[..., :3], alfa)
    guardar(img, "madera-demo.jpg")
    quad = aplicar_h(Hm, [(70, 160), (630, 160), (630, 880), (70, 880)])
    return {"tipo": "plano", "quad": quad, "redondeo": 0.04}


# ---------------------------------------------------------------- DIJE
def dije():
    img = fondo_lino((240, 228, 226))
    tw, th = 430, 720
    yy, xx = np.mgrid[0:th, 0:tw].astype(np.float32)
    cep = ruido(th, tw, th // 2, 5, 61) * 0.6 + ruido(th, tw, th // 1, 12, 62) * 0.4
    v = (xx * 0.55 + yy) / (th + tw * 0.55)
    refl = (0.30 * np.exp(-((v - 0.30) / 0.07) ** 2) + 0.18 * np.exp(-((v - 0.78) / 0.10) ** 2)
            - 0.16 * np.exp(-((v - 0.52) / 0.08) ** 2) - 0.08 * v)
    base = 0.70 + refl + (cep - 0.5) * 0.10
    m = Image.new("L", (tw, th), 0)
    d = ImageDraw.Draw(m)
    d.rounded_rectangle([0, 0, tw - 1, th - 1], radius=78, fill=255)
    d.ellipse([tw / 2 - 19, 40, tw / 2 + 19, 78], fill=0)
    mk = np.asarray(m.filter(ImageFilter.GaussianBlur(0.7)), np.float32) / 255
    er = np.asarray(m.filter(ImageFilter.MinFilter(17)).filter(ImageFilter.GaussianBlur(3)), np.float32) / 255
    bisel = mk - er
    luzb = 0.5 - (xx / tw * 0.45 + yy / th * 0.55)
    base = base + bisel * np.clip(luzb, -0.25, 0.5) * 0.8
    col = np.clip(base, 0, 1.25)[..., None] * np.array([206, 209, 213]) + np.array([6, 6, 8])
    chapa = Image.fromarray(np.dstack([np.clip(col, 0, 255), mk * 255]).astype(np.uint8), "RGBA")
    ang = -7.0
    chapa_r = chapa.rotate(ang, resample=Image.BICUBIC, expand=True)
    ox, oy = int(500 - chapa_r.width / 2), 330
    capa = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    capa.paste(chapa_r, (ox, oy))
    cn = np.asarray(capa, np.float32)
    alfa = cn[..., 3] / 255
    img = sombra(img, alfa, 22, 30, 26, 0.32)

    # cadena tipo barbada que sube hasta el borde
    pil = Image.fromarray(np.clip(img, 0, 255).astype(np.uint8))
    dr = ImageDraw.Draw(pil)
    # centro del agujero rotado
    def rot(px, py):
        a = math.radians(-ang)
        cxr, cyr = tw / 2, th / 2
        x, y = px - cxr, py - cyr
        xr = x * math.cos(a) - y * math.sin(a)
        yr = x * math.sin(a) + y * math.cos(a)
        return xr + chapa_r.width / 2 + ox, yr + chapa_r.height / 2 + oy
    hx, hy = rot(tw / 2, 59)
    # argolla
    dr.ellipse([hx - 30, hy - 58, hx + 30, hy + 4], outline=(120, 122, 126), width=9)
    dr.ellipse([hx - 30, hy - 58, hx + 30, hy + 4], outline=(225, 226, 230), width=3)
    pts = []
    x, y = hx, hy - 52
    i = 0
    while y > -40:
        pts.append((x, y, i)); y -= 26; x += 2.4 + 0.02 * (hy - y); i += 1
    # sombras de la cadena
    for x, y, i in pts:
        dr.ellipse([x - 13 + 14, y - 19 + 18, x + 13 + 14, y + 19 + 18], outline=(205, 192, 188), width=6)
    for x, y, i in pts:
        if i % 2 == 0:
            dr.ellipse([x - 13, y - 19, x + 13, y + 19], outline=(112, 114, 118), width=8)
            dr.arc([x - 13, y - 19, x + 13, y + 19], 150, 260, fill=(240, 241, 244), width=3)
        else:
            dr.ellipse([x - 4, y - 19, x + 4, y + 19], fill=(150, 152, 156))
            dr.line([(x - 1, y - 16), (x - 1, y + 16)], fill=(236, 237, 240), width=2)
    img = np.asarray(pil, np.float32)
    img = componer(img, cn[..., :3], alfa)
    guardar(img, "dije-demo.jpg")
    quad = [list(rot(px, py)) for px, py in [(48, 128), (tw - 48, 128), (tw - 48, th - 56), (48, th - 56)]]
    quad = [[round(a, 1), round(b, 1)] for a, b in quad]
    return {"tipo": "plano", "quad": quad, "redondeo": 0.12}


# ---------------------------------------------------------------- MATERA
def matera():
    img = fondo_lino((239, 232, 226))
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    cx, r, k = 500.0, 300.0, 0.13
    y_top, y_bot = 330.0, 1120.0
    h, s = cilindro_inverso(xx, yy, cx, lambda q: np.full_like(q, r), k)
    aa = 1.2 / r
    cuerpo = smooth(1 + aa, 1 - aa, np.abs(s)) * smooth(y_top - 1, y_top + 1, h) * smooth(y_bot + 1, y_bot - 1, h)
    img = sombra(img, cuerpo, 40, 26, 40, 0.30)
    Ims = Image.new("L", (W, H), 0)
    ImageDraw.Draw(Ims).ellipse([cx - 330, y_bot - 40, cx + 360, y_bot + 50], fill=255)
    img = sombra(img, np.asarray(Ims, np.float32) / 255, 26, 6, 24, 0.40)

    th = np.arcsin(np.clip(s, -1, 1))
    L = np.array([-0.5, -0.2, 0.84]); L /= np.linalg.norm(L)
    dif = np.clip(np.sin(th) * L[0] + np.cos(th) * L[2], 0, 1)
    # grano de cuero (granulado) con relieve
    g = fbm(H, W, 150, 2, 71)
    gx = np.gradient(g, axis=1); gy = np.gradient(g, axis=0)
    relieve = np.clip(0.5 - (gx + gy) * 12, 0, 1)
    celdas = ruido(H, W, H // 5, W // 5, 72)
    albedo = np.array([164, 100, 58], np.float32)
    var = (fbm(H, W, 4, 3, 73) - 0.5) * 0.16
    val = (0.42 + 0.80 * dif) * (0.93 + 0.12 * relieve + 0.04 * celdas) + var
    espec = 0.10 * np.exp(-((s + 0.38) / 0.15) ** 2) * relieve
    col = albedo[None, None, :] * val[..., None] + espec[..., None] * 255
    # bandas superior e inferior más oscuras (cuero de otro tono)
    banda = ((h < y_top + 95) | (h > y_bot - 80)).astype(np.float32)
    col = col * (1 - 0.30 * banda[..., None])
    img = componer(img, col, cuerpo)
    # costuras
    pil = Image.fromarray(np.clip(img, 0, 255).astype(np.uint8))
    dr = ImageDraw.Draw(pil)
    for hc in (y_top + 82, y_bot - 66):
        prev = None
        for i in range(0, 181):
            t = math.radians(-88 + i * 176 / 180)
            x = cx + (r - 6) * math.sin(t)
            y = hc + k * r * (math.cos(t) - 1)
            if prev and i % 4 < 2:
                dr.line([prev, (x, y)], fill=(236, 214, 176), width=3)
            prev = (x, y)
    # tapa (elipse superior)
    dr.ellipse([cx - r, y_top - 2 * k * r, cx + r, y_top], fill=(118, 70, 40))
    dr.ellipse([cx - r + 18, y_top - 2 * k * r + 6, cx + r - 18, y_top - 6], fill=(132, 80, 47))
    # asa
    for wdt, colr in ((40, (96, 58, 34)), (30, (126, 76, 44))):
        dr.arc([cx - 230, 70, cx + 230, 470], 180, 360, fill=colr, width=wdt)
    for i in range(182, 358, 4):
        if (i // 4) % 2 == 0:
            a0, a1 = math.radians(i), math.radians(i + 2)
            rx, ry = 230 - 15, 200 - 15
            cy = 270
            dr.line([(cx + rx * math.cos(a0), cy + ry * math.sin(a0)), (cx + rx * math.cos(a1), cy + ry * math.sin(a1))], fill=(226, 200, 160), width=2)
    img = np.asarray(pil, np.float32)
    # reaplicar el frente del cuerpo por delante del asa
    guardar(img, "matera-demo.jpg")
    return {"tipo": "cilindro", "cx": cx, "perfil": {"yTop": y_top, "yBottom": y_bot, "rTop": r, "rBottom": r, "panza": 0},
            "k": k, "yTop": 470, "yBottom": 1000, "arco": 104}


if __name__ == "__main__":
    areas = {"mate": mate(), "madera": madera(), "dije": dije(), "matera": matera()}
    print(json.dumps(areas, indent=1))
