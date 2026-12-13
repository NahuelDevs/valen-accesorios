/* ==========================================================================
   Valen Accesorios — interacción de la página
   ========================================================================== */
(function () {
  'use strict';
  const C = window.VALEN_CONFIG;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const sinMovimiento = window.matchMedia('(prefers-reduced-motion: reduce)');
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const esc = (t) => String(t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const espera = (ms) => new Promise((r) => setTimeout(r, ms));
  const suave = () => (sinMovimiento.matches ? 'auto' : 'smooth');

  /* ----------------------------------------------------------- marca */
  const mapaPaleta = {
    blanco: '--blanco', papel: '--papel', rosa: '--rosa', rosaSuave: '--rosa-suave', fucsia: '--fucsia',
    fucsiaOscuro: '--fucsia-oscuro', ciruela: '--ciruela', ciruelaOscuro: '--ciruela-oscuro', tinta: '--tinta', textoSuave: '--texto-suave',
  };
  Object.entries(C.paleta || {}).forEach(([k, v]) => mapaPaleta[k] && document.documentElement.style.setProperty(mapaPaleta[k], v));

  const logo = C.marca.logoOriginal || C.marca.logo;
  $$('[data-logo]').forEach((img) => (img.src = logo));
  $$('[data-lema]').forEach((n) => (n.textContent = C.marca.lema));
  $$('[data-frase]').forEach((n) => (n.textContent = C.marca.frase));
  $$('[data-usuario]').forEach((n) => (n.textContent = '@' + C.marca.usuarioInstagram));
  $$('[data-wa-visible]').forEach((n) => (n.textContent = C.contacto.whatsappVisible || ''));
  const heroImg = $('[data-hero]');
  heroImg.src = C.hero.foto; heroImg.alt = C.hero.alt;
  $('#anio').textContent = new Date().getFullYear();
  const sellos = [C.servicios.envios, C.servicios.entregas, C.servicios.ubicacion].filter(Boolean);
  $$('[data-servicios]').forEach((ul) => (ul.innerHTML = sellos.map((s) => `<li>${esc(s)}</li>`).join('')));
  $('#pagos').textContent = 'Pagás con ' + listaHumana(C.servicios.pagos.map((p) => p.toLowerCase().replace('mercado pago', 'Mercado Pago'))) + '.';
  function listaHumana(a) { return a.length > 1 ? a.slice(0, -1).join(', ') + ' o ' + a[a.length - 1] : a.join(''); }

  /* -------------------------------------------------------- WhatsApp */
  const wa = {
    conNumero: !!C.contacto.whatsappNumero,
    enlace(texto) {
      if (this.conNumero) return `https://wa.me/${C.contacto.whatsappNumero}?text=${encodeURIComponent(texto)}`;
      return C.contacto.whatsappBio;
    },
  };
  const plantilla = (t, datos) => t.replace(/\{(\w+)\}/g, (_, k) => datos[k] ?? '');
  const precioUY = (n) => '$U ' + Number(n).toLocaleString('es-UY');
  $('#contacto-wa').href = wa.enlace(C.mensajes.general);
  $('#contacto-ig').href = C.contacto.instagram;
  $('#trabajos-ig').href = C.contacto.instagram;

  /* ------------------------------------------------------- utilidades */
  let avisoT;
  function avisar(texto, tipo = 'ok') {
    const a = $('#aviso');
    a.textContent = texto;
    a.dataset.tipo = tipo;
    a.classList.add('aviso--visible');
    clearTimeout(avisoT);
    avisoT = setTimeout(() => a.classList.remove('aviso--visible'), 3200);
  }
  async function copiar(texto) {
    try { await navigator.clipboard.writeText(texto); } catch {
      const t = document.createElement('textarea');
      t.value = texto; t.setAttribute('readonly', ''); t.style.position = 'fixed'; t.style.opacity = '0';
      document.body.appendChild(t); t.select();
      try { document.execCommand('copy'); } finally { t.remove(); }
    }
  }
  function pulso(el) {
    if (!el || sinMovimiento.matches) return;
    el.classList.remove('pulso'); void el.offsetWidth; el.classList.add('pulso');
  }
  function descargar(blob, nombre) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = nombre;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  }

  /* ============================================================ LETRAS */
  // Cada letra se registra como fuente CSS (tarjetas) y se lee con opentype.js
  // (texto vectorial para el editor y el SVG). Se cargan recién cuando se usan.
  const letras = C.letras || [];
  const familia = (l) => `ValenLetra${l.n}`;
  const estiloLetras = document.createElement('style');
  estiloLetras.textContent = letras.map((l) => `@font-face{font-family:'${familia(l)}';src:url('${l.archivo}') format('truetype');font-display:swap}`).join('');
  document.head.appendChild(estiloLetras);
  const fuentes = new Map();
  function fuente(l) {
    if (!fuentes.has(l.n)) {
      fuentes.set(l.n, fetch(l.archivo).then((r) => { if (!r.ok) throw new Error(l.archivo); return r.arrayBuffer(); })
        .then((b) => window.opentype.parse(b)).catch((e) => { fuentes.delete(l.n); throw e; }));
    }
    return fuentes.get(l.n);
  }
  const letraPorN = (n) => letras.find((l) => l.n === +n) || letras[0];

  /* ============================================================ EDITOR */
  const piezasDisponibles = C.piezas.filter((p) => C.modo !== 'publico' || (p.fotoReal && p.disponible === 'confirmada'));
  const grabador = new window.Grabador($('#lienzo'), $('#guias'), C.materiales);
  const ed = { pieza: null, variante: '', nombreArchivo: '', capa: 'texto', texto: '', letra: letraPorN(C.letraInicial || 1) };

  // 1 · piezas
  const contPiezas = $('#piezas');
  contPiezas.innerHTML = piezasDisponibles.map((p, i) => `
    <button type="button" class="pieza" role="radio" aria-checked="${i === 0}" tabindex="${i === 0 ? 0 : -1}" data-id="${p.id}">
      <span class="pieza__foto"><img src="${esc(p.foto)}" alt="" width="80" height="100" loading="lazy"></span>
      <span class="pieza__nombre">${esc(p.nombre)}</span>
      <span class="pieza__desc">${esc(p.descripcion)}</span>
      ${p.fotoReal ? '' : '<span class="pieza__demo">demo</span>'}
      ${p.disponible !== 'confirmada' ? '<span class="pieza__confirmar">a confirmar</span>' : ''}
    </button>`).join('');
  contPiezas.addEventListener('click', (e) => { const b = e.target.closest('.pieza'); if (b) elegirPieza(b.dataset.id, true); });
  contPiezas.addEventListener('keydown', (e) => navegarRadios(e, $$('.pieza', contPiezas), (b) => elegirPieza(b.dataset.id, true)));

  function navegarRadios(e, botones, elegir) {
    const i = botones.indexOf(document.activeElement);
    if (i < 0) return;
    let j = null;
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') j = (i + 1) % botones.length;
    if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') j = (i - 1 + botones.length) % botones.length;
    if (j !== null) { e.preventDefault(); botones[j].focus(); elegir(botones[j]); }
  }

  async function elegirPieza(id, animar) {
    const p = piezasDisponibles.find((x) => x.id === id) || piezasDisponibles[0];
    if (!p || (ed.pieza && ed.pieza.id === p.id && grabador.base)) return;
    ed.pieza = p;
    $$('.pieza', contPiezas).forEach((b) => { const sel = b.dataset.id === p.id; b.setAttribute('aria-checked', sel); b.tabIndex = sel ? 0 : -1; });
    const campo = $('#campo-variante'), sel = $('#variante');
    sel.innerHTML = p.variantes.map((v) => `<option>${esc(v)}</option>`).join('');
    campo.hidden = p.variantes.length < 2;
    ed.variante = p.variantes[0] || '';
    $('#etiqueta-demo').hidden = !!p.fotoReal;
    const esc0 = $('#escenario');
    const transicion = animar && !sinMovimiento.matches;
    if (transicion) { esc0.classList.add('escenario--saliendo'); await espera(170); }
    try { await grabador.cargarPieza(p); } catch (err) { avisar('No pudimos cargar la foto de la pieza.', 'error'); console.error(err); }
    if (transicion) {
      esc0.classList.remove('escenario--saliendo');
      esc0.classList.add('escenario--entrando');
      await espera(20);
      esc0.classList.remove('escenario--entrando');
      if (grabador.tieneDiseno) grabador.revelar(700);
    }
    actualizarMensaje();
  }
  $('#variante').addEventListener('change', (e) => { ed.variante = e.target.value; actualizarMensaje(); });

  // 2 · pestañas Texto / Imagen (también define qué capa se ajusta)
  const pestanas = $$('.pestanas [role="tab"]');
  pestanas.forEach((t) => t.addEventListener('click', () => elegirCapa(t.dataset.capa, true)));
  $('.pestanas').addEventListener('keydown', (e) => navegarRadios(e, pestanas, (t) => elegirCapa(t.dataset.capa, true)));
  function elegirCapa(capa, desdeUsuario) {
    ed.capa = capa;
    pestanas.forEach((t) => { const s = t.dataset.capa === capa; t.setAttribute('aria-selected', s); t.tabIndex = s ? 0 : -1; });
    $('#panel-texto').hidden = capa !== 'texto';
    $('#panel-imagen').hidden = capa !== 'imagen';
    if (desdeUsuario) pulso($(`.pestanas [data-capa="${capa}"]`));
    estadoAjustes();
  }

  // 2a · texto
  const campoTexto = $('#texto');
  let textoT;
  campoTexto.addEventListener('input', () => {
    // máx. 3 renglones
    const l = campoTexto.value.split('\n');
    if (l.length > 3) { const pos = campoTexto.selectionStart; campoTexto.value = l.slice(0, 3).join('\n'); campoTexto.selectionStart = campoTexto.selectionEnd = Math.min(pos, campoTexto.value.length); }
    clearTimeout(textoT);
    textoT = setTimeout(() => ponerTexto(campoTexto.value), 140);
  });
  $('#b-corazon').addEventListener('click', (e) => {
    const s = campoTexto.selectionStart ?? campoTexto.value.length, f = campoTexto.selectionEnd ?? s;
    campoTexto.value = campoTexto.value.slice(0, s) + '♥' + campoTexto.value.slice(f);
    campoTexto.selectionStart = campoTexto.selectionEnd = s + 1;
    campoTexto.focus();
    pulso(e.currentTarget);
    ponerTexto(campoTexto.value);
  });

  let textoSerie = 0;
  async function ponerTexto(valor, { revelar = true } = {}) {
    const serie = ++textoSerie;
    const habia = !!grabador.capas.texto.fuente;
    ed.texto = valor.trim() ? valor : '';
    if (!ed.texto) {
      grabador.quitarCapa('texto');
      trasCambioDiseno();
      return;
    }
    let font;
    try { font = await fuente(ed.letra); } catch { avisar('No pudimos cargar esa letra. Revisá tu conexión.', 'error'); return; }
    if (serie !== textoSerie) return;
    const t = window.GrabadorUtil.crearTexto(font, ed.texto, { mayusculas: ed.letra.mayusculas });
    if (!t) { grabador.quitarCapa('texto'); trasCambioDiseno(); return; }
    if (!habia) Object.assign(grabador.capas.texto, window.Grabador.posicionInicial('texto'));
    grabador.ponerCapa('texto', t.lienzo);
    trasCambioDiseno();
    if (!habia && revelar && !sinMovimiento.matches) await grabador.revelar(900);
    else grabador.pedirRender('final');
  }

  // selector de letras dentro del editor
  const contLetras = $('#letras-mini');
  contLetras.innerHTML = letras.map((l) => `
    <button type="button" class="letra-mini" role="radio" aria-checked="false" tabindex="-1" data-n="${l.n}" aria-label="Letra ${l.n}: ${esc(l.nombre)}">
      <span class="letra-mini__n">${l.n}</span>
      <span class="letra-mini__muestra" style="font-family:'${familia(l)}';font-size:${((l.nombre.length > 12 ? 0.92 : 1.12) * l.ajuste).toFixed(2)}rem">${esc(l.mayusculas ? l.nombre.toUpperCase() : l.nombre)}</span>
    </button>`).join('');
  contLetras.addEventListener('click', (e) => { const b = e.target.closest('.letra-mini'); if (b) elegirLetra(b.dataset.n, true); });
  contLetras.addEventListener('keydown', (e) => navegarRadios(e, $$('.letra-mini', contLetras), (b) => elegirLetra(b.dataset.n, true)));

  function elegirLetra(n, desdeUsuario) {
    ed.letra = letraPorN(n);
    $$('.letra-mini', contLetras).forEach((b) => { const s = +b.dataset.n === ed.letra.n; b.setAttribute('aria-checked', s); b.tabIndex = s ? 0 : -1; });
    $$('.letra', $('#letras-grilla')).forEach((li) => li.classList.toggle('letra--elegida', +li.dataset.n === ed.letra.n));
    if (desdeUsuario) {
      const b = $(`.letra-mini[data-n="${ed.letra.n}"]`, contLetras);
      pulso(b);
      b.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: suave() });
    }
    fuente(ed.letra).catch(() => {});
    if (ed.texto) ponerTexto(ed.texto, { revelar: false });
    actualizarMensaje();
  }

  // 2b · imagen
  const archivo = $('#archivo');
  archivo.addEventListener('change', () => archivo.files[0] && cargarArchivo(archivo.files[0]));
  const TIPOS = ['image/png', 'image/jpeg', 'image/webp'];
  async function cargarArchivo(f) {
    if (!TIPOS.includes(f.type)) { avisar('Usá una imagen PNG, JPG o WebP.', 'error'); return; }
    if (f.size > 25 * 1024 * 1024) { avisar('La imagen pesa más de 25 MB. Probá con una más liviana.', 'error'); return; }
    const url = URL.createObjectURL(f);
    try { const img = await window.cargarImagen(url); await usarImagen(reducir(img), f.name); }
    catch { avisar('No pudimos abrir esa imagen.', 'error'); }
    finally { URL.revokeObjectURL(url); }
  }
  // Limita el tamaño para que el editor responda rápido en el celular.
  function reducir(img) {
    const max = 1800, w = img.naturalWidth, h = img.naturalHeight;
    if (Math.max(w, h) <= max) return img;
    const f = max / Math.max(w, h), c = document.createElement('canvas');
    c.width = Math.round(w * f); c.height = Math.round(h * f);
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    return c;
  }
  async function usarImagen(img, nombre) {
    ed.nombreArchivo = nombre;
    elegirCapa('imagen');
    Object.assign(grabador.capas.imagen, window.Grabador.posicionInicial('imagen'));
    Object.assign(grabador.ajustes, window.Grabador.ajustesIniciales());
    grabador.ponerCapa('imagen', img);
    const a = $('#archivo-actual');
    a.hidden = false;
    a.innerHTML = `<span>✓</span> ${esc(nombre)} <button type="button" class="enlace" id="b-quitar">Quitar</button>`;
    $('#b-quitar').addEventListener('click', quitarImagen);
    trasCambioDiseno();
    pulso($('#zona-carga'));
    if (window.matchMedia('(max-width: 899px)').matches) $('#escena').scrollIntoView({ behavior: suave(), block: 'start' });
    if (sinMovimiento.matches) grabador.render('final'); else await grabador.revelar(1150);
    avisar('Imagen cargada. Ajustala a tu gusto.');
  }
  function quitarImagen() {
    grabador.quitarCapa('imagen');
    archivo.value = '';
    ed.nombreArchivo = '';
    $('#archivo-actual').hidden = true;
    trasCambioDiseno();
    archivo.focus();
  }
  const contEj = $('#ejemplos');
  (C.ejemplos || []).forEach((ej) => {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'chip';
    b.innerHTML = `${esc(ej.nombre)} <small>${esc(ej.nota)}</small>`;
    b.addEventListener('click', async () => {
      try { await usarImagen(await window.cargarImagen(ej.archivo), `Ejemplo: ${ej.nombre}`); } catch { avisar('No se pudo cargar el ejemplo.', 'error'); }
    });
    contEj.appendChild(b);
  });

  // arrastrar y soltar
  let contadorArrastre = 0;
  const marcaSoltar = $('#soltar-aqui');
  ['dragenter', 'dragover'].forEach((t) => document.addEventListener(t, (e) => {
    if (!e.dataTransfer || !Array.from(e.dataTransfer.types || []).includes('Files')) return;
    e.preventDefault();
    if (t === 'dragenter') contadorArrastre++;
    $('#zona-carga').classList.add('soltar--activo');
    marcaSoltar.hidden = false;
  }));
  document.addEventListener('dragleave', () => {
    contadorArrastre = Math.max(0, contadorArrastre - 1);
    if (!contadorArrastre) { $('#zona-carga').classList.remove('soltar--activo'); marcaSoltar.hidden = true; }
  });
  document.addEventListener('drop', (e) => {
    if (!e.dataTransfer || !e.dataTransfer.files.length) return;
    e.preventDefault();
    contadorArrastre = 0;
    $('#zona-carga').classList.remove('soltar--activo');
    marcaSoltar.hidden = true;
    if (!(e.target.closest && e.target.closest('#probar'))) $('#probar').scrollIntoView({ behavior: suave() });
    cargarArchivo(e.dataTransfer.files[0]);
  });

  // estado común después de cambiar texto o imagen
  function trasCambioDiseno() {
    const hayT = !!grabador.capas.texto.fuente, hayI = !!grabador.capas.imagen.fuente;
    $('[data-ok="texto"]').hidden = !hayT;
    $('[data-ok="imagen"]').hidden = !hayI;
    $('#escena-vacia').hidden = hayT || hayI;
    $('#escenario').classList.toggle('escenario--con-imagen', hayT || hayI);
    estadoAjustes();
    actualizarMensaje();
  }

  // 3 · ajustes (sobre la capa activa)
  const cEscala = $('#c-escala'), cRot = $('#c-rot'), cCon = $('#c-contraste'), cInv = $('#c-invertir');
  // Capa que mueven los gestos: la pestaña activa, o la única que tenga contenido.
  function capaEditable() {
    const c = grabador.capas;
    if (c[ed.capa].fuente) return ed.capa;
    const otra = ed.capa === 'texto' ? 'imagen' : 'texto';
    return c[otra].fuente ? otra : null;
  }
  function estadoAjustes() {
    const capa = capaEditable();
    const bloqueado = !capa;
    $('#paso-ajustes').dataset.bloqueado = String(bloqueado);
    $$('#paso-ajustes input, #paso-ajustes button').forEach((n) => { n.disabled = bloqueado; });
    $('#ajustes-imagen').hidden = capa !== 'imagen';
    $('#ajustando').textContent = capa ? (capa === 'texto' ? '· el texto' : '· la imagen') : '';
    const ambas = grabador.capas.texto.fuente && grabador.capas.imagen.fuente;
    const et = $('#etiqueta-capa');
    et.hidden = !ambas;
    et.textContent = capa === 'texto' ? 'Moviendo: texto' : 'Moviendo: imagen';
    sincronizarControles();
  }
  function sincronizarControles() {
    const capa = capaEditable();
    const s = capa ? grabador.capas[capa] : window.Grabador.posicionInicial('texto'), a = grabador.ajustes;
    cEscala.value = Math.round(s.escala * 100); $('#o-escala').textContent = cEscala.value + '%';
    cRot.value = Math.round(s.rot); $('#o-rot').textContent = cRot.value + '°';
    cCon.value = a.contraste; $('#o-contraste').textContent = a.contraste;
    cInv.checked = a.invertir;
    $$('.segmentado [data-modo]').forEach((b) => b.setAttribute('aria-checked', b.dataset.modo === a.modo));
  }
  let idleT;
  function cambiar(c, interactivo) {
    const capa = capaEditable();
    if (!capa) return;
    grabador.actualizar(capa, c, interactivo ? 'borrador' : 'final');
    sincronizarControles();
    clearTimeout(idleT);
    if (interactivo) idleT = setTimeout(() => { grabador.pedirRender('final'); actualizarMensaje(); }, 160);
    else actualizarMensaje();
  }
  cEscala.addEventListener('input', () => cambiar({ escala: cEscala.value / 100 }, true));
  cRot.addEventListener('input', () => cambiar({ rot: +cRot.value }, true));
  cCon.addEventListener('input', () => cambiar({ contraste: +cCon.value }, true));
  [cEscala, cRot, cCon].forEach((c) => c.addEventListener('change', () => grabador.pedirRender('final')));
  cInv.addEventListener('change', () => cambiar({ invertir: cInv.checked }));
  $$('.segmentado [data-modo]').forEach((b) => b.addEventListener('click', () => { cambiar({ modo: b.dataset.modo }); pulso(b); }));
  $('.segmentado').addEventListener('keydown', (e) => {
    if (!['ArrowLeft', 'ArrowRight'].includes(e.key)) return;
    e.preventDefault();
    const modo = grabador.ajustes.modo === 'foto' ? 'trazo' : 'foto';
    cambiar({ modo });
    $(`.segmentado [data-modo="${modo}"]`).focus();
  });
  $('#b-centrar').addEventListener('click', (e) => { cambiar({ x: 0.5, y: 0.5 }); pulso(e.currentTarget); });
  $('#b-reset').addEventListener('click', (e) => { restablecer(); pulso(e.currentTarget); avisar('Ajustes restablecidos.'); });
  function restablecer() {
    const capa = capaEditable();
    if (!capa) return;
    Object.assign(grabador.capas[capa], window.Grabador.posicionInicial(capa));
    if (capa === 'imagen') Object.assign(grabador.ajustes, window.Grabador.ajustesIniciales());
    grabador.E = null;
    sincronizarControles();
    grabador.pedirRender('final');
    actualizarMensaje();
  }

  // gestos sobre la vista previa
  const lienzo = $('#lienzo');
  const punteros = new Map();
  let gesto = null;
  lienzo.addEventListener('pointerdown', (e) => {
    const capa = capaEditable();
    if (!capa) return;
    lienzo.setPointerCapture(e.pointerId);
    punteros.set(e.pointerId, grabador.aLienzo(e.clientX, e.clientY));
    iniciarGesto();
    $('#escenario').classList.add('escenario--arrastrando');
  });
  lienzo.addEventListener('pointermove', (e) => {
    if (!punteros.has(e.pointerId) || !gesto) return;
    punteros.set(e.pointerId, grabador.aLienzo(e.clientX, e.clientY));
    const pts = [...punteros.values()];
    const s0 = gesto.estado, g = grabador.geo;
    if (pts.length === 1 && gesto.n === 1) {
      const [du, dv] = g.pantallaATextura(pts[0][0] - gesto.p[0][0], pts[0][1] - gesto.p[0][1]);
      cambiar({ x: clamp(s0.x + du, -0.5, 1.5), y: clamp(s0.y + dv, -0.5, 1.5) }, true);
    } else if (pts.length >= 2 && gesto.n >= 2) {
      const [a, b] = pts, [a0, b0] = gesto.p;
      const d = Math.hypot(b[0] - a[0], b[1] - a[1]), d0 = Math.hypot(b0[0] - a0[0], b0[1] - a0[1]) || 1;
      const ang = Math.atan2(b[1] - a[1], b[0] - a[0]) - Math.atan2(b0[1] - a0[1], b0[0] - a0[0]);
      const m = [(a[0] + b[0]) / 2 - (a0[0] + b0[0]) / 2, (a[1] + b[1]) / 2 - (a0[1] + b0[1]) / 2];
      const [du, dv] = g.pantallaATextura(m[0], m[1]);
      let rot = s0.rot + (ang * 180) / Math.PI;
      rot = ((rot + 540) % 360) - 180;
      cambiar({ escala: clamp(s0.escala * (d / d0), 0.1, 3), rot, x: clamp(s0.x + du, -0.5, 1.5), y: clamp(s0.y + dv, -0.5, 1.5) }, true);
    }
  });
  const fin = (e) => {
    if (!punteros.has(e.pointerId)) return;
    punteros.delete(e.pointerId);
    if (punteros.size) iniciarGesto();
    else { gesto = null; $('#escenario').classList.remove('escenario--arrastrando'); grabador.pedirRender('final'); }
  };
  lienzo.addEventListener('pointerup', fin);
  lienzo.addEventListener('pointercancel', fin);
  function iniciarGesto() {
    const capa = capaEditable();
    gesto = { n: punteros.size, p: [...punteros.values()].map((p) => p.slice()), estado: { ...grabador.capas[capa] } };
  }
  lienzo.addEventListener('wheel', (e) => {
    const capa = capaEditable();
    if (!capa) return;
    e.preventDefault();
    const f = Math.exp(-e.deltaY * 0.0015);
    cambiar({ escala: clamp(grabador.capas[capa].escala * f, 0.1, 3) }, true);
  }, { passive: false });
  lienzo.addEventListener('keydown', (e) => {
    const capa = capaEditable();
    if (!capa) return;
    const s = grabador.capas[capa], paso = e.shiftKey ? 0.05 : 0.01;
    const acciones = {
      ArrowLeft: { x: s.x - paso }, ArrowRight: { x: s.x + paso }, ArrowUp: { y: s.y - paso }, ArrowDown: { y: s.y + paso },
      '+': { escala: clamp(s.escala * 1.05, 0.1, 3) }, '=': { escala: clamp(s.escala * 1.05, 0.1, 3) },
      '-': { escala: clamp(s.escala / 1.05, 0.1, 3) }, q: { rot: s.rot - 2 }, e: { rot: s.rot + 2 },
      Q: { rot: s.rot - 10 }, E: { rot: s.rot + 10 },
    };
    if (e.key === '0') { e.preventDefault(); restablecer(); avisar('Ajustes restablecidos.'); return; }
    if (acciones[e.key]) { e.preventDefault(); cambiar(acciones[e.key], true); }
  });

  /* ------------------------------------------- 4 · diseño → Valen */
  // El diseño viaja en el enlace (#d=…): pieza, variante, texto, letra y posición.
  // La imagen no viaja (se queda en el dispositivo): se adjunta en el chat.
  const b64 = {
    codificar(obj) {
      const bytes = new TextEncoder().encode(JSON.stringify(obj));
      let s = ''; bytes.forEach((b) => (s += String.fromCharCode(b)));
      return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    },
    decodificar(t) {
      const s = atob(t.replace(/-/g, '+').replace(/_/g, '/'));
      return JSON.parse(new TextDecoder().decode(Uint8Array.from(s, (c) => c.charCodeAt(0))));
    },
  };
  const r3 = (v) => Math.round(v * 1000) / 1000;
  function datosDiseno() {
    const t = grabador.capas.texto;
    const d = { p: ed.pieza && ed.pieza.id, v: ed.variante };
    if (ed.texto && t.fuente) Object.assign(d, { t: ed.texto, l: ed.letra.n, c: [r3(t.x), r3(t.y), r3(t.escala), Math.round(t.rot)] });
    if (grabador.capas.imagen.fuente) d.i = 1;
    return d;
  }
  function enlaceDiseno() {
    const base = location.href.split('#')[0].split('?')[0];
    return `${base}#d=${b64.codificar(datosDiseno())}`;
  }
  function detalleDiseno() {
    const l = [];
    const hayT = ed.texto && grabador.capas.texto.fuente, hayI = grabador.capas.imagen.fuente;
    if (hayT) l.push(`Texto: “${ed.texto.trim().replace(/\n+/g, ' / ')}” · Letra Nº ${ed.letra.n} (${ed.letra.nombre})`);
    if (hayI) l.push('Te adjunto la imagen y la vista previa.');
    if (hayT) l.push(`Mi diseño: ${enlaceDiseno()}`);
    else if (!hayI) l.push('Todavía no armé el diseño.');
    return l.length ? '\n' + l.join('\n') : '';
  }
  function mensajeGrabado() {
    const p = ed.pieza;
    return plantilla(C.mensajes.grabado, { pieza: p ? p.nombre.toLowerCase() : 'una pieza', variante: ed.variante, detalle: detalleDiseno() });
  }
  let mensajeT;
  function actualizarMensaje() {
    clearTimeout(mensajeT);
    mensajeT = setTimeout(() => {
      const m = mensajeGrabado();
      $('#mensaje-texto').textContent = m;
      const url = wa.enlace(m);
      $('#b-consultar').href = url;
      $('#bm-consultar').href = url;
      if (!wa.conNumero) {
        $('#b-consultar-texto').textContent = 'Copiar mensaje y abrir WhatsApp';
        $('#b-abrir-wa').hidden = false;
        $('#b-abrir-wa').href = C.contacto.whatsappBio;
      }
      const hayI = !!grabador.capas.imagen.fuente;
      $('#ayuda-envio').textContent = hayI
        ? 'Al tocar “Enviar”, guardamos la vista previa en tu dispositivo para que la adjuntes en el chat junto con tu imagen.'
        : 'Le llega por WhatsApp con tu texto, la letra elegida y un enlace para ver el diseño tal cual lo armaste.';
    }, 60);
  }
  const nombreBase = () => `valen-${ed.pieza ? ed.pieza.id : 'pieza'}`;
  [$('#b-consultar'), $('#bm-consultar')].forEach((b) => b.addEventListener('click', async () => {
    const m = mensajeGrabado();
    b.href = wa.enlace(m);
    if (!wa.conNumero) { copiar(m); avisar('Mensaje copiado: pegalo en el chat.'); }
    if (grabador.capas.imagen.fuente) {
      descargar(await grabador.exportarPNG(), `${nombreBase()}-vista-previa.png`);
      avisar('Guardamos la vista previa: adjuntala en el chat de WhatsApp.');
    } else if (grabador.tieneDiseno) avisar('Abrimos WhatsApp con tu diseño.');
  }));
  $('#b-copiar').addEventListener('click', async (e) => { await copiar(mensajeGrabado()); pulso(e.currentTarget); avisar('Mensaje copiado.'); });

  async function guardar(e) {
    const btn = e.currentTarget;
    descargar(await grabador.exportarPNG(), `${nombreBase()}-vista-previa.png`);
    pulso(btn);
    avisar(grabador.tieneDiseno ? 'Vista previa guardada. Adjuntala en el chat.' : 'Guardamos la pieza sin grabado: escribí un texto o subí una imagen.');
  }
  $('#b-guardar').addEventListener('click', guardar);
  $('#bm-guardar').addEventListener('click', guardar);

  function metaSVG() {
    const p = ed.pieza;
    const partes = [`Pieza: ${p ? p.nombre : ''} (${ed.variante})`];
    if (ed.texto && grabador.capas.texto.fuente) partes.push(`Texto: ${ed.texto.replace(/\n+/g, ' / ')}`, `Letra Nº ${ed.letra.n} (${ed.letra.nombre}) — en la vista previa se usa una letra parecida`);
    if (grabador.capas.imagen.fuente) partes.push(grabador.ajustes.modo === 'trazo' ? 'Imagen vectorizada (modo Trazo)' : 'Imagen en escala de grises (modo Foto)');
    return { titulo: `Valen Accesorios · diseño para ${p ? p.nombre.toLowerCase() : 'grabar'}`, descripcion: partes.join(' · '), medidaMm: p && p.medidaMm };
  }
  async function descargarSVG(btn) {
    if (!grabador.tieneDiseno) { avisar('Escribí un texto o subí una imagen primero.', 'error'); return; }
    btn && btn.setAttribute('aria-busy', 'true');
    await espera(30);
    try {
      const svg = grabador.exportarSVG(metaSVG());
      descargar(new Blob([svg], { type: 'image/svg+xml' }), `${nombreBase()}-diseno.svg`);
      avisar('Archivo vectorial descargado.');
    } catch (err) { console.error(err); avisar('No pudimos generar el archivo.', 'error'); }
    finally { btn && btn.removeAttribute('aria-busy'); }
  }
  $('#b-svg').addEventListener('click', (e) => { pulso(e.currentTarget); descargarSVG(e.currentTarget); });

  // Compartir (celular): manda las imágenes directo a WhatsApp desde el menú del teléfono.
  const puedeCompartir = (() => {
    try { return !!(navigator.canShare && navigator.canShare({ files: [new File(['x'], 'x.png', { type: 'image/png' })] })); } catch { return false; }
  })();
  $('#b-compartir').hidden = !puedeCompartir;
  $('#b-compartir').addEventListener('click', async (e) => {
    if (!grabador.tieneDiseno) { avisar('Escribí un texto o subí una imagen primero.', 'error'); return; }
    const files = [
      new File([await grabador.exportarPNG()], `${nombreBase()}-vista-previa.png`, { type: 'image/png' }),
      new File([await grabador.exportarDisenoPNG()], `${nombreBase()}-diseno.png`, { type: 'image/png' }),
    ];
    pulso(e.currentTarget);
    try {
      await navigator.share({ files, text: mensajeGrabado(), title: 'Mi diseño para Valen Accesorios' });
    } catch (err) {
      if (err && err.name === 'AbortError') return;
      files.forEach((f) => descargar(f, f.name));
      avisar('No se pudo compartir: guardamos las imágenes para que las adjuntes.');
    }
  });

  // barra fija en celular: visible mientras el editor está en pantalla
  const barra = $('#barra-movil');
  new IntersectionObserver((ent) => {
    const visible = ent[0].isIntersecting;
    barra.hidden = false;
    barra.classList.toggle('barra-movil--visible', visible);
    barra.setAttribute('aria-hidden', String(!visible));
    $$('a,button', barra).forEach((n) => (n.tabIndex = visible ? 0 : -1));
  }, { rootMargin: '-35% 0px -35% 0px' }).observe($('#probar'));

  /* ==================================================== LETRAS (sección) */
  const grillaLetras = $('#letras-grilla'), muestra = $('#muestra-letras');
  grillaLetras.innerHTML = letras.map((l) => `
    <li class="letra" data-n="${l.n}">
      <button type="button" class="letra__boton" data-n="${l.n}" aria-label="Usar la letra ${l.n}, ${esc(l.nombre)}">
        <span class="letra__n">${l.n}</span>
        <span class="letra__muestra" style="font-family:'${familia(l)}';--ajuste:${l.ajuste}" data-mayus="${l.mayusculas ? 1 : 0}"></span>
        <span class="letra__nombre">${esc(l.nombre)}${l.nota ? ` <small>(${esc(l.nota)})</small>` : ''}</span>
        <span class="letra__usar" aria-hidden="true">Usar esta letra →</span>
      </button>
    </li>`).join('');
  function pintarMuestras() {
    const t = muestra.value.trim() || 'Valen';
    $$('.letra__muestra', grillaLetras).forEach((s) => (s.textContent = s.dataset.mayus === '1' ? t.toUpperCase() : t));
  }
  muestra.addEventListener('input', pintarMuestras);
  pintarMuestras();
  grillaLetras.addEventListener('click', async (e) => {
    const b = e.target.closest('.letra__boton');
    if (!b) return;
    elegirCapa('texto');
    if (!campoTexto.value.trim()) campoTexto.value = muestra.value.trim() || 'Valen';
    elegirLetra(b.dataset.n, false);
    if (!grabador.capas.texto.fuente) ponerTexto(campoTexto.value);
    $('#probar').scrollIntoView({ behavior: suave(), block: 'start' });
    avisar(`Letra Nº ${b.dataset.n} elegida.`);
    setTimeout(() => campoTexto.focus({ preventScroll: true }), 600);
  });

  /* ========================================================= CATÁLOGO */
  const cats = C.categorias.filter((c) => C.catalogo.some((p) => p.categoria === c.id));
  const filtros = $('#filtros');
  filtros.innerHTML = [`<button type="button" class="chip" aria-pressed="true" data-cat="">Todo</button>`]
    .concat(cats.map((c) => `<button type="button" class="chip" aria-pressed="false" data-cat="${c.id}">${esc(c.nombre)}</button>`)).join('');
  filtros.addEventListener('click', (e) => {
    const b = e.target.closest('[data-cat]');
    if (!b) return;
    $$('[data-cat]', filtros).forEach((x) => x.setAttribute('aria-pressed', x === b));
    pintarCatalogo(b.dataset.cat);
  });
  const sinPrecio = C.catalogo.every((p) => p.precio == null);
  $('#aviso-precios').textContent = sinPrecio
    ? 'Los precios se actualizan seguido: te los pasamos al momento por WhatsApp.'
    : 'Precios en pesos uruguayos. Confirmamos stock por WhatsApp.';

  function pintarCatalogo(cat) {
    const lista = C.catalogo.filter((p) => !cat || p.categoria === cat);
    const grilla = $('#grilla-productos');
    grilla.innerHTML = lista.map((p) => {
      const nombreCat = (C.categorias.find((c) => c.id === p.categoria) || {}).nombre || '';
      const variantes = p.variantes.length > 1
        ? `<label class="producto__variante"><span>Variante</span><select data-variante>${p.variantes.map((v) => `<option>${esc(v)}</option>`).join('')}</select></label>`
        : `<p class="producto__variante-unica">${esc(p.variantes[0])}</p>`;
      const pieza = p.personalizar && piezasDisponibles.some((x) => x.id === p.personalizar);
      return `
      <li class="producto" data-id="${p.id}">
        <div class="producto__foto">
          <img src="${esc(p.foto)}" alt="${esc(p.alt)}" loading="lazy" decoding="async" width="640" height="800">
          ${p.etiqueta ? `<span class="producto__etiqueta">${esc(p.etiqueta)}</span>` : ''}
          ${pieza ? '<span class="producto__grabable">✦ Personalizable</span>' : ''}
        </div>
        <div class="producto__cuerpo">
          <p class="producto__cat">${esc(nombreCat)}</p>
          <h3 class="producto__nombre">${esc(p.nombre)}</h3>
          <p class="producto__desc">${esc(p.descripcion)}</p>
          ${variantes}
          ${p.precio != null ? `<p class="producto__precio"><strong>${precioUY(p.precio)}</strong></p>` : '<p class="producto__precio producto__precio--vacio"></p>'}
          <div class="producto__acciones">
            <a class="btn btn--whatsapp btn--bloque" data-consultar target="_blank" rel="noopener" href="#">${p.precio != null ? 'Consultar por este producto' : 'Consultar precio'}</a>
            ${pieza ? `<button type="button" class="btn btn--secundario btn--bloque" data-personalizar="${p.personalizar}">Personalizar</button>` : ''}
          </div>
        </div>
      </li>`;
    }).join('');
    $$('.producto', grilla).forEach(enlazarProducto);
    if (!sinMovimiento.matches) $$('.producto', grilla).forEach((n, i) => { n.style.animationDelay = i * 40 + 'ms'; n.classList.add('entra'); });
  }
  function enlazarProducto(li) {
    const p = C.catalogo.find((x) => x.id === li.dataset.id);
    const sel = $('[data-variante]', li), link = $('[data-consultar]', li);
    const armar = () => {
      const variante = sel ? sel.value : p.variantes[0];
      const t = p.precio != null ? C.mensajes.productoConPrecio : C.mensajes.producto;
      const m = plantilla(t, { producto: p.nombre, variante, precio: p.precio != null ? precioUY(p.precio) : '' });
      link.href = wa.enlace(m);
      link.dataset.mensaje = m;
    };
    armar();
    sel && sel.addEventListener('change', armar);
    link.addEventListener('click', () => { if (!wa.conNumero) { copiar(link.dataset.mensaje); avisar('Mensaje copiado: pegalo en el chat.'); } });
    const bp = $('[data-personalizar]', li);
    bp && bp.addEventListener('click', async () => {
      $('#probar').scrollIntoView({ behavior: suave(), block: 'start' });
      await elegirPieza(bp.dataset.personalizar, true);
      const v = sel ? sel.value : null, pz = ed.pieza;
      if (v && pz.variantes.includes(v)) { $('#variante').value = v; ed.variante = v; actualizarMensaje(); }
      setTimeout(() => (grabador.tieneDiseno ? lienzo : campoTexto).focus({ preventScroll: true }), 500);
      avisar(`${pz.nombre} lista para personalizar.`);
    });
  }
  pintarCatalogo('');

  /* ================================================= TRABAJOS + CINTA */
  const galeria = $('#galeria');
  galeria.innerHTML = C.trabajos.map((t, i) => `
    <li class="trabajo ${t.destacado ? 'trabajo--destacado' : ''}">
      <button type="button" class="trabajo__boton" data-i="${i}" aria-label="Ver en grande: ${esc(t.titulo)}">
        <img src="${esc(t.foto)}" alt="${esc(t.alt)}" loading="lazy" decoding="async">
        <span class="trabajo__lupa" aria-hidden="true">+</span>
      </button>
      <p class="trabajo__titulo">${esc(t.titulo)}</p>
      <p class="trabajo__detalle">${esc(t.detalle)}</p>
    </li>`).join('');
  const visor = $('#visor');
  function abrirTrabajo(i) {
    const t = C.trabajos[i];
    $('#visor-img').src = t.foto; $('#visor-img').alt = t.alt;
    $('#visor-texto').innerHTML = `<strong>${esc(t.titulo)}</strong> · ${esc(t.detalle)} · <a href="${esc(t.fuente)}" target="_blank" rel="noopener">Ver en Instagram</a>`;
    visor.showModal();
  }
  galeria.addEventListener('click', (e) => { const b = e.target.closest('[data-i]'); if (b) abrirTrabajo(+b.dataset.i); });
  $('#visor-cerrar').addEventListener('click', () => visor.close());
  visor.addEventListener('click', (e) => { if (e.target === visor) visor.close(); });

  // Cinta: fotos reales + rubros, en loop (se duplica para que no se corte).
  const rubros = ['Mates', 'Cadenitas', 'Llaveros', 'Anillos', 'Pulseras', 'Bombillas'];
  const itemsCinta = C.trabajos.map((t, i) => `
    <button type="button" class="cinta__foto" data-i="${i}" aria-label="Ver en grande: ${esc(t.titulo)}"><img src="${esc(t.foto)}" alt="" loading="lazy" decoding="async" width="180" height="225"></button>
    <span class="cinta__rubro" aria-hidden="true">${esc(rubros[i % rubros.length])} <i>♥</i></span>`).join('');
  const cinta = $('#cinta');
  cinta.innerHTML = `<div class="cinta__grupo">${itemsCinta}</div><div class="cinta__grupo" aria-hidden="true" inert>${itemsCinta}</div>`;
  cinta.addEventListener('click', (e) => { const b = e.target.closest('[data-i]'); if (b) abrirTrabajo(+b.dataset.i); });

  /* ====================================================== animaciones */
  if (!sinMovimiento.matches && 'IntersectionObserver' in window) {
    const obs = new IntersectionObserver((ents) => ents.forEach((en) => {
      if (en.isIntersecting) { en.target.classList.add('visible'); obs.unobserve(en.target); }
    }), { rootMargin: '0px 0px -8% 0px' });
    $$('.seccion__cabeza, .trabajo, .letra, .contacto__in').forEach((n, i) => {
      n.classList.add('aparece');
      if (n.classList.contains('letra')) n.style.transitionDelay = (i % 4) * 60 + 'ms';
      obs.observe(n);
    });
  }

  /* ---------------------------------------- diseño recibido por enlace */
  async function abrirDisenoRecibido() {
    const m = location.hash.match(/^#d=([\w-]+)/);
    if (!m) return false;
    let d;
    try { d = b64.decodificar(m[1]); } catch { avisar('El enlace del diseño está incompleto.', 'error'); return false; }
    if (d.p) await elegirPieza(d.p, false);
    if (d.v && ed.pieza && ed.pieza.variantes.includes(d.v)) { $('#variante').value = d.v; ed.variante = d.v; }
    if (d.l) elegirLetra(d.l, false);
    if (d.t) {
      campoTexto.value = d.t;
      elegirCapa('texto');
      await ponerTexto(d.t, { revelar: false });
      if (Array.isArray(d.c)) {
        const [x, y, escala, rot] = d.c;
        Object.assign(grabador.capas.texto, { x, y, escala, rot });
        grabador.E = null; grabador.render('final'); sincronizarControles();
      }
    }
    const caja = $('#recibido');
    caja.hidden = false;
    const partes = [`<strong>${esc(ed.pieza ? ed.pieza.nombre : '')}</strong> (${esc(ed.variante)})`];
    if (d.t) partes.push(`Texto “${esc(d.t.replace(/\n+/g, ' / '))}” · Letra Nº ${esc(ed.letra.n)} (${esc(ed.letra.nombre)})`);
    if (d.i) partes.push('Además mandó una imagen: llega adjunta en el chat.');
    $('#recibido-detalle').innerHTML = partes.join('<br>');
    $('#r-svg').addEventListener('click', (e) => descargarSVG(e.currentTarget));
    $('#r-png').addEventListener('click', guardar);
    setTimeout(() => $('#probar').scrollIntoView({ behavior: 'auto', block: 'start' }), 50);
    return true;
  }

  /* ------------------------------------------------------------- inicio */
  elegirCapa('texto');
  elegirLetra(ed.letra.n, false);
  const params = new URLSearchParams(location.search);
  (async () => {
    if (!piezasDisponibles.length) {
      $('.editor__grid').innerHTML = `<p class="paso">Estamos sumando las fotos de cada pieza. Mientras tanto, mandanos tu idea por WhatsApp y te mostramos cómo queda. <a class="btn btn--whatsapp" href="${esc(wa.enlace(C.mensajes.general))}" target="_blank" rel="noopener">Escribinos</a></p>`;
      return;
    }
    if (!(await abrirDisenoRecibido())) await elegirPieza(params.get('pieza') || piezasDisponibles[0].id, false);
    trasCambioDiseno();
  })();
  window.addEventListener('hashchange', () => { if (/^#d=/.test(location.hash)) location.reload(); });

  // Ganchos para pruebas automatizadas
  window.__valen = { grabador, ed, mensajeGrabado, usarImagen, elegirPieza, ponerTexto, elegirLetra, elegirCapa, enlaceDiseno, cambiar };
})();
