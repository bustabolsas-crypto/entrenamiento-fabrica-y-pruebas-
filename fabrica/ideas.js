#!/usr/bin/env node
/**
 * LA CAJA DE IDEAS: todas las cuentas que queremos, en orden. Se lanzan de una en una.
 *
 *   npm run ideas                     → la lista y qué falta para lanzar la siguiente
 *   npm run ideas -- --estado 2 funcionando   → cambia el estado de la idea #2 (idea | preparando | funcionando | pausada)
 */
import fs from 'fs';
import path from 'path';
import { RUTAS, log } from './lib/rutas.js';

const args = process.argv.slice(2);
const ARCH = path.join(RUTAS.raiz, 'config', 'caja-de-ideas.json');
const caja = JSON.parse(fs.readFileSync(ARCH, 'utf8'));
const cuentas = JSON.parse(fs.readFileSync(path.join(RUTAS.raiz, 'config', 'cuentas.json'), 'utf8')).cuentas;
const maquinas = JSON.parse(fs.readFileSync(path.join(RUTAS.raiz, 'config', 'maquinas.json'), 'utf8')).maquinas;
const enMaquina = (id) => Object.values(maquinas).some((m) => m.cuentas?.[id]);
const ICONO = { idea: '💡', preparando: '🔧', funcionando: '✅', pausada: '⏸' };

const i = args.indexOf('--estado');
if (i >= 0) {
  const idea = caja.ideas.find((x) => String(x.orden) === args[i + 1]);
  if (!idea || !ICONO[args[i + 2]]) { console.error('Uso: npm run ideas -- --estado <número> idea|preparando|funcionando|pausada'); process.exit(1); }
  idea.estado = args[i + 2];
  fs.writeFileSync(ARCH, JSON.stringify(caja, null, 2) + '\n');
  log(`${ICONO[idea.estado]} #${idea.orden} ${idea.nombre}: ${idea.estado}`);
  process.exit(0);
}

for (const x of caja.ideas.sort((a, b) => a.orden - b.orden)) {
  console.log(`${ICONO[x.estado] || '·'} #${String(x.orden).padStart(2)} ${x.nombre.padEnd(55)} ${x.tecnica.padEnd(6)} ${x.rama}`);
}
const siguiente = caja.ideas.find((x) => x.estado === 'preparando') || caja.ideas.find((x) => x.estado === 'idea');
if (!siguiente) process.exit(0);
const c = siguiente.cuenta && cuentas[siguiente.cuenta];
const pasos = [
  [!!c, `Configurar la cuenta en config/cuentas.json${siguiente.cuenta ? ` ("${siguiente.cuenta}")` : ''} con su nicho, estilos y "generos"`],
  [!!c?.creada, 'Crear la cuenta en TikTok / YouTube / Instagram, poner su @ en "handle" y "creada": true'],
  [Object.values(c?.postiz || {}).some(Boolean), 'Conectarla en Postiz y poner sus id en "postiz" (o publicarla a mano con la bandeja)'],
  [c && enMaquina(siguiente.cuenta), 'Ponerla en config/maquinas.json (cuántos videos al día)'],
  [false, `Probar 1 video: npm run ${siguiente.tecnica === 'clips' ? 'clips-diario -- --cuenta' : 'agencia -- --producir --cuenta'} ${siguiente.cuenta || '<id>'} y revisarlo`],
  [false, `Cuando corra sola unos días: npm run ideas -- --estado ${siguiente.orden} funcionando`],
];
console.log(`\nSiguiente: #${siguiente.orden} ${siguiente.nombre}${siguiente.nota ? ` — ${siguiente.nota}` : ''}`);
for (const [hecho, paso] of pasos) console.log(`  ${hecho ? '✔' : '☐'} ${paso}`);
