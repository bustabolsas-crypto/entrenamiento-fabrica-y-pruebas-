// Cine 3D: encuentra Blender (Windows, Mac o Linux) y renderiza escenas con caché.
//
// Busca, en orden:
//   1. La variable BLENDER en .env (ruta al programa), ej. BLENDER="C:\Program Files\Blender Foundation\Blender 4.5\blender.exe"
//   2. Donde se instala normalmente en cada sistema (Archivos de programa, /Applications, snap, flatpak, PATH)
//   3. Python con el módulo bpy (pip install bpy) — sirve sin instalar Blender
//
// Motor: CINE_MOTOR=eevee (por defecto: el look de caricatura más fiel y rápido; si falla o sale negro, usa Cycles solo)
//        CINE_MOTOR=cycles (funciona en cualquier compu; usa la tarjeta de video si hay)
import fs from 'fs';
import os from 'os';
import path from 'path';
import crypto from 'crypto';
import { spawn, spawnSync, execFileSync } from 'child_process';
import { RUTAS, BIN, log } from './rutas.js';

const DIR_BLENDER = path.join(RUTAS.raiz, 'fabrica', 'blender');
const ESCENA_PY = path.join(DIR_BLENDER, 'escena.py');
const CACHE = path.join(RUTAS.raiz, '.trabajo-cine');
const INDICE = path.join(RUTAS.raiz, 'contenido', 'modelos-cine', 'indice.json');

const existe = (p) => { try { return !!p && fs.existsSync(p); } catch { return false; } };

const candidatos = () => {
  const lista = [];
  if (process.platform === 'win32') {
    for (const base of [process.env.ProgramFiles, process.env['ProgramFiles(x86)'], 'C:\\Program Files']) {
      const dir = base && path.join(base, 'Blender Foundation');
      if (existe(dir)) {
        for (const v of fs.readdirSync(dir).sort().reverse()) lista.push(path.join(dir, v, 'blender.exe'));
      }
    }
    const steam = 'C:\\Program Files (x86)\\Steam\\steamapps\\common\\Blender\\blender.exe';
    lista.push(steam);
  } else if (process.platform === 'darwin') {
    lista.push('/Applications/Blender.app/Contents/MacOS/Blender', path.join(os.homedir(), 'Applications/Blender.app/Contents/MacOS/Blender'));
  } else {
    lista.push('/snap/bin/blender', '/usr/bin/blender', '/usr/local/bin/blender', '/var/lib/flatpak/exports/bin/org.blender.Blender', path.join(os.homedir(), '.local/share/flatpak/exports/bin/org.blender.Blender'));
  }
  return lista;
};

let encontrado;
/** {tipo: 'app' | 'modulo', exe} o null si no hay Blender. */
export const encontrarBlender = () => {
  if (encontrado !== undefined) return encontrado;
  if (process.env.BLENDER && existe(process.env.BLENDER)) return (encontrado = { tipo: 'app', exe: process.env.BLENDER });
  for (const c of candidatos()) if (existe(c)) return (encontrado = { tipo: 'app', exe: c });
  const enPath = spawnSync(process.platform === 'win32' ? 'where' : 'which', ['blender'], { encoding: 'utf8' });
  if (enPath.status === 0 && enPath.stdout.trim()) return (encontrado = { tipo: 'app', exe: enPath.stdout.trim().split(/\r?\n/)[0] });
  const py = spawnSync(BIN.python, ['-c', 'import bpy; print(bpy.app.version_string)'], { encoding: 'utf8', timeout: 120000 });
  if (py.status === 0) return (encontrado = { tipo: 'modulo', exe: BIN.python });
  return (encontrado = null);
};

export const COMO_INSTALAR = `No encontré Blender. Instálalo (es gratis) y vuelve a correr:
  Windows:  winget install BlenderFoundation.Blender      (o bájalo de blender.org)
  Mac:      brew install --cask blender                   (o bájalo de blender.org)
  Linux:    sudo snap install blender --classic
  Cualquiera, sin instalar el programa:  pip install bpy
Si lo instalaste en otro lado, pon su ruta en .env:  BLENDER=/ruta/al/blender`;

/** Mapa nombre → ruta absoluta de los modelos que pide la escena. Baja los modelos si hace falta. */
const resolverModelos = async (spec) => {
  if (!existe(INDICE)) {
    log('  Cine 3D: bajando modelos gratis (solo la primera vez)...');
    const { bajarModelosCine } = await import('../../herramientas/bajar-modelos-cine.js');
    await bajarModelosCine({ silencioso: true });
  }
  const indice = JSON.parse(fs.readFileSync(INDICE, 'utf8'));
  const nombres = new Set([...(spec.actores || []), ...(spec.objetos || [])].map((x) => x.modelo));
  // los escenarios también usan muebles: se mandan todos (es solo un mapa de rutas)
  const archivos = {};
  for (const [k, v] of Object.entries(indice)) archivos[k] = path.join(path.dirname(INDICE), v);
  const faltan = [...nombres].filter((n) => n && !archivos[n] && !String(n).startsWith('bloque:')); // bloque:perro… se arman en Blender
  return { archivos, faltan };
};

