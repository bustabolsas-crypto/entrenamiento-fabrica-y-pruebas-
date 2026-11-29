#!/usr/bin/env node
// Crea el esqueleto de una pieza nueva (componente + ficha + registro).
//   npm run nueva-pieza -- PuebloConAgua escenario
// Tipos sugeridos: plantilla, escenario, personaje, objeto, efecto, overlay
// Si la pieza estaba en piezas-faltantes/, toma de ahí la descripción.
import { tx } from './lib/kit-idioma.js';
import fs from 'fs';
import path from 'path';
import { RUTAS } from './lib/rutas.js';

const [id, tipo = 'plantilla'] = process.argv.slice(2);
if (!id || !/^[A-Z][A-Za-z0-9]+$/.test(id)) {
  console.error(tx('Uso: npm run nueva-pieza -- NombreEnPascalCase [tipo]', 'Usage: npm run new-piece -- NameInPascalCase [type]'));
  process.exit(1);
}
const carpetaTipo = tipo === 'plantilla' ? 'templates' : `${tipo}s`;
const dirComp = path.join(RUTAS.raiz, 'remotion-app', 'src', carpetaTipo);
const archivoComp = path.join(dirComp, `${id}.tsx`);
const archivoFicha = path.join(RUTAS.catalogo, tipo, `${id}.json`);
if (fs.existsSync(archivoComp) || fs.existsSync(archivoFicha)) {
  console.error(tx(`La pieza ${id} ya existe.`, `The piece ${id} already exists.`));
  process.exit(1);
}

const faltante = path.join(RUTAS.faltantes, `${id}.md`);
const descripcion = fs.existsSync(faltante)
  ? fs.readFileSync(faltante, 'utf8').split('## Qué debe mostrar')[1]?.split('##')[0].trim() ?? ''
  : 'DESCRIBE AQUÍ qué se ve y qué se mueve';

fs.mkdirSync(dirComp, { recursive: true });
fs.writeFileSync(archivoComp, `/* ${id} — ${descripcion}
 * Props: titulo (string), duracionFrames (number), cuenta? (string)
 */
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { getTema } from '../temas';

interface ${id}Props {
  titulo: string;
  duracionFrames: number;
  cuenta?: string;
}

export const ${id} = ({ titulo, duracionFrames, cuenta }: ${id}Props) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const tema = getTema(cuenta);
  const entra = spring({ frame, fps, config: { damping: 14, stiffness: 120 } });
  const sale = interpolate(frame, [duracionFrames - 12, duracionFrames], [1, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });

  return (
    <AbsoluteFill style={{ background: tema.gradiente, opacity: sale, justifyContent: 'center', alignItems: 'center' }}>
      {/* TODO: construir la pieza aquí */}
      <div style={{ color: tema.colorTexto, fontSize: 80, fontWeight: 800, transform: \`scale(\${entra})\` }}>{titulo}</div>
    </AbsoluteFill>
  );
};
`);

fs.mkdirSync(path.dirname(archivoFicha), { recursive: true });
fs.writeFileSync(archivoFicha, JSON.stringify({
  id, tipo,
  descripcion,
  usarPara: 'CUÁNDO debe elegirla la IA',
  props: { titulo: 'string, máx 30 caracteres' },
  ejemplo: { titulo: id },
}, null, 2) + '\n');

// Registrar en registro.ts
let reg = fs.readFileSync(RUTAS.registro, 'utf8');
const importLinea = `import { ${id} } from '../${carpetaTipo}/${id}';\n`;
reg = reg.replace(/(\n\/\/ eslint-disable-next-line[^\n]*\n)?export const PIEZAS/, `${importLinea}$&`);
reg = reg.replace(/(export const PIEZAS[^=]*=\s*\{[\s\S]*?)(\n\};)/, `$1\n  ${id},$2`);
fs.writeFileSync(RUTAS.registro, reg);

if (fs.existsSync(faltante)) {
  fs.writeFileSync(faltante, fs.readFileSync(faltante, 'utf8').replace(/^Estado: .*$/m, 'Estado: EN CONSTRUCCIÓN'));
}
console.log(tx(`Listo:
  componente: ${path.relative(RUTAS.raiz, archivoComp)}
  ficha:      ${path.relative(RUTAS.raiz, archivoFicha)}
  registrada en remotion-app/src/piezas/registro.ts
Siguiente: constrúyela (npm run studio para verla en vivo), llena la ficha y corre npm run catalogo.`, `Done:
  component: ${path.relative(RUTAS.raiz, archivoComp)}
  card:      ${path.relative(RUTAS.raiz, archivoFicha)}
  registered in remotion-app/src/piezas/registro.ts
Next: build it (npm run studio to see it live), fill in the card and run npm run catalog.`));
