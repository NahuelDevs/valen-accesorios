"""Recorta y optimiza las fotos tomadas del Instagram de @valenaccesorioss.

Uso (desde la carpeta del proyecto):
    python tools/preparar_fotos.py

Lee assets/fuentes-instagram/*.jpg y escribe WebP optimizados en assets/fotos/.
Cuando tengan las fotos originales en alta, reemplazá el archivo de origen
(o agregá una entrada nueva) y volvé a correr el script.
"""
from pathlib import Path
from PIL import Image

RAIZ = Path(__file__).resolve().parent.parent
ORIGEN = RAIZ / "assets" / "fuentes-instagram"
DESTINO = RAIZ / "assets" / "fotos"

# nombre_salida: (archivo_origen, (x0, y0, x1, y1), ancho_max)
RECORTES = {
    # Portada: virola grabada "Solo se vive una vez" (reel DXh6w_KjVSq)
    "hero-virola": ("DXh6w_KjVSq.jpg", (0, 190, 640, 990), 640),
    # Trabajos realizados
    "trabajo-virola-frase": ("DXh6w_KjVSq.jpg", (0, 190, 640, 990), 640),
    "trabajo-chapa-foto": ("DbqdxCbtZxx.jpg", (168, 290, 568, 790), 400),
    "trabajo-llavero-foto": ("hl-llaveros.jpg", (110, 290, 660, 978), 550),
    "trabajo-virola-nombres": ("hl-mates2.jpg", (28, 585, 772, 1300), 744),
    "trabajo-anillo-iniciales": ("hl-anillos.jpg", (176, 300, 584, 805), 408),
    "trabajo-cadenita-barra": ("hl-cadenitas.jpg", (180, 300, 644, 880), 464),
    "trabajo-pulseras-nombres": ("hl-pulseras.jpg", (138, 160, 690, 850), 552),
    "trabajo-bombilla-grabada": ("hl-bombillas.jpg", (230, 120, 690, 695), 460),
    # Catálogo
    "producto-mate-uruguay": ("DX12qlTNtVY.jpg", (0, 120, 640, 920), 640),
    "producto-mates-clubes": ("DYgAcxSs2as-640.jpg", (0, 60, 361, 511), 361),
    "producto-bombillas-alpaca": ("DXh7SS4DWg2.jpg", (0, 150, 640, 950), 640),
    "producto-bombillon-nacional": ("DXnZRSxDPcX.jpg", (0, 230, 640, 1030), 640),
    "producto-cadena-madre-hijo": ("Da3UM4WtIki.jpg", (0, 300, 640, 1100), 640),
    "producto-buzo-reflectivo": ("DW6YcNSjSDa.jpg", (0, 330, 640, 1130), 640),
}


def main() -> None:
    DESTINO.mkdir(parents=True, exist_ok=True)
    for nombre, (archivo, caja, ancho) in RECORTES.items():
        im = Image.open(ORIGEN / archivo).convert("RGB").crop(caja)
        if im.width > ancho:
            im = im.resize((ancho, round(im.height * ancho / im.width)), Image.LANCZOS)
        salida = DESTINO / f"{nombre}.webp"
        im.save(salida, "WEBP", quality=82, method=6)
        print(f"{salida.name:34s} {im.width}x{im.height} {salida.stat().st_size // 1024} KB")


if __name__ == "__main__":
    main()
