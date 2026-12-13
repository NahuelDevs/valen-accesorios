/* ==========================================================================
   Motor de previsualización de grabado láser (Canvas 2D, todo local).
   1) La imagen se ubica en una "textura de diseño" del tamaño del área.
   2) Se convierte a intensidad de grabado (0–1): tono, contraste, trazo o
      tramado, respetando la transparencia.
   3) Cada píxel de la foto base se proyecta al área (plano en perspectiva o
      cilindro) y se combina con el material: quemar (madera/cuero),
      oscurecer (acero) o revelar (acero pintado), conservando la luz, la veta
      y los reflejos de la foto original.
   ========================================================================== */
(function () {
  'use strict';

  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const smooth = (e0, e1, x) => {
    const t = clamp((x - e0) / (e1 - e0), 0, 1);
    return t * t * (3 - 2 * t);
  };

  /* ------------------------------------------------------------ geometría */
  function resolver(A, b) {
    const n = b.length;
    const M = A.map((fila, i) => fila.concat(b[i]));
    for (let c = 0; c < n; c++) {
      let p = c;
      for (let r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r;
      [M[c], M[p]] = [M[p], M[c]];
      for (let r = 0; r < n; r++) {
        if (r === c) continue;
        const f = M[r][c] / M[c][c];
        for (let k = c; k <= n; k++) M[r][k] -= f * M[c][k];
      }
    }
    return M.map((fila, i) => fila[n] / fila[i]);
  }

  function homografia(src, dst) {
    const A = [], b = [];
    for (let i = 0; i < 4; i++) {
      const [x, y] = src[i], [u, v] = dst[i];
      A.push([x, y, 1, 0, 0, 0, -u * x, -u * y]); b.push(u);
      A.push([0, 0, 0, x, y, 1, -v * x, -v * y]); b.push(v);
    }
    return resolver(A, b).concat(1);
  }

  function invertir3(m) {
    const [a, b, c, d, e, f, g, h, i] = m;
    const A = e * i - f * h, B = -(d * i - f * g), C = d * h - e * g;
    const det = a * A + b * B + c * C;
    return [A, -(b * i - c * h), b * f - c * e, B, a * i - c * g, -(a * f - c * d), C, -(a * h - b * g), a * e - b * d].map((v) => v / det);
  }

  const aplicarH = (H, x, y) => {
    const w = H[6] * x + H[7] * y + H[8];
    return [(H[0] * x + H[1] * y + H[2]) / w, (H[3] * x + H[4] * y + H[5]) / w];
  };

  function crearGeometria(area) {
    let g;
    if (area.tipo === 'plano') {
      const q = area.quad;
      const Hf = homografia([[0, 0], [1, 0], [1, 1], [0, 1]], q);
      const Hi = invertir3(Hf);
      const largo = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);
      const ancho = (largo(q[0], q[1]) + largo(q[3], q[2])) / 2;
      const alto = (largo(q[0], q[3]) + largo(q[1], q[2])) / 2;
      g = {
        ancho, alto,
        adelante: (u, v) => aplicarH(Hf, u, v),
        atras: (x, y) => { const p = aplicarH(Hi, x, y); return [p[0], p[1], 0]; },
      };
    } else {
      const P = area.perfil, k = area.k, cx = area.cx;
      const arco = (area.arco * Math.PI) / 180;
      const radio = (h) => {
        const t = clamp((h - P.yTop) / (P.yBottom - P.yTop), 0, 1);
        return P.rTop + (P.rBottom - P.rTop) * t + (P.panza || 0) * Math.sin(t * Math.PI);
      };
      const alto = area.yBottom - area.yTop;
      g = {
        ancho: radio((area.yTop + area.yBottom) / 2) * arco,
        alto,
        adelante: (u, v) => {
          const th = (u - 0.5) * arco, h = area.yTop + v * alto, r = radio(h);
          return [cx + r * Math.sin(th), h + k * r * (Math.cos(th) - 1)];
        },
        atras: (x, y) => {
          let h = y, s = 0;
          for (let i = 0; i < 4; i++) {
            const r = radio(h);
            s = (x - cx) / r;
            if (s <= -1 || s >= 1) return null;
            h = y - k * r * (Math.sqrt(1 - s * s) - 1);
          }
          return [Math.asin(s) / arco + 0.5, (h - area.yTop) / alto, s];
        },
      };
    }
    // contorno y caja contenedora
    const contorno = [];
    const N = 48;
    for (let i = 0; i <= N; i++) contorno.push(g.adelante(i / N, 0));
    for (let i = 0; i <= N; i++) contorno.push(g.adelante(1, i / N));
    for (let i = N; i >= 0; i--) contorno.push(g.adelante(i / N, 1));
    for (let i = N; i >= 0; i--) contorno.push(g.adelante(0, i / N));
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (const [x, y] of contorno) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
    g.caja = [Math.floor(x0) - 2, Math.floor(y0) - 2, Math.ceil(x1) + 2, Math.ceil(y1) + 2];
    g.contorno = contorno;
    g.redondeo = area.redondeo || 0;
    g.tipo = area.tipo;
    // Jacobiano en el centro → para traducir arrastres en pantalla a la textura
    const e = 0.01, c0 = g.adelante(0.5, 0.5), cu = g.adelante(0.5 + e, 0.5), cv = g.adelante(0.5, 0.5 + e);
    const J = [(cu[0] - c0[0]) / e, (cv[0] - c0[0]) / e, (cu[1] - c0[1]) / e, (cv[1] - c0[1]) / e];
    const det = J[0] * J[3] - J[1] * J[2];
    g.pantallaATextura = (dx, dy) => [(J[3] * dx - J[1] * dy) / det, (-J[2] * dx + J[0] * dy) / det];
    g.centro = c0;
    return g;
  }

  /* --------------------------------------------------- tono de grabado */
  function intensidad(datos, opciones) {
    const { contraste = 50, modo = 'foto', invertir = false, tramado = false } = opciones;
    const px = datos.data, n = px.length / 4, E = new Float32Array(n);
    const k = (contraste - 50) / 50;
    const lo = k >= 0 ? 0.06 + 0.34 * k : 0.06 * (1 + k);
    const hi = k >= 0 ? 0.94 - 0.34 * k : 1;
    const suave = k < 0 ? 1 + 0.55 * k : 1;
    for (let i = 0, j = 0; i < n; i++, j += 4) {
      const a = px[j + 3] / 255;
      if (a < 0.004) continue;
      const lum = (0.2126 * px[j] + 0.7152 * px[j + 1] + 0.0722 * px[j + 2]) / 255;
      let t = invertir ? lum : 1 - lum;
      t = clamp((t * suave - lo) / (hi - lo), 0, 1);
      if (modo === 'trazo') t = smooth(0.42, 0.58, t);
      E[i] = t * a;
    }
    if (modo === 'foto' && tramado) tramar(E, datos.width, datos.height);
    return E;
  }

  // Floyd–Steinberg: puntos como los que deja el láser al grabar fotos en metal.
  function tramar(E, w, h) {
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const i = y * w + x, v = E[i];
        if (v <= 0) { E[i] = 0; continue; } // transparente: no propaga error
        const q = v >= 0.5 ? 1 : 0, err = v - q;
        E[i] = q;
        if (x + 1 < w) E[i + 1] += err * 0.4375;
        if (y + 1 < h) {
          if (x > 0) E[i + w - 1] += err * 0.1875;
          E[i + w] += err * 0.3125;
          if (x + 1 < w) E[i + w + 1] += err * 0.0625;
        }
      }
    }
  }

  /* ------------------------------------------------- texto con las letras */
  // Corazón para "♥": varias letras de Valen los usan y casi ninguna fuente libre los trae.
  function corazon(path, x, base, tam) {
    const s = tam * 0.72, x0 = x + tam * 0.06, y0 = base - s * 0.95;
    const P = (px, py) => [x0 + px * s, y0 + py * s];
    path.moveTo(...P(0.5, 0.95));
    path.curveTo(...P(0.2, 0.72), ...P(0, 0.55), ...P(0, 0.32));
    path.curveTo(...P(0, 0.14), ...P(0.14, 0), ...P(0.3, 0));
    path.curveTo(...P(0.4, 0), ...P(0.47, 0.06), ...P(0.5, 0.14));
    path.curveTo(...P(0.53, 0.06), ...P(0.6, 0), ...P(0.7, 0));
    path.curveTo(...P(0.86, 0), ...P(1, 0.14), ...P(1, 0.32));
    path.curveTo(...P(1, 0.55), ...P(0.8, 0.72), ...P(0.5, 0.95));
    path.close();
    return tam * 0.84;
  }
  const CORAZONES = /[♥❤♡💗💕💖]/u;

  // Arma el texto como trazos vectoriales (los mismos que van al SVG) y un lienzo para el editor.
  function crearTexto(font, texto, op = {}) {
    const tam = op.tam || 160, mayus = !!op.mayusculas;
    let t = String(texto || '').replace(/️/g, '');
    if (mayus) t = t.toUpperCase();
    const lineas = t.split('\n').map((l) => l.replace(/\s+$/, '')).filter((l, i, a) => l.trim() || (i > 0 && i < a.length - 1));
    if (!lineas.some((l) => l.trim())) return null;
    const u = font.unitsPerEm;
    const asc = (font.ascender / u) * tam, desc = (-font.descender / u) * tam;
    const paso = (asc + desc) * (op.interlineado || 0.92);
    // Cambia letras que la fuente no tenga por su versión sin tilde (o las saca).
    const limpiar = (seg) => Array.from(seg).map((ch) => {
      if (/\s/.test(ch) || font.charToGlyphIndex(ch) > 0) return ch;
      const base = ch.normalize('NFD').replace(/[̀-ͯ]/g, '');
      return font.charToGlyphIndex(base) > 0 ? base : '';
    }).join('');
    const filas = lineas.map((linea) => {
      const partes = linea.split(new RegExp(`(${CORAZONES.source})`, 'u')).filter(Boolean);
      const w = partes.reduce((s, p) => s + (CORAZONES.test(p) ? tam * 0.84 : font.getAdvanceWidth(limpiar(p), tam, { kerning: true })), 0);
      return { partes, w };
    });
    const maxW = Math.max(...filas.map((f) => f.w));
    const path = new window.opentype.Path();
    filas.forEach((f, i) => {
      let x = (maxW - f.w) / 2;
      const base = asc + i * paso;
      for (const p of f.partes) {
        if (CORAZONES.test(p)) { x += corazon(path, x, base, tam); continue; }
        const txt = limpiar(p);
        path.extend(font.getPath(txt, x, base, tam, { kerning: true }));
        x += font.getAdvanceWidth(txt, tam, { kerning: true });
      }
    });
    const bb = path.getBoundingBox();
    if (!isFinite(bb.x1) || bb.x2 - bb.x1 < 1) return null;
    const pad = tam * 0.06, dx = pad - bb.x1, dy = pad - bb.y1;
    for (const c of path.commands) {
      for (const k of ['x', 'x1', 'x2']) if (k in c) c[k] += dx;
      for (const k of ['y', 'y1', 'y2']) if (k in c) c[k] += dy;
    }
    const ancho = Math.ceil(bb.x2 - bb.x1 + pad * 2), alto = Math.ceil(bb.y2 - bb.y1 + pad * 2);
    const d = path.toPathData(2);
    const lienzo = document.createElement('canvas');
    lienzo.width = ancho; lienzo.height = alto;
    const c = lienzo.getContext('2d');
    c.fillStyle = '#000';
    c.fill(new Path2D(d));
    lienzo.trazos = d;
    return { lienzo, d, ancho, alto };
  }

  /* -------------------------------------------- vectorizado de imágenes */
  // Contornos con "marching squares" sobre la intensidad continua (bordes suaves,
  // sin escalones) + simplificación. Se rellena con evenodd: los huecos salen solos.
  function trazar(E, w, h, iso = 0.5, tolerancia = 0.6) {
    const W = w + 2, H = h + 2;
    const F = new Float32Array(W * H);
    for (let y = 0; y < h; y++) F.set(E.subarray(y * w, y * w + w), (y + 1) * W + 1);
    const pts = new Map();
    const punto = (id) => {
      let p = pts.get(id);
      if (p) return p;
      const cel = id >> 1, i = cel % W, j = (cel / W) | 0;
      if (id & 1) { const a = F[cel], b = F[cel + W], t = (iso - a) / (b - a); p = [i - 0.5, j + t - 0.5]; }
      else { const a = F[cel], b = F[cel + 1], t = (iso - a) / (b - a); p = [i + t - 0.5, j - 0.5]; }
      pts.set(id, p);
      return p;
    };
    const segs = [];
    const ady = new Map();
    const unir = (a, b) => {
      const k = segs.length; segs.push([a, b]);
      (ady.get(a) || ady.set(a, []).get(a)).push(k);
      (ady.get(b) || ady.set(b, []).get(b)).push(k);
    };
    for (let j = 0; j < H - 1; j++) {
      for (let i = 0; i < W - 1; i++) {
        const c = j * W + i;
        const tl = F[c] >= iso, tr = F[c + 1] >= iso, br = F[c + W + 1] >= iso, bl = F[c + W] >= iso;
        const caso = (tl ? 8 : 0) | (tr ? 4 : 0) | (br ? 2 : 0) | (bl ? 1 : 0);
        if (caso === 0 || caso === 15) continue;
        const T = c * 2, B = (c + W) * 2, L = c * 2 + 1, R = (c + 1) * 2 + 1;
        const centro = (F[c] + F[c + 1] + F[c + W] + F[c + W + 1]) / 4 >= iso;
        switch (caso) {
          case 1: case 14: unir(L, B); break;
          case 2: case 13: unir(B, R); break;
          case 3: case 12: unir(L, R); break;
          case 4: case 11: unir(T, R); break;
          case 6: case 9: unir(T, B); break;
          case 7: case 8: unir(T, L); break;
          case 5: if (centro) { unir(T, L); unir(B, R); } else { unir(T, R); unir(L, B); } break;
          case 10: if (centro) { unir(T, R); unir(L, B); } else { unir(T, L); unir(B, R); } break;
        }
      }
    }
    const usado = new Uint8Array(segs.length);
    const lazos = [];
    for (let s = 0; s < segs.length; s++) {
      if (usado[s]) continue;
      usado[s] = 1;
      const inicio = segs[s][0];
      let actual = segs[s][1];
      const lazo = [punto(inicio)];
      for (let guard = 0; guard < 1e7 && actual !== inicio; guard++) {
        lazo.push(punto(actual));
        const sig = (ady.get(actual) || []).find((k) => !usado[k]);
        if (sig === undefined) break;
        usado[sig] = 1;
        actual = segs[sig][0] === actual ? segs[sig][1] : segs[sig][0];
      }
      if (lazo.length > 2) lazos.push(lazo);
    }
    const partes = [];
    for (const lazo of lazos) {
      const sim = rdp(lazo.concat([lazo[0]]), tolerancia);
      if (sim.length < 4 || Math.abs(areaPoligono(sim)) < 1.5) continue;
      partes.push('M' + sim.slice(0, -1).map((p) => p[0].toFixed(2) + ' ' + p[1].toFixed(2)).join('L') + 'Z');
    }
    return partes.join('');
  }

  function areaPoligono(p) {
    let a = 0;
    for (let i = 0, n = p.length; i < n; i++) { const [x1, y1] = p[i], [x2, y2] = p[(i + 1) % n]; a += x1 * y2 - x2 * y1; }
    return a / 2;
  }

  function rdp(p, eps) {
    if (p.length < 3) return p;
    const marca = new Uint8Array(p.length);
    marca[0] = marca[p.length - 1] = 1;
    const pila = [[0, p.length - 1]];
    while (pila.length) {
      const [a, b] = pila.pop();
      let max = 0, idx = -1;
      const [ax, ay] = p[a], [bx, by] = p[b];
      const dx = bx - ax, dy = by - ay, L = Math.hypot(dx, dy) || 1e-9;
      for (let i = a + 1; i < b; i++) {
        const d = L > 1e-6 ? Math.abs(dy * p[i][0] - dx * p[i][1] + bx * ay - by * ax) / L : Math.hypot(p[i][0] - ax, p[i][1] - ay);
        if (d > max) { max = d; idx = i; }
      }
      if (max > eps && idx > 0) { marca[idx] = 1; pila.push([a, idx], [idx, b]); }
    }
    return p.filter((_, i) => marca[i]);
  }

  /* -------------------------------------------------------- Grabador */
  // Dos capas independientes: la imagen que sube la persona y el texto con letra.
  const capaVacia = () => ({ fuente: null, x: 0.5, y: 0.5, escala: 1, rot: 0 });

  class Grabador {
    constructor(lienzo, guias, materiales) {
      this.lienzo = lienzo;
      this.ctx = lienzo.getContext('2d', { willReadFrequently: true });
      this.guias = guias;
      this.gctx = guias.getContext('2d');
      this.materiales = materiales;
      this.tex = document.createElement('canvas');
      this.tctx = this.tex.getContext('2d', { willReadFrequently: true });
      this.capas = { imagen: capaVacia(), texto: capaVacia() };
      this.ajustes = Grabador.ajustesIniciales();
      this.pieza = null;
      this.E = null;
      this.progreso = 1;
      this._pendiente = 0;
    }

    static ajustesIniciales() { return { contraste: 50, modo: 'foto', invertir: false }; }
    static posicionInicial(capa) {
      return capa === 'texto' ? { x: 0.5, y: 0.5, escala: 1, rot: 0 } : { x: 0.5, y: 0.5, escala: 1, rot: 0 };
    }

    get tieneDiseno() { return !!(this.capas.imagen.fuente || this.capas.texto.fuente); }
    // compatibilidad: "imagen" = hay algo para grabar
    get imagen() { return this.tieneDiseno ? true : null; }

    async cargarPieza(pieza) {
      const [img, mascara] = await Promise.all([
        cargarImagen(pieza.foto),
        pieza.mascara ? cargarImagen(pieza.mascara) : Promise.resolve(null),
      ]);
      this.pieza = pieza;
      this.material = this.materiales[pieza.material] || this.materiales.acero;
      this.geo = crearGeometria(pieza.area);
      const W = img.naturalWidth, H = img.naturalHeight;
      for (const c of [this.lienzo, this.guias]) { c.width = W; c.height = H; }
      this.ctx.drawImage(img, 0, 0);
      this.base = this.ctx.getImageData(0, 0, W, H);
      this.salida = new ImageData(new Uint8ClampedArray(this.base.data), W, H);
      this.mascara = null;
      if (mascara) {
        const c = document.createElement('canvas'); c.width = W; c.height = H;
        const mc = c.getContext('2d'); mc.drawImage(mascara, 0, 0, W, H);
        this.mascara = mc.getImageData(0, 0, W, H).data;
      }
      const esc = Math.min(1.25, 640 / Math.max(this.geo.ancho, this.geo.alto));
      this.tw = Math.max(64, Math.round(this.geo.ancho * esc));
      this.th = Math.max(64, Math.round(this.geo.alto * esc));
      this.E = null;
      this.render();
    }

    ponerCapa(id, fuente) { this.capas[id].fuente = fuente; this.E = null; }
    quitarCapa(id) { this.capas[id].fuente = null; this.E = null; this.render(); }
    ponerImagen(img) { this.ponerCapa('imagen', img); }
    quitarImagen() { this.quitarCapa('imagen'); }

    // cambios: {x, y, escala, rot} van a la capa; {contraste, modo, invertir} a los ajustes.
    actualizar(capa, cambios, calidad = 'final') {
      for (const [k, v] of Object.entries(cambios)) {
        if (k in this.ajustes) this.ajustes[k] = v;
        else if (capa && this.capas[capa]) this.capas[capa][k] = v;
      }
      this.E = null;
      this.pedirRender(calidad);
    }

    pedirRender(calidad = 'final') {
      this._calidad = calidad;
      if (this._pendiente) return;
      this._pendiente = requestAnimationFrame(() => { this._pendiente = 0; this.render(this._calidad); });
    }

    // Transformación de una capa dentro de la textura de tw × th.
    transformacion(capa, tw, th) {
      const f = capa.fuente;
      const iw = f.naturalWidth || f.width, ih = f.naturalHeight || f.height;
      const aj = Math.min(tw / iw, th / ih) * 0.92 * capa.escala;
      return { tx: capa.x * tw, ty: capa.y * th, rot: capa.rot, aj, iw, ih };
    }

    dibujarCapa(capa, tw, th) {
      const c = this.tctx, t = this.transformacion(capa, tw, th);
      c.setTransform(1, 0, 0, 1, 0, 0);
      c.clearRect(0, 0, tw, th);
      c.imageSmoothingQuality = 'high';
      c.translate(t.tx, t.ty);
      c.rotate((t.rot * Math.PI) / 180);
      c.scale(t.aj, t.aj);
      c.drawImage(capa.fuente, -t.iw / 2, -t.ih / 2);
      c.setTransform(1, 0, 0, 1, 0, 0);
      return c.getImageData(0, 0, tw, th);
    }

    // calidad: 'borrador' (½, sin tramado) · 'final' · 'vector' (×2, sin tramado)
    textura(calidad, { conImagen = true, conTexto = true } = {}) {
      const f = calidad === 'borrador' ? 0.5 : calidad === 'vector' ? 2 : 1;
      const tw = Math.round(this.tw * f), th = Math.round(this.th * f);
      if (this.tex.width !== tw || this.tex.height !== th) { this.tex.width = tw; this.tex.height = th; }
      const E = new Float32Array(tw * th);
      const { imagen, texto } = this.capas, s = this.ajustes;
      if (conImagen && imagen.fuente) {
        const Ei = intensidad(this.dibujarCapa(imagen, tw, th), {
          contraste: s.contraste, modo: s.modo, invertir: s.invertir,
          tramado: this.material.tramado && calidad === 'final',
        });
        E.set(Ei);
      }
      if (conTexto && texto.fuente) {
        const px = this.dibujarCapa(texto, tw, th).data;
        for (let i = 0, j = 3; i < E.length; i++, j += 4) { const a = px[j] / 255; if (a > E[i]) E[i] = a; }
      }
      return { E, tw, th };
    }

    render(calidad = 'final') {
      if (!this.base) return;
      const out = this.salida.data, base = this.base.data;
      out.set(base);
      if (this.tieneDiseno) {
        if (!this.E || this.Ecal !== calidad) {
          const r = this.textura(calidad === 'borrador' ? 'borrador' : 'final');
          this.E = r.E; this.Ew = r.tw; this.Eh = r.th; this.Ecal = calidad;
        }
        this.componer(out, base);
      }
      this.ctx.putImageData(this.salida, 0, 0);
      this.dibujarGuias();
    }

    componer(out, base) {
      const W = this.base.width, g = this.geo, m = this.material, E = this.E, tw = this.Ew, th = this.Eh;
      const [x0, y0, x1, y1] = g.caja;
      const p = this.progreso;
      const rr = g.redondeo * Math.min(g.ancho, g.alto);
      const fuerza = m.fuerza, rel = m.relieve || 0;
      const col = m.color;
      const muestra = (tx, ty) => {
        if (tx < 0 || ty < 0 || tx > tw - 1 || ty > th - 1) {
          tx = clamp(tx, 0, tw - 1); ty = clamp(ty, 0, th - 1);
        }
        const ix = tx | 0, iy = ty | 0, fx = tx - ix, fy = ty - iy;
        const i = iy * tw + ix, ix1 = ix + 1 < tw ? 1 : 0, iy1 = iy + 1 < th ? tw : 0;
        const a = E[i] + (E[i + ix1] - E[i]) * fx;
        const b = E[i + iy1] + (E[i + iy1 + ix1] - E[i + iy1]) * fx;
        return a + (b - a) * fy;
      };
      const pxPorU = g.ancho, pxPorV = g.alto;
      for (let y = Math.max(0, y0); y < Math.min(this.base.height, y1); y++) {
        for (let x = Math.max(0, x0); x < Math.min(W, x1); x++) {
          const uv = g.atras(x + 0.5, y + 0.5);
          if (!uv) continue;
          const u = uv[0], v = uv[1];
          if (u < -0.002 || u > 1.002 || v < -0.002 || v > 1.002) continue;
          const du = Math.min(u, 1 - u) * pxPorU, dv = Math.min(v, 1 - v) * pxPorV;
          let cob = clamp(Math.min(du, dv) + 0.5, 0, 1);
          if (rr > 0 && du < rr && dv < rr) cob *= clamp(rr - Math.hypot(rr - du, rr - dv) + 0.5, 0, 1);
          if (cob <= 0) continue;
          const j = (y * W + x) * 4;
          if (this.mascara) cob *= this.mascara[j] / 255;
          if (p < 1) cob *= clamp((p - v) / 0.035, 0, 1);
          if (cob <= 0) continue;
          const tx = u * tw - 0.5, ty = v * th - 0.5;
          const e = muestra(tx, ty) * cob;
          if (e < 0.003) continue;
          const e2 = muestra(tx - 1.2, ty - 1.2) * cob;
          const borde = e - e2;
          const r0 = base[j], g0 = base[j + 1], b0 = base[j + 2];
          const L = (0.2126 * r0 + 0.7152 * g0 + 0.0722 * b0) / 255;
          const t = e * fuerza;
          let r, gg, b;
          if (m.modo === 'quemar') {
            const k = 0.45 + 0.9 * L;
            r = r0 + (col[0] * k - r0) * t; gg = g0 + (col[1] * k - g0) * t; b = b0 + (col[2] * k - b0) * t;
          } else if (m.modo === 'oscurecer') {
            const brillo = Math.max(0, L - 0.7) / 0.3;
            r = r0 + (col[0] - r0) * t; gg = g0 + (col[1] - g0) * t; b = b0 + (col[2] - b0) * t;
            const add = brillo * brillo * m.brillo * 150 * t;
            r += add; gg += add; b += add;
          } else {
            const curva = Math.sqrt(Math.max(0, 1 - uv[2] * uv[2]));
            const k = (m.piso + m.ganancia * L) * (0.62 + 0.38 * curva);
            const brillo = Math.max(0, L - 0.3) * 1.4;
            r = r0 + (col[0] * k + brillo * 60 - r0) * t; gg = g0 + (col[1] * k + brillo * 60 - g0) * t; b = b0 + (col[2] * k + brillo * 64 - b0) * t;
          }
          if (rel) {
            const sh = borde > 0 ? -borde * 70 * rel : -borde * 38 * rel;
            r += sh; gg += sh; b += sh;
          }
          out[j] = r; out[j + 1] = gg; out[j + 2] = b;
        }
      }
    }

    dibujarGuias(mostrarArea = true) {
      const c = this.gctx, g = this.geo;
      c.clearRect(0, 0, this.guias.width, this.guias.height);
      if (!g) return;
      if (mostrarArea) {
        c.save();
        c.beginPath();
        g.contorno.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
        c.closePath();
        c.setLineDash([10, 8]);
        c.lineWidth = 2.5;
        c.strokeStyle = this.tieneDiseno ? 'rgba(255,240,245,.55)' : 'rgba(255,240,245,.95)';
        c.shadowColor = 'rgba(46,35,39,.55)'; c.shadowBlur = 4;
        c.stroke();
        c.restore();
      }
      if (this.progreso < 1 && this.tieneDiseno) {
        const v = clamp(this.progreso, 0, 1);
        c.save();
        c.beginPath();
        for (let i = 0; i <= 40; i++) { const [x, y] = g.adelante(i / 40, v); i ? c.lineTo(x, y) : c.moveTo(x, y); }
        c.lineCap = 'round';
        c.strokeStyle = 'rgba(255,214,226,.95)'; c.lineWidth = 3;
        c.shadowColor = 'rgba(236,72,128,.95)'; c.shadowBlur = 22;
        c.stroke(); c.stroke();
        c.restore();
      }
    }

    revelar(duracion = 1100) {
      if (!this.tieneDiseno) return Promise.resolve();
      cancelAnimationFrame(this._anim);
      const t0 = performance.now();
      return new Promise((ok) => {
        const paso = (t) => {
          const k = clamp((t - t0) / duracion, 0, 1);
          this.progreso = k * 1.04;
          this.render('final');
          if (k < 1) this._anim = requestAnimationFrame(paso);
          else { this.progreso = 1; this.render('final'); ok(); }
        };
        this._anim = requestAnimationFrame(paso);
      });
    }

    exportarPNG() {
      return new Promise((ok) => {
        cancelAnimationFrame(this._anim);
        this.progreso = 1;
        this.render('final');
        this.lienzo.toBlob((b) => ok(b), 'image/png');
      });
    }

    // Diseño solo (negro sobre blanco, alta resolución): para mandar por WhatsApp.
    exportarDisenoPNG() {
      const { E, tw, th } = this.textura('vector');
      const c = document.createElement('canvas'); c.width = tw + 40; c.height = th + 40;
      const x = c.getContext('2d');
      x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height);
      const img = x.createImageData(tw, th), d = img.data;
      for (let i = 0, j = 0; i < E.length; i++, j += 4) { const v = 255 * (1 - clamp(E[i], 0, 1)); d[j] = d[j + 1] = d[j + 2] = v; d[j + 3] = 255; }
      x.putImageData(img, 20, 20);
      const rr = this.geo.redondeo * Math.min(tw, th);
      x.setLineDash([8, 6]); x.strokeStyle = '#E2B5C1'; x.lineWidth = 2;
      x.beginPath(); x.roundRect ? x.roundRect(20, 20, tw, th, rr) : x.rect(20, 20, tw, th); x.stroke();
      return new Promise((ok) => c.toBlob(ok, 'image/png'));
    }

    // Archivo vectorial para el láser: texto como trazos, imagen vectorizada
    // (modo Trazo) o en escala de grises (modo Foto), recortado al área.
    exportarSVG(meta = {}) {
      const tw = this.tw, th = this.th, g = this.geo;
      const rr = (g.redondeo * Math.min(tw, th)).toFixed(2);
      const { imagen, texto } = this.capas;
      const cuerpo = [];
      if (imagen.fuente) {
        if (this.ajustes.modo === 'trazo') {
          const r = this.textura('vector', { conTexto: false });
          const d = trazar(r.E, r.tw, r.th, 0.5, 0.7);
          cuerpo.push(`<path id="imagen-vectorizada" transform="scale(${(tw / r.tw).toFixed(6)})" fill="#000" fill-rule="evenodd" d="${d}"/>`);
        } else {
          const r = this.textura('vector', { conTexto: false });
          const c = document.createElement('canvas'); c.width = r.tw; c.height = r.th;
          const x = c.getContext('2d'), img = x.createImageData(r.tw, r.th), dd = img.data;
          for (let i = 0, j = 0; i < r.E.length; i++, j += 4) { const v = 255 * (1 - clamp(r.E[i], 0, 1)); dd[j] = dd[j + 1] = dd[j + 2] = v; dd[j + 3] = 255; }
          x.putImageData(img, 0, 0);
          cuerpo.push(`<image id="imagen-foto" x="0" y="0" width="${tw}" height="${th}" preserveAspectRatio="none" href="${c.toDataURL('image/png')}"/>`);
        }
      }
      if (texto.fuente && texto.fuente.trazos) {
        const t = this.transformacion(texto, tw, th);
        cuerpo.push(`<g id="texto" transform="translate(${t.tx.toFixed(2)} ${t.ty.toFixed(2)}) rotate(${(+t.rot).toFixed(2)}) scale(${t.aj.toFixed(5)}) translate(${(-t.iw / 2).toFixed(2)} ${(-t.ih / 2).toFixed(2)})"><path fill="#000" d="${texto.fuente.trazos}"/></g>`);
      }
      const mm = meta.medidaMm;
      const tam = mm ? ` width="${mm.ancho}mm" height="${mm.alto}mm"` : ` width="${tw}" height="${th}"`;
      const x = (s) => String(s || '').replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
      return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${tw} ${th}"${tam}>
  <title>${x(meta.titulo || 'Diseño para grabar')}</title>
  <desc>${x(meta.descripcion || '')}</desc>
  <defs><clipPath id="area"><rect width="${tw}" height="${th}" rx="${rr}"/></clipPath></defs>
  <g id="grabado" clip-path="url(#area)">
    ${cuerpo.join('\n    ')}
  </g>
  <rect id="referencia-area-no-grabar" width="${tw}" height="${th}" rx="${rr}" fill="none" stroke="#E2B5C1" stroke-width="1" stroke-dasharray="6 4"/>
</svg>`;
    }

    aLienzo(clientX, clientY) {
      const r = this.lienzo.getBoundingClientRect();
      return [((clientX - r.left) * this.lienzo.width) / r.width, ((clientY - r.top) * this.lienzo.height) / r.height];
    }
  }

  function cargarImagen(src) {
    return new Promise((ok, mal) => {
      const img = new Image();
      img.decoding = 'async';
      img.onload = () => ok(img);
      img.onerror = () => mal(new Error('No se pudo cargar ' + src));
      img.src = src;
    });
  }

  window.Grabador = Grabador;
  window.cargarImagen = cargarImagen;
  window.GrabadorUtil = { crearGeometria, intensidad, crearTexto, trazar };
})();
