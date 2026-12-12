// GUARDIA DE IDIOMA: que en un video o curso en inglés no se cuele NI UNA palabra en español (y al revés, lo básico).
// Tres capas (ver INGLES.md):
//   1. textoVisibleDelGuion(): saca todo lo que se ve o se oye de un guion (narración, textos de las piezas, stickers,
//      título, descripción) sin confundirlo con valores internos (modos, colores, modelos, íconos).
//   2. palabrasEnEspanol(): busca palabras que solo existen en español, letras ñ ¿ ¡ y acentos que el inglés no usa.
//   3. En producir.js: OCR (tesseract) sobre los cuadros ya dibujados, para cachar textos fijos dentro de las piezas.
// Lo que de verdad es un nombre propio (México, Pokémon, José) va en guion.nombresPropios o en PERMITIDAS.
// La agencia en inglés llena guion.espanolPermitido (cuando el tema lo pide: un platillo, un lugar). Ver permitidasDe().
import fs from 'fs';
import path from 'path';
import { createRequire } from 'module';

// Palabras que solo existen en español. NO van palabras que también son inglés (no, me, he, son, sin, red, real, come,
// pie, fin, once, dice, total, final, plan, idea, video, solo, gas, mar, sal, ten, color, animal, normal, a, o, e,
// van, era, hay, al, nada, pesos, ago, vie, mayo, persona, amigo, metro, kilos, pueblo, grande, mucho, poco).
const SOLO_ESPANOL = `
de la el que los las por para con una uno unos unas del se su sus lo le les más mas pero como cómo este esta esto
estos estas ese esa eso esos esas muy también tambien ya cuando cuándo porque porqué aquí aqui ahí ahora hoy mañana
manana ayer nunca siempre todo toda todos todas algo alguien nadie cada otro otra otros otras mismo misma entre sobre
hasta desde hacia según segun durante contra mientras donde dónde qué quién quien cuál cual cuánto cuanto cuántos
cuántas sí tú tu tus mi mis yo él ella ellos ellas nosotros usted ustedes hola gracias es está esta están estan fue
ser estar tener tiene tienen tengo hacer hace hizo puede pueden quiere quieres va vamos voy dijo dice ver mira mirá
sigue sígueme sigueme suscríbete suscribete comenta comparte guarda dinero gratis nuevo nueva nuevos precio precios
comprar compra cómpralo pídelo oferta envío envio ahorra ahorro barato barata caro cara dólares dolares millones
minutos segundos horas días dias semanas meses años anos semana mes año ano lunes martes miércoles miercoles jueves
viernes sábado sabado domingo enero febrero marzo abril junio julio agosto septiembre octubre noviembre diciembre ene
abr dic lun mié mie jue sáb sab fuente fuentes recibo pagar mensaje línea linea siguiente lección leccion resumen
aprendiste ejemplo parecido antes después despues ojo capítulo capitulo última ultima edición edicion especial récord
verdad mentira mundo vida casa cosa cosas gente niño niña hombre mujer perro gato agua comida dueño negocio cliente
clientes empresa trabajo cuenta cuentas perfil enlace curso aprende aprender enseño enseña hora
piso metros kilómetros kilometros centímetros centimetros litros gramos grados pisos niveles establos bodegas
pozos escuela escuelas ciudad ciudades historia historias datos dato curioso curiosos curiosa curiosas
sabías sabias misterio misterios ciencia increíble increible secreto secretos túnel tunel túneles tuneles sótano sotano
puerta puertas piedra piedras tierra cielo noche día abajo arriba adentro afuera pequeño pequeña chico
chica muchos muchas pocos mejor peor primero primera tercero último ultimo hecho ganar perder
gana pierde juego juegos jugar jugador momento momentos mira esto vez veces lugar lugares parte partes número numero
números numeros pregunta respuesta empieza termina después
`.split(/\s+/).filter(Boolean);
const SOLO_ES = new Set(SOLO_ESPANOL.map((w) => w.toLowerCase()));

