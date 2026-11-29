#!/usr/bin/env node
/**
 * CLIPS DE LA COMUNIDAD + CANALES DE YOUTUBE
 *  - Twitch y Kick: los mismos viewers hacen clips de lo mejor del stream.
 * Los más vistos del día ya son los mejores momentos, elegidos por miles de personas. Es lo más rápido y más
 * seguro para no perderse nada (aunque la compu no haya estado prendida vigilando).
 *
 *  - YouTube: cada video NUEVO de los canales de la cuenta se baja solo y la IA saca varios cortos.
 *    En la cuenta: "canales": [{ "plataforma": "youtube", "canal": "MrBeast", "cortesPorVideo": 4 }]
 *
 *   npm run clips-comunidad -- --cuenta clips_danirep [--rango 24hr|7d] [--cantidad 6] [--sin-producir]
 *
 * Por cada canal de la cuenta: lista los clips del rango ordenados por vistas, baja los que no se han usado,
 * y cada uno pasa por la fábrica (subtítulos + gancho de la IA + vertical). Anota los usados en material/<cuenta>/usados.json.
 */
import fs from 'fs';
import path from 'path';
import { spawnSync } from 'child_process';
import { RUTAS, log } from '../lib/rutas.js';
import { cargarCuenta } from '../lib/cuentas.js';

const args = process.argv.slice(2);
const opt = (n, def) => { const i = args.indexOf(`--${n}`); return i >= 0 && args[i + 1] && !args[i + 1].startsWith('--') ? args[i + 1] : def; };
const cuentaId = opt('cuenta');
if (!cuentaId) { console.error('Uso: npm run clips-comunidad -- --cuenta <id>'); process.exit(1); }
const cuenta = cargarCuenta(cuentaId);
const rango = opt('rango', '24hr');
const cantidad = Number(opt('cantidad', cuenta.videosPorDia || 6));
const YTDLP = process.env.YTDLP ? [process.env.YTDLP] : ['python3', '-m', 'yt_dlp'];
const yt = (a) => spawnSync(YTDLP[0], [...YTDLP.slice(1), ...a], { encoding: 'utf8', maxBuffer: 256 * 1024 * 1024 });

const dirCuenta = path.join(RUTAS.raiz, 'material', cuentaId);
fs.mkdirSync(dirCuenta, { recursive: true });
const archUsados = path.join(dirCuenta, 'usados.json');
const usados = new Set(fs.existsSync(archUsados) ? JSON.parse(fs.readFileSync(archUsados, 'utf8')) : []);

const listar = (c) => {
  // YouTube: los videos NUEVOS del canal (ej. cada video de MrBeast), no clips de viewers
  if (c.plataforma === 'youtube') {
    const url = /^https?:/.test(c.canal) ? c.canal : `https://www.youtube.com/@${c.canal.replace(/^@/, '')}/${c.seccion || 'videos'}`;
    const r = yt(['--flat-playlist', '--playlist-end', String(c.ultimos || 5), '-J', url]);
    if (r.status !== 0) { log(`  ❌ no pude listar ${url}: ${(r.stderr || '').split('\n').filter(Boolean).pop()}`); return []; }
    const d = JSON.parse(r.stdout);
    // el más nuevo primero (así viene); las vistas no importan aquí: lo nuevo es lo que paga en campañas
    return (d.entries || []).map((e, i) => ({ id: e.id, url: e.url?.startsWith('http') ? e.url : `https://www.youtube.com/watch?v=${e.id}`, titulo: e.title, vistas: 1e12 - i, duracion: e.duration || 0, canal: c, largo: (e.duration || 0) > 240 }));
  }
  const kickRango = { '24hr': 'day', '7d': 'week', '30d': 'month', all: 'all' }[rango] || 'day';
  const url = c.plataforma === 'kick' ? `https://kick.com/${c.canal}/clips?sort=view&range=${kickRango}` : `https://www.twitch.tv/${c.canal}/clips?filter=clips&range=${rango}`;
  const r = yt(['--flat-playlist', '--playlist-end', '60', '-J', url]);
  if (r.status !== 0) { log(`  ❌ no pude listar ${url}: ${(r.stderr || '').split('\n').filter(Boolean).pop()}`); return []; }
  const d = JSON.parse(r.stdout);
  return (d.entries || []).map((e) => ({ id: e.id, url: e.url || e.webpage_url, titulo: e.title, vistas: e.view_count || 0, duracion: e.duration || 0, canal: c }));
};

let todos = [];
for (const c of cuenta.canales || []) {
  log(`🔎 clips de ${c.plataforma}/${c.canal} (${rango})`);
  todos.push(...listar(c));
}
todos = todos.filter((x) => x.id && !usados.has(x.id) && (!x.duracion || x.duracion >= 8)).sort((a, b) => b.vistas - a.vistas).slice(0, cantidad);
if (!todos.length) { log('No hay clips nuevos.'); process.exit(0); }

const hoy = path.join(dirCuenta, 'comunidad', new Date().toISOString().slice(0, 10));
for (const x of todos) {
  const carpeta = path.join(hoy, String(x.id).replace(/[^\w-]/g, '').slice(0, 60));
  fs.mkdirSync(carpeta, { recursive: true });
  log(`⬇️  ${x.titulo} (${x.vistas} vistas)`);
  const r = yt(['-f', x.largo ? 'bv*[height<=1080]+ba/b[height<=1080]/b' : 'b[height<=1080]/b', '--merge-output-format', 'mp4', '-o', path.join(carpeta, 'clip.%(ext)s'), '--remux-video', 'mp4', x.url]);
  if (r.status !== 0 || !fs.readdirSync(carpeta).some((f) => f.endsWith('.mp4'))) { log('  ❌ no se pudo bajar'); continue; }
  fs.writeFileSync(path.join(carpeta, 'origen.json'), JSON.stringify(x, null, 2));
  usados.add(x.id);
  fs.writeFileSync(archUsados, JSON.stringify([...usados]));
  // un clip de viewers da 1 corto; un video largo de YouTube da varios (la IA escoge los momentos)
  const cortes = x.largo ? Number(x.canal.cortesPorVideo || opt('cortes', 4)) : 1;
  spawnSync(process.execPath, [path.join(RUTAS.raiz, 'fabrica/clips/cli.js'), '--carpeta', carpeta, '--cuenta', cuentaId, '--tipo', 'cortes', '--cantidad', String(cortes), '--largo', x.largo ? '45' : '60', ...(args.includes('--sin-producir') ? [] : ['--producir'])], { stdio: 'inherit', env: process.env });
}
log(`✅ ${todos.length} clips de la comunidad procesados`);
