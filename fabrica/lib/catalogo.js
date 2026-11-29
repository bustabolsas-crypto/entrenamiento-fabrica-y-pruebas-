// Lee las fichas del catálogo (catalogo/<tipo>/<Id>.json) y las compara contra el registro de Remotion.
import fs from 'fs';
import path from 'path';
import { RUTAS } from './rutas.js';

export const leerFichas = () => {
  const piezas = [];
  for (const tipo of fs.readdirSync(RUTAS.catalogo)) {
    const dir = path.join(RUTAS.catalogo, tipo);
    if (!fs.statSync(dir).isDirectory()) continue;
    for (const f of fs.readdirSync(dir).filter((x) => x.endsWith('.json')).sort()) {
      const ficha = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));
      if (ficha.id !== path.basename(f, '.json')) {
        throw new Error(`La ficha ${tipo}/${f} tiene id "${ficha.id}"; debe llamarse igual que el archivo.`);
      }
      piezas.push({ tipo, ...ficha });
    }
  }
  return piezas;
};

export const idsRegistrados = () => {
  const src = fs.readFileSync(RUTAS.registro, 'utf8');
  const bloque = src.match(/export const PIEZAS[^=]*=\s*\{([\s\S]*?)\};/)?.[1] ?? '';
  return bloque.split(/[\s,]+/).map((s) => s.split(':')[0].trim()).filter((s) => /^[A-Za-z]\w*$/.test(s));
};

// Escribe catalogo/_indice.json (lo usan el Studio y el generador de guiones) y devuelve diferencias.
export const construirIndice = () => {
  const fichas = leerFichas();
  const registrados = new Set(idsRegistrados());
  const conFicha = new Set(fichas.map((f) => f.id));
  const sinComponente = fichas.filter((f) => !registrados.has(f.id)).map((f) => f.id);
  const sinFicha = [...registrados].filter((id) => !conFicha.has(id));
  const indice = { generado: new Date().toISOString(), piezas: fichas.filter((f) => registrados.has(f.id)) };
  fs.writeFileSync(RUTAS.indiceCatalogo, JSON.stringify(indice, null, 2) + '\n');
  return { indice, sinComponente, sinFicha };
};

export const cargarIndice = () => {
  if (!fs.existsSync(RUTAS.indiceCatalogo)) return construirIndice().indice;
  return JSON.parse(fs.readFileSync(RUTAS.indiceCatalogo, 'utf8'));
};

// Texto compacto del catálogo para el prompt de la IA.
export const catalogoParaPrompt = (indice) =>
  indice.piezas
    .filter((p) => !p.interna) // piezas que usa la fábrica sola (ej. MiniaturaYT), no van en guiones
    .map((p) => `- ${p.id} (${p.tipo}): ${p.descripcion}\n  Úsala para: ${p.usarPara}\n  props: ${JSON.stringify(p.props)}${p.modelos ? `\n  modelos que existen: ${JSON.stringify(p.modelos)}` : ''}`)
    .join('\n');
