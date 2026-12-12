// Estilos: cómo se ve y se oye un video (subtítulos, transiciones, cámara, efectos de sonido).
// Cada estilo vive en estilos/<id>/estilo.json + RECETA.md. Una cuenta elige su estilo en config/cuentas.json
// ("estilo": "basico") y un guion puede cambiarlo con "estilo".
import { idiomaDelGuion } from './idioma.js';
import fs from 'fs';
import path from 'path';
import { RUTAS } from './rutas.js';

const DIR_ESTILOS = path.join(RUTAS.raiz, 'estilos');
const DIR_SFX = path.join(RUTAS.public, 'sfx');
const EFECTOS_QUE_SACUDEN = new Set(['golpe', 'impacto', 'sello', 'explosion', 'trueno', 'braam', 'braam-corto', 'juego-impact', 'juego-boss']);
const GOLPES_GIRO = ['golpe', 'zap', 'whoosh-corto', 'juego-hit', 'ding'];

export const cargarEstilo = (id = 'basico') => {
  const archivo = path.join(DIR_ESTILOS, id, 'estilo.json');
  if (!fs.existsSync(archivo)) {
    const hay = fs.existsSync(DIR_ESTILOS) ? fs.readdirSync(DIR_ESTILOS).join(', ') : 'ninguno';
    throw new Error(`No existe el estilo "${id}". Estilos disponibles: ${hay}`);
  }
  return JSON.parse(fs.readFileSync(archivo, 'utf8'));
};

export const listarEstilos = () =>
  fs.existsSync(DIR_ESTILOS) ? fs.readdirSync(DIR_ESTILOS).filter((d) => fs.existsSync(path.join(DIR_ESTILOS, d, 'estilo.json'))) : [];

const normalizar = (s) =>
  String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9ñ]/g, '');
// la voz a veces junta un número con la palabra de al lado en un solo pedazo ("100 elefantes"): se busca también por partes
// (error real nubes v19: las apariciones en "100" y "elefantes" se perdían)
// índice aproximado de una palabra por su posición en la narración (para números que la voz dice con letras)
const porPosicion = (narracion, palabra, ws) => {
  const limpia = String(narracion || '').replace(/[*~]/g, '');
  const k = limpia.toLowerCase().indexOf(String(palabra ?? '').toLowerCase());
  if (k < 0 || !ws.length || !String(palabra ?? '').trim()) return -1;
  return Math.min(ws.length - 1, Math.floor((k / Math.max(1, limpia.length)) * ws.length));
};
const igual = (texto, palabra) => {
  const p = normalizar(palabra ?? '');
  if (!p) return false;
  return normalizar(texto) === p || String(texto).split(/[\s\u00a0]+/).some((t) => normalizar(t) === p);
};

/** "Pasa las *trescientas mil*." -> { limpia: "Pasa las trescientas mil.", enfasis: [["trescientas","mil"]] } (frases) */
// Sonidos de ambiente (suenan de fondo en cada escena): bajitos para que nunca tapen la voz (error real barco v13: las olas casi tapaban la voz)
const AMBIENTE = new Set(['olas', 'viento', 'lluvia', 'ambiente', 'mar', 'ciudad', 'bosque', 'fuego']);

export const prepararNarracion = (texto) => {
  const enfasis = [];
  const peligro = []; // ~palabra~ = peligro / giro (rojo en los subtítulos "bloque", base 10)
  for (const m of String(texto).matchAll(/\*([^*]+)\*/g)) {
    const frase = m[1].split(/\s+/).map(normalizar).filter(Boolean);
    if (frase.length) enfasis.push(frase);
  }
  for (const m of String(texto).matchAll(/~([^~]+)~/g)) {
    const frase = m[1].split(/\s+/).map(normalizar).filter(Boolean);
    if (frase.length) peligro.push(frase);
  }
  return { limpia: String(texto).replace(/[*~]/g, ''), enfasis, peligro };
};

/** Marca enfasis: true en las palabras de UNA escena donde aparece cada frase completa, en orden. */
export const marcarEnfasis = (palabras, frases, campo = 'enfasis') => {
  const out = palabras.map((p) => ({ ...p }));
  const norm = out.map((p) => normalizar(p.texto));
  let desde = 0;
  for (const frase of frases) {
    for (let i = desde; i + frase.length <= norm.length; i++) {
      if (frase.every((w, k) => norm[i + k] === w)) {
        for (let k = 0; k < frase.length; k++) out[i + k][campo] = true;
        desde = i + frase.length;
        break;
      }
    }
  }
  return out;
};

