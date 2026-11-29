#!/usr/bin/env node
/**
 * PRUEBA RÁPIDA DE TODO LO QUE NECESITA INTERNET (para correrla en la Chromebook o en una compu nueva).
 *   npm run probar-todo
 * Cada prueba es chiquita (lista, no baja videos completos) y tiene tiempo límite. Al final sale una tabla ✓/✗
 * y se guarda en output/probar-todo.txt: copia ese texto y pégaselo a Claude.
 */
import fs from 'fs';
import path from 'path';
import { spawnSync } from 'child_process';
import { RUTAS, BIN, log } from './lib/rutas.js';
import { generarVoces } from './lib/voz.js';

const YTDLP = process.env.YTDLP ? [process.env.YTDLP] : [BIN.python || 'python3', '-m', 'yt_dlp'];
const resultados = [];
const correr = (cmd, args, seg = 120) => spawnSync(cmd, args, { cwd: RUTAS.raiz, encoding: 'utf8', timeout: seg * 1000, maxBuffer: 64 * 1024 * 1024, env: process.env });
const ultima = (r) => String((r.stderr || '') + (r.stdout || '')).split('\n').map((x) => x.trim()).filter(Boolean).slice(-2).join(' | ').slice(0, 220);
const prueba = async (nombre, fn) => {
  log(`▶ ${nombre}`);
  try { const detalle = await fn(); resultados.push({ nombre, ok: true, detalle }); log(`  ✓ ${detalle}`); } catch (e) { resultados.push({ nombre, ok: false, detalle: String(e.message).slice(0, 260) }); log(`  ✗ ${e.message}`); }
};
const tmp = path.join(RUTAS.raiz, 'output', 'probar-todo');
fs.mkdirSync(tmp, { recursive: true });

await prueba('Voz buena (Microsoft)', () => {
  const [v] = generarVoces([{ narracion: 'Hola, esta es una prueba de la voz.' }], { voz: 'es-MX-JorgeNeural', respaldo: 'NINGUNO', carpeta: path.join(tmp, 'voz-ms') });
  return `${v.duracion.toFixed(1)} s de audio`;
});
await prueba('Voz en inglés (Microsoft)', () => {
  const [v] = generarVoces([{ narracion: 'Hi, this is a voice test for the English accounts.' }], { voz: 'en-US-AndrewMultilingualNeural', respaldo: 'NINGUNO', carpeta: path.join(tmp, 'voz-en') });
  return `${v.duracion.toFixed(1)} s de audio`;
});
await prueba('Lector de pantalla para la guardia de idioma (tesseract)', () => {
  const r = correr('tesseract', ['--list-langs'], 30);
  if (r.status !== 0) throw new Error('no está tesseract: sudo apt install tesseract-ocr');
  if (!/\beng\b/.test(r.stdout)) throw new Error('falta el inglés de tesseract: sudo apt install tesseract-ocr-eng');
  return 'tesseract con inglés';
});
await prueba('Diccionarios de la guardia de idioma (español e inglés)', async () => {
  const { hayDiccionarios, palabrasEnEspanol } = await import('./lib/idioma.js');
  if (!hayDiccionarios()) throw new Error('faltan los diccionarios: corre npm install');
  if (!palabrasEnEspanol('be careful, cuidado').length) throw new Error('el diccionario no detectó "cuidado"');
  return 'detecta español que no está en la lista fija';
});
await prueba('Voz de emergencia (Piper, hombre)', () => {
  const r = correr(BIN.python || 'python3', [path.join(RUTAS.raiz, 'fabrica/lib/voz_local.py'), '--bajar'], 300);
  if (r.status !== 0) throw new Error(`no se pudo bajar/preparar: ${ultima(r)}`);
  // directo con voz_local.py: si Piper falla, por dentro usa Kokoro y la prueba diría "bien" sin serlo
  const pedido = path.join(tmp, 'pedido-piper.json');
  fs.writeFileSync(pedido, JSON.stringify({ voz: 'piper:es_MX-claude-high', velocidad: '+5%', tono: '+0Hz', segmentos: [{ texto: 'Prueba de la voz de emergencia.', archivo: path.join(tmp, 'piper.mp3') }] }));
  const s = correr(BIN.python || 'python3', [path.join(RUTAS.raiz, 'fabrica/lib/voz_local.py'), pedido], 300);
  if (s.status !== 0 || /Piper fall/i.test(s.stderr || '')) throw new Error(`Piper no funcionó: ${ultima({ stderr: s.stderr })}`);
  return 'Piper habló';
});
await prueba('Voz de emergencia (Kokoro, mujer)', () => {
  const [v] = generarVoces([{ narracion: 'Prueba de la otra voz de emergencia.' }], { voz: 'x', respaldo: 'ef_dora', carpeta: path.join(tmp, 'voz-kokoro'), modo: 'local' });
  return `${v.duracion.toFixed(1)} s de audio`;
});
await prueba('Noticias: fuentes reales', () => {
  const r = correr(process.execPath, ['fabrica/noticias/cli.js', '--probar-fuentes'], 180);
  const todo = (r.stdout || '') + (r.stderr || '');
  const malas = (todo.match(/error:/gi) || []).length;
  const buenas = (todo.match(/✓|\bok\b|\d+ notas?/gi) || []).length;
  if (r.status !== 0 || (malas && !buenas)) throw new Error(`${malas} fuente(s) con error: ${ultima(r)}`);
  return `${buenas} fuente(s) bien, ${malas} con error`;
});
await prueba('YouTube: videos nuevos de un canal (MrBeast)', () => {
  const r = correr(YTDLP[0], [...YTDLP.slice(1), '--flat-playlist', '--playlist-end', '2', '-J', 'https://www.youtube.com/@MrBeast/videos'], 90);
  if (r.status !== 0) throw new Error(ultima(r));
  const e = JSON.parse(r.stdout).entries || [];
  return `${e.length} video(s): ${e.map((x) => x.title).join(' · ').slice(0, 150)}`;
});
await prueba('Twitch: clips hechos por la comunidad (DaniRep)', () => {
  const r = correr(YTDLP[0], [...YTDLP.slice(1), '--flat-playlist', '--playlist-end', '3', '-J', 'https://www.twitch.tv/thedanirep/clips?filter=clips&range=7d'], 90);
  if (r.status !== 0) throw new Error(ultima(r));
  return `${(JSON.parse(r.stdout).entries || []).length} clip(s) listados`;
});
await prueba('Campañas de la plataforma de campañas', () => {
  const r = correr(process.execPath, ['fabrica/clips/campanas.js'], 120);
  if (r.status !== 0) throw new Error(ultima(r));
  return ultima(r);
});
await prueba('Postiz (publicar)', () => {
  if (!process.env.POSTIZ_API_KEY) throw new Error('falta POSTIZ_API_KEY en el .env (todavía no hay cuenta de Postiz)');
  const r = correr(process.execPath, ['fabrica/clips/publicar.js', 'canales'], 60);
  if (r.status !== 0) throw new Error(ultima(r));
  return ultima(r);
});

const tabla = resultados.map((x) => `${x.ok ? '✓' : '✗'} ${x.nombre}: ${x.detalle}`).join('\n');
const texto = `PROBAR TODO · ${new Date().toISOString()} · ${resultados.filter((x) => x.ok).length}/${resultados.length} bien\n${tabla}\n`;
fs.writeFileSync(path.join(RUTAS.raiz, 'output', 'probar-todo.txt'), texto);
console.log(`\n${texto}\nGuardado en output/probar-todo.txt (cópialo y pégaselo a Claude).`);
