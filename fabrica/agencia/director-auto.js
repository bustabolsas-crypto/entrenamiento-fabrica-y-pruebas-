// Director automático (código, sin IA, gratis): toma un guion y lo vuelve "editado para TikTok".
//  1. Parte las escenas largas en tomas de ~2 a 4 s (cambio de imagen cada pocos segundos).
//     La segunda toma muestra la cosa de la que se habla (ícono de la biblioteca) o la misma escena con otra cámara.
//  2. Varía la cámara toma por toma (nunca dos iguales seguidas, nunca quieta en piezas sin movimiento propio).
//  3. Si una escena no marca énfasis, marca la palabra más importante.
//  4. Si el texto en pantalla repite la voz, lo recorta a las palabras clave.
//  5. Pone un efecto de sonido donde la narración lo pide (dinero, explosión, secreto...) si no tiene.
import { tx } from '../lib/kit-idioma.js';
import { cargarEstilo } from '../lib/estilo.js';
import { buscarIcono } from '../lib/recursos.js';
import { listaSfx } from '../lib/estilo.js';
import { LIMITES, PIEZAS_DINAMICAS, palabras, repeticion, novedadesDe } from './reglas.js';

const CAMARAS_2D = ['empuje', 'paneo-der', 'alejar', 'paneo-izq', 'flotar'];
const CAMARAS_3D = ['orbita', 'acercar', 'lateral', 'cara', 'panoramica', 'picada', 'hombro'];
const CORTE_ANTES = new Set(['y', 'pero', 'que', 'porque', 'cuando', 'mientras', 'aunque', 'entonces', 'hasta', 'donde', 'como', 'sin']);
const VACIAS = new Set(['para', 'como', 'pero', 'porque', 'cuando', 'donde', 'desde', 'hasta', 'entre', 'sobre', 'tiene', 'tenia', 'había', 'habia', 'estaba', 'están', 'estan', 'puede', 'pueden', 'todos', 'todas', 'mucho', 'muchos', 'nunca', 'siempre', 'también', 'tambien', 'entonces', 'aunque', 'mientras', 'después', 'despues', 'antes', 'ahora', 'estos', 'estas', 'esto', 'eso', 'cual', 'quien', 'tenían', 'tenian', 'hacia', 'según', 'segun', 'fueron', 'sería', 'seria']);
// Efectos que la IA a veces inventa → el que sí tenemos
const SFX_PARECIDOS = { tambor: 'redoble', tambores: 'redoble', golpe_seco: 'golpe', campana: 'ding', boom: 'explosion', risa: 'boing', viento_fuerte: 'viento', puerta: 'crujido-puerta', click: 'click', clic: 'click', moneda: 'monedas', dinero: 'caja-registradora', suspenso: 'braam', whoosh_largo: 'whoosh', swoosh: 'whoosh', error_sonido: 'error' };
const NUMEROS = /^(uno|una|dos|tres|cuatro|cinco|seis|siete|ocho|nueve|diez|once|doce|veinte|treinta|cuarenta|cincuenta|sesenta|setenta|ochenta|noventa|cien|ciento|mil|millon|millones|novecientos|quinientos)$/i;
const SFX_POR_PALABRA = [
  [/explot|boom|bomba|estall/i, 'explosion'], [/dinero|pesos|dólar|dolar|millon|millón|ganar|precio/i, 'caja-registradora'],
  [/secreto|misterio|oculto|escondid|nadie sabe/i, 'braam'], [/trueno|tormenta|rayo/i, 'trueno'], [/reloj|segundos|minutos|tiempo/i, 'reloj'],
  [/mensaje|whatsapp|notifica/i, 'notificacion'], [/magia|mágic|magic|brill/i, 'magia'], [/error|fall|equivoc/i, 'fallo'], [/ganó|gano|victoria|logr/i, 'victoria'],
];

