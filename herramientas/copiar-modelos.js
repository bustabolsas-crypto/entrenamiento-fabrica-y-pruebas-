// Copia los modelos 3D gratis (CC0) del paquete @netforge/asset-library-files a remotion-app/public/modelos.
// Corre solo después de `npm install` (postinstall). Los modelos no se suben a git: se bajan con npm.
import { KIT_EN } from '../fabrica/lib/kit-idioma.js';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);
let origen;
try {
  origen = path.join(path.dirname(require.resolve('@netforge/asset-library-files/package.json')), 'library');
} catch {
  console.log(KIT_EN ? '[models] @netforge/asset-library-files is not installed; skipping the copy' : '[modelos] no está instalado @netforge/asset-library-files; me salto la copia');
  process.exit(0);
}
const destino = path.join(raiz, 'remotion-app/public/modelos');
for (const carpeta of ['lowpoly', 'voxel']) {
  const de = path.join(origen, carpeta);
  if (!fs.existsSync(de)) continue;
  fs.mkdirSync(path.join(destino, carpeta), { recursive: true });
  for (const f of fs.readdirSync(de)) if (f.endsWith('.glb')) fs.copyFileSync(path.join(de, f), path.join(destino, carpeta, f));
}
// Efectos de sonido de juego (Kenney, CC0) → public/sfx/juego-<nombre>.ogg
const sfxOrigen = path.join(origen, 'audio', 'sfx');
if (fs.existsSync(sfxOrigen)) {
  const sfxDestino = path.join(raiz, 'remotion-app/public/sfx');
  fs.mkdirSync(sfxDestino, { recursive: true });
  for (const f of fs.readdirSync(sfxOrigen)) if (f.endsWith('.ogg')) fs.copyFileSync(path.join(sfxOrigen, f), path.join(sfxDestino, `juego-${f.replace(/_/g, '-')}`));
}
const aviso = path.join(origen, '..', 'NOTICE');
if (fs.existsSync(aviso)) fs.copyFileSync(aviso, path.join(destino, 'LICENCIAS.txt'));
console.log(KIT_EN ? '[models] ready in remotion-app/public/modelos' : '[modelos] listos en remotion-app/public/modelos');
