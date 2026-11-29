#!/usr/bin/env node
/**
 * PUBLICAR CLIPS (Postiz) y llevar la lista de links para cobrar en las campañas.
 *
 * Postiz es un programador de publicaciones de código abierto (gratis si lo instalas tú, o de paga en postiz.com).
 * Conectas ahí tus cuentas de TikTok / YouTube / Instagram UNA vez y este script sube y programa los videos.
 *
 * Necesita en .env (NUNCA en el código ni en git):
 *   POSTIZ_API_KEY=...            (Postiz → Settings → Public API)
 *   POSTIZ_URL=https://api.postiz.com/public/v1   (o la de tu Postiz instalado)
 *
 * Uso:
 *   npm run clips-publicar -- canales                         → lista tus cuentas conectadas y su id
 *   npm run clips-publicar -- subir --cuenta clips_mrbeast    → programa los videos nuevos de output/clips_mrbeast/
 *        [--cada 120]  (minutos entre publicaciones; por defecto reparte en el día)
 *        [--ahora]     (publica ya)
 *   npm run clips-publicar -- links                           → guarda los links ya publicados en output/para-cobrar.csv
 *   npm run clips-publicar -- vigilar                         → se queda revisando cada 3 min y te avisa por Telegram
 *        en cuanto un clip sale publicado, con el link de la campaña donde mandarlo (la plataforma de campañas da solo 30 min).
 *        Telegram: crea un bot con @BotFather, y pon en .env TELEGRAM_TOKEN=... y TELEGRAM_CHAT_ID=...
 *
 * En config/cuentas.json cada cuenta de clips lleva "postiz": { "tiktok": "<id>", "youtube": "<id>", "instagram": "<id>" }.
 * Lo que publica queda anotado en output/publicados.json para no subir dos veces el mismo video.
 */
import fs from 'fs';
import path from 'path';
import { RUTAS, log } from '../lib/rutas.js';
import { cargarCuenta } from '../lib/cuentas.js';

const args = process.argv.slice(2);
const accion = args[0] || 'ayuda';
const opt = (n, def) => { const i = args.indexOf(`--${n}`); return i >= 0 && args[i + 1] && !args[i + 1].startsWith('--') ? args[i + 1] : def; };
const BASE = (process.env.POSTIZ_URL || 'https://api.postiz.com/public/v1').replace(/\/$/, '');
const KEY = process.env.POSTIZ_API_KEY;
const REGISTRO = path.join(RUTAS.raiz, 'output', 'publicados.json');

const api = async (ruta, opciones = {}) => {
  if (!KEY) throw new Error('Falta POSTIZ_API_KEY en tu .env (Postiz → Settings → Public API).');
  const r = await fetch(`${BASE}${ruta}`, { ...opciones, headers: { Authorization: KEY, ...(opciones.body && !(opciones.body instanceof FormData) ? { 'Content-Type': 'application/json' } : {}), ...(opciones.headers || {}) } });
  const texto = await r.text();
  if (!r.ok) throw new Error(`Postiz ${r.status} en ${ruta}: ${texto.slice(0, 300)}`);
  try { return JSON.parse(texto); } catch { return texto; }
};

const leerRegistro = () => (fs.existsSync(REGISTRO) ? JSON.parse(fs.readFileSync(REGISTRO, 'utf8')) : []);
const guardarRegistro = (r) => { fs.mkdirSync(path.dirname(REGISTRO), { recursive: true }); fs.writeFileSync(REGISTRO, JSON.stringify(r, null, 2)); };

// Ajustes que pide cada red. Si Postiz cambia algo, revísalo con GET /integration-settings/<id>.
const ajustes = (red, titulo) => {
  if (red === 'tiktok') return { __type: 'tiktok', privacy_level: 'PUBLIC_TO_EVERYONE', duet: true, stitch: true, comment: true, autoAddMusic: 'no', brand_content_toggle: false, brand_organic_toggle: false, content_posting_method: 'DIRECT_POST' };
  if (red === 'youtube') return { __type: 'youtube', title: titulo.slice(0, 95), type: 'public' };
  if (red === 'instagram') return { __type: 'instagram', post_type: 'post' };
  return { __type: red };
};

