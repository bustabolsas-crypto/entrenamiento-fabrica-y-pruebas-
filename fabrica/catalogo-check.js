#!/usr/bin/env node
// Revisa que cada pieza tenga componente + ficha, y regenera catalogo/_indice.json.
import { tx } from './lib/kit-idioma.js';
import fs from 'fs';
import path from 'path';
import { construirIndice } from './lib/catalogo.js';
import { cargarConfig } from './lib/cuentas.js';
import { revisarEstilosCuentas } from './lib/elegir.js';
import { RUTAS } from './lib/rutas.js';

const { indice, sinComponente, sinFicha } = construirIndice();
const porTipo = {};
for (const p of indice.piezas) (porTipo[p.tipo] ||= []).push(p.id);
console.log(tx(`Catálogo: ${indice.piezas.length} piezas listas`, `Catalog: ${indice.piezas.length} pieces ready`));
// en el kit en inglés, el tipo con nombre en inglés (la carpeta sigue en español)
const TIPOS_EN = { cine: '3D cinema', clips: 'clips', curso: 'course', diagramas: 'diagrams', documental: 'documentary', escenarios: 'sets', historias: 'stories', iso: 'isometric', looks: 'looks', mundo: 'worlds', noticias: 'news', personas: 'people', pizarron: 'whiteboard', plantillas: 'templates', plantilla: 'templates', recursos: 'objects', techui: 'tech UI', tres: '3D' };
for (const [tipo, ids] of Object.entries(porTipo)) console.log(`  ${tx(tipo, TIPOS_EN[tipo] || tipo)} (${ids.length}): ${ids.join(', ')}`);
if (sinComponente.length) console.log(tx(`\n⚠ Fichas sin componente registrado: ${sinComponente.join(', ')}\n  → impórtalas en remotion-app/src/piezas/registro.ts`, `\n⚠ Catalog cards with no registered component: ${sinComponente.join(', ')}\n  → import them in remotion-app/src/piezas/registro.ts`));
if (sinFicha.length) console.log(tx(`\n⚠ Componentes sin ficha: ${sinFicha.join(', ')}\n  → crea catalogo/<tipo>/<Id>.json (sin ficha, la IA no sabe que existen)`, `\n⚠ Components with no card: ${sinFicha.join(', ')}\n  → create catalogo/<type>/<Id>.json (without a card, the AI doesn't know they exist)`));
// Estilos: que sus piezas existan y que las cuentas usen estilos que existen
const ids = new Set(indice.piezas.map((p) => p.id));
const problemas = revisarEstilosCuentas(cargarConfig());
for (const e of fs.readdirSync(path.join(RUTAS.raiz, 'estilos'))) {
  const f = path.join(RUTAS.raiz, 'estilos', e, 'estilo.json');
  if (!fs.existsSync(f)) continue;
  for (const p of JSON.parse(fs.readFileSync(f, 'utf8')).piezas || []) if (!ids.has(p)) problemas.push(`estilo ${e}: la pieza "${p}" no existe`);
}
if (problemas.length) console.log(`\n⚠ ${tx('Estilos', 'Styles')}:\n  ${problemas.join('\n  ')}`);
if (sinComponente.length || sinFicha.length || problemas.length) process.exit(1);
console.log(tx('\nTodo cuadra.', '\nEverything checks out.'));