const limpiar = (s) => String(s).replace(/\*/g, '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9ñ]/g, '');
const asteriscos = (tokens) => tokens.join(' ').split('*').length - 1;

/** Parte una narración en dos por el mejor lugar (fin de frase, coma o conjunción, cerca de la mitad). */
export const partirNarracion = (narracion, { soloNatural = false } = {}) => {
  const t = String(narracion).split(/\s+/).filter(Boolean);
  if (t.length < 7) return null;
  const mitad = t.length / 2;
  let mejor = null;
  for (let i = 4; i <= t.length - 3; i++) {
    const izq = t.slice(0, i);
    if (asteriscos(izq) % 2 !== 0) continue; // no partir un *énfasis*
    const fin = /[.?!;:]$/.test(t[i - 1].replace(/\*/g, '')) ? 3 : /,$/.test(t[i - 1].replace(/\*/g, '')) ? 2 : CORTE_ANTES.has(limpiar(t[i])) ? 1 : 0;
    if (soloNatural && fin === 0) continue; // en la segunda vuelta solo se corta donde la frase respira
    const puntos = fin * 4 - Math.abs(i - mitad);
    if (!mejor || puntos > mejor.puntos) mejor = { i, puntos };
  }
  if (!mejor) return null;
  return [t.slice(0, mejor.i).join(' '), t.slice(mejor.i).join(' ')];
};

/** La palabra más "mostrable" de una frase: primero las marcadas con *, luego sustantivos que tengan ícono. */
export const palabraMostrable = (narracion) => {
  const marcadas = [...String(narracion).matchAll(/\*([^*]+)\*/g)].map((m) => m[1]);
  const sueltas = String(narracion).replace(/\*/g, '').split(/\s+/).map((w) => w.replace(/[^\p{L}\p{N}]/gu, '')).filter((w) => w.length > 3 && !VACIAS.has(w.toLowerCase()));
  const candidatas = [...marcadas.flatMap((m) => [m, ...m.split(/\s+/)]), ...sueltas.sort((a, b) => b.length - a.length)]
    .map((c) => c.replace(/[^\p{L}\p{N} ]/gu, '')).filter((c) => c.length > 3 && !NUMEROS.test(c) && !VACIAS.has(c.toLowerCase()));
  for (const c of candidatas) {
    if (/^\d/.test(c)) continue;
    const r = buscarIcono(c.toLowerCase(), { exacto: true });
    if (r && r.set !== 'tabler') return { palabra: c, icono: c.toLowerCase() };
  }
  return null;
};

const marcarEnfasis = (narracion) => {
  if (/\*/.test(narracion)) return narracion;
  const t = String(narracion).split(/\s+/);
  let mejor = -1;
  let puntos = 0;
  t.forEach((w, i) => {
    const p = w.replace(/[^\p{L}\p{N}]/gu, '');
    const s = /\d/.test(p) ? 20 : VACIAS.has(p.toLowerCase()) ? 0 : p.length;
    if (s > puntos && p.length > 3) { puntos = s; mejor = i; }
  });
  if (mejor < 0) return narracion;
  const w = t[mejor];
  const m = w.match(/^([^\p{L}\p{N}]*)(.*?)([^\p{L}\p{N}]*)$/u);
  t[mejor] = m ? `${m[1]}*${m[2]}*${m[3]}` : `*${w}*`;
  return t.join(' ');
};

/** Toma B de una escena partida: muestra la cosa que se menciona o, si no hay, la misma escena con otro ángulo. */
// Piezas con personajes: la toma B es la MISMA escena acercándose a una cara (como en las caricaturas),
// así hay ritmo de cortes sin perder la historia.
// (VinetaComic no: sus viñetas ya van apareciendo solas; partirla repetía la misma viñeta)
const PIEZAS_CON_CARAS = new Set(['EscenaPersonajes']);
const encuadreCara = (e, k, tipoPedido) => {
  const ps = e.props?.personajes || [];
  const n = Math.max(1, Math.min(3, ps.length));
  // a quién acercarse: lo dice el guion ("enfocar": índice o lista por toma); si no, quien habla; si no, se alternan
  const pedido = Array.isArray(e.enfocar) ? e.enfocar[(k - 1) % e.enfocar.length] : e.enfocar;
  const quien = Math.min(n - 1, pedido ?? e.props?.globo?.de ?? (n - 1 - ((k - 1) % n)));
  let tipo = tipoPedido ?? (k % 2 ? 'medio' : 'primerPlano');
  // altura de la cara según el tamaño del personaje (la misma cuenta que EscenaPersonajes)
  const alto = 820 * (ps[quien]?.escala ?? (n === 1 ? 1.25 : n === 2 ? 1.05 : 0.95));
  // si trae algo en la mano, la toma es media y se recorre hacia el objeto (en primer plano el objeto quedaba cortado)
  // (en las tomas pares se queda el primer plano a la cara: así la toma B no repite a la A)
  const sost = ps[quien]?.sostiene && !ps[quien]?.acostado && (tipoPedido || k % 2 === 1);
  if (sost) tipo = 'medio';
  let toma = centroSinCortar(ps, n, quien, tipo === 'medio' ? 1.45 : 2);
  // si en plano medio alguien queda cortado a la mitad, mejor un acercamiento a la cara
  if (!toma.limpio && tipo === 'medio' && !tipoPedido) { tipo = 'primerPlano'; toma = centroSinCortar(ps, n, quien, 2); }
  const cara = 1450 - alto * 0.73;
  let cx = toma.c;
  if (sost) {
    let px = posX(ps, n, quien);
    const lado = (ps[quien].mirando ?? (px < 540 ? 'der' : 'izq')) === 'der' ? 1 : -1;
    // EscenaPersonajes recorre hacia dentro al que trae algo para que no se salga: aquí se hace la misma cuenta
    const u = alto / 400;
    const tt = ps[quien].sostiene.tamano ?? 110;
    const frente = (['levantar', 'celebrar'].includes(ps[quien].pose) ? 92 + tt : 122 + tt * 0.9) * u;
    px = lado < 0 ? Math.max(px, 0.02 * 1080 + frente) : Math.min(px, 0.98 * 1080 - frente);
    const mitad = 540 / (1.45 * 1.07);
    cx = Math.max(mitad, Math.min(1080 - mitad, px + lado * 150));
  }
  return { tipo, x: Math.round(cx), y: Math.round(tipo === 'medio' ? cara + 170 : cara) };
};

// Dónde se para cada personaje (la misma cuenta que hace EscenaPersonajes)
const posX = (ps, n, i) => 1080 * (ps[i]?.x ?? (n === 1 ? 0.5 : n === 2 ? 0.3 + i * 0.4 : 0.2 + i * 0.3));
const MEDIO_ANCHO = 160; // la mitad de un personaje con los brazos abiertos, en px

/** Centro de la toma para que nadie quede cortado a la mitad en la orilla:
 *  si el vecino cabe completo, entra; si no, la toma se recorre para dejarlo fuera. */
const centroSinCortar = (ps, n, quien, zoom) => {
  const mitad = 540 / (zoom * 1.07); // 1.07 = lo más que acerca la cámara "empuje"
  const fijar = (c) => Math.max(mitad, Math.min(1080 - mitad, c));
  const x = posX(ps, n, quien);
  // lo que trae en la mano también cuenta (error real: el pan cortado en la orilla)
  const ancho = (i) => MEDIO_ANCHO * ((ps[i]?.escala ?? 0.95) / 0.95) + (ps[i]?.sostiene ? (ps[i].sostiene.tamano ?? 110) * 1.2 : 0);
  let c = fijar(x);
  const otros = [...Array(n).keys()].filter((i) => i !== quien).sort((a, b) => Math.abs(posX(ps, n, a) - x) - Math.abs(posX(ps, n, b) - x));
  for (const j of otros) {
    const ox = posX(ps, n, j);
    const hw = ancho(j);
    const dentro = ox - hw >= c - mitad && ox + hw <= c + mitad;
    const fuera = ox + hw <= c - mitad || ox - hw >= c + mitad;
    if (dentro || fuera) continue;
    const lo = Math.min(x - ancho(quien), ox - hw);
    const hi = Math.max(x + ancho(quien), ox + hw);
    if (hi - lo <= 2 * mitad) { c = fijar((lo + hi) / 2); continue; } // caben los dos
    // no caben: recorrer la toma para que el vecino quede fuera (sin perder al que enfocamos)
    const nuevo = ox > x ? Math.min(c, ox - hw - mitad) : Math.max(c, ox + hw + mitad);
    if (Math.abs(nuevo - x) <= mitad - ancho(quien) * 0.6) c = fijar(nuevo);
  }
  const limpio = otros.every((j) => { const ox = posX(ps, n, j); const hw = ancho(j); return (ox - hw >= c - mitad && ox + hw <= c + mitad) || ox + hw <= c - mitad + 25 || ox - hw >= c + mitad - 25; });
  return { c, limpio };
};

const tomaB = (e, narracionB, k = 1) => {
  const m = palabraMostrable(narracionB);
  const base = { narracion: narracionB, _toma: 'B' };
  // si alguien señala algo, piensa algo (burbuja) o hay una puerta, el acercamiento a la cara dejaría fuera justo eso
  // (error real: "¡es culpa de la puerta!" señalando fuera del cuadro): la toma B se queda abierta, con un empujón de cámara
  const pierdeAlgo = PIEZAS_CON_CARAS.has(e.pieza) && (e.props?.puerta || (e.props?.personajes || []).some((p) => p?.pose === 'senalar' || p?.piensa));
  // la burbuja que ya reventó en la toma A no vuelve a salir llena en la B: queda el "?"
  // (y ya con el "?" se le ve la cara de confundido)
  const sinRepetir = (ps) => (ps || []).map((p) => (p?.piensa?.revienta !== undefined ? { ...p, piensa: {}, expresion: 'confundido' } : p));
  if (pierdeAlgo) {
    // toma media (no igual a la A) recorrida hacia lo que importa: la puerta, hacia donde señala, o arriba si piensa algo
    const personajes = sinRepetir(e.props.personajes).map((p) => (p?.camina
      ? { ...p, camina: undefined, caminando: true, mirando: p.mirando ?? p.camina, x: p.camina === 'der' ? Math.min(0.6, (p.x ?? 0.5) + 0.2) : Math.max(0.4, (p.x ?? 0.5) - 0.2) }
      : p));
    // la puerta que se cierra ya se cerró en la toma A: en la B queda abierta (si no, se cerraba encima de él)
    const props = { ...e.props, personajes, ...(e.props.puerta?.cierra ? { puerta: { ...e.props.puerta, cierra: false } } : {}) };
    const enc = encuadreCara({ ...e, props }, k, 'medio');
    const quien = Math.min(personajes.length - 1, e.props?.globo?.de ?? 0);
    const p = personajes[quien] || {};
    const px = (p.x ?? 0.5) * 1080;
    let cx = enc.x;
    if (e.props.puerta) cx = (px + (e.props.puerta.lado === 'izq' ? 200 : 880)) / 2;
    else if (p.pose === 'senalar') cx = px + ((p.mirando ?? (px < 540 ? 'der' : 'izq')) === 'der' ? 180 : -180);
    const mitad = 540 / (1.45 * 1.07);
    // primero que quepa completo el personaje (y su burbuja, hacia donde mira); luego se recarga hacia la puerta o lo señalado
    const mira = (p.mirando ?? (px < 540 ? 'der' : 'izq')) === 'der' ? 1 : -1;
    // la cabeza completa adentro y lejos de la orilla derecha (ahí van los botones de TikTok): en pantalla queda entre ~250 y ~830
    const margen = 200 + (p.piensa ? 80 : 0);
    const lo = Math.max(px - (mitad - (mira < 0 ? margen : 200)), px - 200);
    const hi = Math.min(px + (mitad - (mira > 0 ? margen : 200)), px + 200);
    cx = Math.max(lo, Math.min(hi, cx));
    if (p.piensa) cx = px; // con burbuja: centrado en él (de lado se cortaba la cara o la burbuja)
    const y = personajes.some((q) => q?.piensa) || e.props.globo ? enc.y - 340 : enc.y; // que quepa la burbuja o el globo de arriba
    return { ...base, _fijo: true, pieza: e.pieza, props, encuadre: { tipo: 'medio', x: Math.round(Math.max(mitad, Math.min(1080 - mitad, cx))), y: Math.round(y) }, stickers: undefined, sfx: undefined };
  }
  // monitos (YouTube largo): la toma B cambia de plano (medio → cerca → medio) y no repite lista, título ni marcas
  if (e.pieza === 'EscenaMonitos') {
    const { lista, titulo, marcas, letrero, ...resto } = e.props || {};
    const plano = resto.plano === 'cerca' ? 'medio' : resto.plano === 'abierto' ? 'medio' : 'cerca';
    const personajes = (resto.personajes || []).map((p) => (p?.camina ? { ...p, camina: undefined, mirando: p.mirando ?? p.camina } : { ...p, entra: undefined }));
    // en el acercamiento queda solo el que habla (o el primero), al centro-izquierda
    const quien = personajes.findIndex((p) => p?.hablando);
    const solo = plano === 'cerca' && personajes.length > 1 ? [{ ...personajes[Math.max(0, quien)], x: 0.42, nombre: undefined }] : personajes.map((p) => ({ ...p, nombre: undefined }));
    return { ...base, _fijo: true, pieza: e.pieza, props: { ...resto, plano, multitud: plano === 'cerca' ? 0 : resto.multitud, personajes: solo, ...(letrero ? { letrero: { ...(typeof letrero === 'string' ? { texto: letrero } : letrero), en: 0.1 } } : {}) }, stickers: undefined, sfx: undefined };
  }
  if (PIEZAS_CON_CARAS.has(e.pieza) && (e.props?.personajes || []).length) {
    // el globo ya se leyó en la toma A; en el acercamiento saldría cortado
    const { globo, ...resto } = e.props;
    // en el acercamiento el que caminaba camina en su lugar (si no, se sale de la toma: error real)
    resto.personajes = resto.personajes.map((p) => (p?.camina ? { ...p, camina: undefined, caminando: true, mirando: p.mirando ?? p.camina } : p));
    return { ...base, pieza: e.pieza, props: resto, encuadre: encuadreCara(e, k), stickers: undefined, sfx: undefined };
  }
  if (m && !PIEZAS_DINAMICAS.has(e.pieza)) {
    const corto = m.palabra.length <= 14 ? m.palabra.toUpperCase() : undefined;
    return { ...base, pieza: 'Objetos', props: { modo: 'centro', items: [{ icono: m.icono, ...(corto ? { texto: corto } : {}) }] }, sfx: [{ efecto: 'pop', palabra: m.palabra }] };
  }
  const props = { ...(e.props || {}) };
  if (e.pieza === 'Mundo3D') props.camara = CAMARAS_3D.find((c) => c !== props.camara && (c !== 'cara' || props.personajes?.length) && (c !== 'hombro' || props.personajes?.length)) || 'orbita';
  return { ...base, pieza: e.pieza, props, stickers: undefined, sfx: undefined };
};

export const dirigir = (guion, { palabrasPorToma } = {}) => {
  const salida = [];
  const notas = [];
  // Ritmo: el estilo puede pedir cortes más seguidos (ej. 7 palabras ≈ 2.5 s, como las caricaturas)
  let ritmo = palabrasPorToma;
  if (!ritmo && guion.estilo) { try { ritmo = cargarEstilo(guion.estilo).palabrasPorToma; } catch { /* estilo desconocido */ } }
  for (const [i, original] of (guion.escenas || []).entries()) {
    let cola = [{ ...original }];
    // "uno… y otro…": una toma para cada quien, en orden (error real: "y otro con calma" se quedaba en la cara del primero)
    const dos = original.pieza === 'EscenaPersonajes' && (original.props?.personajes || []).length >= 2 && String(original.narracion).match(/^(.*?)(\buno\b.*?)(,?\s*(?:y\s+)?(?:el\s+)?\botr[oa]\b.*)$/i);
    if (dos) {
      const [, antes, uno, otro] = dos;
      const { globo, ...sinGlobo } = original.props;
      sinGlobo.personajes = sinGlobo.personajes.map((p) => (p?.camina ? { ...p, camina: undefined, caminando: true, mirando: p.mirando ?? p.camina } : p));
      const cerca = (quien) => ({ ...original, props: sinGlobo, _toma: 'B', _fijo: true, stickers: undefined, sfx: undefined, encuadre: encuadreCara({ ...original, enfocar: quien }, 2) });
      const reparte = (lista = [], texto) => lista.filter((x) => (x.palabra ? palabras(texto).some((w) => w.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '') === String(x.palabra).toLowerCase().replace(/[^\p{L}\p{N}]/gu, '')) : false));
      cola = [
        ...(antes.trim() ? [{ ...original, narracion: antes.trim(), sfx: reparte(original.sfx, antes), stickers: reparte(original.stickers, antes) }] : []),
        { ...cerca(0), narracion: uno.trim(), sfx: reparte(original.sfx, uno), stickers: reparte(original.stickers, uno) },
        { ...cerca(1), narracion: otro.replace(/^,?\s*/, '').trim(), sfx: reparte(original.sfx, otro), stickers: reparte(original.stickers, otro) },
      ];
      notas.push(tx(`escena ${i + 1}: "uno… otro…" → un acercamiento a cada quien`, `scene ${i + 1}: "one… the other…" → a close-up on each`));
    }
    // Partir hasta que cada toma quepa (máx. 3 tomas por escena; 4 si el estilo pide ritmo rápido)
    for (let vuelta = 0; vuelta < (dos ? 0 : ritmo ? 3 : 2); vuelta++) {
      const nueva = [];
      for (const e of cola) {
        // el ritmo rápido solo corta escenas con caras o quietas; las que se animan solas (diagramas, 3D) no se interrumpen
        // hornear y acostado son una sola acción continua: no se parten (la toma B repetía la acción y no se veía)
        const continua = (e.props?.personajes || []).some((p) => p?.accion === 'hornear' || p?.acostado);
        const conRitmo = ritmo && !continua && e.pieza !== 'Cine3D' && (PIEZAS_CON_CARAS.has(e.pieza) || !PIEZAS_DINAMICAS.has(e.pieza));
        const max = conRitmo ? Math.max(5, ritmo) : PIEZAS_DINAMICAS.has(e.pieza) ? LIMITES.palabrasDinamica : LIMITES.palabrasEstatica;
        const n = palabras(e.narracion).length;
        // escena viva (tomas/apariciones en sus palabras): no se parte, ya cambia cada ~2 s (base 10)
        const partes = n > max && novedadesDe(e) < 3 ? partirNarracion(e.narracion, { soloNatural: conRitmo || vuelta > 0 || n <= max + 3 }) : null;
        if (!partes) { nueva.push(e); continue; }
        // los sonidos y etiquetas que van en una palabra se quedan en la toma que dice esa palabra
        const tiene = (texto, w) => palabras(texto).some((x) => x.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '') === String(w).toLowerCase().replace(/[^\p{L}\p{N}]/gu, ''));
        const reparte = (lista = [], parte) => lista.filter((x) => (x.palabra ? tiene(partes[parte], x.palabra) : parte === 0));
        const b = tomaB(e, partes[1], nueva.length);
        nueva.push({ ...e, narracion: partes[0], sfx: reparte(e.sfx, 0), stickers: reparte(e.stickers, 0) });
        const sfxB = reparte(e.sfx, 1);
        const stB = reparte(e.stickers, 1);
        nueva.push({ ...b, ...(sfxB.length ? { sfx: [...(b.sfx || []), ...sfxB] } : {}), ...(stB.length ? { stickers: stB } : {}) });
        notas.push(tx(`escena ${i + 1}: partida en tomas (${palabras(e.narracion).length} palabras)`, `scene ${i + 1}: split into shots (${palabras(e.narracion).length} words)`));
      }
      cola = nueva;
    }
    // la puerta que se cierra va AL FINAL: primero el plano medio caminando y luego la toma donde sale y se cierra
    // (error real: la B lo regresaba adentro con la puerta abierta, y la acción se "deshacía")
    if (original.props?.puerta?.cierra && cola.length >= 2 && cola[cola.length - 1]._toma === 'B') {
      const a = cola[0];
      const z = cola[cola.length - 1];
      for (const k of ['props', 'encuadre', 'camara', '_fijo']) { const tmp = a[k]; a[k] = z[k]; z[k] = tmp; }
    }
    // el globo sale en la toma B abierta (donde se dice el remate), no antes (error real: "¡Fuiste tú!" 2 s antes de "es culpa de la puerta")
    if (original.props?.globo && cola.some((t) => t._toma === 'B' && t._fijo && t.props?.globo)) {
      for (const t of cola) if (t._toma !== 'B' && t.props?.globo) { const { globo, ...resto } = t.props; t.props = resto; }
    }
    // los acercamientos se reparten en el orden en que se VEN (no en el que se partieron)
    let b = 0;
    // el encuadre que pidió el guion se queda en la primera toma; las demás cambian (si no, dos tomas seguidas se veían igual)
    let primera = true;
    for (const t of cola) {
      if (!t.encuadre || t._fijo || !PIEZAS_CON_CARAS.has(t.pieza)) continue;
      if (t.encuadre === original.encuadre && primera) { primera = false; continue; }
      t.encuadre = encuadreCara(original, ++b);
    }
    // si el guion pidió un encuadre sin decir dónde ("primerPlano"), se calcula sobre la cara de quien toca
    for (const t of cola) if (t.encuadre && t.encuadre.x === undefined && PIEZAS_CON_CARAS.has(t.pieza) && (t.props?.personajes || []).length && t.encuadre.tipo !== 'general') t.encuadre = encuadreCara({ ...t, enfocar: Array.isArray(t.enfocar) ? t.enfocar[0] : t.enfocar ?? 0 }, 1, t.encuadre.tipo);
    salida.push(...cola.map((t) => ({ ...t, narracion: marcarEnfasis(t.narracion) })));
  }

  // Íconos que no existen: probar con el texto del objeto; si tampoco, se quita el ícono (queda el texto)
  for (const e of salida) {
    for (const it of e.props?.items || []) {
      if (typeof it.icono === 'string' && !buscarIcono(it.icono)) {
        const alterno = it.texto && buscarIcono(String(it.texto).toLowerCase()) ? String(it.texto).toLowerCase() : null;
        notas.push(tx(`ícono "${it.icono}" no existe → ${alterno ? `"${alterno}"` : 'sin ícono'}`, `icon "${it.icono}" doesn't exist → ${alterno ? `"${alterno}"` : 'no icon'}`));
        if (alterno) it.icono = alterno; else delete it.icono;
      }
    }
  }

  // Cámara, texto repetido y sonido, toma por toma
  let camAnterior = null;
  let cam3dAnterior = null;
  salida.forEach((e, k) => {
    if (e.pieza === 'Mundo3D') {
      e.camara = 'fija'; // la cámara 3D ya se mueve
      const props = (e.props = { ...(e.props || {}) });
      if (!props.camara || props.camara === cam3dAnterior) props.camara = CAMARAS_3D.find((c) => c !== cam3dAnterior && (!['cara', 'hombro'].includes(c) || props.personajes?.length)) || 'orbita';
      cam3dAnterior = props.camara;
    } else if (!e.camara || e.camara === 'fija' || e.camara === camAnterior) {
      e.camara = CAMARAS_2D.filter((c) => c !== camAnterior)[k % (CAMARAS_2D.length - 1)];
    }
    camAnterior = e.camara;

    // Texto en pantalla que repite la voz → solo las palabras clave
    if (e.props && typeof e.props.frase === 'string' && palabras(e.props.frase).length > 5 && repeticion(e.props.frase, e.narracion) > 0.6) {
      const claves = [...String(e.narracion).matchAll(/\*([^*]+)\*/g)].map((m) => m[1]);
      const nueva = claves.length ? claves.join(' ') : palabras(e.props.frase).filter((w) => w.length > 4).slice(0, 3).join(' ');
      notas.push(tx(`toma ${k + 1}: texto en pantalla recortado ("${e.props.frase.slice(0, 30)}..." → "${nueva}")`, `shot ${k + 1}: on-screen text trimmed ("${e.props.frase.slice(0, 30)}..." → "${nueva}")`));
      e.props = { ...e.props, frase: nueva, claves: claves.length ? claves : e.props.claves };
    }

    // Rótulos y objetos aparecen CUANDO la voz dice su palabra (antes salían 1-2 s tarde)
    if (e.props?.rotulo?.texto) {
      const voz = String(e.narracion).replace(/\*/g, '').toLowerCase().split(/\s+/);
      const clave = String(e.props.rotulo.texto).toLowerCase().split(/\s+/)[0].replace(/[^\p{L}\p{N}]/gu, '');
      const k2 = voz.findIndex((w) => w.replace(/[^\p{L}\p{N}]/gu, '').startsWith(clave.slice(0, 5)));
      if (k2 >= 0) e.props = { ...e.props, rotulo: { ...e.props.rotulo, en: Math.max(0, Math.round((k2 / voz.length - 0.05) * 100) / 100) } };
    }
    // Efectos que no existen: cambiar por uno parecido o quitarlos
    const existentes = new Set(listaSfx());
    if (existentes.size && e.sfx?.length) {
      e.sfx = e.sfx.map((x) => (x?.efecto && !existentes.has(x.efecto) && SFX_PARECIDOS[x.efecto] && existentes.has(SFX_PARECIDOS[x.efecto]) ? { ...x, efecto: SFX_PARECIDOS[x.efecto] } : x))
        .filter((x) => !x?.efecto || existentes.has(x.efecto));
    }
    // Un efecto de sonido donde la narración lo pide
    if (!e.sfx?.length) {
      const texto = String(e.narracion).replace(/\*/g, '');
      const hit = SFX_POR_PALABRA.find(([re]) => re.test(texto));
      if (hit) {
        const palabra = texto.split(/\s+/).find((w) => hit[0].test(w));
        if (palabra) e.sfx = [{ efecto: hit[1], palabra: palabra.replace(/[^\p{L}\p{N}]/gu, '') }];
      }
    }
  });
  return { guion: { ...guion, escenas: salida }, notas };
};
