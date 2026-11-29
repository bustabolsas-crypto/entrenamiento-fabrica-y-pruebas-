// NOTICIAS EN LA COLA DE GUIONES: Claude escribe los guiones de noticias, con las mismas reglas que la agencia.
//
//  1. Alguien consigue las noticias del día con sus fuentes y las sube a la rama `guiones` (noticias/<fecha>.json):
//     - una compu con internet:  npm run noticias -- --subir-cola
//     - o Claude, buscándolas en la web y armando el JSON:  npm run noticias -- --subir-cola --desde mis-noticias.json
//  2. El encargo (npm run cola-guiones -- encargo --cuenta noticias_del_dia) trae esas noticias con sus fuentes.
//  3. Claude escribe un guion por noticia con "noticia": "<id>" y "fuente": N en cada escena con un dato.
//  4. `cola-guiones subir` lo revisa con verificar.js (cifras con fuente, nada sin fuente, sin personas), le pone la escena
//     de fuentes con los links reales y la descripción con fuentes. Si no pasa, no se sube.
//  5. Las compus no toman noticias viejas de la cola (más de 36 horas).
import fs from 'fs';
import path from 'path';
import { RUTAS } from '../lib/rutas.js';
import { subirArchivos, leerRama } from '../lib/rama-git.js';
import { problemasNoticia, ponerFuentes, descripcionConFuentes } from './verificar.js';

const RAMA = () => process.env.COLA_RAMA || 'guiones';
export const HORAS_VIGENCIA = 36;
const MAX_TEXTO = 3000;

