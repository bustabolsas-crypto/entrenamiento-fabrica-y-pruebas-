#!/usr/bin/env node
/**
 * BANDEJA PARA PUBLICAR A MANO: junta los videos del día por cuenta, numerados y con su texto listo para copiar.
 * Para la primera hora del día: abres la carpeta de cada cuenta y subes en orden.
 *
 *   npm run bandeja                       → bandeja/<fecha>/<cuenta>/01 - titulo.mp4 + TEXTOS.txt (los de hoy y ayer sin publicar)
 *   npm run bandeja -- --fecha 2026-11-25
 *   npm run bandeja -- --hecho <cuenta>   → marca como publicados los de esa cuenta (para que no se repitan mañana)
 *
 * Lo que publica Postiz (npm run clips-publicar) ya no sale aquí. Comparte la carpeta "bandeja" con Google Drive
 * o con el teléfono y publicas desde ahí.
 * Ojo TikTok: muchas cuentas en un mismo teléfono o subidas en ráfaga se ven como bot. Reparte cuentas entre teléfonos
 * y deja unos minutos entre video y video de la misma cuenta.
 */
import fs from 'fs';
import path from 'path';
import { RUTAS, log, slug } from './lib/rutas.js';

const args = process.argv.slice(2);
const opt = (n, def) => { const i = args.indexOf(`--${n}`); return i >= 0 && args[i + 1] && !args[i + 1].startsWith('--') ? args[i + 1] : def; };
const hoy = (d = 0) => { const f = new Date(Date.now() - d * 86400000); return `${f.getFullYear()}-${String(f.getMonth() + 1).padStart(2, '0')}-${String(f.getDate()).padStart(2, '0')}`; };
const fecha = opt('fecha', hoy());
const REGISTRO = path.join(RUTAS.output, 'publicados.json');
const leer = () => (fs.existsSync(REGISTRO) ? JSON.parse(fs.readFileSync(REGISTRO, 'utf8')) : []);

/** Videos por cuenta de esas fechas que no se han publicado. */
export const pendientes = (fechas) => {
  const hechos = new Set(leer().map((p) => p.archivo));
  const porCuenta = {};
  if (!fs.existsSync(RUTAS.output)) return porCuenta;
  for (const cuenta of fs.readdirSync(RUTAS.output)) {
    for (const f of fechas) {
      const dir = path.join(RUTAS.output, cuenta, f);
      if (!fs.existsSync(dir) || !fs.statSync(dir).isDirectory()) continue;
      for (const v of fs.readdirSync(dir).filter((x) => x.endsWith('.mp4')).sort()) {
        const archivo = path.join(dir, v);
        if (!hechos.has(archivo)) (porCuenta[cuenta] ||= []).push(archivo);
      }
    }
  }
  return porCuenta;
};

const texto = (video) => {
  const txt = video.replace(/\.mp4$/, '.txt');
  if (fs.existsSync(txt)) return fs.readFileSync(txt, 'utf8').trim();
  try { const g = JSON.parse(fs.readFileSync(video.replace(/\.mp4$/, '.json'), 'utf8')); return [g.titulo, g.descripcion].filter(Boolean).join('\n\n'); } catch { return path.basename(video, '.mp4'); }
};

if (process.argv[1] && path.resolve(process.argv[1]).endsWith('bandeja.js')) {
  const base = path.join(RUTAS.raiz, 'bandeja', fecha);
  if (opt('hecho')) {
    const cuenta = opt('hecho');
    const dir = path.join(base, cuenta);
    const lista = fs.existsSync(path.join(dir, '.origen.json')) ? JSON.parse(fs.readFileSync(path.join(dir, '.origen.json'), 'utf8')) : [];
    const reg = leer();
    for (const archivo of lista) reg.push({ archivo, cuenta, fecha: new Date().toISOString(), modo: 'a mano' });
    fs.mkdirSync(path.dirname(REGISTRO), { recursive: true });
    fs.writeFileSync(REGISTRO, JSON.stringify(reg, null, 2));
    log(`✅ ${lista.length} videos de ${cuenta} marcados como publicados`);
    process.exit(0);
  }
  const porCuenta = pendientes([fecha, hoy(1)]);
  fs.rmSync(base, { recursive: true, force: true });
  const resumen = [`BANDEJA ${fecha}`, ''];
  let total = 0;
  for (const [cuenta, videos] of Object.entries(porCuenta)) {
    const dir = path.join(base, cuenta);
    fs.mkdirSync(dir, { recursive: true });
    const textos = [];
    videos.forEach((v, i) => {
      const n = String(i + 1).padStart(2, '0');
      const t = texto(v);
      const nombre = `${n} - ${slug(t.split('\n')[0] || path.basename(v, '.mp4')).slice(0, 50)}`;
      const destino = path.join(dir, `${nombre}.mp4`);
      try { fs.linkSync(v, destino); } catch { fs.copyFileSync(v, destino); } // enlace: no ocupa espacio extra
      fs.writeFileSync(path.join(dir, `${nombre}.txt`), t + '\n');
      textos.push(`── ${n} ──\n${t}\n`);
    });
    fs.writeFileSync(path.join(dir, 'TEXTOS.txt'), textos.join('\n'));
    fs.writeFileSync(path.join(dir, '.origen.json'), JSON.stringify(videos));
    resumen.push(`${cuenta}: ${videos.length} videos  (al terminar: npm run bandeja -- --hecho ${cuenta})`);
    total += videos.length;
  }
  resumen.push('', `Total: ${total}`);
  fs.mkdirSync(base, { recursive: true });
  fs.writeFileSync(path.join(base, 'LEEME.txt'), resumen.join('\n') + '\n');
  log(`📥 ${total} videos en bandeja/${fecha} (${Object.keys(porCuenta).length} cuentas)`);
}