/** Brillo promedio (0-255) de una imagen, con ffmpeg. */
const brillo = (png) => {
  try {
    const r = spawnSync(BIN.ffmpeg, ['-v', 'info', '-i', png, '-vf', 'signalstats,metadata=print:key=lavfi.signalstats.YAVG', '-f', 'null', '-'], { encoding: 'utf8' });
    const m = (r.stderr + r.stdout).match(/YAVG=([\d.]+)/);
    return m ? Number(m[1]) : 128;
  } catch { return 128; }
};

let huellaCodigo;
const huellaDelCodigo = () => {
  if (huellaCodigo) return huellaCodigo;
  const h = crypto.createHash('sha1');
  for (const f of fs.readdirSync(DIR_BLENDER).filter((x) => x.endsWith('.py')).sort()) h.update(fs.readFileSync(path.join(DIR_BLENDER, f)));
  return (huellaCodigo = h.digest('hex').slice(0, 10));
};

/** Una huella de la escena: si nada cambió, se reutiliza el render anterior. */
export const huellaEscena = (spec, extra = '') =>
  crypto.createHash('sha1').update(JSON.stringify(spec) + extra + huellaDelCodigo()).digest('hex').slice(0, 16);

const correr = (blender, args, alAvanzar) => new Promise((resolve, reject) => {
  const cmd = blender.tipo === 'app'
    ? [blender.exe, ['-b', '--factory-startup', '--python', ESCENA_PY, '--', ...args]]
    : [blender.exe, [ESCENA_PY, '--', ...args]];
  const p = spawn(cmd[0], cmd[1], { cwd: RUTAS.raiz, stdio: ['ignore', 'pipe', 'pipe'] });
  let salida = '';
  const leer = (b) => {
    const t = b.toString();
    salida = (salida + t).slice(-6000);
    const m = t.match(/CUADRO (\d+)\/(\d+)/g);
    if (m && alAvanzar) { const [a, b2] = m.pop().replace('CUADRO ', '').split('/').map(Number); alAvanzar(a, b2); }
  };
  p.stdout.on('data', leer);
  p.stderr.on('data', leer);
  p.on('close', (code) => (code === 0 && /LISTO/.test(salida) ? resolve(salida) : reject(new Error(`Blender terminó con error (${code}):\n${salida.split('\n').filter((l) => /Error|Traceback|line \d+|No encontré/.test(l)).slice(-8).join('\n')}`))));
});

/**
 * Renderiza una escena.
 *   modo 'video'   → regresa la ruta del MP4 (todos los cuadros)
 *   modo 'cuadros' → regresa { [cuadro]: rutaPNG } solo de los cuadros pedidos (para la hoja de revisión)
 */