// Palabras con acento que sí aparecen en inglés (nombres propios y préstamos comunes)
export const PERMITIDAS = new Set(['méxico', 'pokémon', 'café', 'cafés', 'cliché', 'clichés', 'clichéd', 'décor', 'entrée', 'entrées', 'rosé', 'exposé', 'crème', 'brûlée', 'façade', 'naïveté', 'piñatas', 'señora', 'señorita', 'quinceañera', 'résumé', 'resumé', 'josé', 'beyoncé', 'renée', 'chloé', 'zoë', 'naïve', 'fiancé', 'fiancée', 'touché', 'soufflé', 'protégé', 'déjà', 'vu', 'piñata', 'jalapeño', 'jalapeños', 'señor', 'niño', 'el niño', 'bogotá', 'perú', 'panamá', 'medellín', 'cancún', 'querétaro', 'león', 'mérida', 'yucatán', 'nicolás', 'sebastián', 'martín', 'andrés', 'ramón', 'jesús', 'gonzález', 'pérez', 'martínez', 'rodríguez', 'sánchez', 'hernández', 'lópez', 'gómez', 'díaz', 'muñoz', 'peña']);
// Palabras de la lista que en un video en inglés suelen ser nombres o marcas (se permiten si van con mayúscula inicial)
const NOMBRES_COMUNES = new Set(['la', 'el', 'de', 'del', 'mi', 'tu']);

const normal = (s) => String(s).toLowerCase();
const sinAcentos = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '');

