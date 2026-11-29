#!/usr/bin/env node
/**
 * TODO EL DÍA DE LAS CUENTAS DE CLIPS, SOLO (para dejarlo en un horario):
 *   0. Si la cuenta tiene "canales": baja los clips más vistos del día que hizo la comunidad (comunidad.js)
 *   1. Lee los links nuevos de material/<cuenta>/links.txt (uno por línea: streams, videos de la campaña, Drive...)
 *   2. Los baja con su chat (bajar.js)
 *   3. Saca los cortes donde explotó el chat o pasó algo fuerte, con subtítulos y gancho (cli.js --tipo cortes)
 *   4. Renderiza
 *   5. Los programa en TikTok / YouTube / Instagram con Postiz (publicar.js), si hay POSTIZ_API_KEY
 *   6. Junta los links publicados en output/para-cobrar.csv para mandarlos a la campaña
 *
 *   npm run clips-diario                       → todas las cuentas que tengan "clips": true
 *   npm run clips-diario -- --cuenta clips_mrbeast [--sin-publicar]
 */
import fs from 'fs';
import path from 'path';
import { spawnSync } from 'child_process';
import { RUTAS, log } from '../lib/rutas.js';
import { bajar } from './bajar.js';

const args = process.argv.slice(2);
const opt = (n, def) => { const i = args.indexOf(`--${n}`); return i >= 0 && args[i + 1] && !args[i + 1].startsWith('--') ? args[i + 1] : def; };
const config = JSON.parse(fs.readFileSync(path.join(RUTAS.raiz, 'config', 'cuentas.json'), 'utf8'));
const ids = opt('cuenta') ? [opt('cuenta')] : Object.entries(config.cuentas).filter(([, c]) => c.clips).map(([id]) => id);
const node = (script, extra) => spawnSync(process.execPath, [path.join(RUTAS.raiz, 'fabrica/clips', script), ...extra], { stdio: 'inherit', env: process.env });

for (const id of ids) {
  const c = config.cuentas[id];
  log(`\n━━━ ${id} (${c.campana?.nombre || c.campana || 'sin campaña'}) ━━━`);
  const dir = path.join(RUTAS.raiz, 'material', id);
  fs.mkdirSync(dir, { recursive: true });
  const archivoLinks = path.join(dir, 'links.txt');
  if (!fs.existsSync(archivoLinks)) fs.writeFileSync(archivoLinks, '# Un link por línea (streams, videos de la campaña, carpetas de Drive). Lo que ya se bajó se marca con ✓\n');
  // el material que Claude dejó en la cuenta (config/cuentas.json → campana.material) entra a links.txt una sola vez
  const yaVistos = fs.readFileSync(archivoLinks, 'utf8');
  const delConfig = (c.campana?.material || []).filter((l) => /^https?:\/\//.test(l) && !yaVistos.includes(l));
  if (delConfig.length) fs.appendFileSync(archivoLinks, delConfig.map((l) => `${l}\n`).join(''));
  const lineas = fs.readFileSync(archivoLinks, 'utf8').split('\n');
  const nuevos = lineas.filter((l) => /^https?:\/\//.test(l.trim()));
  // clips más vistos del día de sus canales (Twitch/Kick)
  if (c.canales?.length) node('comunidad.js', ['--cuenta', id, '--rango', '24hr']);
  if (!nuevos.length) { log(`Sin links nuevos en material/${id}/links.txt`); }
  if (!nuevos.length) {
    if (!args.includes('--sin-publicar') && process.env.POSTIZ_API_KEY && c.postiz) node('publicar.js', ['subir', '--cuenta', id]);
    continue;
  }

  // 1-2. bajar en una carpeta del día (así cli.js solo ve lo nuevo)
  const hoy = path.join(dir, new Date().toISOString().slice(0, 10));
  for (const link of nuevos) {
    if (bajar(link.trim(), { carpeta: hoy })) lineas[lineas.indexOf(link)] = `✓ ${link}`;
  }
  fs.writeFileSync(archivoLinks, lineas.join('\n'));
  if (!fs.existsSync(hoy) || !fs.readdirSync(hoy).some((f) => f.endsWith('.mp4'))) continue;

  // 3-4. cortes + render
  node('cli.js', ['--carpeta', hoy, '--cuenta', id, '--tipo', 'cortes', '--cantidad', String(c.videosPorDia || 6), '--producir']);

  // 5. publicar
  if (!args.includes('--sin-publicar') && process.env.POSTIZ_API_KEY && c.postiz) node('publicar.js', ['subir', '--cuenta', id]);
  else log('(no publico: falta POSTIZ_API_KEY o "postiz" en la cuenta; los videos quedan en output/' + id + ')');
}

// buscar campañas nuevas (output/campanas.md)
node('campanas.js', []);
// 6. links para cobrar
if (process.env.POSTIZ_API_KEY) node('publicar.js', ['links']);
