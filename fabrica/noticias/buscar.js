// BUSCADOR DE NOTICIAS DEL DÍA: lee los feeds RSS de medios grandes (config/fuentes-noticias.json), se queda solo con
// notas que tienen fecha y link del mismo medio, junta la misma noticia contada por varios medios y ordena por
// cuántos medios distintos la confirman. Nada de redes sociales ni blogs: solo fuentes con nombre, fecha y link.
//
// Cada noticia guarda TODAS sus fuentes: { medio, titulo, resumen, link, fecha }.
// Sin internet: buscarNoticias({ grabado: 'carpeta' }) lee <id-de-la-fuente>.xml de esa carpeta.
import fs from 'fs';
import path from 'path';
import { RUTAS } from '../lib/rutas.js';

export const ARCH_FUENTES = path.join(RUTAS.raiz, 'config', 'fuentes-noticias.json');
// Las cuentas en inglés leen medios en inglés (config/fuentes-noticias-en.json): nunca se mezclan con los de español
export const ARCH_FUENTES_EN = path.join(RUTAS.raiz, 'config', 'fuentes-noticias-en.json');
export const cargarFuentes = (idioma = 'es') => JSON.parse(fs.readFileSync(idioma === 'en' ? ARCH_FUENTES_EN : ARCH_FUENTES, 'utf8'));

// ── RSS / Atom sin dependencias ─────────────────────────────────────────────
const ENTIDADES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', aacute: 'á', eacute: 'é', iacute: 'í', oacute: 'ó', uacute: 'ú', ntilde: 'ñ', Aacute: 'Á', Eacute: 'É', Iacute: 'Í', Oacute: 'Ó', Uacute: 'Ú', Ntilde: 'Ñ', uuml: 'ü', iexcl: '¡', iquest: '¿', laquo: '«', raquo: '»', ldquo: '“', rdquo: '”', lsquo: '‘', rsquo: '’', hellip: '…', mdash: '—', ndash: '–' };
export const limpiarTexto = (s = '') => String(s)
  .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
  .replace(/<(script|style)[\s\S]*?<\/\1>/gi, ' ')
  .replace(/<[^>]+>/g, ' ')
  .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
  .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(Number(d)))
  .replace(/&([a-z]+);/gi, (m, n) => ENTIDADES[n] ?? m)
  .replace(/\s+/g, ' ')
  .trim();

const etiqueta = (bloque, nombres) => {
  for (const n of nombres) {
    const m = bloque.match(new RegExp(`<${n}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/${n}>`, 'i'));
    if (m) return m[1];
  }
  return '';
};

/** Lee un feed RSS o Atom y regresa [{ titulo, resumen, link, fecha }]. */
export const leerFeed = (xml) => {
  const items = [...xml.matchAll(/<(item|entry)(?:\s[^>]*)?>([\s\S]*?)<\/\1>/gi)].map((m) => m[2]);
  return items.map((b) => {
    let link = limpiarTexto(etiqueta(b, ['link']));
    if (!link) link = b.match(/<link[^>]*href="([^"]+)"/i)?.[1] || '';
    if (!/^https?:/i.test(link)) link = limpiarTexto(etiqueta(b, ['guid'])); // algunos feeds ponen el link en guid
    const fechaTxt = limpiarTexto(etiqueta(b, ['pubDate', 'dc:date', 'published', 'updated']));
    const fecha = fechaTxt ? new Date(fechaTxt) : null;
    return {
      titulo: limpiarTexto(etiqueta(b, ['title'])),
      resumen: limpiarTexto(etiqueta(b, ['description', 'summary', 'content:encoded', 'content'])).slice(0, 600),
      link: link.trim(),
      fecha: fecha && !Number.isNaN(fecha.getTime()) ? fecha.toISOString() : null,
    };
  });
};

