#!/usr/bin/env node
/**
 * REPORTE DIARIO DE ESTA COMPU (su "director de aparato"): qué hizo cada cuenta, qué falló, qué aprendió y cómo está la compu.
 * Lo sube a la rama `reportes` de GitHub (reportes/<fecha>/<compu>.json). La torre de control (npm run torre) junta los de todas.
 *
 *   npm run reporte                    → el de hoy
 *   npm run reporte -- --fecha 2026-11-25 [--sin-subir]
 */
import fs from 'fs';
import os from 'os';
import path from 'path';
import { execFileSync } from 'child_process';
import { RUTAS, log } from './lib/rutas.js';
import { subirArchivos } from './lib/rama-git.js';
import { idCompu } from './agencia/compartir.js';

const args = process.argv.slice(2);
const opt = (n, def) => { const i = args.indexOf(`--${n}`); return i >= 0 && args[i + 1] && !args[i + 1].startsWith('--') ? args[i + 1] : def; };
export const fechaLocal = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const leerJSON = (f, def) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return def; } };
const mismoDia = (ms, fecha) => fechaLocal(new Date(ms)) === fecha;

export const armarReporte = (fecha) => {
  const cuentas = {};
  const cuenta = (id) => (cuentas[id] ||= { hechos: [], fallidos: [], publicados: 0 });

  // videos terminados (output/<cuenta>/<fecha>/*.mp4 con su .json)
  if (fs.existsSync(RUTAS.output)) {
    for (const id of fs.readdirSync(RUTAS.output)) {
      const dir = path.join(RUTAS.output, id, fecha);
      if (!fs.existsSync(dir) || !fs.statSync(dir).isDirectory()) continue;
      for (const v of fs.readdirSync(dir).filter((x) => x.endsWith('.mp4'))) {
        const g = leerJSON(path.join(dir, v.replace(/\.mp4$/, '.json')), {});
        cuenta(id).hechos.push({
          titulo: g.titulo || v, estilo: g.estilo || '', formato: g.formato || '', segundos: Math.round(g._render?.duracionSeg || 0),
          render: g._render?.segundosRender || null, agencia: g._agencia?.puntaje ?? null, revisor: g._agencia?.revisionVisual ?? null,
        });
      }
    }
  }
  // guiones que fallaron ese día (guiones/fallidos/*.error.txt)
  const fall = RUTAS.guiones.fallidos;
  if (fs.existsSync(fall)) {
    for (const f of fs.readdirSync(fall).filter((x) => x.endsWith('.json'))) {
      const p = path.join(fall, f);
      if (!mismoDia(fs.statSync(p).mtimeMs, fecha)) continue;
      const g = leerJSON(p, {});
      const error = fs.existsSync(`${p}.error.txt`) ? fs.readFileSync(`${p}.error.txt`, 'utf8').split('\n')[0] : 'sin detalle';
      cuenta(g.cuenta || 'sin-cuenta').fallidos.push({ guion: f, error: error.slice(0, 200) });
    }
  }
  // publicados ese día (Postiz o a mano)
  for (const p of leerJSON(path.join(RUTAS.output, 'publicados.json'), [])) {
    if (p.cuenta && p.fecha && fechaLocal(new Date(p.fecha)) === fecha) cuenta(p.cuenta).publicados++;
  }
  // lecciones que tiene esta compu (las nuevas las comparte compartir-lecciones)
  const lecciones = leerJSON(path.join(RUTAS.raiz, 'contenido', 'lecciones.json'), []);

  let commit = '';
  try { commit = execFileSync('git', ['rev-parse', '--short', 'HEAD'], { cwd: RUTAS.raiz, encoding: 'utf8' }).trim(); } catch { /* sin git */ }
  let discoLibreGB = null;
  try { const s = fs.statfsSync(RUTAS.raiz); discoLibreGB = Math.round((s.bavail * s.bsize) / 1e9); } catch { /* node viejo */ }
  const renders = Object.values(cuentas).flatMap((c) => c.hechos.map((h) => h.render)).filter(Boolean);
  return {
    compu: idCompu(),
    fecha,
    generado: new Date().toISOString(),
    version: commit,
    equipo: { sistema: `${os.platform()} ${os.release()}`, nucleos: os.cpus().length, ramGB: Math.round(os.totalmem() / 1e9), discoLibreGB },
    totales: {
      hechos: Object.values(cuentas).reduce((s, c) => s + c.hechos.length, 0),
      fallidos: Object.values(cuentas).reduce((s, c) => s + c.fallidos.length, 0),
      publicados: Object.values(cuentas).reduce((s, c) => s + c.publicados, 0),
      renderPromedioSeg: renders.length ? Math.round(renders.reduce((a, b) => a + b, 0) / renders.length) : null,
      lecciones: lecciones.length,
    },
    alertas: [
      ...(discoLibreGB !== null && discoLibreGB < 15 ? [`Queda poco disco: ${discoLibreGB} GB`] : []),
      ...(process.env.TURNO_REGRESO ? [`Versión nueva rota: ${process.env.TURNO_REGRESO}`] : []),
      ...Object.entries(cuentas).filter(([, c]) => c.fallidos.length > c.hechos.length && c.fallidos.length >= 2).map(([id]) => `${id}: fallan más guiones de los que salen`),
    ],
    cuentas,
  };
};

if (process.argv[1] && path.resolve(process.argv[1]).endsWith('reporte.js')) {
  const fecha = opt('fecha', fechaLocal());
  const r = armarReporte(fecha);
  const dir = path.join(RUTAS.trabajo, 'reportes');
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, `${fecha}.json`), JSON.stringify(r, null, 2));
  log(`📋 ${r.compu} · ${fecha}: ${r.totales.hechos} videos, ${r.totales.fallidos} fallidos, ${r.totales.publicados} publicados${r.alertas.length ? ` · ⚠ ${r.alertas.join('; ')}` : ''}`);
  if (!args.includes('--sin-subir')) {
    try {
      const estado = subirArchivos('reportes', { [`${fecha}/${r.compu}.json`]: JSON.stringify(r, null, 2) + '\n' }, `Reporte ${r.compu} ${fecha}`);
      log(`  ⬆ reporte ${estado} en la rama "reportes"`);
    } catch (e) { log(`  ⚠ no pude subir el reporte (${String(e.message).split('\n')[0]}); quedó en .trabajo/reportes`); }
  }
}