const videosNuevos = (cuentaId) => {
  const dir = path.join(RUTAS.raiz, 'output', cuentaId);
  if (!fs.existsSync(dir)) return [];
  const hechos = new Set(leerRegistro().map((p) => p.archivo));
  const todos = [];
  const recorrer = (d) => { for (const f of fs.readdirSync(d)) { const p = path.join(d, f); if (fs.statSync(p).isDirectory()) recorrer(p); else if (/\.mp4$/i.test(f)) todos.push(p); } };
  recorrer(dir);
  return todos.filter((v) => !hechos.has(v)).sort();
};

// el texto para publicar: el que dejó la IA en el guion (mismo nombre .json junto al mp4) o el nombre del archivo
// (si producir dejó el .txt para publicar, ese manda: trae descripción, capítulos de YouTube y hashtags)
const textoDe = (video) => {
  const json = video.replace(/\.mp4$/i, '.json');
  const txt = video.replace(/\.mp4$/i, '.txt');
  try {
    const g = JSON.parse(fs.readFileSync(json, 'utf8'));
    const texto = fs.existsSync(txt) ? fs.readFileSync(txt, 'utf8').trim() : [g.titulo, g.descripcion].filter(Boolean).join('\n\n');
    return { titulo: g.titulo || '', texto, horizontal: g.orientacion === 'horizontal' };
  } catch { /* sin guion */ }
  const t = path.basename(video, '.mp4').replace(/[-_]/g, ' ');
  return { titulo: t, texto: t };
};

