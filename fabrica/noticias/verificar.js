import { numerosEnLetras, numerosEnPalabrasIngles } from '../lib/letras.js';
// Reglas MEDIBLES para videos de noticias (sin IA). Se usan dentro de la agencia (el director corrige) y al final.
//  1. Toda cifra que sale (voz o pantalla) tiene que estar en el texto de alguna fuente.
//  2. Nada de personajes, caras ni siluetas de personas: solo plantillas de datos (mapas, flechas, números, gráficas, titulares).
//  3. La escena de fuentes lleva los medios, fechas y links REALES (los pone el código, no la IA).

// Piezas con personas, caras o mascotas: prohibidas en noticias
export const PIEZAS_CON_PERSONAS = new Set(['Personaje', 'EscenaPersonajes', 'VinetaComic', 'MascotaHabla', 'PizarronClase', 'Testimonio', 'EdificioSilueta', 'Microbios', 'Cine3D', 'Mundo3D', 'MundoIso', 'QuePrefieres', 'ClipJuego']);
// Props que no son datos (índices, tamaños, tiempos)
const PROPS_NO_DATO = new Set(['indice', 'decimales', 'capitulo', 'frame', 'duracion', 'nivel', 'escala', 'semilla', 'x', 'y', 'z', 'rot', 'tamano', 'alto', 'ancho']);

const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const MESES_CORTOS = ['ENE', 'FEB', 'MAR', 'ABR', 'MAY', 'JUN', 'JUL', 'AGO', 'SEP', 'OCT', 'NOV', 'DIC'];
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

