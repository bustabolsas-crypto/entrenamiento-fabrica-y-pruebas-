// Baja los modelos 3D gratis (CC0) que usa el cine 3D (Blender) y arma su índice.
// Funciona igual en Windows, Mac y Linux (solo necesita git y node, que ya tienes).
//
//   npm run modelos-cine
//
// Queda en contenido/modelos-cine/ (no se sube a git). El índice es contenido/modelos-cine/indice.json:
//   { "couch": "<ruta>", "muebles/couch": "<ruta>", "shiba": "<ruta>", ... }
import fs from 'fs';
import path from 'path';
import { execFileSync } from 'child_process';
import { fileURLToPath } from 'url';

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DESTINO = path.join(RAIZ, 'contenido', 'modelos-cine');
const REPOS = path.join(DESTINO, '_repos');

// Paquetes CC0 de Kay Lousberg (KayKit) en GitHub. prefijo = cómo se llaman en los guiones.
export const PAQUETES = [
  { repo: 'KayKit-Game-Assets/KayKit-Furniture-Bits-1.0', prefijo: 'muebles', carpetas: ['Assets/gltf'] },
  { repo: 'KayKit-Game-Assets/KayKit-Restaurant-Bits-1.0', prefijo: 'cocina', carpetas: ['Assets/gltf'] },
  { repo: 'KayKit-Game-Assets/KayKit-City-Builder-Bits-1.0', prefijo: 'ciudad', carpetas: ['Assets/gltf'] },
  { repo: 'KayKit-Game-Assets/KayKit-Halloween-Bits-1.0', prefijo: 'halloween', carpetas: ['Assets/gltf'] },
  { repo: 'KayKit-Game-Assets/KayKit-Prototype-Bits-1.0', prefijo: 'prototipo', carpetas: ['Assets/gltf'] },
  { repo: 'KayKit-Game-Assets/KayKit-Character-Pack-Adventures-1.0', prefijo: 'aventureros', carpetas: ['Characters/gltf', 'Assets/gltf'] },
];

const git = (args, cwd) => execFileSync('git', args, { cwd, stdio: ['ignore', 'pipe', 'pipe'], encoding: 'utf8', timeout: 600000 });

const buscar = (dir, ext = /\.(gltf|glb)$/i, out = []) => {
  if (!fs.existsSync(dir)) return out;
  for (const f of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, f.name);
    if (f.isDirectory()) buscar(p, ext, out);
    else if (ext.test(f.name)) out.push(p);
  }
  return out;
};

export const bajarModelosCine = async ({ silencioso = false } = {}) => {
  const decir = (m) => { if (!silencioso) console.log(m); };
  fs.mkdirSync(REPOS, { recursive: true });
  const indice = {};
  const relativo = (p) => path.relative(DESTINO, p).split(path.sep).join('/');

  // 1. KayKit desde GitHub
  for (const p of PAQUETES) {
    const nombre = p.repo.split('/')[1];
    const dir = path.join(REPOS, nombre);
    if (!fs.existsSync(path.join(dir, '.git'))) {
      decir(`⬇ ${nombre}...`);
      try { git(['clone', '-q', '--depth', '1', `https://github.com/${p.repo}.git`, dir]); }
      catch (e) { decir(`  ⚠ no pude bajar ${nombre}: ${String(e.message).split('\n')[0]}`); continue; }
    }
    for (const c of p.carpetas) {
      const base = buscar(dir).filter((f) => f.split(path.sep).join('/').includes(`/${c}/`));
      for (const f of base) {
        const corto = path.basename(f).replace(/\.(gltf|glb)$/i, '');
        indice[`${p.prefijo}/${corto}`] = relativo(f);
        if (!indice[corto]) indice[corto] = relativo(f);
      }
    }
  }

  // 2. Los 222 modelos low poly (animales, personas, coches...) que ya vienen con npm install, descomprimidos para Blender
  const origen = path.join(RAIZ, 'node_modules', '@netforge', 'asset-library-files', 'library', 'lowpoly');
  const salidaLow = path.join(DESTINO, 'lowpoly');
  fs.mkdirSync(salidaLow, { recursive: true });
  if (fs.existsSync(origen)) {
    const { descomprimirGlb } = await import('./descomprimir-glb.mjs');
    let n = 0;
    for (const f of fs.readdirSync(origen).filter((x) => x.endsWith('.glb'))) {
      const dest = path.join(salidaLow, f);
      if (!fs.existsSync(dest)) { await descomprimirGlb(path.join(origen, f), dest); n++; }
      const corto = f.replace(/\.glb$/, '');
      indice[`lowpoly/${corto}`] = relativo(dest);
      indice[corto] = relativo(dest); // los animales y personas ganan el nombre corto
    }
    if (n) decir(`✓ ${n} modelos low poly listos para Blender`);
  } else decir('  ⚠ falta node_modules/@netforge/asset-library-files (corre npm install)');

  fs.writeFileSync(path.join(DESTINO, 'indice.json'), JSON.stringify(indice, null, 1) + '\n');
  fs.writeFileSync(path.join(DESTINO, 'LICENCIAS.txt'), 'Todos los modelos son CC0 (dominio público):\n- KayKit, de Kay Lousberg (www.kaylousberg.com)\n- Quaternius (quaternius.com) y Kenney (kenney.nl), vía @netforge/asset-library-files\n');
  decir(`✓ ${Object.keys(indice).length} nombres en contenido/modelos-cine/indice.json`);
  return indice;
};

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await bajarModelosCine();