if (accion === 'canales') {
  const lista = await api('/integrations');
  for (const c of lista) log(`${c.identifier || c.providerIdentifier}  ${c.name}  id: ${c.id}${c.disabled ? '  (apagada)' : ''}`);
  log('Copia los id en config/cuentas.json → "postiz": { "tiktok": "...", "youtube": "...", "instagram": "..." }');
} else if (accion === 'subir') {
  const cuentaId = opt('cuenta');
  if (!cuentaId) throw new Error('Dime la cuenta: --cuenta clips_mrbeast');
  const cuenta = cargarCuenta(cuentaId);
  const canales = Object.entries(cuenta.postiz || {}).filter(([, id]) => id);
  if (!canales.length) throw new Error(`La cuenta ${cuentaId} no tiene "postiz" en config/cuentas.json. Corre primero: npm run clips-publicar -- canales`);
  const videos = videosNuevos(cuentaId).slice(0, Number(opt('cantidad', cuenta.videosPorDia || 6)));
  if (!videos.length) log('No hay videos nuevos para publicar.');
  const cada = Number(opt('cada', Math.floor((14 * 60) / videos.length))); // reparte en 14 horas
  const registro = leerRegistro();
  let hora = Date.now() + 10 * 60 * 1000;
  for (const video of videos) {
    const { titulo, texto, horizontal } = textoDe(video);
    // un video horizontal (YouTube largo) solo va a YouTube; los verticales van a todas las redes de la cuenta
    const redes = horizontal ? canales.filter(([red]) => red === 'youtube') : canales;
    if (!redes.length) { log(`   (salto ${path.basename(video)}: es horizontal y la cuenta no tiene YouTube en Postiz)`); continue; }
    log(`⬆️  ${path.basename(video)}`);
    const fd = new FormData();
    fd.append('file', new Blob([fs.readFileSync(video)], { type: 'video/mp4' }), path.basename(video));
    const media = await api('/upload', { method: 'POST', body: fd });
    const cuerpo = {
      type: args.includes('--ahora') ? 'now' : 'schedule',
      date: new Date(hora).toISOString(),
      shortLink: false,
      tags: [],
      posts: redes.map(([red, id]) => ({ integration: { id }, value: [{ content: texto, image: [{ id: media.id, path: media.path }] }], settings: ajustes(red, titulo) })),
    };
    const res = await api('/posts', { method: 'POST', body: JSON.stringify(cuerpo) });
    const camp = typeof cuenta.campana === 'object' && cuenta.campana ? cuenta.campana : { nombre: cuenta.campana || '' };
    registro.push({ archivo: video, cuenta: cuentaId, campana: camp.nombre || '', campanaLink: camp.link || '', plataformaCampana: camp.plataforma || '', fecha: cuerpo.date, postiz: res });
    guardarRegistro(registro);
    log(`   programado ${cuerpo.date} en ${redes.map(([r]) => r).join(', ')}`);
    hora += cada * 60 * 1000;
  }
} else if (accion === 'links' || accion === 'vigilar') {
  // Postiz guarda el link real cuando la red lo publica (releaseURL). Esos links son los que se mandan a la plataforma de campañas / la otra plataforma.
  // la plataforma de campañas pide mandarlo en los primeros 30 MIN y la otra plataforma cuenta vistas desde que lo mandas: por eso "vigilar" avisa al momento.
  const AVISADOS = path.join(RUTAS.raiz, 'output', 'avisados.json');
  const csv = path.join(RUTAS.raiz, 'output', 'para-cobrar.csv');
  const avisar = async (texto) => {
    const { TELEGRAM_TOKEN: tk, TELEGRAM_CHAT_ID: chat } = process.env;
    if (!tk || !chat) return;
    await fetch(`https://api.telegram.org/bot${tk}/sendMessage`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ chat_id: chat, text: texto, disable_web_page_preview: true }) }).catch(() => {});
  };
  const revisar = async () => {
    const desde = new Date(Date.now() - 3 * 86400000).toISOString();
    const hasta = new Date(Date.now() + 86400000).toISOString();
    const res = await api(`/posts?startDate=${desde}&endDate=${hasta}`);
    const posts = Array.isArray(res) ? res : res.posts || [];
    const avisados = new Set(fs.existsSync(AVISADOS) ? JSON.parse(fs.readFileSync(AVISADOS, 'utf8')) : []);
    const registro = leerRegistro();
    if (!fs.existsSync(csv)) fs.writeFileSync(csv, '"fecha","red","link","campana","donde_mandarlo"\n');
    let nuevos = 0;
    for (const p of posts) {
      if (!p.releaseURL || avisados.has(p.releaseURL)) continue;
      const mio = registro.find((r) => JSON.stringify(r.postiz || '').includes(p.group || p.id));
      const fila = [p.publishDate, p.integration?.providerIdentifier || '', p.releaseURL, mio?.campana || '', mio?.campanaLink || (mio?.plataformaCampana === 'vyro' ? 'https://vyro.com' : '')];
      fs.appendFileSync(csv, `${fila.map((x) => `"${String(x).replace(/"/g, '""')}"`).join(',')}\n`);
      avisados.add(p.releaseURL);
      nuevos++;
      if (mio?.campana) {
        log(`📲 publicado: ${p.releaseURL} → mándalo YA a ${mio.campana}`);
        await avisar(`🎬 Clip publicado (${mio.cuenta})\n${p.releaseURL}\n\n👉 Mándalo YA a ${mio.campana}${mio.campanaLink ? `:\n${mio.campanaLink}` : ''}\n(la plataforma de campañas: máximo 30 min)`);
      }
    }
    fs.writeFileSync(AVISADOS, JSON.stringify([...avisados]));
    return nuevos;
  };
  if (accion === 'links') {
    const n = await revisar();
    log(`✅ ${n} links nuevos en output/para-cobrar.csv`);
  } else {
    log('👀 Vigilando publicaciones cada 3 min (Ctrl+C para parar)...');
    for (;;) {
      try { await revisar(); } catch (e) { log(`  ⚠️  ${e.message}`); }
      await new Promise((r) => setTimeout(r, 3 * 60 * 1000));
    }
  }
} else {
  console.log(fs.readFileSync(new URL(import.meta.url), 'utf8').split('*/')[0]);
}