export const renderEscena = async (spec, { modo = 'video', cuadros = [], escala, motor = process.env.CINE_MOTOR || 'eevee', muestras } = {}) => {
  const esc = escala ?? (modo === 'video' ? Number(process.env.CINE_ESCALA || 1) : 0.35);
  const mu = muestras ?? (modo === 'video' ? Number(process.env.CINE_MUESTRAS || 32) : 10);
  // La huella NO incluye la duración: la voz puede durar unos cuadros distinto en otra compu (GitHub)
  // y aun así sirve el clip ya hecho si alcanza (Remotion congela el último cuadro si falta poquito).
  const { duracionSeg: _d, ...sinDuracion } = spec;
  const clave = huellaEscena(sinDuracion, `${esc}-${mu}-${motor}`);
  const dir = path.join(CACHE, clave);
  const totalPedido = Math.max(2, Math.round((spec.duracionSeg || 4) * 30));
  if (modo === 'video' && existe(path.join(dir, 'clip.mp4'))) {
    let hechos = totalPedido;
    try { hechos = JSON.parse(fs.readFileSync(path.join(dir, 'duracion.json'), 'utf8')).cuadros; } catch { /* clip viejo */ }
    if (hechos >= totalPedido - 20) return path.join(dir, 'clip.mp4');
  }
  const clip = path.join(dir, 'clip.mp4');

  const blender = encontrarBlender();
  if (!blender) throw new Error(COMO_INSTALAR);
  const { archivos, faltan } = await resolverModelos(spec);
  if (faltan.length) throw new Error(`Cine 3D: no existen estos modelos: ${faltan.join(', ')} (mira contenido/modelos-cine/indice.json)`);
  fs.mkdirSync(dir, { recursive: true });
  const archivoSpec = path.join(dir, 'escena.json');
  fs.writeFileSync(archivoSpec, JSON.stringify({ ...spec, _archivos: archivos, _raiz: RUTAS.raiz }));
  const total = Math.max(2, Math.round((spec.duracionSeg || 4) * 30));
  const pedidos = modo === 'video' ? [] : [...new Set(cuadros.map((c) => Math.min(total, Math.max(1, Math.round(c)))))];
  const png = (c) => path.join(dir, `f${String(c).padStart(4, '0')}.png`);
  // Si un render se cortó (se apagó la compu, se acabó el tiempo), sigue donde se quedó en vez de empezar de cero
  const todos = Array.from({ length: total }, (_, k) => k + 1);
  const faltanCuadros = (modo === 'video' ? todos : pedidos).filter((c) => !existe(png(c)));
  const reanuda = modo === 'video' && faltanCuadros.length < total;
  if (reanuda && faltanCuadros.length) log(`  Cine 3D: sigo donde se quedó (faltan ${faltanCuadros.length} de ${total} cuadros)`);

  if (faltanCuadros.length) {
    const args = ['--spec', archivoSpec, '--salida', dir, '--escala', String(esc), '--motor', motor, '--muestras', String(mu), '--raiz', RUTAS.raiz];
    if (modo !== 'video' || reanuda) args.push('--cuadros', faltanCuadros.join(','));
    const t0 = Date.now();
    try {
      await correr(blender, args, (a, b) => process.stdout.write(`  cine 3D ${Math.round((a / b) * 100)}%\r`));
    } catch (e) {
      if (motor === 'eevee') {
        log('  Cine 3D: EEVEE falló en esta compu, uso Cycles.');
        return renderEscena(spec, { modo, cuadros, escala, motor: 'cycles', muestras });
      }
      throw e;
    }
    if (modo === 'video') log(`  Cine 3D: ${faltanCuadros.length} cuadros en ${((Date.now() - t0) / 1000).toFixed(0)} s (${motor})`);
    // EEVEE sin tarjeta de video a veces "termina" pero deja cuadros negros: si pasa, se repite con Cycles
    const muestra = modo === 'video' ? path.join(dir, 'f0001.png') : path.join(dir, `f${String(pedidos[0]).padStart(4, '0')}.png`);
    if (motor === 'eevee' && existe(muestra) && brillo(muestra) < 6) {
      log('  Cine 3D: EEVEE dio cuadros negros en esta compu, uso Cycles.');
      fs.rmSync(dir, { recursive: true, force: true });
      return renderEscena(spec, { modo, cuadros, escala, motor: 'cycles', muestras });
    }
  }
  if (modo !== 'video') return Object.fromEntries(pedidos.map((c) => [c, path.join(dir, `f${String(c).padStart(4, '0')}.png`)]));
  fs.writeFileSync(path.join(dir, 'duracion.json'), JSON.stringify({ cuadros: total }));
  execFileSync(BIN.ffmpeg, ['-y', '-loglevel', 'error', '-framerate', '30', '-i', path.join(dir, 'f%04d.png'), '-c:v', 'libx264', '-crf', '16', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', clip]);
  for (const f of fs.readdirSync(dir)) if (/^f\d{4}\.png$/.test(f)) fs.rmSync(path.join(dir, f));
  return clip;
};

/**
 * Prepara las escenas Cine3D de un plan: renderiza en Blender y deja el clip (o los cuadros) dentro del bundle
 * para que Remotion los encuentre con staticFile().
 *   modo 'cuadros': solo los cuadros que va a mostrar la hoja de revisión (rápido)
 */
export const prepararCine3D = async (escenas, bundleDir, { modo = 'video', relativos = [0.25, 0.6, 0.92] } = {}) => {
  const cine = escenas.filter((e) => e.pieza === 'Cine3D');
  if (!cine.length) return 0;
  const destino = bundleDir ? path.join(bundleDir, 'public', 'cine3d') : null; // sin bundle: solo se renderiza (caché)
  if (destino) fs.mkdirSync(destino, { recursive: true });
  for (const [k, e] of cine.entries()) {
    const props = e.props || {};
    const spec = { ...props, duracionSeg: Math.max(0.5, ((e.duracion || 120) + 24) / 30) }; // + margen para la transición
    delete spec.clip;
    delete spec.cuadros;
    log(`  Cine 3D ${k + 1}/${cine.length}: ${spec.escenario || 'estudio'} · cámara ${typeof spec.camara === 'string' ? spec.camara : spec.camara?.tipo || 'deslizar'}`);
    if (modo === 'video') {
      const clip = await renderEscena(spec, { modo: 'video' });
      if (!destino) continue;
      const nombre = `${path.basename(path.dirname(clip))}.mp4`;
      fs.copyFileSync(clip, path.join(destino, nombre));
      e.props = { ...props, clip: `cine3d/${nombre}` };
    } else {
      const locales = relativos.map((r) => Math.round((e.duracion || 120) * r) + 1);
      const pngs = await renderEscena(spec, { modo: 'cuadros', cuadros: locales });
      const lista = [];
      for (const [c, png] of Object.entries(pngs)) {
        const nombre = `${path.basename(path.dirname(png))}-${path.basename(png)}`;
        fs.copyFileSync(png, path.join(destino, nombre));
        lista.push({ f: Number(c) - 1, src: `cine3d/${nombre}` });
      }
      e.props = { ...props, cuadros: lista };
    }
  }
  return cine.length;
};
