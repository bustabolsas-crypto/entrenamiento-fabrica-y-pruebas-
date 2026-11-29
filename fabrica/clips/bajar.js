#!/usr/bin/env node
/**
 * Baja el material de una campaña de clipping: un video de YouTube, Twitch, Kick, X o Google Drive,
 * y si es un stream, también su CHAT (para encontrar dónde explotó).
 *
 *   npm run clips-bajar -- <link> [--carpeta material/<nombre>] [--sin-chat]
 *
 * Deja: <carpeta>/<titulo>.mp4  y  <carpeta>/<titulo>.chat.json  ([{t: segundo, texto, autor}])
 * Necesita yt-dlp (pip install yt-dlp). Úsalo con material que tengas permiso de usar (el de las campañas).
 */
import fs from 'fs';
import path from 'path';
import { spawnSync } from 'child_process';
import { RUTAS, log } from '../lib/rutas.js';

const YTDLP = process.env.YTDLP ? [process.env.YTDLP] : ['python3', '-m', 'yt_dlp'];
const correr = (args, opciones = {}) => spawnSync(YTDLP[0], [...YTDLP.slice(1), ...args], { encoding: 'utf8', maxBuffer: 256 * 1024 * 1024, ...opciones });

/** Convierte el chat que baja yt-dlp (YouTube live_chat / Twitch rechat) a [{t, texto, autor}]. */
export const leerChat = (archivo) => {
  const salida = [];
  const texto = fs.readFileSync(archivo, 'utf8');
  if (archivo.endsWith('.live_chat.json')) {
    // YouTube: una acción JSON por línea
    for (const linea of texto.split('\n')) {
      if (!linea.trim()) continue;
      try {
        const d = JSON.parse(linea);
        const acc = d.replayChatItemAction;
        const ms = Number(acc?.videoOffsetTimeMsec);
        for (const a of acc?.actions || []) {
          const r = a.addChatItemAction?.item?.liveChatTextMessageRenderer;
          if (!r) continue;
          salida.push({ t: ms / 1000, texto: (r.message?.runs || []).map((x) => x.text || x.emoji?.shortcuts?.[0] || '').join(''), autor: r.authorName?.simpleText || '' });
        }
      } catch { /* línea rota */ }
    }
  } else {
    // Twitch (rechat) u otros: lista de comentarios con content_offset_seconds
    try {
      const d = JSON.parse(texto);
      const lista = d.comments || d;
      for (const c of Array.isArray(lista) ? lista : []) {
        const t = c.content_offset_seconds ?? c.contentOffsetSeconds ?? c.offset ?? c.time_in_seconds;
        if (t === undefined) continue;
        salida.push({ t: Number(t), texto: c.message?.body || c.message?.fragments?.map((f) => f.text).join('') || c.message || '', autor: c.commenter?.display_name || c.author?.name || '' });
      }
    } catch { /* formato desconocido */ }
  }
  return salida.sort((a, b) => a.t - b.t);
};

export const bajar = (link, { carpeta, conChat = true } = {}) => {
  const destino = carpeta || path.join(RUTAS.raiz, 'material', 'sin-nombre');
  fs.mkdirSync(destino, { recursive: true });
  log(`⬇️  Bajando ${link} → ${path.relative(RUTAS.raiz, destino)}`);
  const plantilla = path.join(destino, '%(title).80B [%(id)s].%(ext)s');
  const args = ['-f', 'bv*[height<=1080]+ba/b[height<=1080]/b', '--merge-output-format', 'mp4', '-o', plantilla, '--no-playlist', '--restrict-filenames'];
  if (conChat) args.push('--write-subs', '--sub-langs', 'live_chat,rechat', '--no-write-auto-subs');
  const r = correr([...args, link], { stdio: ['ignore', 'pipe', 'pipe'] });
  if (r.status !== 0) {
    log(`  ❌ yt-dlp falló: ${(r.stderr || '').split('\n').filter(Boolean).slice(-3).join(' | ')}`);
    if (/No module named yt_dlp|ENOENT/.test(`${r.stderr}${r.error}`)) log('  Instala yt-dlp:  pip install yt-dlp');
    return null;
  }
  // chat → formato nuestro, junto al video
  const videos = fs.readdirSync(destino).filter((f) => f.endsWith('.mp4'));
  for (const f of fs.readdirSync(destino)) {
    if (!/\.(live_chat|rechat)\.json$/.test(f)) continue;
    const base = f.replace(/\.(live_chat|rechat)\.json$/, '');
    const video = videos.find((v) => v.startsWith(base));
    const chat = leerChat(path.join(destino, f));
    if (video && chat.length) {
      fs.writeFileSync(path.join(destino, video.replace(/\.mp4$/, '.chat.json')), JSON.stringify(chat));
      log(`  💬 chat: ${chat.length} mensajes`);
    }
  }
  // Twitch y Kick ya no dan el chat por yt-dlp: lo intentamos con chat-downloader (pip install chat-downloader)
  if (conChat && /twitch\.tv|kick\.com|youtube\.com|youtu\.be/.test(link)) {
    const id = (link.match(/videos\/(\d+)|v=([\w-]+)|youtu\.be\/([\w-]+)|video\/([\w-]+)/) || []).slice(1).find(Boolean);
    const video = videos.find((v) => (id ? v.includes(id) : true));
    const chatNuestro = video && path.join(destino, video.replace(/\.mp4$/, '.chat.json'));
    if (chatNuestro && !fs.existsSync(chatNuestro)) {
      const crudo = path.join(destino, `.${id || 'chat'}.crudo.json`);
      const r2 = spawnSync('python3', ['-m', 'chat_downloader', link, '--output', crudo, '--quiet'], { encoding: 'utf8', maxBuffer: 256 * 1024 * 1024 });
      if (r2.status === 0 && fs.existsSync(crudo)) {
        const chat = leerChat(crudo);
        if (chat.length) { fs.writeFileSync(chatNuestro, JSON.stringify(chat)); log(`  💬 chat (chat-downloader): ${chat.length} mensajes`); }
      } else log('  (sin chat: instala chat-downloader con  pip install chat-downloader  para usar los picos del chat)');
    }
  }
  log(`  ✅ ${videos.length} video(s) en ${path.relative(RUTAS.raiz, destino)}`);
  return destino;
};

const esCLI = process.argv[1] && path.resolve(process.argv[1]).endsWith(path.join('clips', 'bajar.js'));
if (esCLI) {
  const args = process.argv.slice(2);
  const link = args.find((a) => /^https?:\/\//.test(a));
  const i = args.indexOf('--carpeta');
  if (!link) {
    console.error('Uso: npm run clips-bajar -- <link de YouTube/Twitch/Kick/Drive> [--carpeta material/<nombre>] [--sin-chat]');
    process.exit(1);
  }
  const res = bajar(link, { carpeta: i >= 0 ? path.resolve(args[i + 1]) : undefined, conChat: !args.includes('--sin-chat') });
  process.exit(res ? 0 : 1);
}