// ── Reglas de "verificable" ─────────────────────────────────────────────────
/** Portadas y páginas de fecha (es.euronews.com/2026/11/19) no son notas: nadie puede comprobar el dato ahí. */
export const esPortada = (link) => {
  try { const u = new URL(link); const p = u.pathname.replace(/\/+$/, ''); if (!p && /[?&](p|id)=\d+/.test(u.search)) return false; return !p || /^(\/[a-z]{2})?(\/\d{4}(\/\d{1,2}){0,2})$/i.test(p) || /^\/(autores?|tag|seccion|section|categoria)\//i.test(p); } catch { return true; }
};

/** El link es https/http y es del dominio del medio (no un acortador ni un agregador). */
export const linkDelMedio = (link, dominio) => {
  try {
    const h = new URL(link).hostname.toLowerCase();
    // "dominio" puede ser uno o varios (la BBC usa bbc.com y bbc.co.uk)
    return [].concat(dominio).some((d) => h === d || h.endsWith(`.${d}`));
  } catch { return false; }
};

const VACIAS = new Set(('para como pero porque sobre entre tras desde hasta este esta estos estas ese esa eso cual cuales quien quienes donde cuando tiene tienen tras ante segun según durante contra hacia mientras otro otra otros otras todo toda todos todas muy mas más sus del las los una uno unos unas que con por sin ser fue han hay será sera dice dicen tras años año nuevo nueva nuevos nuevas hoy ayer ' +
  // inglés: palabras que salen en cualquier titular y harían parecer iguales dos noticias distintas
  'that this with from after over into about than they their them have says said will would could been were what when where which while amid more most just year years week first last news live update updates video watch here there your').split(' '));
export const palabrasClave = (s) => String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
  .split(/[^a-z0-9ñ]+/).filter((w) => w.length > 3 && !VACIAS.has(w));

/** Qué tanto se parecen dos titulares (0 a 1): palabras clave en común entre las del más corto. */
export const parecido = (a, b) => {
  const A = new Set(palabrasClave(a));
  const B = new Set(palabrasClave(b));
  if (!A.size || !B.size) return 0;
  const comunes = [...A].filter((w) => B.has(w)).length;
  return comunes < 3 ? 0 : comunes / Math.min(A.size, B.size);
};

// ── Bajar ───────────────────────────────────────────────────────────────────
const bajar = async (url) => {
  const r = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0 (fabrica-de-videos; lector RSS)', Accept: 'application/rss+xml, application/xml, text/xml, */*' }, signal: AbortSignal.timeout(15000) });
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  return r.text();
};

const leerFuente = async (f, grabado) => {
  if (grabado) {
    const arch = path.join(grabado, `${f.id}.xml`);
    return fs.existsSync(arch) ? fs.readFileSync(arch, 'utf8') : null;
  }
  return bajar(f.url);
};

/** Lee el texto de la nota (párrafos) para que el guionista tenga más datos. Si falla, regresa ''. */
export const leerArticulo = async (link) => {
  try {
    const html = await bajar(link);
    const parrafos = [...html.replace(/<(script|style|nav|footer|aside)[\s\S]*?<\/\1>/gi, ' ').matchAll(/<p(?:\s[^>]*)?>([\s\S]*?)<\/p>/gi)]
      .map((m) => limpiarTexto(m[1])).filter((p) => p.length > 60);
    return parrafos.join('\n').slice(0, 5000);
  } catch { return ''; }
};

/**
 * Busca las noticias del día.
 * opciones: { ahora: Date, horas, minFuentes, grabado: carpeta, articulos: true (lee la nota completa), excluirLinks: Set, config: {fuentes...} }
 * Regresa { noticias: [...], descartadas: {motivo: n}, fuentes: {id: 'ok 34' | 'error ...'} }
 */
export const buscarNoticias = async (opciones = {}) => {
  const cfg = opciones.config || cargarFuentes(opciones.idioma); // config: otra lista de fuentes (la herramienta diaria usa fuentes de mercados)
  const ahora = opciones.ahora ? new Date(opciones.ahora) : new Date();
  const horas = Number(opciones.horas ?? cfg.horas ?? 30);
  const minFuentes = Number(opciones.minFuentes ?? cfg.minFuentes ?? 2);
  const excluir = (cfg.excluir || []).map((x) => x.toLowerCase());
  const estado = {};
  const descartadas = {};
  const descartar = (motivo) => { descartadas[motivo] = (descartadas[motivo] || 0) + 1; };
  const notas = [];

  await Promise.all(cfg.fuentes.filter((f) => f.activa !== false).map(async (f) => {
    try {
      const xml = await leerFuente(f, opciones.grabado);
      if (xml == null) { estado[f.id] = 'sin grabación'; return; }
      const items = leerFeed(xml);
      let buenas = 0;
      for (const it of items) {
        if (!it.titulo) { descartar('sin título'); continue; }
        if (!it.fecha) { descartar('sin fecha'); continue; }
        const edad = (ahora - new Date(it.fecha)) / 3600000;
        if (edad > horas || edad < -2) { descartar('fuera del día'); continue; }
        if (!linkDelMedio(it.link, f.dominio)) { descartar('link que no es del medio'); continue; }
        if (esPortada(it.link)) { descartar('link a portada, no a la nota'); continue; }
        // páginas de video o de "en vivo": no traen texto para revisar las cifras
        if (/\/(video|videos|live-updates|live|vivo|en-vivo)\//i.test(new URL(it.link).pathname)) { descartar('video o en vivo, sin texto'); continue; }
        const texto = `${it.titulo} ${it.resumen}`.toLowerCase();
        if (excluir.some((x) => texto.includes(x))) { descartar('tema excluido'); continue; }
        if (opciones.excluirLinks?.has(it.link)) { descartar('ya se hizo'); continue; }
        notas.push({ ...it, medio: f.medio, fuenteId: f.id, region: f.region });
        buenas++;
      }
      estado[f.id] = `ok ${buenas}/${items.length}`;
    } catch (e) {
      estado[f.id] = `error: ${String(e.message).slice(0, 60)}`;
    }
  }));

  // juntar la misma noticia contada por varios medios
  const grupos = [];
  for (const n of notas.sort((a, b) => b.fecha.localeCompare(a.fecha))) {
    const g = grupos.find((x) => x.notas.some((y) => parecido(y.titulo, n.titulo) >= 0.5));
    if (g) g.notas.push(n); else grupos.push({ notas: [n] });
  }
  const noticias = grupos.map((g) => {
    const porMedio = new Map();
    for (const n of g.notas) if (!porMedio.has(n.medio)) porMedio.set(n.medio, n);
    const fuentes = [...porMedio.values()].map(({ medio, titulo, resumen, link, fecha }) => ({ medio, titulo, resumen, link, fecha }));
    // titular principal: el que más se parece a los demás (el centro de la noticia); si empatan, el más corto
    const centralidad = (f) => fuentes.reduce((s, o) => s + (o === f ? 0 : parecido(f.titulo, o.titulo)), 0);
    const principal = [...fuentes].sort((a, b) => centralidad(b) - centralidad(a) || a.titulo.length - b.titulo.length)[0];
    fuentes.sort((a, b) => (a === principal ? -1 : b === principal ? 1 : 0)); // la principal es la FUENTE 1
    return {
      id: palabrasClave(principal.titulo).slice(0, 6).join('-'),
      titular: principal.titulo,
      resumen: principal.resumen,
      fecha: fuentes.map((f) => f.fecha).sort()[0],
      medios: fuentes.length,
      verificada: fuentes.length >= minFuentes,
      fuentes,
    };
  }).filter((n) => (n.verificada ? true : (descartar(`solo ${n.medios} medio(s)`), false)))
    .sort((a, b) => b.medios - a.medios || b.fecha.localeCompare(a.fecha));

  if (opciones.articulos && !opciones.grabado) {
    for (const n of noticias.slice(0, opciones.maxArticulos ?? 10)) {
      for (const f of n.fuentes) f.texto = await leerArticulo(f.link);
    }
  }
  return { noticias, descartadas, fuentes: estado, buscado: ahora.toISOString(), horas, minFuentes };
};
