// Contenido: biblioteca de ganchos (contenido/ganchos.json) y banco de ideas por cuenta (contenido/ideas/<cuenta>.md).
import fs from 'fs';
import path from 'path';
import { RUTAS } from './rutas.js';

const DIR = path.join(RUTAS.raiz, 'contenido');
const archivoIdeas = (cuentaId) => path.join(DIR, 'ideas', `${cuentaId}.md`);

export const cargarGanchos = () => {
  const f = path.join(DIR, 'ganchos.json');
  return fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')).ganchos || [] : [];
};

/** Elige n tipos de gancho distintos, prefiriendo los que esta cuenta ha usado menos. */
export const elegirGanchos = (n, usados = {}) => {
  const todos = cargarGanchos();
  if (!todos.length) return [];
  const orden = [...todos].sort((a, b) => (usados[a.tipo] || 0) - (usados[b.tipo] || 0) || Math.random() - 0.5);
  return Array.from({ length: n }, (_, i) => orden[i % orden.length]);
};

/** Ideas sin usar del banco de la cuenta: [{ linea, texto }] */
export const ideasPendientes = (cuentaId) => {
  const f = archivoIdeas(cuentaId);
  if (!fs.existsSync(f)) return [];
  return fs.readFileSync(f, 'utf8').split('\n')
    .map((linea, i) => ({ linea: i, m: linea.match(/^- \[ \] (.+)$/) }))
    .filter((x) => x.m)
    .map((x) => ({ linea: x.linea, texto: x.m[1].trim() }));
};

/** Marca ideas como usadas ([x]) en el banco. */
export const marcarIdeas = (cuentaId, lineas) => {
  const f = archivoIdeas(cuentaId);
  if (!fs.existsSync(f) || !lineas.length) return;
  const renglones = fs.readFileSync(f, 'utf8').split('\n');
  for (const l of lineas) renglones[l] = renglones[l].replace('- [ ]', '- [x]');
  fs.writeFileSync(f, renglones.join('\n'));
};
