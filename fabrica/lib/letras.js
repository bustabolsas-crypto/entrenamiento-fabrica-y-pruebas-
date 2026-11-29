// Números en palabras (español) para que la voz diga bien los precios: 349 → "trescientos cuarenta y nueve".
const U = ['cero', 'uno', 'dos', 'tres', 'cuatro', 'cinco', 'seis', 'siete', 'ocho', 'nueve', 'diez', 'once', 'doce', 'trece', 'catorce', 'quince',
  'dieciséis', 'diecisiete', 'dieciocho', 'diecinueve', 'veinte', 'veintiuno', 'veintidós', 'veintitrés', 'veinticuatro', 'veinticinco',
  'veintiséis', 'veintisiete', 'veintiocho', 'veintinueve'];
const D = ['', '', '', 'treinta', 'cuarenta', 'cincuenta', 'sesenta', 'setenta', 'ochenta', 'noventa'];
const C = ['', 'ciento', 'doscientos', 'trescientos', 'cuatrocientos', 'quinientos', 'seiscientos', 'setecientos', 'ochocientos', 'novecientos'];

const menosDeMil = (n) => {
  if (n === 100) return 'cien';
  const c = Math.floor(n / 100);
  const r = n % 100;
  const partes = [];
  if (c) partes.push(C[c]);
  if (r) partes.push(r < 30 ? U[r] : D[Math.floor(r / 10)] + (r % 10 ? ' y ' + U[r % 10] : ''));
  return partes.join(' ');
};

export const enLetras = (n) => {
  n = Math.floor(Math.abs(Number(n)));
  if (!Number.isFinite(n)) return '';
  if (n === 0) return 'cero';
  if (n >= 1_000_000) {
    const m = Math.floor(n / 1_000_000);
    const r = n % 1_000_000;
    return (m === 1 ? 'un millón' : enLetras(m).replace(/uno$/, 'un') + ' millones') + (r ? ' ' + enLetras(r) : '');
  }
  const miles = Math.floor(n / 1000);
  const r = n % 1000;
  const txtMiles = miles ? (miles === 1 ? 'mil' : menosDeMil(miles).replace(/uno$/, 'un').replace(/veintiuno$/, 'veintiún') + ' mil') : '';
  return [txtMiles, r ? menosDeMil(r) : ''].filter(Boolean).join(' ');
};

/** "$349" → "trescientos cuarenta y nueve pesos"; "$1,299.50" → "mil doscientos noventa y nueve pesos con cincuenta". */
export const precioDicho = (txt, moneda = 'pesos') => {
  const limpio = String(txt).replace(/[^0-9.]/g, '');
  if (!limpio) return String(txt);
  const [ent, dec] = limpio.split('.');
  const cent = dec ? Number(dec.padEnd(2, '0').slice(0, 2)) : 0;
  return `${enLetras(ent)} ${moneda}${cent ? ' con ' + enLetras(cent) : ''}`;
};

// ── Al revés: números escritos con letra dentro de un texto ("cincuenta y dos mil" → 52000) ──
const UNIDADES = Object.fromEntries(U.map((w, i) => [w.normalize('NFD').replace(/[̀-ͯ]/g, ''), i]));
UNIDADES.un = 1; UNIDADES.una = 1; UNIDADES.veintiun = 21; UNIDADES.veintiuna = 21;
const DECENAS = { treinta: 30, cuarenta: 40, cincuenta: 50, sesenta: 60, setenta: 70, ochenta: 80, noventa: 90 };
const CENTENAS = { cien: 100, ciento: 100, doscientos: 200, doscientas: 200, trescientos: 300, trescientas: 300, cuatrocientos: 400, cuatrocientas: 400,
  quinientos: 500, quinientas: 500, seiscientos: 600, seiscientas: 600, setecientos: 700, setecientas: 700, ochocientos: 800, ochocientas: 800,
  novecientos: 900, novecientas: 900 };
const esNumero = (w) => w in UNIDADES || w in DECENAS || w in CENTENAS || w === 'mil' || /^mill(on|ones)$/.test(w) || /^billon(es)?$/.test(w);

