/* ==========================================================================
   Valen Accesorios — CONFIGURACIÓN CENTRAL
   Todo lo editable del sitio está acá: logo, paleta, WhatsApp, piezas del
   personalizador (foto base + área de grabado), catálogo, precios y trabajos.
   Fuente de los datos: instagram.com/valenaccesorioss (revisado 19/11/2026).
   ========================================================================== */
window.VALEN_CONFIG = {
  /* 'demo'    → muestra las 4 piezas del editor; las que usan foto de muestra
                 llevan la etiqueta "Muestra demo".
     'publico' → solo habilita las piezas con disponibilidad confirmada Y foto
                 base real (fotoReal: true). */
  modo: 'demo',

  marca: {
    nombre: 'Valen Accesorios',
    usuarioInstagram: 'valenaccesorioss',
    lema: 'Regalos que cuentan tu historia',
    frase: 'Todo lo que hagas con amor será perfecto',
    // Avatar de Instagram (150 × 150 px, JPG sin transparencia).
    logo: 'assets/marca/logo-instagram-150.jpg',
    // Cuando tengan el logo original (PNG/SVG, idealmente con transparencia),
    // ponelo acá y se usa en lugar del avatar.
    logoOriginal: null,
  },

  /* Paleta rosada tomada del logo (monograma VA) y de las piezas publicadas.
     Contrastes verificados (WCAG AA): blanco/fucsia 5.65:1 (botones) ·
     fucsiaOscuro/papel 5.58:1 · ciruela/blanco 9.42:1 · tinta/papel 12.6:1 ·
     textoSuave/papel 6.03:1 · blanco/ciruela 10:1 · rosa/ciruela 5.9:1. */
  paleta: {
    blanco: '#FFF6F8',
    papel: '#FCE4EC',
    rosa: '#F7B5C8',
    rosaSuave: '#FBD3DF',
    fucsia: '#B8336A',
    fucsiaOscuro: '#A62B5E',
    ciruela: '#6F2A48',
    ciruelaOscuro: '#541E36',
    tinta: '#2E2327',
    textoSuave: '#6B4F5A',
  },

  contacto: {
    instagram: 'https://www.instagram.com/valenaccesorioss/',
    // Número publicado por la marca como WhatsApp (posts del 08/06 y 14/07/2026
    // y flyer "Día de los abuelos"). Formato internacional, sin "+" ni espacios.
    // Si se deja vacío, el sitio usa el enlace de la bio + "Copiar mensaje".
    whatsappNumero: '59895152883',
    whatsappVisible: '095 152 883',
    whatsappBio: 'https://wa.me/message/6RTGBHGUMSC7P1',
  },

  // Solo datos confirmados en publicaciones de la marca.
  servicios: {
    ubicacion: 'Montevideo, Uruguay',
    envios: 'Envíos a todo el país',
    entregas: 'Entregas en el día',
    pagos: ['Débito', 'Crédito', 'Mercado Pago', 'Transferencia', 'Efectivo'],
  },

  mensajes: {
    // {pieza}, {variante} y {detalle} se reemplazan automáticamente.
    // {detalle} = texto y letra elegidos + enlace para ver el diseño.
    grabado: '¡Hola, Valen! Quiero consultar por un grabado láser en {pieza} ({variante}).{detalle}\n¿Me pasan precio y plazo?',
    producto: '¡Hola, Valen! Quiero consultar por {producto} ({variante}). ¿Me pasan precio y disponibilidad?',
    productoConPrecio: '¡Hola, Valen! Quiero el {producto} ({variante}) que vi a {precio} en la web. ¿Está disponible?',
    general: '¡Hola, Valen! Vi la web y quiero hacer una consulta.',
  },

  /* ------------------------------------------------------------------------
     LETRAS PARA TEXTO — las 13 del menú de Valen ("Marcanos con un número").
     La vista previa usa una letra libre parecida (archivo); Valen graba con la
     original. Si consiguen licencia web de la original, cambien "archivo".
     ajuste = tamaño relativo en las tarjetas para que todas se vean parejas.
     ------------------------------------------------------------------------ */
  letras: [
    { n: 1, nombre: 'Monotype cursiva', archivo: 'assets/letras/Felipa-Regular.ttf', ajuste: 1.1 },
    { n: 2, nombre: 'Nadine', archivo: 'assets/letras/GreatVibes-Regular.ttf', ajuste: 1.3 },
    { n: 3, nombre: 'Ceremonials', archivo: 'assets/letras/Parisienne-Regular.ttf', ajuste: 1.15 },
    { n: 4, nombre: 'Chocolate', archivo: 'assets/letras/CaveatBrush-Regular.ttf', ajuste: 1.15 },
    { n: 5, nombre: 'Fiolex Girls', archivo: 'assets/letras/DancingScript-SemiBold.ttf', ajuste: 1.1 },
    { n: 6, nombre: 'Georgia', archivo: 'assets/letras/Gelasio-Regular.ttf', ajuste: 0.95 },
    { n: 7, nombre: 'Geometr', archivo: 'assets/letras/Poppins-SemiBold.ttf', ajuste: 0.9 },
    { n: 8, nombre: 'Handcraft', archivo: 'assets/letras/AmaticSC-Bold.ttf', ajuste: 1.25 },
    { n: 9, nombre: 'Saturday A', archivo: 'assets/letras/Sacramento-Regular.ttf', ajuste: 1.35 },
    { n: 10, nombre: 'Anthonia Signature', archivo: 'assets/letras/MrsSaintDelafield-Regular.ttf', ajuste: 1.45 },
    { n: 11, nombre: 'Megalin', archivo: 'assets/letras/Italiana-Regular.ttf', ajuste: 1, mayusculas: true, nota: 'solo mayúsculas' },
    { n: 12, nombre: 'Heartland Regular', archivo: 'assets/letras/LilitaOne-Regular.ttf', ajuste: 1 },
    { n: 13, nombre: 'Animal Paws', archivo: 'assets/letras/LuckiestGuy-Regular.ttf', ajuste: 0.95 },
  ],
  letraInicial: 2,

  /* ------------------------------------------------------------------------
     PIEZAS DEL PERSONALIZADOR
     foto      → foto de la pieza SIN grabar (1000 × 1250 recomendado).
     fotoReal  → false mientras se use la muestra sintética.
     disponible→ 'confirmada' | 'a-confirmar' (según lo publicado).
     area      → dónde va el grabado, en píxeles de la foto:
        plano    : quad = 4 esquinas [sup-izq, sup-der, inf-der, inf-izq]
                   (sirve para tablas, chapas y cualquier superficie plana,
                   incluso en perspectiva). redondeo = radio de esquinas (0–0.5).
        cilindro : cx = eje; perfil = silueta del cuerpo (alto y radios);
                   k = cuánto se curvan las líneas (alto de la elipse / radio);
                   yTop/yBottom = franja grabable; arco = grados visibles.
     mascara   → (opcional) PNG del mismo tamaño que la foto: blanco = se puede
                 grabar, negro = no. Útil con fotos reales de formas complejas.
     material  → 'acero-pintado' | 'madera' | 'acero' | 'cuero'.
     medidaMm  → (opcional) {ancho, alto} reales del área en mm: el SVG sale a
                 escala real para el láser. Sin dato, sale en píxeles.
     ------------------------------------------------------------------------ */
  piezas: [
    {
      id: 'mate',
      nombre: 'Mate',
      descripcion: 'Acero con pintura negra: el láser deja ver el metal.',
      foto: 'assets/base/mate-demo.jpg',
      fotoReal: false,
      disponible: 'confirmada',
      material: 'acero-pintado',
      variantes: ['Grabado lateral'],
      area: {
        tipo: 'cilindro', cx: 500, k: 0.15, arco: 112, yTop: 600, yBottom: 1010,
        perfil: { yTop: 455, yBottom: 1095, rTop: 250, rBottom: 214, panza: 10 },
      },
    },
    {
      id: 'dije',
      nombre: 'Collar o dije',
      descripcion: 'Chapa de acero quirúrgico, ideal para fotos.',
      foto: 'assets/base/dije-demo.jpg',
      fotoReal: false,
      disponible: 'confirmada',
      material: 'acero',
      variantes: ['Chapa de acero quirúrgico'],
      area: {
        tipo: 'plano', redondeo: 0.12,
        quad: [[362.5, 463.4], [694.0, 504.1], [628.7, 1036.1], [297.2, 995.4]],
      },
    },
    {
      id: 'madera',
      nombre: 'Madera',
      descripcion: 'Tabla de madera: el grabado respeta la veta.',
      foto: 'assets/base/madera-demo.jpg',
      fotoReal: false,
      disponible: 'a-confirmar',
      material: 'madera',
      variantes: ['Tabla rectangular'],
      area: {
        tipo: 'plano', redondeo: 0.04,
        quad: [[235.3, 305.5], [781.0, 324.6], [795.9, 1026.0], [218.2, 1040.4]],
      },
    },
    {
      id: 'matera',
      nombre: 'Matera',
      descripcion: 'Cuero: el láser lo tuesta y le da relieve.',
      foto: 'assets/base/matera-demo.jpg',
      fotoReal: false,
      disponible: 'a-confirmar',
      material: 'cuero',
      variantes: ['Matera de cuero'],
      area: {
        tipo: 'cilindro', cx: 500, k: 0.13, arco: 104, yTop: 470, yBottom: 1000,
        perfil: { yTop: 330, yBottom: 1120, rTop: 300, rBottom: 300, panza: 0 },
      },
    },
  ],

  // Cómo reacciona cada material al láser (afinable a ojo).
  materiales: {
    'acero-pintado': { modo: 'revelar', color: [214, 216, 220], fuerza: 0.97, piso: 0.58, ganancia: 1.6, relieve: 0.35, tramado: true },
    acero: { modo: 'oscurecer', color: [36, 36, 41], fuerza: 0.92, brillo: 0.55, relieve: 0.25, tramado: true },
    madera: { modo: 'quemar', color: [70, 38, 18], fuerza: 0.9, relieve: 0.55, tramado: false },
    cuero: { modo: 'quemar', color: [62, 30, 15], fuerza: 0.78, relieve: 0.75, tramado: false },
  },

  ejemplos: [
    { id: 'dedicatoria', nombre: 'Dedicatoria', archivo: 'assets/ejemplos/dedicatoria.png', nota: 'PNG con fondo transparente' },
    { id: 'logo', nombre: 'Logo de Valen', archivo: 'assets/marca/logo-instagram-150.jpg', nota: 'JPG con fondo blanco' },
  ],

  /* ------------------------------------------------------------------------
     CATÁLOGO — productos publicados por la marca.
     precio: número en pesos uruguayos (ej. 1290) o null = "Consultar precio".
     Ningún precio está publicado en Instagram a la fecha: todos en null.
     personalizar: id de pieza del editor, si el producto se puede grabar.
     ------------------------------------------------------------------------ */
  categorias: [
    { id: 'mates', nombre: 'Mates y bombillas' },
    { id: 'joyas', nombre: 'Joyas en acero' },
    { id: 'regalos', nombre: 'Llaveros' },
    { id: 'ropa', nombre: 'Indumentaria' },
  ],

  catalogo: [
    {
      id: 'mate-virola', categoria: 'mates', nombre: 'Mate con virola grabada',
      descripcion: 'Nombres, frases o dedicatorias grabadas alrededor de la virola.',
      foto: 'assets/fotos/trabajo-virola-frase.webp', alt: 'Virola de mate grabada con iniciales, corazones y la frase Solo se vive una vez',
      variantes: ['Nombres', 'Frase o dedicatoria'], precio: null, personalizar: 'mate',
      fuente: 'https://www.instagram.com/valenaccesorioss/reel/DXh6w_KjVSq/',
    },
    {
      id: 'mate-uruguay', categoria: 'mates', nombre: 'Mate “Oriental del Uruguay”',
      descripcion: 'Diseño con el escudo de Uruguay, para vivir el Mundial 2026.',
      foto: 'assets/fotos/producto-mate-uruguay.webp', alt: 'Mate de alpaca con relieve, la bandera y el escudo de Uruguay, con bombilla',
      variantes: ['Escudo de Uruguay'], precio: null, etiqueta: 'Mundial 2026',
      fuente: 'https://www.instagram.com/valenaccesorioss/reel/DX12qlTNtVY/',
    },
    {
      id: 'mates-clubes', categoria: 'mates', nombre: 'Mate de tu cuadro',
      descripcion: 'Con el escudo del club, acompañado de bombilla.',
      foto: 'assets/fotos/producto-mates-clubes.webp', alt: 'Dos mates con escudos de Nacional y Peñarol y sus bombillas',
      variantes: ['Peñarol', 'Nacional'], precio: null,
      fuente: 'https://www.instagram.com/valenaccesorioss/reel/DYgAcxSs2as/',
    },
    {
      id: 'bombillas-alpaca', categoria: 'mates', nombre: 'Bombilla de alpaca con escudo',
      descripcion: 'Bombillas de alpaca con escudo del cuadro.',
      foto: 'assets/fotos/producto-bombillas-alpaca.webp', alt: 'Cinco bombillas de alpaca con escudos de Nacional y Peñarol',
      variantes: ['Nacional', 'Peñarol'], precio: null,
      fuente: 'https://www.instagram.com/valenaccesorioss/reel/DXh7SS4DWg2/',
    },
    {
      id: 'bombillon-nacional', categoria: 'mates', nombre: 'Bombillón de alpaca Nacional',
      descripcion: 'Escudo esmaltado, filtro amplio. Viene en caja, listo para regalar.',
      foto: 'assets/fotos/producto-bombillon-nacional.webp', alt: 'Bombillón de alpaca con escudo de Nacional dentro de su caja',
      variantes: ['Club Nacional de Football'], precio: null,
      fuente: 'https://www.instagram.com/valenaccesorioss/reel/DXnZRSxDPcX/',
    },
    {
      id: 'cadena-foto', categoria: 'joyas', nombre: 'Cadena con foto grabada',
      descripcion: 'Chapa de acero quirúrgico con la foto que elijas.',
      foto: 'assets/fotos/trabajo-chapa-foto.webp', alt: 'Chapa de acero con un retrato grabado a láser junto a una cadena gruesa',
      variantes: ['Chapa de acero quirúrgico'], precio: null, personalizar: 'dije',
      fuente: 'https://www.instagram.com/valenaccesorioss/reel/DbqdxCbtZxx/',
    },
    {
      id: 'cadena-madre-hijo', categoria: 'joyas', nombre: 'Cadena Madre e Hij@',
      descripcion: 'Acero quirúrgico, resistente al agua y al uso diario.',
      foto: 'assets/fotos/producto-cadena-madre-hijo.webp', alt: 'Cadena con dije de madre abrazando a su hijo, en caja',
      variantes: ['Madre e Hij@'], precio: null,
      fuente: 'https://www.instagram.com/valenaccesorioss/reel/Da3UM4WtIki/',
    },
    {
      id: 'cadenita-barra', categoria: 'joyas', nombre: 'Cadenita con barra grabada',
      descripcion: 'Se puede grabar de ambos lados. Acero quirúrgico hipoalergénico.',
      foto: 'assets/fotos/trabajo-cadenita-barra.webp', alt: 'Cadenita con barra grabada con la frase Valentino te amo',
      variantes: ['Barra'], precio: null,
      fuente: 'https://www.instagram.com/stories/highlights/17970554966254937/',
    },
    {
      id: 'pulseras', categoria: 'joyas', nombre: 'Pulsera con nombre',
      descripcion: 'Acero quirúrgico hipoalergénico. También para bebés.',
      foto: 'assets/fotos/trabajo-pulseras-nombres.webp', alt: 'Pulseras de acero con nombres y fechas grabadas',
      variantes: ['Adulto', 'Bebé'], precio: null,
      fuente: 'https://www.instagram.com/stories/highlights/17898745592646946/',
    },
    {
      id: 'anillos', categoria: 'joyas', nombre: 'Anillo grabado',
      descripcion: 'Acero quirúrgico hipoalergénico: no da alergia ni queda negro. Finitos y gruesos.',
      foto: 'assets/fotos/trabajo-anillo-iniciales.webp', alt: 'Anillo sello de acero con las iniciales MP y un corazón grabados',
      variantes: ['Dama', 'Caballero'], precio: null,
      fuente: 'https://www.instagram.com/stories/highlights/18088809775349387/',
    },
    {
      id: 'llavero-foto', categoria: 'regalos', nombre: 'Llavero con foto y dedicatoria',
      descripcion: 'Foto de un lado y tu mensaje del otro.',
      foto: 'assets/fotos/trabajo-llavero-foto.webp', alt: 'Dos llaveros: uno con una foto grabada y otro con una dedicatoria escrita a mano',
      variantes: ['Foto + dedicatoria'], precio: null,
      fuente: 'https://www.instagram.com/stories/highlights/18249333514104207/',
    },
    {
      id: 'buzo-reflectivo', categoria: 'ropa', nombre: 'Buzo reflectivo Peñarol',
      descripcion: 'Estampado reflectivo que brilla en la oscuridad. Tela abrigada.',
      foto: 'assets/fotos/producto-buzo-reflectivo.webp', alt: 'Buzo negro de Peñarol con estampado reflectivo iluminado',
      variantes: ['Buzo', 'Canguro'], precio: null,
      fuente: 'https://www.instagram.com/valenaccesorioss/reel/DW6YcNSjSDa/',
    },
  ],

  // Selección breve de grabados auténticos publicados por la marca.
  trabajos: [
    { foto: 'assets/fotos/trabajo-virola-frase.webp', titulo: '“Solo se vive una vez”', detalle: 'Virola de acero · iniciales y frase', alt: 'Virola de mate grabada con iniciales, corazones y la frase Solo se vive una vez', fuente: 'https://www.instagram.com/valenaccesorioss/reel/DXh6w_KjVSq/', destacado: true },
    { foto: 'assets/fotos/trabajo-chapa-foto.webp', titulo: 'Retrato en acero', detalle: 'Chapa de acero quirúrgico · foto', alt: 'Retrato grabado a láser sobre una chapa de acero', fuente: 'https://www.instagram.com/valenaccesorioss/reel/DbqdxCbtZxx/' },
    { foto: 'assets/fotos/trabajo-virola-nombres.webp', titulo: 'Tres nombres y un búho', detalle: 'Virola de acero · tipografía manuscrita', alt: 'Virola grabada con tres nombres y un búho', fuente: 'https://www.instagram.com/stories/highlights/18081396928388537/' },
    { foto: 'assets/fotos/trabajo-llavero-foto.webp', titulo: 'Para la abuela', detalle: 'Llaveros · foto y dedicatoria', alt: 'Llaveros con foto grabada y dedicatoria manuscrita', fuente: 'https://www.instagram.com/stories/highlights/18249333514104207/' },
    { foto: 'assets/fotos/trabajo-anillo-iniciales.webp', titulo: 'Iniciales con corazón', detalle: 'Anillo sello · acero quirúrgico', alt: 'Anillo con iniciales y corazón grabados', fuente: 'https://www.instagram.com/stories/highlights/18088809775349387/' },
    { foto: 'assets/fotos/trabajo-bombilla-grabada.webp', titulo: 'Fases de la luna', detalle: 'Bombilla de acero', alt: 'Bombilla de acero grabada con fases lunares y un latido', fuente: 'https://www.instagram.com/stories/highlights/17947646204226999/' },
    { foto: 'assets/fotos/trabajo-cadenita-barra.webp', titulo: '“Valentino te amo”', detalle: 'Cadenita con barra', alt: 'Barra de cadenita grabada con una frase manuscrita', fuente: 'https://www.instagram.com/stories/highlights/17970554966254937/' },
    { foto: 'assets/fotos/trabajo-pulseras-nombres.webp', titulo: 'Nombres y fechas', detalle: 'Pulseras de acero', alt: 'Pulseras con nombres y fechas grabadas', fuente: 'https://www.instagram.com/stories/highlights/17898745592646946/' },
  ],

  hero: {
    foto: 'assets/fotos/hero-virola.webp',
    alt: 'Virola de un mate grabada a láser con iniciales, corazones y la frase Solo se vive una vez',
  },
};
