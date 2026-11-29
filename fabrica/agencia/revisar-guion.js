// Revisa un guion con las reglas medibles (sin IA) y muestra qué haría el director automático.
//   npm run revisar-guion -- guiones/pendientes/mi-guion.json
import { tx } from '../lib/kit-idioma.js';
import { leerGuion } from '../lib/leer-guion.js';
import fs from 'fs';
import { revisarReglas, resumenFallas } from './reglas.js';
import { dirigir } from './director-auto.js';

const archivo = process.argv[2];
if (!archivo) { console.log(tx('Uso: npm run revisar-guion -- <guion.json>', 'Usage: npm run check-script -- <script.json>')); process.exit(1); }
const g = leerGuion(archivo);
const r = revisarReglas(g, { duracion: g.duracion });
console.log(tx(`Puntaje: ${r.puntaje}/100 ${r.aprobado ? '✅ aprobado' : '❌ no pasa'} · ~${r.segundos} s · ${g.escenas.length} escenas`, `Score: ${r.puntaje}/100 ${r.aprobado ? '✅ approved' : '❌ does not pass'} · ~${r.segundos} s · ${g.escenas.length} scenes`));
if (r.fallas.length) console.log(resumenFallas(r));
const d = dirigir(g);
const r2 = revisarReglas(d.guion, { duracion: g.duracion });
console.log(tx(`\nCon el director automático: ${d.guion.escenas.length} tomas · ${r2.puntaje}/100`, `\nWith the auto director: ${d.guion.escenas.length} shots · ${r2.puntaje}/100`));
d.notas.forEach((n) => console.log(`  · ${n}`));