/** Encuentra los números escritos con letra. Regresa [{ tok: "cincuenta y dos mil", valor: 52000 }]. */
export const numerosEnLetras = (texto) => {
  // se corta en cada signo o dígito ("cincuenta y dos mil, mil" son dos números); solo el espacio une palabras
  const salida = [];
  for (const pedazo of String(texto ?? '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').split(/[^a-zñ ]+/)) salida.push(...numerosEnPedazo(pedazo.split(/[^a-zñ]+/).filter(Boolean)));
  return salida;
};
const numerosEnPedazo = (palabras) => {
  const salida = [];
  let i = 0;
  while (i < palabras.length) {
    if (!esNumero(palabras[i]) || (['un', 'una'].includes(palabras[i]) && !esNumero(palabras[i + 1] || '')) || (palabras[i] === 'ciento' && palabras[i - 1] === 'por')) { i++; continue; }
    let total = 0;
    let grupo = 0;
    const tok = [];
    while (i < palabras.length && (esNumero(palabras[i]) || (palabras[i] === 'y' && esNumero(palabras[i + 1] || '') && tok.length))) {
      const w = palabras[i];
      if (w in UNIDADES) grupo += UNIDADES[w];
      else if (w in DECENAS) grupo += DECENAS[w];
      else if (w in CENTENAS) grupo += CENTENAS[w];
      else if (w === 'mil') { grupo = (grupo || 1) * 1000; total += grupo; grupo = 0; }
      else if (/^mill/.test(w)) { total = (total + (grupo || 1)) * 1e6; grupo = 0; }
      else if (/^billon/.test(w)) { total = (total + (grupo || 1)) * 1e12; grupo = 0; }
      tok.push(w);
      i++;
    }
    const valor = total + grupo;
    // una escala sola ("3.5 millones": el 3.5 lo lee el lector de dígitos) no es un número aparte
    if (tok.length && !tok.every((w) => /^mill|^billon/.test(w))) salida.push({ tok: tok.join(' '), valor });
  }
  return salida;
};

// ── Lo mismo en inglés ("fifty-two thousand" → 52000, "a million" → 1000000). Ojo: billion en inglés = mil millones ──
const EN_UNIDADES = { zero: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12,
  thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19 };
const EN_DECENAS = { twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90 };
const EN_ESCALAS = { thousand: 1e3, million: 1e6, millions: 1e6, billion: 1e9, billions: 1e9, trillion: 1e12, trillions: 1e12 };
const esNumeroEn = (w) => w in EN_UNIDADES || w in EN_DECENAS || w === 'hundred' || w in EN_ESCALAS;

/** Números escritos con letra en inglés. Regresa [{ tok: "fifty two thousand", valor: 52000 }]. */
export const numerosEnPalabrasIngles = (texto) => {
  // se corta en cada signo o dígito ("the one, 3.5 million" no es "one million"); solo guion y espacio unen palabras
  const salida = [];
  for (const pedazo of String(texto ?? '').toLowerCase().split(/[^a-z\- ]+/)) salida.push(...numerosEnPedazoIngles(pedazo.split(/[^a-z]+/).filter(Boolean)));
  return salida;
};
const numerosEnPedazoIngles = (palabras) => {
  const salida = [];
  let i = 0;
  while (i < palabras.length) {
    const w0 = palabras[i];
    // "a hundred", "a million": la "a" vale 1 solo si va pegada a una escala
    const conA = w0 === 'a' && (palabras[i + 1] === 'hundred' || palabras[i + 1] in EN_ESCALAS);
    if (!esNumeroEn(w0) && !conA) { i++; continue; }
    let total = 0;
    let grupo = 0;
    const tok = [];
    if (conA) { grupo = 1; tok.push('a'); i++; }
    while (i < palabras.length && (esNumeroEn(palabras[i]) || (palabras[i] === 'and' && tok.length && esNumeroEn(palabras[i + 1] || '')))) {
      const w = palabras[i];
      if (w in EN_UNIDADES) grupo += EN_UNIDADES[w];
      else if (w in EN_DECENAS) grupo += EN_DECENAS[w];
      else if (w === 'hundred') grupo = (grupo || 1) * 100;
      else if (w in EN_ESCALAS) { total += (grupo || 1) * EN_ESCALAS[w]; grupo = 0; }
      tok.push(w);
      i++;
    }
    // una escala sola ("3.5 million" ya lo leyó el lector de dígitos) no es un número aparte
    if (tok.length && !tok.every((w) => w in EN_ESCALAS)) salida.push({ tok: tok.join(' '), valor: total + grupo });
  }
  return salida;
};
