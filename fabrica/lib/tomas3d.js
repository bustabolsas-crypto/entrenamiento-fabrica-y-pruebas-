// Biblioteca 3D: clips ya renderizados (release "biblioteca-3d" del repo público de pruebas). Ver fabrica/blender/biblioteca/.
// Un guion que usa Toma3D baja aquí solo los clips que necesita (no se suben a git).
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { RUTAS } from './rutas.js';

export const URL_BIBLIOTECA_3D = process.env.BIBLIOTECA_3D_URL || 'https://github.com/bustabolsas-crypto/entrenamiento-fabrica-y-pruebas-/releases/download/biblioteca-3d';

const bajar = (archivo) => {
  const dest = path.join(RUTAS.public, 'tomas3d', archivo);
  if (fs.existsSync(dest) && fs.statSync(dest).size > 0) return true;
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  const r = spawnSync('curl', ['-sfL', '--retry', '2', `${URL_BIBLIOTECA_3D}/${archivo}`, '-o', dest], { stdio: 'ignore' });
  if (r.status !== 0) { try { fs.unlinkSync(dest); } catch {} return false; }
  return true;
};

/** Deja listos el clip y sus puntos. Regresa false si la toma todavía no está renderizada. */
export const asegurarToma3D = (toma, luz = 'dia') => bajar(`${toma}.json`) & bajar(`${toma}-${luz}.mp4`) ? true : false;
