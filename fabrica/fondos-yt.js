#!/usr/bin/env node
/**
 * Saca con Blender los fondos fijos de los videos largos de monitos (EscenaMonitos) → remotion-app/public/fondos-yt/<id>.jpg
 *   npm run fondos-yt               (los que falten)
 *   npm run fondos-yt -- --todos    (vuelve a sacar todos)
 *   npm run fondos-yt -- fonda calle-noche
 * Cada fondo es UNA imagen (1 a 3 min por fondo): no se anima en 3D, por eso es rápido.
 */
import fs from 'fs';
import path from 'path';
import { spawnSync } from 'child_process';
import { RUTAS, log } from './lib/rutas.js';
import { encontrarBlender, COMO_INSTALAR } from './lib/blender.js';

// id → [lugar de Blender, luz]
export const FONDOS_YT = {
  sala: ['sala', 'dia'], 'sala-noche': ['sala', 'noche'],
  cocina: ['cocina', 'dia'], recamara: ['recamara', 'dia'], 'recamara-noche': ['recamara', 'noche'],
  lavanderia: ['lavanderia', 'dia'], parque: ['parque', 'dia'], 'parque-tarde': ['parque', 'tarde'],
  calle: ['calle', 'dia'], 'calle-tarde': ['calle', 'tarde'], 'calle-noche': ['calle', 'noche'],
  fonda: ['fonda', 'dia'], 'fonda-noche': ['fonda', 'noche'],
};

const args = process.argv.slice(2);
const todos = args.includes('--todos');
const pedidos = args.filter((a) => !a.startsWith('--'));
const blender = encontrarBlender();
if (!blender) { console.error(COMO_INSTALAR); process.exit(1); }
const dir = path.join(RUTAS.raiz, 'remotion-app', 'public', 'fondos-yt');
fs.mkdirSync(dir, { recursive: true });
const script = path.join(RUTAS.raiz, 'fabrica', 'blender', 'fondo.py');
for (const [id, [lugar, luz]] of Object.entries(FONDOS_YT)) {
  if (pedidos.length && !pedidos.includes(id)) continue;
  const salida = path.join(dir, `${id}.jpg`);
  if (fs.existsSync(salida) && !todos && !pedidos.length) continue;
  const t0 = Date.now();
  const extra = ['--', '--lugar', lugar, '--luz', luz, '--salida', salida, '--raiz', RUTAS.raiz, '--muestras', process.env.FONDOS_MUESTRAS || '48'];
  const cmd = blender.tipo === 'app' ? [blender.exe, ['-b', '--factory-startup', '--python', script, ...extra]] : [blender.exe, [script, ...extra]];
  const r = spawnSync(cmd[0], cmd[1], { cwd: RUTAS.raiz, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
  if (r.status !== 0 || !fs.existsSync(salida)) { log(`  ✗ ${id}: ${(r.stderr || r.stdout || '').split('\n').filter((l) => /Error|Traceback|line \d+/.test(l) && !/EGL/.test(l)).slice(-5).join('\n')}`); continue; }
  log(`  ✓ ${id} (${Math.round((Date.now() - t0) / 1000)} s)`);
}