// Un efecto puede ser .wav (los nuestros) u .ogg (los de juego de Kenney, CC0)
const archivoSfx = (nombre) => ['wav', 'ogg', 'mp3'].map((x) => `${nombre}.${x}`).find((f) => fs.existsSync(path.join(DIR_SFX, f)));
const existeSfx = (nombre) => !!archivoSfx(nombre);
export const listaSfx = () => (fs.existsSync(DIR_SFX) ? [...new Set(fs.readdirSync(DIR_SFX).map((f) => f.replace(/\.(wav|ogg|mp3)$/, '')))].sort() : []);

/**
 * Decide transición, cámara, efectos y sacudidas de cada escena.
 * escenasT: escenas con tiempos (inicio/duracion en frames); palabrasPorEscena: tiempos relativos a cada escena (s).
 */
const ONOMATOPEYAS = { ding: '¡DING!', golpe: '¡PUM!', impacto: '¡PAF!', boing: '¡BOING!', explosion: '¡BUM!', pop: '¡POP!', zap: '¡ZAS!', caida: '¡CATAPLUM!', timbre: '¡RING!', platillo: '¡TSSS!', salto: '¡HOP!', trueno: '¡CRASH!' };
// en inglés sin ¡ y con las del cómic gringo (error real: "¡POP!" salía en un video en inglés y el OCR no vio el ¡)
const ONOMATOPEYAS_EN = { ding: 'DING!', golpe: 'BAM!', impacto: 'POW!', boing: 'BOING!', explosion: 'BOOM!', pop: 'POP!', zap: 'ZAP!', caida: 'CRASH!', timbre: 'RING!', platillo: 'TSSS!', salto: 'HOP!', trueno: 'CRASH!' };

