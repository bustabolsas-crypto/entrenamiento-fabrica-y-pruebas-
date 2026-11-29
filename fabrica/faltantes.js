#!/usr/bin/env node
// Lista las piezas que los guiones han pedido y todavía no existen, ordenadas por cuántas veces se pidieron.
//   npm run faltantes
//   npm run faltantes -- --reintentar   (regresa guiones/en-espera a pendientes; corre esto después de agregar piezas)
import { tx } from './lib/kit-idioma.js';
import fs from 'fs';
import path from 'path';
import { RUTAS, asegurarCarpetas } from './lib/rutas.js';

asegurarCarpetas();

if (process.argv.includes('--reintentar')) {
  const archivos = fs.readdirSync(RUTAS.guiones.enEspera).filter((f) => f.endsWith('.json'));
  for (const f of archivos) fs.renameSync(path.join(RUTAS.guiones.enEspera, f), path.join(RUTAS.guiones.pendientes, f));
  console.log(`${archivos.length} guion(es) regresaron a guiones/pendientes/. Corre: npm run fabrica -- --solo-render`);
  process.exit(0);
}

const fichas = fs.readdirSync(RUTAS.faltantes).filter((f) => f.endsWith('.md'));
if (!fichas.length) {
  console.log(tx('No hay piezas faltantes. Todo lo que pidieron los guiones existe en el catálogo.', 'No missing pieces. Everything the scripts asked for exists in the catalog.'));
  process.exit(0);
}
const filas = fichas.map((f) => {
  const txt = fs.readFileSync(path.join(RUTAS.faltantes, f), 'utf8');
  const pedidos = (txt.match(/^- \d{4}-\d{2}-\d{2}/gm) || []).length;
  const estado = txt.match(/^Estado: (.*)$/m)?.[1] ?? '?';
  const que = txt.split('## Qué debe mostrar')[1]?.split('##')[0].trim().split('\n')[0] ?? '';
  return { id: path.basename(f, '.md'), pedidos, estado, que };
}).sort((a, b) => b.pedidos - a.pedidos);

console.log(tx('Piezas que faltan (las más pedidas primero):\n', 'Missing pieces (most requested first):\n'));
for (const r of filas) console.log(`  ${String(r.pedidos).padStart(3)}×  ${r.id}  [${r.estado}]\n        ${r.que}`);
const espera = fs.readdirSync(RUTAS.guiones.enEspera).filter((f) => f.endsWith('.json')).length;
console.log(tx(`\nGuiones esperando estas piezas: ${espera}`, `\nScripts waiting for these pieces: ${espera}`));
console.log(tx('Cómo agregar una pieza: ver FUENTES-DE-PIEZAS.md', 'How to add a piece: ask Claude, or see npm run new-piece'));
