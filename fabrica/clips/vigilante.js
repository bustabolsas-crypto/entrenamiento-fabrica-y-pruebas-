#!/usr/bin/env node
/**
 * VIGILANTE EN VIVO: se queda viendo los streams y clipea solo cuando el chat explota.
 *
 *   npm run clips-vivo -- --cuenta clips_danirep
 *   npm run clips-vivo -- --cuenta clips_danirep --canal kick:otrocanal
 *   npm run clips-vivo -- --prueba <video.mp4>      (sin internet: stream y chat de mentiras, para probar)
 *
 * Qué hace, por cada canal de la cuenta ("canales" en config/cuentas.json):
 *  1. Revisa si está en vivo (si no, vuelve a revisar cada 2 min).
 *  2. Graba el stream en pedacitos de 10 s y solo guarda los últimos 5 minutos (no se llena el disco).
 *  3. Escucha el chat en vivo (Twitch y Kick, sin cuenta).
 *  4. Cuando el chat explota (detector.js), espera 25 s para que termine el momento y junta ~1:45 de video + chat.
 *  5. Manda ese pedazo a la fábrica: subtítulos (Whisper), la IA ve cuadros + lo que dicen + el chat,
 *     decide si sirve, lo recorta y le pone gancho; se renderiza y queda listo para publicar.
 *
 * Necesita: streamlink (pip install streamlink) y ffmpeg. La compu debe quedarse prendida mientras vigila.
 */
import fs from 'fs';
import path from 'path';
import { spawn, spawnSync } from 'child_process';
import { RUTAS, log } from '../lib/rutas.js';
import { cargarCuenta } from '../lib/cuentas.js';
import { escucharChat, linkDe } from './chat-vivo.js';
import { DetectorPicos } from './detector.js';

const args = process.argv.slice(2);
const opt = (n, def) => { const i = args.indexOf(`--${n}`); return i >= 0 && args[i + 1] && !args[i + 1].startsWith('--') ? args[i + 1] : def; };
const prueba = opt('prueba');
const cuentaId = opt('cuenta', prueba ? 'gta_momentos' : undefined);
if (!cuentaId) { console.error('Uso: npm run clips-vivo -- --cuenta <id>   (o --prueba <video.mp4>)'); process.exit(1); }
const cuenta = cargarCuenta(cuentaId);
const SEGMENTO = 10; // segundos por pedacito
const GUARDAR = Number(opt('buffer', 300)); // segundos que se guardan hacia atrás
const ANTES = Number(opt('antes', 80)); // segundos antes del pico que se guardan
const DESPUES = Number(opt('despues', 25)); // segundos después del pico
const sinProducir = args.includes('--sin-producir');
const duracionPrueba = Number(opt('minutos', 0)) * 60;

const canales = prueba
  ? [{ plataforma: 'prueba', canal: 'prueba', picosFalsos: (opt('picos', '45') || '45').split(',').map(Number) }]
  : opt('canal')
    ? [{ plataforma: opt('canal').split(':')[0], canal: opt('canal').split(':')[1] }]
    : cuenta.canales || [];
if (!canales.length) { console.error(`La cuenta ${cuentaId} no tiene "canales" en config/cuentas.json`); process.exit(1); }

const ahora = () => Date.now() / 1000;
const espera = (s) => new Promise((r) => setTimeout(r, s * 1000));
const duracion = (f) => { const r = spawnSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f], { encoding: 'utf8' }); return Number(r.stdout) || SEGMENTO; };

// ---- cola: un momento a la vez a la fábrica (render pesa) ----
const cola = [];
let trabajando = false;
const procesar = async () => {
  if (trabajando || !cola.length) return;
  trabajando = true;
  const carpeta = cola.shift();
  log(`🎬 procesando ${path.relative(RUTAS.raiz, carpeta)}`);
  await new Promise((r) => {
    const p = spawn(process.execPath, [path.join(RUTAS.raiz, 'fabrica/clips/cli.js'), '--carpeta', carpeta, '--cuenta', cuentaId, '--tipo', 'cortes', '--cantidad', '1', '--largo', '45', ...(sinProducir ? [] : ['--producir'])], { stdio: 'inherit', env: process.env });
    p.on('exit', r);
  });
  trabajando = false;
  procesar();
};