/** Revisa que un archivo de noticias tenga lo mínimo. Regresa la lista de problemas. */
export const validarArchivoNoticias = (r) => {
  const p = [];
  if (!Array.isArray(r?.noticias) || !r.noticias.length) p.push('no trae "noticias"');
  for (const [i, n] of (r?.noticias || []).entries()) {
    const donde = `noticia ${i + 1}`;
    if (!n.id) p.push(`${donde}: falta "id"`);
    if (!n.titular) p.push(`${donde}: falta "titular"`);
    if (!n.fecha || Number.isNaN(Date.parse(n.fecha))) p.push(`${donde}: falta "fecha" (ISO, ej. 2026-11-28T10:00:00Z)`);
    if (!Array.isArray(n.fuentes) || !n.fuentes.length) p.push(`${donde}: sin "fuentes"`);
    for (const [j, f] of (n.fuentes || []).entries()) {
      if (!f.medio || !/^https?:\/\//.test(f.link || '') || !f.fecha) p.push(`${donde}, fuente ${j + 1}: necesita "medio", "link" (http...) y "fecha"`);
      if (!f.texto && !f.resumen) p.push(`${donde}, fuente ${j + 1}: sin "texto" ni "resumen" (sin eso no se pueden revisar las cifras)`);
    }
  }
  return p;
};

// Cada idioma tiene su carpeta en la rama: noticias/ (español) y noticias-en/ (inglés). Nunca se mezclan.
const carpetaDe = (idioma) => (idioma === 'en' ? 'noticias-en' : 'noticias');

/** Sube la lista del día a la rama `guiones` (noticias/<fecha>.json o noticias-en/<fecha>.json). */
export const subirNoticias = (r, idioma = r.idioma || 'es') => {
  const dia = String(r.buscado || new Date().toISOString()).slice(0, 10);
  const carpeta = carpetaDe(idioma);
  const limpio = {
    ...r,
    noticias: r.noticias.map((n) => ({ ...n, medios: n.medios ?? n.fuentes.length, fuentes: n.fuentes.map((f) => ({ ...f, texto: f.texto ? String(f.texto).slice(0, MAX_TEXTO) : undefined })) })),
  };
  const estado = subirArchivos(RAMA(), { [`${carpeta}/${dia}.json`]: JSON.stringify(limpio, null, 1) + '\n' }, `${carpeta} del ${dia} (${r.noticias.length})`);
  return { dia, estado, ruta: `${carpeta}/${dia}.json` };
};

const vigente = (fecha, ahora = Date.now()) => ahora - Date.parse(fecha) <= HORAS_VIGENCIA * 3600e3;

/** Las noticias vigentes: de la rama (o de output/noticias/ de esta compu si no hay internet). Las más recientes primero. */
export const noticiasVigentes = ({ ahora = Date.now(), idioma = 'es' } = {}) => {
  let archivos = [];
  try { archivos = leerRama(RAMA(), `${carpetaDe(idioma)}/`).filter(({ ruta }) => ruta.endsWith('.json')); } catch { /* sin internet */ }
  const locales = path.join(RUTAS.raiz, 'output', 'noticias');
  const patron = idioma === 'en' ? /^\d{4}-\d\d-\d\d-en\.json$/ : /^\d{4}-\d\d-\d\d\.json$/;
  if (!archivos.length && fs.existsSync(locales)) {
    archivos = fs.readdirSync(locales).filter((f) => patron.test(f)).map((f) => ({ ruta: f, contenido: fs.readFileSync(path.join(locales, f), 'utf8') }));
  }
  const todas = new Map();
  for (const { contenido } of archivos.sort((a, b) => b.ruta.localeCompare(a.ruta))) {
    try { for (const n of JSON.parse(contenido).noticias || []) if (!todas.has(n.id) && vigente(n.fecha, ahora)) todas.set(n.id, n); } catch { /* archivo roto */ }
  }
  return [...todas.values()].sort((a, b) => (b.medios || 0) - (a.medios || 0) || b.fecha.localeCompare(a.fecha));
};

/**
 * Revisa y completa un guion de noticias escrito por Claude. Regresa { ok, problemas, guion }.
 * El guion trae "noticia": "<id>" y, en cada escena con un dato, "fuente": N (número de la fuente en esa noticia).
 */
export const prepararGuionNoticia = (g, noticias, idioma = 'es') => {
  noticias ??= noticiasVigentes({ idioma });
  // ya revisado antes (viene de "espera"): solo que siga vigente
  if (g._noticia?.datos) return guionVigente(g) ? { ok: true, problemas: [], guion: g } : { ok: false, problemas: ['la noticia ya es vieja'] };
  const id = g.noticia || g._noticia?.id;
  if (!id) return { ok: false, problemas: ['falta "noticia": "<id>" (el id de la noticia del encargo)'] };
  const noticia = noticias.find((n) => n.id === id);
  if (!noticia) return { ok: false, problemas: [`la noticia "${id}" no está entre las vigentes (máximo ${HORAS_VIGENCIA} h): ya es vieja o no se subió`] };
  const sinFuentes = g.escenas.filter((e) => e.pieza !== 'FuenteNoticia');
  const frases = sinFuentes.map((e) => ({ narracion: e.narracion, fuente: Number(e.fuente) || 0 }));
  const fueraDeRango = frases.filter((f) => f.fuente > noticia.fuentes.length).map((f) => `"${f.narracion}" dice fuente ${f.fuente}, pero la noticia solo tiene ${noticia.fuentes.length}`);
  const problemas = [...fueraDeRango, ...problemasNoticia({ ...g, escenas: sinFuentes }, noticia, frases, idioma)];
  if (problemas.length) return { ok: false, problemas };
  // con fuentes reales: escena de fuentes, link por escena, descripción con fuentes y los datos para la torre
  let guion = ponerFuentes({ ...g, escenas: sinFuentes }, noticia, idioma);
  const datos = [];
  guion.escenas = guion.escenas.map((e) => {
    const n = Number(e.fuente);
    if (!(n > 0) || !noticia.fuentes[n - 1]) return e;
    const f = noticia.fuentes[n - 1];
    datos.push({ narracion: e.narracion, medio: f.medio, link: f.link, fecha: f.fecha });
    return { ...e, fuente: f.link };
  });
  guion = {
    ...guion,
    descripcionPost: descripcionConFuentes(g.descripcionPost, noticia, idioma),
    _noticia: { id, titular: noticia.titular, fecha: noticia.fecha, medios: noticia.medios, fuentes: noticia.fuentes.map(({ texto, ...f }) => f), datos, pendientes: [] },
  };
  delete guion.noticia;
  return { ok: true, problemas: [], guion };
};

/** ¿Sigue vigente este guion de noticias que está en la cola? (las compus no hacen noticias viejas) */
export const guionVigente = (g, ahora = Date.now()) => !g?._noticia?.fecha || vigente(g._noticia.fecha, ahora);
