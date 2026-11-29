/**
 * Analiza un video de juego con ffmpeg y encuentra sus MOMENTOS FUERTES:
 *  - dónde sube el volumen de golpe (explosiones, choques, gritos, risas)
 *  - dónde cambia mucho la imagen (cortes, acción rápida)
 * Guarda el resultado junto al video (<video>.momentos.json) para no repetir el análisis.
 */
import fs from 'fs';
import { spawnSync } from 'child_process';

const FFMPEG = process.env.FFMPEG || 'ffmpeg';
const FFPROBE = process.env.FFPROBE || 'ffprobe';

export const infoVideo = (archivo) => {
  const r = spawnSync(FFPROBE, ['-v', 'error', '-show_entries', 'format=duration:stream=codec_type,width,height', '-of', 'json', archivo], { encoding: 'utf8' });
  const d = JSON.parse(r.stdout || '{}');
  const v = (d.streams || []).find((s) => s.codec_type === 'video') || {};
  return { duracion: Number(d.format?.duration || 0), ancho: v.width || 0, alto: v.height || 0, conAudio: (d.streams || []).some((s) => s.codec_type === 'audio') };
};

/** Volumen (dB) cada medio segundo. */
const volumenes = (archivo) => {
  const r = spawnSync(FFMPEG, ['-hide_banner', '-nostats', '-i', archivo, '-vn', '-af', 'aresample=16000,asetnsamples=n=8000,astats=metadata=1:reset=1,ametadata=print:key=lavfi.astats.Overall.RMS_level', '-f', 'null', '-'], { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
  const salida = r.stderr || '';
  const vals = [];
  let t = null;
  for (const linea of salida.split('\n')) {
    const mt = linea.match(/pts_time:([\d.]+)/);
    if (mt) t = Number(mt[1]);
    const mv = linea.match(/RMS_level=(-?[\d.inf]+)/);
    if (mv && t !== null) vals.push({ t, db: mv[1].includes('inf') ? -90 : Number(mv[1]) });
  }
  return vals;
};

/** Segundos donde la imagen cambia mucho. */
const cambios = (archivo) => {
  const r = spawnSync(FFMPEG, ['-hide_banner', '-nostats', '-i', archivo, '-an', '-vf', "scale=160:-2,select='gt(scene,0.3)',showinfo", '-f', 'null', '-'], { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
  return [...(r.stderr || '').matchAll(/pts_time:([\d.]+)/g)].map((m) => Number(m[1]));
};

/**
 * Dónde EXPLOTA el chat: mensajes por segundo contra lo normal de ese stream.
 * El chat reacciona tarde (~5-20 s después de lo que pasó), así que cada pico se "regresa" unos segundos.
 * Devuelve [{t: segundo del momento, fuerza: cuántas veces más rápido que lo normal, mensajes}]
 */
export const picosDeChat = (chat, { ventana = 10, atraso = 12 } = {}) => {
  if (!chat?.length) return [];
  const fin = Math.ceil(chat[chat.length - 1].t);
  const porSeg = new Array(fin + 1).fill(0);
  for (const m of chat) if (m.t >= 0) porSeg[Math.floor(m.t)] += 1;
  const tasa = porSeg.map((_, s) => { let n = 0; for (let k = s; k < s + ventana && k < porSeg.length; k++) n += porSeg[k]; return n / ventana; });
  const orden = [...tasa].filter((x) => x > 0).sort((a, b) => a - b);
  const normal = Math.max(0.2, orden[Math.floor(orden.length / 2)] || 0.2);
  const picos = [];
  for (let s = 1; s < tasa.length - 1; s++) {
    const f = tasa[s] / normal;
    if (f >= 2.5 && tasa[s] >= tasa[s - 1] && tasa[s] >= tasa[s + 1]) picos.push({ t: Math.max(0, s - atraso), fuerza: +f.toFixed(2), mensajes: Math.round(tasa[s] * ventana) });
  }
  // nos quedamos con el más fuerte de cada minuto
  const res = [];
  for (const p of picos.sort((a, b) => b.fuerza - a.fuerza)) if (!res.some((r) => Math.abs(r.t - p.t) < 60)) res.push(p);
  return res;
};

export const analizar = (archivo, { forzar = false } = {}) => {
  const cache = `${archivo}.momentos.json`;
  const chatArchivo = archivo.replace(/\.[^.]+$/, '.chat.json');
  const masNuevo = Math.max(fs.statSync(archivo).mtimeMs, fs.existsSync(chatArchivo) ? fs.statSync(chatArchivo).mtimeMs : 0);
  if (!forzar && fs.existsSync(cache) && fs.statSync(cache).mtimeMs > masNuevo) return JSON.parse(fs.readFileSync(cache, 'utf8'));
  const info = infoVideo(archivo);
  const vol = info.conAudio ? volumenes(archivo) : [];
  const cortes = cambios(archivo);
  // "fuerza" de cada medio segundo: qué tanto sube el volumen contra lo normal + si hay acción en la imagen
  const orden = [...vol].map((v) => v.db).filter((d) => d > -80).sort((a, b) => a - b);
  const mediana = orden.length ? orden[Math.floor(orden.length / 2)] : -30;
  const momentos = [];
  for (let s = 0; s < info.duracion; s += 0.5) {
    const v = vol.find((x) => Math.abs(x.t - s) < 0.26);
    const sube = v ? Math.max(0, v.db - mediana) : 0;
    const accion = cortes.filter((c) => Math.abs(c - s) < 1.5).length;
    momentos.push({ t: +s.toFixed(2), fuerza: +(sube + accion * 3).toFixed(2) });
  }
  // si hay chat (lo baja clips-bajar), sus picos pesan mucho: es la gente diciendo "¡esto estuvo bueno!"
  const archivoChat = archivo.replace(/\.[^.]+$/, '.chat.json');
  const chat = fs.existsSync(archivoChat) ? JSON.parse(fs.readFileSync(archivoChat, 'utf8')) : null;
  const picosChat = picosDeChat(chat);
  for (const p of picosChat) {
    for (const m of momentos) if (Math.abs(m.t - p.t) <= 4) m.fuerza = +(m.fuerza + p.fuerza * 6).toFixed(2);
  }
  const res = { archivo, ...info, mediana, cortes, momentos, picosChat };
  try { fs.writeFileSync(cache, JSON.stringify(res)); } catch { /* carpeta de solo lectura: no pasa nada */ }
  return res;
};

/**
 * Los N mejores pedazos de una lista de videos, sin encimarse.
 * Cada pedazo dura `largo` segundos y empieza un poco antes del momento fuerte (para que se entienda qué pasó).
 */
export const mejoresMomentos = (analisis, { cantidad = 6, largo = 7, antes = 3 } = {}) => {
  const candidatos = [];
  for (const a of analisis) {
    for (const m of a.momentos) {
      if (m.t < antes || m.t + (largo - antes) > a.duracion) continue;
      candidatos.push({ archivo: a.archivo, pico: m.t, fuerza: m.fuerza });
    }
  }
  candidatos.sort((x, y) => y.fuerza - x.fuerza);
  const elegidos = [];
  for (const c of candidatos) {
    if (elegidos.length >= cantidad) break;
    const desde = c.pico - antes;
    const choca = elegidos.some((e) => e.archivo === c.archivo && Math.abs(e.desde - desde) < largo + 1);
    if (choca) continue;
    elegidos.push({ archivo: c.archivo, desde: +desde.toFixed(2), hasta: +(desde + largo).toFixed(2), pico: +antes.toFixed(2), fuerza: c.fuerza });
  }
  return elegidos;
};