// DICCIONARIOS (npm: an-array-of-spanish-words, an-array-of-english-words): una palabra que existe en español y NO en
// inglés es español aunque no esté en la lista de arriba ("cuidado", "establo", "escondida"). Probado contra 226,000
// palabras de texto en inglés: solo 28 dudosas, casi todas jerga de programación (van en EXTRA_INGLES).
// Las palabras con Mayúscula Inicial no se juzgan con el diccionario (nombres: Patricio, June, Lucian); las de la lista sí.
const EXTRA_INGLES = new Set(['christmas', 'january', 'february', 'april', 'june', 'july', 'august', 'september', 'october', 'november', 'december', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday', 'api', 'apis', 'seo', 'ansi', 'neo', 'nano', 'algo', 'todo', 'val', 'paren', 'versa', 'facto', 'util', 'iterable', 'iterables', 'latin', 'ver', 'cal', 'fifo', 'deque', 'len', 'june', 'oreo', 'abra', 'coro', 'cread', 'frac', 'popen', 'fileno', 'evalue', 'datas', 'nin', 'taz', 'sudo', 'hilo', 'bolin', 'fada', 'guido', 'indice', 'lol', 'omg', 'tbh']);
let DIC = undefined;
const diccionarios = () => {
  if (DIC !== undefined) return DIC;
  try {
    const require = createRequire(import.meta.url);
    const es = new Set();
    for (const w of require('an-array-of-spanish-words')) { const l = w.toLowerCase(); es.add(l); es.add(sinAcentos(l)); }
    const en = new Set(require('an-array-of-english-words').map((w) => w.toLowerCase()));
    DIC = { es, en };
  } catch {
    DIC = null; // sin `npm install`: solo se usa la lista de arriba
  }
  return DIC;
};
export const hayDiccionarios = () => !!diccionarios();

/**
 * Busca español en un texto pensado para estar en inglés.
 * opciones: { permitidas: [palabras o frases], ocr: true (texto de OCR: ignora palabras de 1-2 letras, que son ruido) }
 * Regresa [{ palabra, motivo }] (vacío = limpio).
 */
export const palabrasEnEspanol = (texto, { permitidas = [], ocr = false } = {}) => {
  if (!texto) return [];
  const extra = new Set(permitidas.map(normal));
  let limpio = String(texto);
  // quitar frases permitidas de varias palabras ("La Academia", "Tacos del Norte")
  for (const p of permitidas) if (/\s/.test(p)) limpio = limpio.replace(new RegExp(p.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi'), ' ');
  limpio = limpio.replace(/https?:\/\/\S+|www\.\S+|@\w+|#\w+/g, ' '); // links, usuarios y hashtags no se juzgan
  // rutas y nombres de archivo son código, no idioma ("guiones/pendientes/cats.json", "cuentas.json", "npm run revisar-guion")
  limpio = limpio.replace(/\S*[\w.-]\/[\w.\/-]*/g, ' ').replace(/\b[\w-]+\.(json|js|mjs|ts|tsx|md|txt|png|jpg|jpeg|mp4|mp3|wav|py|zip|pdf|html|css|env)\b/gi, ' ')
    .replace(/\bnpm run [\w:-]+/g, ' ')
    // JSON en pantalla (lecciones que enseñan un guion): las llaves ("narracion":) y los valores de una sola palabra
    // ("lugar": "recamara") son código; los textos con espacios ("narracion": "Ever walk into…") sí se revisan
    .replace(/:\s*"[a-záéíóúñ_-]+"/g, ': ').replace(/"[\wáéíóúñ]+"\s*:/gi, ' ');
  const hallazgos = [];
  const vistos = new Set();
  const agrega = (palabra, motivo) => { const k = `${palabra}|${motivo}`; if (!vistos.has(k)) { vistos.add(k); hallazgos.push({ palabra, motivo }); } };
  if (/[¿¡]/.test(limpio)) agrega(limpio.match(/[¿¡]/)[0], 'signo que solo usa el español');
  for (const m of limpio.matchAll(/[A-Za-zÁÉÍÓÚÜÑáéíóúüñ']+/g)) {
    const original = m[0].replace(/^'+|'+$/g, '');
    const w = normal(original);
    if (!w || extra.has(w) || PERMITIDAS.has(w)) continue;
    if (ocr && w.length < 3) continue;
    // basura del OCR con mayúsculas a media palabra ("iérLoors" salió de "FLOORS"): una palabra real no se escribe así
    if (ocr && /[a-záéíóúüñ][A-ZÁÉÍÓÚÜÑ]/.test(original)) continue;
    if (/ñ/.test(w)) { agrega(original, 'tiene ñ'); continue; }
    if (/[áéíóú]/.test(w)) { agrega(original, 'acento del español'); continue; }
    if (SOLO_ES.has(w)) {
      // "La" o "De" con mayúscula a media frase suelen ser parte de un nombre (La Liga, De Niro): se avisa igual si va sola
      if (NOMBRES_COMUNES.has(w) && /^[A-Z]/.test(original) && m.index > 0) {
        const sig = limpio.slice(m.index + original.length).match(/^\s+([A-Z][a-z]+)/);
        if (sig) continue;
      }
      agrega(original, 'palabra en español');
      continue;
    }
    // diccionario: minúsculas o MAYÚSCULAS de 5+ letras (las de 4 o menos suelen ser siglas: API, SEO). En OCR solo
    // palabras de 7+ letras, porque el OCR inventa pedacitos que existen en español ("ena", "ese").
    const dic = diccionarios();
    // Mayúscula Inicial: se juzga si empieza la frase ("Necesitas", "Cuidado") o, en OCR, si tiene 7+ letras
    // (error real: "Necesitas" de la portada del curso pasó porque se saltaban todas las palabras con mayúscula)
    const inicioDeFrase = !limpio.slice(0, m.index).trim() || /[.!?:;¡¿•·—-]\s*$/.test(limpio.slice(0, m.index));
    const capital = /^[A-ZÁÉÍÓÚÜÑ][a-záéíóúüñ']+$/.test(original) && (ocr ? original.length >= 7 : inicioDeFrase);
    const forma = /^[a-záéíóúüñ']+$/.test(original) ? 'min' : /^[A-ZÁÉÍÓÚÜÑ']+$/.test(original) && original.length >= 5 ? 'may' : capital ? 'cap' : null;
    if (dic && forma && (!ocr || w.length >= 7) && !EXTRA_INGLES.has(w) && dic.es.has(w) && !dic.en.has(w) && !dic.en.has(sinAcentos(w))) agrega(original, 'palabra del diccionario español');
  }
  return hallazgos;
};

// ── Qué partes de un guion se ven o se oyen ─────────────────────────────────
// Llaves que nunca son texto visible (valores internos de las piezas)
const LLAVES_INTERNAS = new Set(['pieza', 'tomas', 'icono', 'entra', 'elenco', 'transicion', 'camara', 'filtro', 'encuadre', 'estilo', 'cuenta', 'id', 'voz', 'voces', 'sfx', 'musica', 'efectos', 'modelo', 'modelos', 'icono', 'iconos', 'imagen', 'imagenes', 'foto', 'fotos', 'src', 'archivo', 'url', 'link', 'links', 'emoji', 'color', 'colores', 'fondo', 'fondoColor', 'escenario', 'look', 'luz', 'anim', 'anim_final', 'cara', 'expresion', 'tipo', 'modo', 'posicion', 'lado', 'forma', 'tema', 'foco', 'vel', 'mira', 'en', 'ir', 'producto', 'noticia', 'orientacion', 'formato', 'idioma', 'nombresPropios', 'espanolPermitido', 'pantalla', 'buscar', 'alerta', 'variante', 'multitudCara', 'leccion', 'mirando', 'camina', 'lado', '_agencia', '_noticia', 'prueba', 'formatoId', 'estiloSubtitulos', 'colorSubtitulos', 'subtitulos', 'subtitulosY', 'duracion', 'hashtags', 'lugar', 'hora', 'pose', 'efecto']);
const esCss = (v) => /^(radial-|linear-|conic-)?gradient\(|^rgba?\(|^hsla?\(/i.test(v.trim()); // colores y degradados
const esIdentificador = (v) => /^[a-z0-9_:\-./#]+$/.test(v) && /[_:\-./#0-9]/.test(v); // 'bloque:perro', 'bandera:mx', '#ff0000'

// Opciones fijas de cada prop según su ficha ("modo": "heroe | beneficios | precio") → son valores internos, no texto
let OPCIONES = null;
const OPCIONES_GLOBALES = {};
// props que en otras piezas son texto libre: sus opciones solo valen dentro de su propia pieza
const LLAVES_LIBRES = new Set(['texto', 'titulo', 'subtitulo', 'frase', 'etiqueta', 'palabra', 'nombre', 'label', 'globo', 'rotulo', 'detalle', 'titular', 'seccion', 'sello', 'mensaje', 'cita', 'items', 'claves', 'resaltar']);
const opcionesDeFichas = () => {
  if (OPCIONES) return OPCIONES;
  OPCIONES = {};
  const dir = path.join(path.dirname(new URL(import.meta.url).pathname), '..', '..', 'catalogo');
  for (const tipo of fs.existsSync(dir) ? fs.readdirSync(dir) : []) {
    const d = path.join(dir, tipo);
    if (!fs.statSync(d).isDirectory()) continue;
    for (const f of fs.readdirSync(d).filter((x) => x.endsWith('.json'))) {
      try {
        const ficha = JSON.parse(fs.readFileSync(path.join(d, f), 'utf8'));
        const props = {};
        const agrega = (k, lista) => { props[k] ||= new Set(); for (const x of lista) { const w = x.trim().replace(/^["']|["']$/g, '').split(/[\s(]/)[0].toLowerCase(); if (w) props[k].add(w); } };
        for (const [k, desc] of Object.entries(ficha.props || {})) {
          if (typeof desc !== 'string') continue;
          // opciones de adentro de un objeto: "{piel?: clara|media, cabello?: corto|largo, cuerpo?: delgado|grueso}"
          for (const m of desc.matchAll(/(\w+)\??\s*:\s*([\wáéíóúñ"'-]+(?:\s*(?:\([^)]*\))?\s*\|\s*[\wáéíóúñ"'-]+)+)/gi)) agrega(m[1], m[2].replace(/\([^)]*\)/g, '').split('|'));
          // opciones con comas: "opcional (default rojo): verde, rojo, ambar, azul" o "verde (bueno, sube), rojo (malo)"
          // también "rojo o un hex" y una sola opción ("opcional: noche (oscurece el fondo)")
          const lista = desc.replace(/\([^)]*\)/g, '').replace(/\{[^}]*\}/g, '').replace(/^[^:]*:/, '').replace(/\s+o\s+(un\s+)?hex\b.*$/i, '')
            .split(/[|,]|\s+o\s+/).map((x) => x.trim()).filter(Boolean);
          const sueltas = lista.filter((x) => /^[\wáéíóúñ-]+$/i.test(x));
          if ((sueltas.length >= 2 && sueltas.length >= lista.length * 0.6) || (lista.length === 1 && sueltas.length === 1 && /^opcional/i.test(desc))) agrega(k, sueltas);
          if (!desc.includes('|')) continue;
          agrega(k, desc.replace(/^opcional[^:]*:/i, '').replace(/\{[^}]*\}/g, '').split('|'));
        }
        OPCIONES[ficha.id] = props;
        // y por nombre de prop en todas las fichas (una pieza puede llevar las props de otra: Diapositiva → app de AppEjemplo)
        for (const [k, set] of Object.entries(props)) if (!LLAVES_LIBRES.has(k)) { OPCIONES_GLOBALES[k] ||= new Set(); for (const w of set) OPCIONES_GLOBALES[k].add(w); }
      } catch { /* ficha rota: se ignora */ }
    }
  }
  return OPCIONES;
};

// Un hashtag viene pegado ("datoscuriosos"): si empieza o termina con una palabra del español de 5+ letras, se separa
// para que la revisión la vea ("datos curiosos"). Los hashtags en inglés no cambian.
const LARGAS_ES = [...SOLO_ES].filter((w) => w.length >= 5).sort((a, b) => b.length - a.length);
export const separarHashtag = (h) => {
  const w = normal(h);
  for (const p of LARGAS_ES) {
    if (w.length > p.length && w.startsWith(p)) return `${h.slice(0, p.length)} ${h.slice(p.length)}`;
    if (w.length > p.length && w.endsWith(p)) return `${h.slice(0, w.length - p.length)} ${h.slice(w.length - p.length)}`;
  }
  return h;
};

/**
 * Todo el texto visible o hablado de un guion, con dónde está: [{ donde, texto, ruta }]
 * `ruta` es el camino exacto dentro del guion (['escenas', 2, 'props', 'items', 0, 'texto']) para poder cambiarlo ahí.
 */
export const textoVisibleDelGuion = (g) => {
  const out = [];
  let pieza = null;
  const visitar = (v, donde, llave, ruta) => {
    if (v == null) return;
    if (typeof v === 'string') {
      if (LLAVES_INTERNAS.has(llave) || esIdentificador(v) || esCss(v) || !/[A-Za-zÁÉÍÓÚáéíóúñÑ]/.test(v)) return;
      if (pieza && opcionesDeFichas()[pieza]?.[llave]?.has(v.toLowerCase())) return; // opción fija de la ficha
      if (opcionesDeFichas() && OPCIONES_GLOBALES[llave]?.has(v.toLowerCase())) return; // opción fija de otra ficha con la misma prop
      out.push({ donde, texto: v, ruta });
      return;
    }
    if (Array.isArray(v)) { v.forEach((x, i) => visitar(x, `${donde}[${i}]`, llave, [...ruta, i])); return; }
    if (typeof v === 'object') for (const [k, x] of Object.entries(v)) if (!LLAVES_INTERNAS.has(k)) visitar(x, donde ? `${donde}.${k}` : k, k, [...ruta, k]);
  };
  // "gancho" a veces es el tipo de gancho (id interno "historia-en-frio") y a veces el texto de arriba: solo cuenta si es texto
  for (const k of ['titulo', 'descripcionPost', 'etiqueta', 'gancho']) if (typeof g[k] === 'string' && !esIdentificador(g[k])) out.push({ donde: k, texto: g[k], ruta: [k] });
  (Array.isArray(g.hashtags) ? g.hashtags : []).forEach((h, i) => { if (typeof h === 'string') out.push({ donde: `hashtags[${i}]`, texto: separarHashtag(h.replace(/^#/, '')), ruta: ['hashtags', i] }); });
  (g.escenas || []).forEach((e, i) => {
    const n = `escena ${i + 1}`;
    for (const k of ['narracion', 'texto', 'voz']) if (typeof e[k] === 'string') out.push({ donde: `${n} · ${k}`, texto: e[k].replace(/\*/g, ''), ruta: ['escenas', i, k] });
    pieza = e.pieza;
    visitar(e.props, `${n} · props`, 'props', ['escenas', i, 'props']);
    pieza = null;
    visitar(e.stickers, `${n} · stickers`, 'stickers', ['escenas', i, 'stickers']);
  });
  return out;
};

/** Lee o cambia el valor en una `ruta` de textoVisibleDelGuion. */
export const leerRuta = (g, ruta) => ruta.reduce((o, k) => (o == null ? o : o[k]), g);
export const cambiarRuta = (g, ruta, valor) => {
  const padre = leerRuta(g, ruta.slice(0, -1));
  if (padre != null && typeof padre[ruta[ruta.length - 1]] === 'string') { padre[ruta[ruta.length - 1]] = valor; return true; }
  return false;
};

let CUENTAS = null;
const cuentasConfig = () => {
  if (!CUENTAS) {
    const f = path.join(path.dirname(new URL(import.meta.url).pathname), '..', '..', 'config', 'cuentas.json');
    try { CUENTAS = JSON.parse(fs.readFileSync(f, 'utf8')).cuentas || {}; } catch { CUENTAS = {}; }
  }
  return CUENTAS;
};
/** El idioma de un guion: el suyo, o el de su cuenta, o español. */
export const idiomaDelGuion = (g, cuentas) => g.idioma || cuentas?.[g.cuenta]?.idioma || cuentasConfig()[g.cuenta]?.idioma || 'es';

/**
 * Palabras en español que este guion sí puede llevar: nombresPropios + espanolPermitido.
 * Una palabra común del español ("que", "para", "dinero") NUNCA se permite aunque la IA la ponga en la lista:
 * así la lista no sirve para saltarse la guardia.
 */
export const permitidasDe = (g) => [...(g?.nombresPropios || []), ...(g?.espanolPermitido || [])]
  .filter((p) => typeof p === 'string' && p.trim() && !(!/\s/.test(p.trim()) && SOLO_ES.has(normal(p.trim()))))
  .map((p) => p.trim());

/** Revisa un guion en inglés. Regresa [{ donde, palabra, motivo, texto }]. */
export const espanolEnGuion = (g) => {
  const permitidas = permitidasDe(g);
  const r = [];
  for (const { donde, texto } of textoVisibleDelGuion(g)) for (const h of palabrasEnEspanol(texto, { permitidas })) r.push({ donde, ...h, texto: texto.slice(0, 80) });
  return r;
};

/**
 * OCR de una imagen con tesseract (inglés). Regresa el texto, o null si no hay tesseract.
 * Lee 3 versiones de la imagen: la original, al doble en grises con solo lo MUY claro (letreros claros sobre fondos
 * con textura) y al doble con solo lo MUY oscuro. Error real: "PISO 11" sobre la tierra de MundoCorte no salía en la
 * original y sí en la de claros.
 */
export const leerTextoDeImagen = async (imagen) => {
  const { spawnSync } = await import('child_process');
  const ocr = (img) => {
    const r = spawnSync('tesseract', [img, 'stdout', '-l', 'eng', '--psm', '11'], { encoding: 'utf8' });
    return r.error || r.status !== 0 ? null : r.stdout;
  };
  const base = ocr(imagen);
  if (base == null) return null;
  const textos = [base];
  const ffmpeg = process.env.FFMPEG || 'ffmpeg';
  for (const [nombre, lut] of [['claros', 'if(gt(val\\,200)\\,255\\,0)'], ['oscuros', 'if(lt(val\\,60)\\,0\\,255)']]) {
    const tmp = `${imagen}.${nombre}.png`;
    const r = spawnSync(ffmpeg, ['-loglevel', 'error', '-y', '-i', imagen, '-vf', `scale=iw*2:ih*2,format=gray,lut=y=${lut}`, tmp]);
    if (r.status === 0 && fs.existsSync(tmp)) { textos.push(ocr(tmp) || ''); fs.rmSync(tmp, { force: true }); }
  }
  return textos.join('\n');
};

/** OCR de varios cuadros: [{ imagen, palabra, motivo }]. Si tesseract no está, regresa null. */
export const espanolEnCuadros = async (imagenes, { permitidas = [] } = {}) => {
  const r = [];
  for (const img of imagenes) {
    if (!fs.existsSync(img)) continue;
    const texto = await leerTextoDeImagen(img);
    if (texto == null) return null;
    // El OCR inventa basura de 3 letras ("sus", "los") en texturas y rayitas: un cuadro cuenta como "con español" si trae
    // una palabra de 4 letras o más (error real: "PISO 11" en MundoCorte pasó con el corte en 5), ñ / ¿ / ¡,
    // o al menos 2 palabras en español distintas.
    const h = palabrasEnEspanol(texto, { permitidas, ocr: true });
    const fuerte = h.some((x) => x.palabra.length >= 4 || /tiene ñ|signo/.test(x.motivo));
    // (antes también contaban 2 palabras cortas: "voy" + "mie" salieron de las fachadas de un fondo; ahora solo lo fuerte)
    if (fuerte) for (const x of h.filter((y) => y.palabra.length >= 4 || /tiene ñ|signo/.test(y.motivo))) r.push({ imagen: path.basename(img), ...x });
  }
  return r;
};

export const resumenIdioma = (hallazgos, max = 12) => hallazgos.slice(0, max).map((h) => `  · ${h.donde || h.imagen}: "${h.palabra}" (${h.motivo})${h.texto ? ` en "${h.texto}"` : ''}`).join('\n') + (hallazgos.length > max ? `\n  · …y ${hallazgos.length - max} más` : '');
