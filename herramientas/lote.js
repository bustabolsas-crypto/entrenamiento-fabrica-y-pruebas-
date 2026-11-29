#!/usr/bin/env node
/**
 * LOTE: hace todos los guiones de una carpeta, uno tras otro (para dejarlo trabajando).
 *   npm run lote                       → produce todo lo de guiones/pendientes/ y mueve cada guion a guiones/hechos/
 *   npm run lote -- --revisar          → solo las hojas de cuadros (rápido), sin mover nada
 *   npm run lote -- otra/carpeta       → otra carpeta
 * Antes de producir, cada guion pasa por las reglas: si tiene fallas graves, se salta y te avisa.
 */
import { tx } from '../fabrica/lib/kit-idioma.js';
import fs from 'fs';
import path from 'path';
import { spawnSync } from 'child_process';

const RAIZ = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const args = process.argv.slice(2);
const soloRevisar = args.includes('--revisar') || args.includes('--review'); // --review en el kit en inglés
const carpeta = path.resolve(RAIZ, args.find((a) => !a.startsWith('--')) || 'guiones/pendientes');
const hechos = path.join(RAIZ, 'guiones', 'hechos');
if (!fs.existsSync(carpeta)) { console.log(tx(`✗ No existe la carpeta ${carpeta}`, `✗ Folder not found: ${carpeta}`)); process.exit(1); }
const guiones = fs.readdirSync(carpeta).filter((f) => f.endsWith('.json')).sort();
if (!guiones.length) { console.log(tx(`No hay guiones en ${path.relative(RAIZ, carpeta)}/`, `No scripts in ${path.relative(RAIZ, carpeta)}/`)); process.exit(0); }

console.log(tx(`🎬 ${guiones.length} guiones en ${path.relative(RAIZ, carpeta)}/ (${soloRevisar ? 'solo hojas' : 'videos completos'})\n`, `🎬 ${guiones.length} scripts in ${path.relative(RAIZ, carpeta)}/ (${soloRevisar ? 'sheets only' : 'full videos'})\n`));
const resumen = [];
for (const [i, f] of guiones.entries()) {
  const ruta = path.join(carpeta, f);
  console.log(`── ${i + 1}/${guiones.length} · ${f}`);
  const reglas = spawnSync(process.execPath, [path.join(RAIZ, 'fabrica', 'agencia', 'revisar-guion.js'), ruta], { encoding: 'utf8' });
  const primera = (reglas.stdout || reglas.stderr || '').split('\n').find((l) => l.trim()) || '';
  if (reglas.status !== 0 || /no pasa/.test(primera)) {
    console.log(tx(`   ✗ saltado: ${primera.trim() || 'el guion tiene un error'}\n     (pídele a Claude: "arregla las fallas graves de ${f}")`, `   ✗ skipped: ${primera.trim() || 'the script has an error'}\n     (ask Claude: "fix the serious issues in ${f}")`));
    resumen.push(tx(`✗ ${f}: no pasó las reglas`, `✗ ${f}: didn't pass the rules`));
    continue;
  }
  const r = spawnSync(process.execPath, [path.join(RAIZ, 'fabrica', 'producir.js'), ruta, ...(soloRevisar ? ['--revisar', '--sin-voz'] : [])], { cwd: RAIZ, stdio: 'inherit' });
  if (r.status !== 0) { resumen.push(tx(`✗ ${f}: falló al hacerlo`, `✗ ${f}: failed to render`)); continue; }
  if (!soloRevisar) { fs.mkdirSync(hechos, { recursive: true }); fs.renameSync(ruta, path.join(hechos, f)); }
  resumen.push(`✓ ${f}`);
}
console.log(`\n${tx('Listo', 'Done')}:\n${resumen.map((l) => '  ' + l).join('\n')}`);
if (!soloRevisar) console.log(tx('Los videos están en output/ y los guiones hechos en guiones/hechos/.', 'The videos are in output/ and the finished scripts in guiones/hechos/.'));