/** "19 NOV 2026" (en inglés: "NOV 19, 2026") */
export const fechaCorta = (iso, idioma = 'es') => {
  const d = new Date(iso);
  if (idioma === 'en') return `${MONTHS[d.getUTCMonth()].slice(0, 3).toUpperCase()} ${d.getUTCDate()}, ${d.getUTCFullYear()}`;
  return `${d.getUTCDate()} ${MESES_CORTOS[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
};
/** "19 de noviembre" (para la voz; en inglés: "November 19") */
export const fechaVoz = (iso, idioma = 'es') => {
  const d = new Date(iso);
  if (idioma === 'en') return `${MONTHS[d.getUTCMonth()]} ${d.getUTCDate()}`;
  return `${d.getUTCDate()} de ${MESES[d.getUTCMonth()]}`;
};

/** Todos los valores que puede significar un número escrito ("45.000" → 45000; "2,5" → 2.5; "1,200" → 1200). */
export const valoresDe = (tok) => {
  const t = String(tok).replace(/[^\d.,]/g, '');
  if (!t) return [];
  const out = new Set();
  const sinMiles = (s, sep) => s.split(sep).every((p, i) => i === 0 || p.length === 3);
  if (/^\d+$/.test(t)) out.add(Number(t));
  for (const [miles, decimal] of [[',', '.'], ['.', ',']]) {
    let s = t;
    if (s.includes(miles) && sinMiles(s.split(decimal)[0], miles)) s = s.split(miles).join('');
    s = s.replace(decimal, '.');
    if (/^\d+(\.\d+)?$/.test(s)) out.add(Number(s));
  }
  return [...out];
};

// Cifras con número y también con letra (la voz las escribe con letra: "cincuenta y dos mil", "fifty-two thousand")
export const numerosEnTexto = (s) => [
  ...(String(s ?? '').match(/\d[\d.,]*\d|\d/g) || []).map((tok) => ({ tok, valores: valoresDe(tok) })),
  ...numerosEnLetras(s).map(({ tok, valor }) => ({ tok, valores: [valor] })),
  ...numerosEnPalabrasIngles(s).map(({ tok, valor }) => ({ tok, valores: [valor] })),
];

const numerosEnProps = (v, clave = '', out = []) => {
  if (Array.isArray(v)) v.forEach((x) => numerosEnProps(x, clave, out));
  else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) { if (!PROPS_NO_DATO.has(k) && k !== 'link') numerosEnProps(x, k, out); }
  else if (typeof v === 'number') out.push({ tok: String(v), valores: [v], clave });
  else if (typeof v === 'string' && !/^https?:/.test(v)) out.push(...numerosEnTexto(v).map((n) => ({ ...n, clave })));
  return out;
};

/** Números que respaldan las fuentes (texto de todas las notas + sus fechas). */
export const numerosDeFuentes = (noticia) => {
  const set = new Set();
  for (const f of noticia.fuentes || []) {
    for (const n of numerosEnTexto(`${f.titulo} ${f.resumen} ${f.texto || ''}`)) for (const v of n.valores) set.add(v);
    if (f.fecha) { const d = new Date(f.fecha); set.add(d.getUTCDate()); set.add(d.getUTCFullYear()); }
  }
  return set;
};

const respaldado = (valores, fuente) => valores.some((v) => v <= 12 && Number.isInteger(v) // conteos chicos ("3 países") y fechas cortas
  || [...fuente].some((m) => [v, v * 1e3, v * 1e6, v * 1e9, v / 1e3, v / 1e6].some((x) => Math.abs(x - m) < 1e-6 * Math.max(1, Math.abs(m)))));

/** Cifras que salen en el guion (voz o pantalla) y no aparecen en ninguna fuente. */
export const cifrasSinFuente = (guion, noticia) => {
  const fuente = numerosDeFuentes(noticia);
  const fallas = [];
  (guion.escenas || []).forEach((e, i) => {
    const vistos = [...numerosEnTexto(e.narracion), ...(e.pieza === 'FuenteNoticia' ? [] : numerosEnProps(e.props || {}))];
    for (const n of vistos) if (n.valores.length && !respaldado(n.valores, fuente)) fallas.push({ escena: i + 1, cifra: n.tok, donde: n.clave ? `props.${n.clave}` : 'narración' });
  });
  return fallas;
};

const tienePersona = (v) => {
  if (Array.isArray(v)) return v.some(tienePersona);
  if (v && typeof v === 'object') return ['peep', 'avatar', 'personaje'].includes(v.tipo) || Boolean(v.avatar) || Object.values(v).some(tienePersona);
  return false;
};

/** Escenas que usan personas o personajes. */
export const escenasConPersonas = (guion) => (guion.escenas || [])
  .map((e, i) => ({ e, n: i + 1 }))
  .filter(({ e }) => PIEZAS_CON_PERSONAS.has(e.pieza) || tienePersona(e.props))
  .map(({ e, n }) => ({ escena: n, pieza: e.pieza }));

const normal = (s) => String(s || '').replace(/\*/g, '').toLowerCase().replace(/[^a-z0-9áéíóúñü ]/g, ' ').replace(/\s+/g, ' ').trim();
const esPregunta = (s) => /[¿?]/.test(String(s));
const esCTA = (s) => /\b(s[ií]gue(me|nos)?|s[ií]guenos|comenta|guarda|comparte|dale like|follow|comment|save|share|subscribe|like)\b/i.test(String(s));

/**
 * Escenas que AFIRMAN algo sin fuente: su narración no viene de una frase del guionista con "fuente" > 0.
 * Se salvan las preguntas, el CTA y la escena de fuentes.
 */
export const afirmacionesSinFuente = (guion, frases = []) => {
  const conFuente = frases.filter((f) => Number(f.fuente) > 0).map((f) => normal(f.narracion)).filter(Boolean);
  return (guion.escenas || []).map((e, i) => ({ e, n: i + 1 })).filter(({ e }) => {
    if (e.pieza === 'FuenteNoticia' || esPregunta(e.narracion) || esCTA(e.narracion)) return false;
    const t = normal(e.narracion);
    return t && !conFuente.some((c) => c.includes(t) || t.includes(c));
  }).map(({ e, n }) => ({ escena: n, narracion: e.narracion }));
};

// Conectores que amarran una frase a la anterior ("el mismo día", "ahí", "en esa cumbre"): entre fuentes distintas,
// hacen creer que son el mismo hecho aunque ninguna fuente lo diga.
const CONECTOR = /^(el mismo d[ií]a|ese mismo|ese d[ií]a|ah[ií]|all[ií]|en es[ae]s?\b|en la misma|tambi[eé]n|adem[aá]s|y luego|despu[eé]s|the same day|that same|that day|there|at the same|at that|also|meanwhile|on top of that|then|and then|later|after that)/i;
export const fuentesJuntas = (frases = []) => frases.map((f, i) => ({ f, prev: frases.slice(0, i).reverse().find((x) => Number(x.fuente) > 0) }))
  .filter(({ f, prev }) => prev && Number(f.fuente) > 0 && Number(f.fuente) !== Number(prev.fuente) && CONECTOR.test(String(f.narracion).replace(/[*¿¡.…]/g, '').trim()))
  .map(({ f }) => f.narracion);

// El titular del gancho tiene que decir de qué trata: lleva al menos una palabra marcada (*así*) de la frase 1
const ganchoVago = (guion, en) => {
  const e = guion.escenas?.[0];
  if (!e || e.pieza !== 'UltimaHora') return [];
  const clave = (String(e.narracion).match(/\*([^*]+)\*/g) || []).flatMap((x) => normal(x).split(' ')).filter((w) => w.length > 3);
  const t = normal(e.props?.titular);
  if (!clave.length || clave.some((w) => t.includes(w))) return [];
  return [en ? `Scene 1: the headline "${e.props?.titular}" doesn't say what it's about; use the key word from the line (${clave.join(', ')}).`
    : `Escena 1: el titular "${e.props?.titular}" no dice de qué trata; ponle la palabra clave de la frase (${clave.join(', ')}).`];
};

/**
 * Problemas de un guion de noticias, en texto para el director (vacío = bien). `frases` = las del guionista.
 * idioma 'en': los mensajes van en inglés, porque el director en inglés no debe recibir ejemplos en español.
 */
export const problemasNoticia = (guion, noticia, frases, idioma = 'es') => {
  const en = idioma === 'en';
  const q = (t) => String(t).replace(/\*/g, '');
  return [
    ...ganchoVago(guion, en),
    ...(frases ? fuentesJuntas(frases).map((t) => (en ? `"${q(t)}" ties two different sources together as if they were the same event; split them without connectors ("Another story today: …") or use just one.`
      : `"${q(t)}" amarra dos fuentes distintas como si fueran el mismo hecho; sepáralas sin conectores ("Otra nota de hoy: …") o usa solo una.`)) : []),
    ...(frases ? afirmacionesSinFuente(guion, frases).map((f) => (en ? `Scene ${f.escena}: "${q(f.narracion)}" claims something that is NOT in the sources. Remove it or replace it with a fact from the sources.`
      : `Escena ${f.escena}: "${q(f.narracion)}" afirma algo que NO viene en las fuentes. Quítala o cámbiala por un dato de las fuentes.`)) : []),
    ...(() => { const u = (guion.escenas || []).at(-1); return u && esPregunta(u.narracion) && !esCTA(u.narracion.split('?').pop()) ? [en ? 'Last scene: it ends with a question the video never answers; end with a short CTA.' : 'Última escena: cierra con una pregunta que el video no responde; cierra con un CTA corto.'] : []; })(),
    ...cifrasSinFuente(guion, noticia).map((f) => (en ? `Scene ${f.escena}: the number "${f.cifra}" (${f.donde === 'narración' ? 'narration' : f.donde}) is NOT in the sources. Remove it or use a number that is in the sources.`
      : `Escena ${f.escena}: la cifra "${f.cifra}" (${f.donde}) NO está en las fuentes. Quítala o usa una cifra que sí esté en las fuentes.`)),
    ...escenasConPersonas(guion).map((f) => (en ? `Scene ${f.escena}: "${f.pieza}" shows people or characters; news videos only use maps, arrows, numbers, charts or headlines.`
      : `Escena ${f.escena}: "${f.pieza}" muestra personas o personajes; en noticias usa solo mapas, flechas, números, gráficas o titulares.`)),
  ];
};

/** Fuentes para la pieza FuenteNoticia (máximo 3). */
export const fuentesParaPieza = (noticia, idioma = 'es') => noticia.fuentes.slice(0, 3).map((f) => ({ medio: f.medio, fecha: fechaCorta(f.fecha, idioma), link: f.link }));

/**
 * Deja la escena de fuentes con los datos reales: si el director puso una FuenteNoticia, le cambia las props;
 * si no, agrega una antes del cierre.
 */
export const ponerFuentes = (guion, noticia, idioma = 'es') => {
  const props = { fuentes: fuentesParaPieza(noticia, idioma), tono: 'verde' };
  const escenas = [...guion.escenas];
  const i = escenas.findIndex((e) => e.pieza === 'FuenteNoticia');
  if (i >= 0) escenas[i] = { ...escenas[i], props: { ...escenas[i].props, ...props } };
  else {
    const medios = noticia.fuentes.slice(0, 2).map((f) => f.medio);
    escenas.splice(Math.max(1, escenas.length - 1), 0, {
      pieza: 'FuenteNoticia',
      narracion: idioma === 'en'
        ? `Reported by *${medios.join('* and *')}* on ${fechaVoz(noticia.fecha, 'en')}.`
        : `${medios.length > 1 ? 'Lo publicaron' : 'Lo publicó'} *${medios.join('* y *')}* el ${fechaVoz(noticia.fecha)}.`,
      props,
      sfx: [{ efecto: 'sello', palabra: medios[medios.length - 1].split(' ')[0] }],
    });
  }
  return { ...guion, escenas };
};

/** Texto para la publicación: la descripción + las fuentes con su link. */
export const descripcionConFuentes = (descripcion, noticia, idioma = 'es') =>
  `${descripcion || noticia.titular}\n\n${idioma === 'en' ? 'Sources' : 'Fuentes'}:\n${noticia.fuentes.map((f) => `- ${f.medio} (${fechaCorta(f.fecha, idioma)}): ${f.link}`).join('\n')}`;
