# Valen Accesorios — web

Sitio estático (HTML + CSS + JS, sin dependencias ni compilación) con:

- **Inicio** con foto real de un grabado y los CTA “Probá tu grabado” / “Ver productos”.
- **Personalizador de grabado láser** (Canvas 2D, todo en el navegador): 4 piezas (mate, collar o dije, madera, matera). Dos capas que se combinan:
  - **Texto** con las **13 letras del menú de Valen** (numeradas del 1 al 13), hasta 3 renglones y corazones ♥.
  - **Imagen** PNG/JPG/WebP (foto, dibujo o logo) con contraste, modo Foto/Trazo e invertir.
  - Mover/escalar/rotar con gestos, mouse o teclado.
- **El diseño le llega a Valen**:
  - “Enviar diseño a Valen” abre WhatsApp con la pieza, el texto, el número de letra y un **enlace al diseño** (`#d=…`). Al abrirlo, Valen ve el mismo diseño armado y puede bajar el SVG.
  - Si hay imagen, se guarda la vista previa para adjuntarla en el chat. En celulares con “Compartir”, se mandan las imágenes directo desde el menú del teléfono.
  - **Archivo vectorial (SVG)** para el láser: texto en trazos, imagen vectorizada (modo Trazo) o en escala de grises (modo Foto), recortado al área de grabado.
- **Tipos de letra**: sección para escribir un nombre y compararlo en las 13 letras.
- **Catálogo** de productos publicados por la marca, con variantes y consulta por WhatsApp.
- **Trabajos realizados** con visor ampliado, y cierre con Instagram y WhatsApp.

## Cómo arrancarlo

Requiere Node 16 o superior.

```powershell
npm start
```

Abrí http://localhost:5173. (Cualquier servidor estático sirve también: `npx serve .` o `python -m http.server`.)
Publicado en GitHub Pages: cada `git push` a `main` actualiza la web en unos minutos. También sirve cualquier hosting estático (Netlify, Vercel, cPanel). `assets/fuentes-instagram/` no se sube (está en `.gitignore`).

## Dónde se edita todo: `js/config.js`

| Qué | Campo |
|---|---|
| Logo (avatar actual / logo original) | `marca.logo`, `marca.logoOriginal` |
| Paleta | `paleta` (se aplica sola a todo el sitio) |
| WhatsApp, Instagram | `contacto.whatsappNumero`, `contacto.whatsappBio`, `contacto.instagram` |
| Textos de los mensajes de WhatsApp | `mensajes` |
| Las 13 letras (nombre, número, archivo de vista previa) | `letras`, `letraInicial` |
| Piezas del editor: foto base, área de grabado, material, variantes | `piezas` |
| Respuesta de cada material al láser | `materiales` |
| Catálogo y precios (`precio: 1290` → muestra “$U 1.290”; `null` → “Consultar precio”) | `catalogo` |
| Galería de trabajos | `trabajos` |
| Mostrar solo piezas confirmadas con foto real | `modo: 'publico'` |

### Reemplazar una foto base del editor

1. Sacá una foto de la pieza **sin grabar**, de frente, con buena luz (ideal 1000 × 1250 px).
2. Guardala en `assets/base/` y poné la ruta en `piezas[].foto`, con `fotoReal: true`.
3. Marcá el área de grabado en píxeles de esa foto:
   - superficie plana (tabla, chapa, tapa): `area.quad` con las 4 esquinas (sup-izq, sup-der, inf-der, inf-izq). Sirve aunque la foto esté en perspectiva.
   - superficie curva (mate, matera): `area.tipo: 'cilindro'` con el eje `cx`, la silueta (`perfil`), la curvatura `k` y la franja `yTop`/`yBottom`.
   - formas complejas: además, un PNG `mascara` (blanco = se graba, negro = no).
4. La línea punteada del editor muestra el área: ajustá los números hasta que calce.

### Las letras

La vista previa usa letras libres muy parecidas a las de Valen (Google Fonts, licencia OFL/Apache, ver `assets/letras/LICENCIAS.md`). Las originales (Nadine, Fiolex Girls, Animal Paws, etc.) no se pueden publicar en una web sin licencia web. Si Valen la tiene, se copia el `.ttf` a `assets/letras/` y se cambia `archivo` en `letras`. El mensaje y el SVG siempre indican el **número** de letra elegido, así Valen graba con la original.

### Scripts de apoyo (Python 3 + Pillow + NumPy)

- `python tools/preparar_fotos.py` — recorta y optimiza a WebP las fotos de `assets/fuentes-instagram/`.
- `python tools/generar_bases.py` — regenera las fotos base DEMO e imprime sus áreas.
- `python tools/generar_ejemplos.py` — regenera la imagen de ejemplo con transparencia.

## Datos verificados en Instagram (@valenaccesorioss, revisado el 19/11/2026)

- Bio: “Grabados a láser & personalizados · Mates • Accesorios • Joyas únicas • indumentaria · Regalos que cuentan tu historia · Pedidos por DM/WhatsApp”.
- WhatsApp **095 152 883** (publicado en posts del 08/06 y 14/07/2026 y en el flyer del Día de los Abuelos). El enlace corto de la bio abre el chat de “Valen Accesorioss”.
- Envíos a todo el país, entregas en el día, pagos con débito, crédito, Mercado Pago, transferencia o efectivo. Montevideo.
- Productos y variantes del catálogo: tomados de reels y destacados (cada ítem tiene su `fuente` en la config).
- **Precios: ninguno publicado.** Por eso todo el catálogo dice “Consultar precio”.

## Pendiente para publicar

1. **Precios vigentes** de cada producto del catálogo (o confirmar que se mantiene “Consultar precio”).
2. **Fotos de cada pieza sin grabar** para el editor: mate, chapa/dije, tabla de madera y matera. Hoy son muestras sintéticas marcadas “Muestra demo”.
3. **Confirmar disponibilidad** de piezas de madera y materas: no aparecen en lo publicado (en la config figuran como `a-confirmar`).
4. **Confirmar los modelos de mate a grabar** y si se graba solo la virola o también el cuerpo (en lo publicado se ve el grabado en la virola).
5. **Logo original** en alta (PNG transparente o SVG). Hoy se usa el avatar de Instagram de 150 px, que no tiene transparencia.
6. **Fotos originales en alta** de los trabajos y productos. Las actuales salen de portadas de reels (640 px) y de capturas de historias destacadas, y algunas tienen stickers recortados.
7. **Permiso de publicación** de los trabajos con fotos o nombres de clientes (chapa con retrato, llaveros, virola con nombres).
8. Confirmar que **095 152 883** es el WhatsApp de pedidos. Si no lo es, vaciá `whatsappNumero` y el sitio pasa a “Copiar mensaje” + “Abrir WhatsApp” con el enlace de la bio.
9. Opcional: catálogo de cuadros disponibles para mates, bombillas y buzos (en los comentarios preguntan por otros clubes), plazos de entrega y costo de envío.
10. Dominio propio (opcional: hoy está en GitHub Pages).
11. **Medidas reales del área de grabado** de cada pieza (`piezas[].medidaMm`) para que el SVG salga a escala exacta para el láser.
12. Si Valen tiene **licencia web** de alguna de sus 13 letras originales, sumar el archivo para que la vista previa sea idéntica.
