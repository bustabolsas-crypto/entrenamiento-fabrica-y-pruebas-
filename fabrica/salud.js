#!/usr/bin/env node
/**
 * Chequeo de salud de la fábrica: ¿arranca Remotion y se dibujan las piezas?
 *   npm run salud                       → empaqueta y dibuja 1 cuadro de prueba (~1 min)
 *   npm run salud -- --cambios origin/main → además, 1 cuadro con el ejemplo de cada pieza que cambió contra esa rama
 *                                          (lo usa GitHub en cada PR antes de darle merge solo)
 * Sale con código 1 si algo truena. No gasta IA.
 */
import { tx } from './lib/kit-idioma.js';
import fs from 'fs';
import path from 'path';
import { execFileSync } from 'child_process';
import { bundle } from '@remotion/bundler';
import { renderStill, selectComposition } from '@remotion/renderer';
import { RUTAS, log } from './lib/rutas.js';
import { construirIndice } from './lib/catalogo.js';
import { resolverIconos } from './lib/recursos.js';

const args = process.argv.slice(2);
const i = args.indexOf('--cambios');
const base = i !== -1 ? args[i + 1] : null;
const salida = path.join(RUTAS.raiz, 'output', 'salud');
fs.mkdirSync(salida, { recursive: true });
const browserExecutable = process.env.NAVEGADOR || null;
const chromiumOptions = { gl: process.env.GL || 'swangle' };

const fallas = [];
const { indice, sinComponente, sinFicha } = construirIndice();
if (sinComponente?.length) fallas.push(`fichas sin componente: ${sinComponente.join(', ')}`);
if (sinFicha?.length) log(tx(`(piezas sin ficha: ${sinFicha.join(', ')})`, `(pieces with no card: ${sinFicha.join(', ')})`));

// qué piezas cambiaron en este PR (fichas o componentes)
let piezas = [];
if (base) {
  const cambios = execFileSync('git', ['diff', '--name-only', `${base}...HEAD`], { cwd: RUTAS.raiz, encoding: 'utf8' }).split('\n').filter(Boolean);
  const ids = new Set(cambios.filter((f) => /^catalogo\/.+\.json$/.test(f) && !f.endsWith('_indice.json')).map((f) => path.basename(f, '.json')));
  for (const p of indice.piezas) if (cambios.some((f) => f.endsWith(`/${p.id}.tsx`))) ids.add(p.id);
  piezas = indice.piezas.filter((p) => ids.has(p.id) && p.ejemplo);
  log(tx(`Piezas que cambiaron: ${piezas.map((p) => p.id).join(', ') || '(ninguna)'}`, `Pieces that changed: ${piezas.map((p) => p.id).join(', ') || '(none)'}`));
}

let serveUrl;
try {
  log(tx('Empaquetando Remotion...', 'Bundling Remotion...'));
  serveUrl = await bundle({ entryPoint: RUTAS.entrada, publicDir: RUTAS.public, enableCaching: false }); // sin caché: con caché a veces probaba la versión vieja
} catch (e) {
  console.error(tx(`✗ Remotion no empaqueta: ${e.message}`, `✗ Remotion won't bundle: ${e.message}`));
  process.exit(1);
}

const probar = async (nombre, escenas, horizontal) => {
  resolverIconos(escenas);
  const inputProps = { cuenta: 'datos_que_no_sabias', escenas, palabras: [], subtitulos: false, estiloSubtitulos: 'ninguno', duracionFrames: 45, ...(horizontal ? { formato: 'horizontal' } : {}) };
  try {
    const id = horizontal ? 'VideoHorizontal' : 'VideoFabrica';
    const composition = await selectComposition({ serveUrl, id, inputProps, browserExecutable, chromiumOptions });
    await renderStill({ composition, serveUrl, output: path.join(salida, `${nombre}.png`), frame: 30, inputProps, browserExecutable, chromiumOptions, scale: 0.25, timeoutInMilliseconds: 60000 });
    log(`  ✓ ${nombre}`);
  } catch (e) {
    // el ejemplo pide un archivo que no está en esta compu (un clip, un fondo): eso no es que la pieza esté rota
    if (/status code of 404/.test(e.message)) { log(tx(`  ~ ${nombre}: su ejemplo usa un archivo que aquí no existe (no cuenta como falla)`, `  ~ ${nombre}: its example uses a file that doesn't exist here (not counted as a failure)`)); return; }
    fallas.push(`${nombre}: ${String(e.message).split('\n')[0]}`);
    log(`  ✗ ${nombre}: ${String(e.message).split('\n')[0]}`);
  }
};

await probar('basico', [{ pieza: 'TextoCinetico', inicio: 0, duracion: 45, transicion: 'corte', props: { frase: 'Prueba de salud' } }], false);
for (const p of piezas) {
  const horizontal = (p.formatos || ['vertical']).includes('horizontal') && !(p.formatos || []).includes('vertical');
  await probar(p.id, [{ pieza: p.id, inicio: 0, duracion: 45, transicion: 'corte', props: JSON.parse(JSON.stringify(p.ejemplo)) }], horizontal);
}

if (fallas.length) {
  console.error(tx(`\n✗ La fábrica NO está sana:\n- ${fallas.join('\n- ')}`, `\n✗ The factory is NOT healthy:\n- ${fallas.join('\n- ')}`));
  process.exit(1);
}
log(tx('✓ La fábrica está sana', '✓ The factory is healthy'));