export const planearEscenas = ({ guion, estilo, indice, escenasT, palabrasPorEscena, fps = 30 }) => {
  // giros del video: el grande (braam) es el primero que cae después del 40% del video; los demás, golpes chicos
  const giros = (guion.escenas || []).map((x, k) => (x.giro ? k : -1)).filter((k) => k >= 0);
  const giroGrande = giros.find((k) => k >= (guion.escenas.length - 1) * 0.4) ?? giros[giros.length - 1];
  const fichas = Object.fromEntries((indice?.piezas || []).map((p) => [p.id, p]));
  const efectos = [];
  const avisos = [];
  const sfxCfg = estilo.sfx || {};

  const escenas = escenasT.map((e, i) => {
    const g = guion.escenas[i];
    let transicion = g.transicion || estilo.transiciones?.[i % (estilo.transiciones.length || 1)] || 'corte';
    // Error real (5 dic 2026, nudos v2): "desenfoque" entra desde oscuro y entre dos escenas del mismo mundo parecía un
    // parpadeo; entre dos tomas iguales (misma pieza y mismo momento) se veía un corte sin razón.
    const previa = guion.escenas[i - 1];
    const mismaToma = previa && previa.pieza === g.pieza && (previa.props?.momento ?? null) === (g.props?.momento ?? null) && JSON.stringify(previa.encuadre ?? null) === JSON.stringify(g.encuadre ?? null);
    if (mismaToma) transicion = 'corte';
    // un solo mundo: corte seco (o destello claro). Iris, reloj, persiana, barrido y quemado dejan ver negro detrás (error real, noche 6 dic: pasos por oscuro en 4 de 5 videos)
    if (guion.lugar && !['corte', 'destello'].includes(transicion)) transicion = 'corte'; // el látigo también enseñaba 0.2 s de negro
    let camara = g.camara || estilo.camaras?.[i % (estilo.camaras.length || 1)] || 'empuje';
    // encuadre + empuje = doble zoom que saca placas y círculos del cuadro (error real, noche 6 dic): con encuadre la cámara solo se aleja un poco o queda fija
    if (g.encuadre && ['empuje', 'acercar'].includes(camara)) camara = 'fija';
    // el cierre nunca se queda quieto (error real, nudos v4: cola de 2 s sin movimiento)
    if (i === escenasT.length - 1 && camara === 'fija') camara = 'alejar';
    const sacudidas = [];

    const agregar = (efecto, frameRel, volumen) => {
      if (!existeSfx(efecto)) { avisos.push(`Escena ${i + 1}: no existe el efecto "${efecto}"`); return; }
      const f = Math.max(0, Math.min(e.duracion - 1, Math.round(frameRel)));
      efectos.push({ archivo: `sfx/${archivoSfx(efecto)}`, frame: e.inicio + f, volumen: volumen ?? sfxCfg.volumen ?? 0.45 });
      if (EFECTOS_QUE_SACUDEN.has(efecto) && !g.sinSacudida) sacudidas.push(f);
    };

    // Whoosh en cada cambio de escena (menos en cortes secos y en la primera)
    if (i > 0 && transicion !== 'corte' && sfxCfg.transicion) agregar(sfxCfg.transicion, 0, sfxCfg.volumenTransicion ?? 0.3);

    // Efectos que trae la pieza por defecto (ficha del catálogo)
    if (!g.sinSfxPieza) for (const s0 of fichas[e.pieza]?.sfx || []) { const s = typeof s0 === 'string' ? { efecto: s0 } : s0; agregar(s.efecto, s.desdeFinal != null ? e.duracion - s.desdeFinal * fps : (s.frame ?? 0), s.volumen ?? (AMBIENTE.has(s.efecto) ? 0.06 : undefined)); } // las fichas pueden traer solo el nombre (error real: salía "undefined" y no sonaba nada)

    // Efectos pedidos en el guion: en un segundo exacto o cuando la voz dice una palabra
    for (const s of g.sfx || []) {
      let seg = s.en ?? 0;
      if (s.palabra) {
        const objetivo = normalizar(s.palabra);
        const p = (palabrasPorEscena[i] || []).find((w) => normalizar(w.texto) === objetivo);
        if (p) seg = p.inicio;
        else avisos.push(`Escena ${i + 1}: la palabra "${s.palabra}" no está en la narración; el efecto va al inicio`);
      }
      // desdeFinal: segundos antes de que acabe la escena (la bomba de los retos corre al final, después de leer la pregunta)
      agregar(s.efecto, s.desdeFinal != null ? e.duracion - s.desdeFinal * fps : seg * fps, s.volumen);
    }

    // Giro (base 10: cada giro lleva a la vez golpe de sonido y cambio visual): "giro": true o "giro": "palabra"
    if (g.giro) {
      const ws = palabrasPorEscena[i] || [];
      const j = typeof g.giro === 'string' ? ws.findIndex((w) => igual(w.texto, g.giro)) : -1;
      const fg = j >= 0 ? Math.round(ws[j].inicio * fps) : 2;
      // Solo UN giro grande por video lleva el "braam" (corto y bajito); los demás, golpes chicos que van cambiando.
      // (error real, 7 dic: el braam de 2.4 s sonaba 10 dB arriba de la voz y salía 2-4 veces por video; se sentía forzado)
      const ordenGiro = giros.indexOf(i);
      const efectoGiro = i === giroGrande && existeSfx('braam-corto') ? 'braam-corto' : GOLPES_GIRO.filter(existeSfx)[Math.max(0, ordenGiro) % GOLPES_GIRO.filter(existeSfx).length] || 'impacto';
      agregar(efectoGiro, fg, efectoGiro === 'braam-corto' ? 0.35 : 0.3);
      if (!g.sinSacudida) sacudidas.push(fg);
    }

    // Stickers: en un segundo exacto o cuando la voz dice una palabra
    const stickers = (g.stickers || []).map((st) => {
      let seg = st.en ?? 0.4;
      if (st.palabra) {
        const p = (palabrasPorEscena[i] || []).find((w) => igual(w.texto, st.palabra));
        if (p) seg = p.inicio;
      }
      const { en, palabra, ...resto } = st;
      // en un acercamiento las cabezas llenan la pantalla: la etiqueta sube arriba de todo (antes tapaba la gorra)
      if (g.encuadre && g.encuadre.tipo !== 'general' && g.pieza === 'EscenaPersonajes') resto.y = Math.min(resto.y ?? 400, 190);
      return { ...resto, frame: Math.max(0, Math.min(e.duracion - 1, Math.round(seg * fps))) };
    });
    // Cada sticker suena como un sello si el estilo no dice otra cosa
    for (const st of stickers) if (sfxCfg.sticker !== null && st.variante !== 'onomatopeya') agregar(sfxCfg.sticker || 'sello', st.frame, 0.35);
    // Onomatopeyas de cómic: cuando suena un "ding", "golpe", "boing"... sale el letrero solo (si el estilo lo quiere)
    if (estilo.onomatopeyas) {
      for (const s of g.sfx || []) {
        const texto = (idiomaDelGuion(guion) === 'en' ? ONOMATOPEYAS_EN : ONOMATOPEYAS)[s.efecto];
        if (!texto || g.sinOnomatopeya) continue;
        let seg = s.en ?? 0;
        if (s.palabra) { const w = (palabrasPorEscena[i] || []).find((x) => normalizar(x.texto) === normalizar(s.palabra)); if (w) seg = w.inicio; }
        const k = stickers.length;
        // que quepa completa a lo ancho (error real: "¡BOING" sin el signo final)
        const ancho = String(texto).length * 85 + 60;
        const versus = g.pieza === 'Objetos' && g.props?.modo === 'versus';
        const xo = Math.max(ancho / 2 + 30, Math.min(1050 - ancho / 2, g.pieza === 'Microbios' || versus ? 300 : k % 2 ? 300 : 760));
        stickers.push({ texto, variante: 'onomatopeya', color: k % 2 ? 'amarillo' : 'ambar', x: xo, y: g.pieza === 'Microbios' ? 1250 : versus ? 780 : g.pieza !== 'EscenaPersonajes' ? 240 : g.encuadre && g.encuadre.tipo !== 'general' ? 1230 : g.props?.globo ? (g.props?.titulo ? 640 : 165) : 270 + (k % 3) * 50, // lejos de las cabezas // con globo va arriba de él (antes se encimaban)
           rotacion: k % 2 ? -10 : 8, tamano: 72,
          frame: Math.max(0, Math.min(e.duracion - 1, Math.round(seg * fps))) });
      }
    }

    // Color de los subtítulos según el tono de la escena (si el estilo lo define)
    const colorSubtitulos = estilo.colorSubtitulosPorTono?.[g.props?.tono] ?? (estilo.colorSubtitulosPorTono && g.props?.numero < 0 ? estilo.colorSubtitulosPorTono.rojo : undefined);

    // Props que el estilo pone a todas las escenas (ej. look: 'bauhaus'); las del guion mandan.
    // Elenco fijo (base 10: el protagonista sale casi siempre y SIEMPRE igual): guion.elenco = { lalo: { cabello, ropa, gorra… } }
    // y en cualquier prop un objeto con "elenco": "lalo" hereda ese diseño (lo que traiga la escena —pose, expresión— manda).
    const conElenco = (v) => {
      if (Array.isArray(v)) return v.map(conElenco);
      if (!v || typeof v !== 'object') return v;
      const base = typeof v.elenco === 'string' && guion.elenco?.[v.elenco] ? guion.elenco[v.elenco] : null;
      const out = Object.fromEntries(Object.entries(v).map(([k, x]) => [k, conElenco(x)]));
      return base ? { ...base, ...out } : out;
    };
    const props = { ...(estilo.propsPorDefecto || {}), ...conElenco(e.props || {}) };

    // Efectos visuales: los del guion reemplazan a los del estilo; "efectosExtra" se suman.
    const efectosVisuales = [...(g.efectos ?? estilo.efectos ?? []), ...(g.efectosExtra ?? [])];

    // Objetos (y cualquier lista "items"): cada uno puede aparecer cuando la voz dice su `palabra`
    if (Array.isArray(props?.items))
      props.items = props.items.map((it) => {
        if (!it?.palabra) return it;
        const p = (palabrasPorEscena[i] || []).find((w) => igual(w.texto, it.palabra));
        return p ? { ...it, aparece: p.inicio } : it;
      });
    // Conteos que van con la voz: "contarEn": ["uno", "dos", …] → frames en que se oye cada número (error real: nudos v3,
    // el "1" salía 1 s antes de oírse "uno"). La pieza hace que el objeto toque la mano justo en ese frame (+2).
    if (Array.isArray(g.contarEn)) {
      const ws = palabrasPorEscena[i] || [];
      let desde = 0;
      const frames = [];
      for (const palabra of g.contarEn) {
        const j = ws.findIndex((w, idx) => idx >= desde && igual(w.texto, palabra));
        if (j < 0) { avisos.push(`Escena ${i + 1}: "${palabra}" (contarEn) no está en la voz; el conteo va parejo`); frames.length = 0; break; }
        frames.push(Math.round(ws[j].inicio * fps) + 2);
        desde = j + 1;
      }
      if (frames.length === g.contarEn.length) props.cuentaFrames = frames;
    }
    // Tomas: cortes dentro de la escena en una palabra (referencias del 6 dic: una toma cada 2-2.5 s).
    // g.tomas = [{ en: 'palabra', encuadre: {tipo, x, y} | null }]  → corte seco a ese encuadre al decir la palabra.
    let tomas;
    if (Array.isArray(g.tomas) && g.tomas.length) {
      const ws = palabrasPorEscena[i] || [];
      let desde = 0;
      tomas = [];
      for (const t of g.tomas) {
        let j = ws.findIndex((w, idx) => idx >= desde && igual(w.texto, t.en ?? ''));
        if (j < 0) j = porPosicion(e.narracion, t.en, ws);
        if (j < 0) { avisos.push(`Escena ${i + 1}: la toma en "${t.en}" no está en la voz; se omite`); continue; }
        tomas.push({ frame: Math.round(ws[j].inicio * fps), encuadre: t.encuadre ?? null, ...(t.viaje ? { viaje: true } : {}) });
        if (!t.viaje && sfxCfg.corte !== null) agregar(sfxCfg.corte || 'deslizar', Math.round(ws[j].inicio * fps), 0.22); // whoosh en el corte
        desde = j + 1;
      }
      if (tomas.length && ['empuje', 'acercar'].includes(camara)) camara = 'fija'; // con cortes, nada de doble zoom
    }
    // Apariciones: cosas que entran al mundo cuando la voz dice una palabra (base 10: algo nuevo cada ~1 s).
    // g.apariciones = [{ en: 'palabra', icono, texto, cifra, x, y, tamano, entra, hasta: 'palabra', sfx }]
    let apariciones;
    if (Array.isArray(g.apariciones) && g.apariciones.length) {
      const ws = palabrasPorEscena[i] || [];
      const buscar = (palabra, desde = 0) => ws.findIndex((w, idx) => idx >= desde && igual(w.texto, palabra ?? ''));
      apariciones = [];
      for (const a of g.apariciones) {
        const { en, hasta, sfx: sfxA, ...resto } = a;
        let f = 0;
        if (typeof en === 'number') f = Math.round(en * fps);
        else if (en) {
          let j = buscar(en);
          // la voz dijo el número con letras ("100" → "cien"): se ubica por su lugar en la frase en vez de perder la aparición
          if (j < 0) j = porPosicion(e.narracion, en, ws);
          if (j < 0) { avisos.push(`Escena ${i + 1}: la aparición en "${en}" no está en la voz; se omite`); continue; }
          f = Math.round(ws[j].inicio * fps);
        }
        let fh;
        if (hasta) { const j = typeof hasta === 'number' ? -1 : buscar(hasta); fh = typeof hasta === 'number' ? Math.round(hasta * fps) : j >= 0 ? Math.round(ws[j].inicio * fps) : undefined; }
        // Que nunca tape el subtítulo (franja de ±80 px alrededor de su altura): se corre arriba o abajo, y la etiqueta se voltea
        const subY = e.subtitulosY ?? 1430;
        const tam = resto.tamano ?? 220;
        if (resto.iconoSvg !== undefined || resto.icono) {
          const y0 = resto.y ?? 900;
          if (Math.abs(y0 - subY) < tam / 2 + 80) resto.y = y0 < subY ? subY - tam / 2 - 85 : subY + tam / 2 + 85;
        } else if (Math.abs((resto.y ?? 900) - subY) < 90) resto.y = (resto.y ?? 900) < subY ? subY - 95 : subY + 95;
        // Zona segura de TikTok: abajo de y≈1640 lo tapan la descripción y los botones; a los lados, que no se salga del cuadro
        const BAJO = 1640;
        if ((resto.y ?? 900) + (resto.icono ? tam / 2 : 40) > BAJO) resto.y = BAJO - (resto.icono ? tam / 2 : 40);
        if (resto.icono) resto.x = Math.max(tam / 2 + 20, Math.min(1080 - tam / 2 - 20, resto.x ?? 540));
        else if (resto.texto || resto.cifra) { // píldora sola: que no se corte en la orilla (error real v13: "¡FLOTA!", "MAR: agua salada")
          const largo = String(resto.texto ?? '').length + (resto.cifra ? String(resto.cifra.a ?? '').length + String(resto.cifra.unidad ?? '').length + 3 : 0);
          const medio = (largo * 0.62 * 54 + 76) / 2;
          resto.x = Math.max(medio + 16, Math.min(1080 - medio - 16, resto.x ?? 540));
        }
        let yEt = (resto.y ?? 900) + (resto.etiqueta?.dy ?? (resto.icono ? tam * 0.62 + 40 : 0));
        if ((resto.texto || resto.cifra) && resto.icono && yEt + 40 > BAJO) { resto.etiqueta = { ...(resto.etiqueta || {}), dy: -((resto.etiqueta?.dy ?? tam * 0.62 + 40)) }; yEt = (resto.y ?? 900) + resto.etiqueta.dy; }
        if ((resto.texto || resto.cifra) && resto.icono && Math.abs(yEt - subY) < 90) resto.etiqueta = { ...(resto.etiqueta || {}), dy: -((resto.etiqueta?.dy ?? tam * 0.62 + 40)) };
        apariciones.push({ ...resto, frame: Math.max(0, Math.min(e.duracion - 1, f)), ...(fh != null ? { hasta: fh } : {}) });
        // cada aparición suena (base 10: un efecto cada 1.4-2 s, pegado a lo que aparece)
        if (sfxA !== null && sfxCfg.aparicion !== null) agregar(sfxA || (a.entra === 'cae' ? 'golpe' : a.cifra ? 'tic' : sfxCfg.aparicion || 'pop'), f, a.cifra ? 0.25 : 0.3);
      }
    }
    return { ...e, props, transicion, camara, sacudidas, stickers, colorSubtitulos, efectos: efectosVisuales, filtro: g.filtro ?? estilo.filtro, encuadre: g.encuadre, ...(tomas?.length ? { tomas } : {}), ...(apariciones?.length ? { apariciones } : {}) };
  });

  // Marcador del video (base 10): guion.marcador = { titulo, unidad, prefijo, valores: [{ escena: n, en: 'palabra', valor }] }
  // → puntos con frame global. Cada cambio suena (tic al subir, golpe al caer fuerte).
  let marcador;
  if (guion.marcador?.valores?.length) {
    const puntos = [];
    for (const v of guion.marcador.valores) {
      const i = Math.max(0, Math.min(escenas.length - 1, (v.escena ?? 1) - 1));
      const ws = palabrasPorEscena[i] || [];
      const j = v.en ? ws.findIndex((w) => igual(w.texto, String(v.en))) : -1;
      if (v.en && j < 0) avisos.push(`Marcador: la palabra "${v.en}" no está en la escena ${i + 1}; va al inicio de la escena`);
      const frame = escenas[i].inicio + (j >= 0 ? Math.round(ws[j].inicio * fps) : 0);
      const previo = puntos.length ? puntos[puntos.length - 1].valor : null;
      puntos.push({ frame, valor: Number(v.valor) });
      const efecto = previo == null ? 'pop' : v.valor < previo && previo - v.valor >= 20 ? 'impacto' : 'tic';
      if (existeSfx(efecto)) efectos.push({ archivo: `sfx/${archivoSfx(efecto)}`, frame, volumen: efecto === 'impacto' ? 0.6 : 0.3 });
    }
    puntos.sort((a, b) => a.frame - b.frame);
    const { valores, hastaEscena, ...resto } = guion.marcador;
    // hastaEscena: n → el marcador se va cuando empieza esa escena (cuando la historia ya habla de otra cosa)
    const hasta = hastaEscena && escenas[hastaEscena - 1] ? escenas[hastaEscena - 1].inicio : undefined;
    marcador = { ...resto, puntos, ...(hasta != null ? { hasta } : {}) };
  }

  return { escenas, efectos, avisos, ...(marcador ? { marcador } : {}) };
};
