// EL MEDIDOR: revisa un video con código (gratis, sin IA). Es el juez "local" base.
// Mide: duración de tomas, momentos quietos, mitades vacías, oscuridad y huecos de audio.
// Uso: node fabrica/calidad/medidor.js video.mp4 [--recorte arriba,abajo] [--json]
//   --recorte 0.07,0.10  quita bandas de arriba/abajo (para grabaciones de pantalla de TikTok).
import { execFileSync, spawnSync } from 'child_process';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const FPS = 6; // cuadros por segundo que se analizan
const ANCHO = 90;
const UMBRAL_QUIETO = Number(process.env.UMBRAL_QUIETO ?? 6); // cambio máximo en 2 s para llamarlo "quieto" // ancho de los cuadros chiquitos en gris

const ff = (args, opts = {}) => execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', ...args], { maxBuffer: 1 << 28, ...opts });

const duracionDe = (video) =>
  Number(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', video]).toString().trim());

const tamanoDe = (video) => {
  const [w, h] = execFileSync('ffprobe', ['-v', 'error', '-select_streams', 'v', '-show_entries', 'stream=width,height', '-of', 'csv=p=0', video])
    .toString().trim().split(',').map(Number);
  return { w, h };
};

/** Cuadros chiquitos en gris (Uint8Array por cuadro). */
const cuadros = (video, recorte) => {
  const { w, h } = tamanoDe(video);
  const [arr, ab] = recorte;
  const hc = Math.round(h * (1 - arr - ab) / 2) * 2;
  const y0 = Math.round(h * arr);
  const alto = Math.round((ANCHO * hc) / w / 2) * 2;
  const buf = ff(['-i', video, '-vf', `crop=${w}:${hc}:0:${y0},fps=${FPS},scale=${ANCHO}:${alto},format=gray`, '-f', 'rawvideo', '-']);
  const n = Math.floor(buf.length / (ANCHO * alto));
  return { lista: Array.from({ length: n }, (_, i) => buf.subarray(i * ANCHO * alto, (i + 1) * ANCHO * alto)), alto };
};

/** Texto que ffmpeg escribe en stderr (ahí salen los cortes y los silencios). */
const stderrDe = (args) => String(spawnSync('ffmpeg', ['-hide_banner', ...args, '-f', 'null', '-'], { encoding: 'utf8', maxBuffer: 1 << 27 }).stderr ?? '');

/** Cortes según ffmpeg (cambio de escena fuerte). */
const cortesDeSeguro = (video) =>
  [...stderrDe(['-i', video, '-vf', "select='gt(scene,0.25)',showinfo"]).matchAll(/pts_time:([\d.]+)/g)].map((m) => Number(m[1]));

/** Huecos de silencio en el audio. */
const silenciosDe = (video) => {
  const txt = stderrDe(['-i', video, '-af', 'silencedetect=noise=-38dB:d=0.5']);
  const ini = [...txt.matchAll(/silence_start: ([\d.]+)/g)].map((m) => Number(m[1]));
  const fin = [...txt.matchAll(/silence_end: ([\d.]+) \| silence_duration: ([\d.]+)/g)].map((m) => Number(m[2]));
  return { sinAudio: !/Audio:/.test(txt), huecos: ini.map((s, i) => ({ desde: s, dura: fin[i] ?? null })) };
};

/** Volumen integrado (LUFS). Base 10: -20 a -11. */
const volumenDe = (video) => {
  const m = stderrDe(['-i', video, '-af', 'ebur128', '-vn']).match(/I:\s+(-?[\d.]+) LUFS/g);
  return m ? Number(m[m.length - 1].match(/-?[\d.]+/)[0]) : null;
};

const media = (a) => a.reduce((s, v) => s + v, 0) / Math.max(1, a.length);

/** Detalle de una franja (cuánta "textura" hay): promedio de diferencias entre pixeles vecinos. */
const detalle = (px, alto, y0, y1) => {
  let s = 0, n = 0;
  for (let y = Math.max(1, Math.floor(y0 * alto)); y < Math.min(alto, Math.floor(y1 * alto)); y++)
    for (let x = 1; x < ANCHO; x++) {
      const i = y * ANCHO + x;
      s += Math.abs(px[i] - px[i - 1]) + Math.abs(px[i] - px[i - ANCHO]);
      n++;
    }
  return n ? s / n : 0;
};
const brillo = (px) => media(px);
const diferencia = (a, b, alto, saltar = null) => {
  let s = 0, n = 0;
  for (let y = 0; y < alto; y++) {
    if (saltar && y >= saltar[0] * alto && y < saltar[1] * alto) continue;
    for (let x = 0; x < ANCHO; x++) { const i = y * ANCHO + x; s += Math.abs(a[i] - b[i]); n++; }
  }
  return s / n;
};

/** Mide un video. opciones.franjaSubs: [desde, hasta] en fracción de alto, se ignora para "quieto" y "vacío". */
export const medir = (video, { recorte = [0, 0], franjaSubs = [0.62, 0.82], cola = 0 } = {}) => {
  const dur = duracionDe(video);
  const { lista, alto } = cuadros(video, recorte);
  // Cortes: los fuertes de ffmpeg + los "suaves" (cambio de encuadre dentro del mismo mundo):
  // un salto entre dos cuadros seguidos mucho mayor que el movimiento normal de alrededor.
  const dif = lista.slice(1).map((px, i) => diferencia(lista[i], px, alto, franjaSubs));
  const suaves = [];
  dif.forEach((d, i) => {
    const vecinos = dif.slice(Math.max(0, i - 3), i + 4).filter((_, k, arr) => arr[k] !== d).sort((a, b) => a - b);
    const med = vecinos[Math.floor(vecinos.length / 2)] ?? 0;
    if (d > 9 && d > 3 * med + 2) suaves.push((i + 1) / FPS);
  });
  const cortes = [...cortesDeSeguro(video), ...suaves].sort((a, b) => a - b)
    .filter((t, i, arr) => i === 0 || t - arr[i - 1] > 0.4);

  // Tomas (entre cortes)
  const limites = [0, ...cortes, dur];
  const tomas = limites.slice(1).map((t, i) => +(t - limites[i]).toFixed(2)).filter((d) => d > 0.15);

  // Momentos quietos: ventanas de 2 s donde casi nada cambia (sin contar la franja de subtítulos)
  const v = 2 * FPS;
  const quietos = [];
  const maxVentana = [];
  for (let i = 0; i + v < lista.length; i += FPS / 2) {
    let max = 0;
    for (let j = i + 1; j <= i + v; j++) max = Math.max(max, diferencia(lista[i], lista[j], alto, franjaSubs));
    maxVentana.push(max);
    if (max < UMBRAL_QUIETO) quietos.push(+(i / FPS).toFixed(1));
  }
  const fracQ = (u) => +(maxVentana.filter((m) => m < u).length / Math.max(1, maxVentana.length)).toFixed(2);
  // Cámara muerta: racha más larga de cuadros seguidos donde casi nada se mueve (sin contar subtítulos)
  let racha = 0, rachaMax = 0;
  for (let i = 1; i < lista.length; i++) {
    if (diferencia(lista[i - 1], lista[i], alto, franjaSubs) < 0.6) { racha++; rachaMax = Math.max(rachaMax, racha); } else racha = 0;
  }
  // Cambio por segundo (qué tan seguido pasa algo nuevo)
  const cambioSeg = [];
  for (let s = 0; s + 1 < lista.length / FPS; s++) cambioSeg.push(diferencia(lista[s * FPS], lista[Math.min(lista.length - 1, (s + 1) * FPS)], alto, franjaSubs));

  // Vacío por mitades (sin la franja de subtítulos) y oscuridad
  const arriba = lista.map((px) => detalle(px, alto, 0.06, 0.45));
  const abajo = lista.map((px) => detalle(px, alto, 0.5, franjaSubs[0]).valueOf() * 0.5 + detalle(px, alto, franjaSubs[1], 0.97) * 0.5);
  const brillos = lista.map(brillo);
  const VACIO = 2.0; // por debajo de esto la franja es casi lisa
  const fracVacioAbajo = media(abajo.map((d) => (d < VACIO ? 1 : 0)));
  const fracVacioArriba = media(arriba.map((d) => (d < VACIO ? 1 : 0)));
  const fracOscuro = media(brillos.map((b) => (b < 38 ? 1 : 0)));

  const audio = silenciosDe(video);
  const huecos = audio.huecos.filter((h) => h.desde > 0.3 && h.desde < dur - cola - 0.6 && (h.dura ?? 0) > 1.0); // base 10: silencios ≤ 0.9 s están bien

  const medidas = {
    duracion: +dur.toFixed(1),
    cortes: cortes.length,
    segPorToma: +media(tomas).toFixed(2),
    tomaMax: +Math.max(0, ...tomas).toFixed(1),
    tomasLargas: tomas.filter((t) => t > 3).length,
    fracTomasLargas: +(tomas.filter((t) => t > 3).reduce((s, t) => s + t, 0) / dur).toFixed(2),
    quietos: quietos.length,
    fracQuieto: fracQ(UMBRAL_QUIETO),
    cambioMedio: +media(cambioSeg).toFixed(2),
    fracVacioAbajo: +fracVacioAbajo.toFixed(2),
    fracVacioArriba: +fracVacioArriba.toFixed(2),
    detalleArriba: +media(arriba).toFixed(2),
    detalleAbajo: +media(abajo).toFixed(2),
    brilloMedio: +media(brillos).toFixed(1),
    fracOscuro: +fracOscuro.toFixed(2),
    rachaQuieta: +(rachaMax / FPS).toFixed(1),
    lufs: volumenDe(video),
    huecosAudio: huecos.length,
    sinAudio: audio.sinAudio,
  };

  // Respuestas a las preguntas medibles (mismas ids que preguntas.js)
  const respuestas = {
    nada_nuevo_2s: medidas.fracQuieto > 0.05, // base 10: 0.01-0.04
    camara_muerta: medidas.rachaQuieta > 1.0,
    mitad_vacia: medidas.detalleAbajo < 10, // base 10: ≥ 10.5
    oscuro: medidas.fracOscuro > 0.2,
    audio_hueco: medidas.huecosAudio > 0,
  };
  const problemas = [
    ...quietos.slice(0, 5).map((s) => ({ segundo: s, que: 'nada cambia en 2 s' })),
    ...huecos.slice(0, 3).map((h) => ({ segundo: +h.desde.toFixed(1), que: `silencio de ${h.dura?.toFixed(1)} s` })),
  ];
  return { medidas, respuestas, problemas, calificacion: calificacionLocal(medidas) };
};

// Lo que el calificador local usa para predecir la calificación (se aprende de Claude/Gemini).
export const RASGOS = ['fracQuieto', 'rachaQuieta', 'cambioMedio', 'detalleAbajo', 'detalleArriba', 'fracOscuro', 'huecosAudio'];
const MODELO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../contenido/calidad/modelo-local.json');

/** Calificación local: modelo aprendido (jueces.js entrenar) o, si no hay, una fórmula a mano. */
export const calificacionLocal = (m) => {
  if (fs.existsSync(MODELO)) {
    const { pesos, base, media: mu, escala } = JSON.parse(fs.readFileSync(MODELO, 'utf8'));
    const c = base + RASGOS.reduce((s, r, i) => s + pesos[i] * ((Number(m[r]) || 0) - mu[i]) / escala[i], 0);
    return +Math.min(10, Math.max(1, c)).toFixed(1);
  }
  let c = 10;
  c -= Math.min(3, Math.max(0, 20 - m.cambioMedio) * 0.3);
  c -= Math.min(1.5, Math.max(0, m.rachaQuieta - 1) * 0.8);
  c -= Math.min(2.5, Math.max(0, 14 - (m.detalleArriba + m.detalleAbajo) / 2) * 0.3);
  c -= Math.min(1.5, m.fracQuieto * 6);
  c -= Math.min(1.5, m.fracOscuro * 4);
  c -= Math.min(1, m.huecosAudio * 0.5);
  return +Math.max(1, c).toFixed(1);
};

// Uso desde la terminal
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  const i = args.indexOf('--recorte');
  const recorte = i >= 0 ? args[i + 1].split(',').map(Number) : [0, 0];
  const ic = args.indexOf('--cola'); // segundos finales que no son del video (tarjeta de TikTok)
  const cola = ic >= 0 ? Number(args[ic + 1]) : 0;
  const videos = args.filter((a, k) => a.endsWith('.mp4') && (i < 0 || k !== i + 1));
  for (const v of videos) {
    const r = medir(v, { recorte, cola });
    if (args.includes('--json')) console.log(JSON.stringify({ video: path.basename(v), juez: 'local', ...r }));
    else console.log(`${path.basename(v)}  local=${r.calificacion}  ${JSON.stringify(r.medidas)}`);
  }
}
