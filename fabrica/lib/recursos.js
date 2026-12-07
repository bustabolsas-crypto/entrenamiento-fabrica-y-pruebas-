// Recursos gratis ya hechos: íconos (13,600) de tres colecciones que se bajan con npm.
//   fluent  → @iconify-json/fluent-emoji-flat (MIT, a color, plano)
//   noto    → @iconify-json/noto (Apache 2.0, a color, emoji de Google)
//   tabler  → @iconify-json/tabler (MIT, de línea, toma el color que le pidas)
//   bandera → @iconify-json/flag (MIT): "bandera:mx", "bandera:us", "bandera:jp"... (código de país)
// Agregados el 5 dic 2026 (56,833 íconos en total, todos MIT o Apache 2.0, sin atribución obligatoria):
//   emoji → fluent-emoji (MIT, a color con degradado) · fx → fxemoji (Apache) · notov1 → noto-v1 (Apache)
//   color → flat-color-icons (MIT) · park → icon-park (Apache) · mdi → Material Design Icons (Apache)
//   ph → Phosphor (MIT) · ms → material-symbols (Apache)   (los últimos tres son de línea: toman el color)
//
// En el guion cualquier objeto puede llevar `"icono": "pizza"` (o "cohete", o "noto:rocket").
// Antes de renderizar, resolverIconos() busca el dibujo y lo mete como `iconoSvg`.
// Si no existe, queda anotado en piezas-faltantes/iconos.md (no se inventa otro).
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { getIconData, iconToSVG, iconToHTML, replaceIDs } from '@iconify/utils';
import { RUTAS } from './rutas.js';

const require = createRequire(import.meta.url);
const SETS = { fluent: 'fluent-emoji-flat', noto: 'noto', tabler: 'tabler', bandera: 'flag', emoji: 'fluent-emoji', fx: 'fxemoji', notov1: 'noto-v1', color: 'flat-color-icons', park: 'icon-park', mdi: 'mdi', ph: 'ph', ms: 'material-symbols' };
// Orden de búsqueda sin prefijo: primero los de color (se ven mejor en video), al final los de línea
const ORDEN = ['fluent', 'noto', 'emoji', 'fx', 'notov1', 'color', 'park', 'tabler', 'mdi', 'ph', 'ms'];
const cache = {};
const coleccion = (k) => (cache[k] ??= require(`@iconify-json/${SETS[k]}/icons.json`));

let diccionario = null;
const traducir = (palabra) => {
  diccionario ??= JSON.parse(fs.readFileSync(path.join(RUTAS.raiz, 'contenido/biblioteca/iconos-es.json'), 'utf8'));
  return diccionario[palabra] ?? null;
};

const limpiar = (s) => s.trim().toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[\s_]+/g, '-');

const armar = (data, set, nombre) => {
  const r = iconToSVG(data, { height: 'auto' });
  return { set, nombre, svg: iconToHTML(replaceIDs(r.body, `${set}-${nombre}-`), r.attributes) };
};

/** Busca un ícono por nombre (inglés o español). Regresa { set, nombre, svg } o null. */
export function buscarIcono(pedido, { exacto = false } = {}) {
  if (!pedido || typeof pedido !== 'string') return null;
  let [pref, nombre] = pedido.includes(':') ? pedido.split(':') : [null, pedido];
  nombre = limpiar(nombre);
  if (pref === 'bandera' && !nombre.includes('-')) nombre += '-4x3';
  const orden = pref && SETS[pref] ? [pref] : ORDEN;
  // plural en español → singular ("llaves" → "llave", "flores" → "flor"): la IA casi siempre escribe en plural
  const singular = nombre.endsWith('es') && nombre.length > 4 ? [nombre.slice(0, -1), nombre.slice(0, -2)] : nombre.endsWith('s') && nombre.length > 3 ? [nombre.slice(0, -1)] : [];
  const candidatos = [...new Set([nombre, traducir(nombre), ...singular.flatMap((s) => [traducir(s), s])].filter(Boolean))];
  // Primero los dibujos propios (contenido/iconos-propios/*.svg, sí se suben a git): lo que no existía en las colecciones
  if (!pref || pref === 'propio')
    for (const n of candidatos) {
      const archivo = path.join(RUTAS.raiz, 'contenido/iconos-propios', `${n}.svg`);
      if (fs.existsSync(archivo)) return { set: 'propio', nombre: n, svg: fs.readFileSync(archivo, 'utf8').replace(/<!--[\s\S]*?-->/g, '').trim() };
    }
  for (const k of orden)
    for (const n of candidatos) {
      const d = getIconData(coleccion(k), n);
      if (d) return armar(d, k, n);
    }
  if (exacto) return null;
  // Aproximado: "money" encuentra "money-bag", "car" encuentra "automobile" no (para eso está el diccionario)
  for (const n of candidatos)
    for (const k of orden) {
      const nombres = Object.keys(coleccion(k).icons);
      const n2 = nombres.find((x) => x === `${n}s` || x.startsWith(`${n}-`)) ?? nombres.find((x) => x.split('-').includes(n));
      if (n2) return armar(getIconData(coleccion(k), n2), k, n2);
    }
  return null;
}

/** Recorre props y stickers de cada escena: a todo objeto con `icono` le agrega `iconoSvg`. */
// Lo que trae en la mano cada acción de un personaje si el guion no dice otra cosa
const OBJETO_DE_ACCION = { martillar: 'hammer', medir: 'ruler', tocar: 'accordion', escribir: 'pencil', comer: 'sandwich', barrer: 'broom', llamar: 'phone', leer: 'book', arreglar: 'wrench' };

export function resolverIconos(escenas) {
  const faltan = new Set();
  const visitar = (v) => {
    if (Array.isArray(v)) return v.forEach(visitar);
    if (!v || typeof v !== 'object') return;
    if (typeof v.accion === 'string' && !v.sostiene && OBJETO_DE_ACCION[v.accion]) v.sostiene = { icono: OBJETO_DE_ACCION[v.accion] };
    if (typeof v.icono === 'string' && !v.iconoSvg) {
      const r = buscarIcono(v.icono);
      if (r) v.iconoSvg = r.svg;
      else faltan.add(v.icono);
    }
    Object.values(v).forEach(visitar);
  };
  for (const e of escenas) {
    visitar(e.props);
    visitar(e.stickers);
    visitar(e.apariciones);
  }
  if (faltan.size) {
    const archivo = path.join(RUTAS.raiz, 'piezas-faltantes/iconos.md');
    fs.mkdirSync(path.dirname(archivo), { recursive: true });
    const previo = fs.existsSync(archivo) ? fs.readFileSync(archivo, 'utf8') : '# Íconos que se pidieron y no existen\n\nBúscalos con otro nombre (en inglés) o dibújalos.\n\n';
    const nuevos = [...faltan].filter((f) => !previo.includes(`- ${f}\n`));
    fs.writeFileSync(archivo, previo + nuevos.map((f) => `- ${f}\n`).join(''));
  }
  return [...faltan];
}