const vigilar = async (c) => {
  const nombre = `${c.plataforma}-${c.canal}`;
  const buffer = path.join(RUTAS.raiz, '.trabajo-clips', 'vivo', nombre);
  const chatLog = [];
  const detector = new DetectorPicos(c.detector || {});
  let pararChat = null;

  // guarda el momento: junta los pedacitos y el chat
  const guardarMomento = (pico) => {
    const segs = fs.readdirSync(buffer).filter((f) => f.endsWith('.ts')).map((f) => path.join(buffer, f))
      .map((f) => ({ f, fin: fs.statSync(f).mtimeMs / 1000 }))
      .filter((s) => s.fin >= pico.t - ANTES && s.fin <= ahora() + 1).sort((a, b) => a.fin - b.fin);
    if (segs.length < 2) { log('  (muy pocos pedazos grabados todavía)'); return; }
    // el último pedazo puede estar a medias: se deja fuera
    segs.pop();
    const inicio = segs[0].fin - duracion(segs[0].f);
    const sello = new Date(pico.t * 1000).toISOString().replace(/[:.]/g, '-').slice(0, 19);
    const destino = path.join(RUTAS.raiz, 'material', cuentaId, 'en-vivo', `${sello}-${c.canal}`);
    fs.mkdirSync(destino, { recursive: true });
    const video = path.join(destino, 'momento.mp4');
    // los pedazos .ts guardan el tiempo continuo del stream: pegarlos tal cual (concat:) no repite cuadros
    const r = spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-fflags', '+genpts', '-i', `concat:${segs.map((s) => s.f).join('|')}`, '-c', 'copy', '-avoid_negative_ts', 'make_zero', '-movflags', '+faststart', video]);
    if (r.status !== 0 || !fs.existsSync(video)) { log(`  ❌ no pude juntar el video: ${String(r.stderr).slice(-200)}`); return; }
    const chat = chatLog.filter((m) => m.t >= inicio).map((m) => ({ ...m, t: +(m.t - inicio).toFixed(2) }));
    fs.writeFileSync(path.join(destino, 'momento.chat.json'), JSON.stringify(chat));
    fs.writeFileSync(path.join(destino, 'pico.json'), JSON.stringify({ canal: c, ...pico, t: +(pico.t - inicio).toFixed(2), link: linkDe(c) }, null, 2));
    log(`  💾 momento guardado (${(segs[segs.length - 1].fin - inicio).toFixed(0)} s): ${path.relative(RUTAS.raiz, destino)}`);
    cola.push(destino);
    procesar();
  };

  for (;;) {
    fs.rmSync(buffer, { recursive: true, force: true });
    fs.mkdirSync(buffer, { recursive: true });
    const salida = path.join(buffer, 'seg%06d.ts');
    let grabador;
    if (c.plataforma === 'prueba') {
      // stream de mentiras: el video en bucle a velocidad real
      grabador = spawn('ffmpeg', ['-loglevel', 'error', '-re', '-stream_loop', '-1', '-i', prueba, '-c:v', 'libx264', '-preset', 'veryfast', '-g', '60', '-c:a', 'aac', '-f', 'segment', '-segment_time', String(SEGMENTO), salida], { stdio: ['ignore', 'ignore', 'inherit'] });
    } else {
      // streamlink baja el stream en vivo; ffmpeg lo parte en pedacitos sin volver a codificar (casi no usa CPU)
      const sl = spawn('python3', ['-m', 'streamlink', '--stdout', '--twitch-disable-ads', '--hls-live-edge', '3', linkDe(c), c.calidad || '720p60,720p,best'], { stdio: ['ignore', 'pipe', 'pipe'] });
      let error = '';
      sl.stderr.on('data', (d) => { error += d; });
      grabador = spawn('ffmpeg', ['-loglevel', 'error', '-i', 'pipe:0', '-c', 'copy', '-f', 'segment', '-segment_time', String(SEGMENTO), salida], { stdio: [sl.stdout, 'ignore', 'inherit'] });
      sl.on('exit', () => { if (/No playable streams|offline|No plugin/i.test(error)) grabador.noEnVivo = true; if (/No module named streamlink/.test(error)) grabador.sinStreamlink = true; });
    }
    const t0 = ahora();
    const terminado = new Promise((r) => grabador.on('exit', r));

    // espera el primer pedazo para saber si de verdad está en vivo
    let vivo = false;
    for (let i = 0; i < 40 && !vivo; i++) {
      await espera(1);
      vivo = fs.readdirSync(buffer).some((f) => f.endsWith('.ts'));
      if (grabador.exitCode !== null) break;
    }
    if (!vivo) {
      grabador.kill('SIGKILL');
      if (grabador.sinStreamlink) { log('❌ Falta streamlink:  pip install streamlink'); process.exit(1); }
      log(`😴 ${linkDe(c)} no está en vivo. Reviso otra vez en 2 min.`);
      await espera(120);
      continue;
    }
    log(`🔴 ${linkDe(c)} EN VIVO: grabando (guardo los últimos ${GUARDAR / 60} min) y escuchando el chat`);
    pararChat = escucharChat(c, (m) => { chatLog.push(m); detector.agregar(m); }, log);

    const reloj = setInterval(() => {
      const t = ahora();
      // borra lo viejo
      for (const f of fs.readdirSync(buffer)) {
        const p = path.join(buffer, f);
        try { if (fs.statSync(p).mtimeMs / 1000 < t - GUARDAR) fs.rmSync(p); } catch { /* ya no está */ }
      }
      while (chatLog.length && chatLog[0].t < t - GUARDAR) chatLog.shift();
      const pico = detector.revisar(t);
      if (pico) {
        log(`🔥 ¡EXPLOTÓ EL CHAT en ${c.canal}! ×${pico.rafaga} de lo normal${pico.repetido ? ` ("${pico.repetido}")` : ''}. Guardo en ${DESPUES} s...`);
        setTimeout(() => guardarMomento(pico), DESPUES * 1000);
      }
      if (duracionPrueba && t - t0 > duracionPrueba) grabador.kill('SIGINT');
    }, 1000);

    await terminado;
    clearInterval(reloj);
    pararChat?.();
    if (duracionPrueba && ahora() - t0 > duracionPrueba) {
      log('⏹️  fin de la prueba');
      while (trabajando || cola.length) await espera(2);
      return;
    }
    log(`⏹️  se cortó el stream de ${c.canal}. Reviso otra vez en 1 min.`);
    await espera(60);
  }
};

log(`👀 Vigilando ${canales.map(linkDe).join(', ')} para ${cuentaId}`);
await Promise.all(canales.map(vigilar));
process.exit(0);
