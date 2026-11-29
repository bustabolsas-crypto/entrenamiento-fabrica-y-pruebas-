// Revisa que el cine 3D (Blender) funcione en esta compu y hace una imagen de prueba.
//   npm run cine-probar
import path from 'path';
import fs from 'fs';
import { encontrarBlender, renderEscena, COMO_INSTALAR } from '../fabrica/lib/blender.js';
import { RUTAS } from '../fabrica/lib/rutas.js';

const b = encontrarBlender();
if (!b) { console.log(COMO_INSTALAR); process.exit(1); }
console.log(`✓ Blender encontrado (${b.tipo === 'app' ? b.exe : 'módulo bpy de Python'})`);
const spec = {
  escenario: 'lavanderia', duracionSeg: 2, camara: 'deslizar',
  actores: [{ id: 'mama', modelo: 'shiba', alto: 0.5, color: '#b5652f', en: [-0.2, 0.1], mira: 90, anim: 'acostado' },
    { id: 'cachorro', modelo: 'shiba', alto: 0.16, color: '#2b2b30', en: [0.4, 0.2], ir: [0.1, -0.05] }],
  objetos: [{ modelo: 'apple', en: [1.4, 1.0], cae: true, aparece: 0.3 }],
};
const t0 = Date.now();
for (const motor of [process.env.CINE_MOTOR || 'eevee', 'cycles']) {
  try {
    const r = await renderEscena(spec, { modo: 'cuadros', cuadros: [40], escala: 0.5, motor, muestras: 16 });
    const png = Object.values(r)[0];
    const destino = path.join(RUTAS.output, 'cine-prueba.png');
    fs.mkdirSync(RUTAS.output, { recursive: true });
    fs.copyFileSync(png, destino);
    console.log(`✓ Imagen de prueba (${motor}) en ${path.relative(RUTAS.raiz, destino)} en ${((Date.now() - t0) / 1000).toFixed(0)} s`);
    if (motor === 'eevee') console.log('  Tip: pon CINE_MOTOR=eevee en tu .env para que los videos salgan más rápido.');
    process.exit(0);
  } catch (e) {
    console.log(`✗ ${motor} no funcionó: ${String(e.message).split('\n').slice(0, 4).join(' | ')}`);
  }
}
process.exit(1);
