// CATÁLOGO DE FORMATOS = la base (contenido/formatos.json, en git, se edita a mano)
//                      + lo vivo (contenido/formatos-vivos.json: formatos nuevos y fuerza actualizada por `npm run tendencias`).
// Lo vivo NO va en git (así nunca traba un `git pull`): lo reparte el director general por la rama `lecciones`
// y cada compu lo baja con compartir-lecciones. Igual con contenido/temas-calientes.json.
import fs from 'fs';
import path from 'path';
import { RUTAS } from './rutas.js';

export const ARCH_FORMATOS = path.join(RUTAS.raiz, 'contenido', 'formatos.json');
export const ARCH_VIVOS = path.join(RUTAS.raiz, 'contenido', 'formatos-vivos.json');
export const ARCH_TEMAS = path.join(RUTAS.raiz, 'contenido', 'temas-calientes.json');
// EE. UU. (cuentas en inglés): sus propios temas calientes; los formatos son los mismos (la estructura no tiene idioma)
export const ARCH_TEMAS_EN = path.join(RUTAS.raiz, 'contenido', 'temas-calientes-en.json');
export const archTemas = (idioma = 'es') => (idioma === 'en' ? ARCH_TEMAS_EN : ARCH_TEMAS);
const leer = (f, def) => { try { return fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : def; } catch { return def; } };

export const leerVivos = () => leer(ARCH_VIVOS, { nuevos: [], cambios: {} });
export const guardarVivos = (v) => fs.writeFileSync(ARCH_VIVOS, JSON.stringify(v, null, 1) + '\n');

/** Todos los formatos: la base con sus cambios vivos + los nuevos. */
export const cargarFormatos = () => {
  const base = leer(ARCH_FORMATOS, { formatos: [] }).formatos;
  const { nuevos = [], cambios = {} } = leerVivos();
  const todos = [...base, ...nuevos.filter((n) => !base.some((b) => b.id === n.id))];
  return todos.map((f) => (cambios[f.id] ? { ...f, ...cambios[f.id] } : f));
};

/** Temas que se vieron pegando en los últimos `dias` días (los de México, o los de EE. UU. con idioma "en"). */
export const temasCalientes = (dias = 7, idioma = 'es') =>
  leer(archTemas(idioma), []).filter((x) => (Date.now() - new Date(x.visto).getTime()) / 86400000 <= dias).map((x) => x.tema);

/**
 * Formatos para un idioma. Cada mercado tiene lo suyo:
 *  - "mercado": "us" = solo lo vio pegar en EE. UU. (va a cuentas en inglés); "mx" = solo México; sin "mercado" = los dos.
 *  - en inglés se usa lo que midió la búsqueda de EE. UU. (fuerzaEn, vistoEn) y el gancho en inglés (ganchoEn).
 */
export const formatosPara = (idioma = 'es') => cargarFormatos()
  .filter((f) => !f.mercado || f.mercado === (idioma === 'en' ? 'us' : 'mx'))
  .map((f) => (idioma === 'en'
    ? { ...f, fuerza: f.fuerzaEn ?? f.fuerza, visto: f.vistoEn ?? (f.mercado === 'us' ? f.visto : undefined), gancho: f.ganchoEn || (f.mercado === 'us' ? f.gancho : '') }
    : f));

// técnica de un estilo: así un formato pensado para 3D no le toca a una cuenta 2D
const TECNICA_3D = ['cine3d', 'lowpoly3d', 'juguete3d', 'plastilina3d', 'caricatura3d'];
export const tecnicaDeEstilo = (estilo) => (estilo === 'clips' ? 'clips' : TECNICA_3D.includes(estilo) ? '3d' : '2d');

/** Dónde va una cuenta en la pirámide: su técnica (por sus estilos) y su rama (por sus géneros u objetivo). */
export const ubicarCuenta = (c, org) => {
  const pesos = c.estilos && Object.keys(c.estilos).length ? c.estilos : { [c.estilo || 'basico']: 1 };
  const porTecnica = {};
  for (const [e, p] of Object.entries(pesos)) { const t = tecnicaDeEstilo(e); porTecnica[t] = (porTecnica[t] || 0) + p; }
  const tecnica = c.tecnica || Object.entries(porTecnica).sort((a, b) => b[1] - a[1])[0]?.[0] || '2d';
  const objetivo = c.objetivo || 'vistas';
  const rama = c.rama
    || org.ramas.find((r) => r.objetivo && r.objetivo === objetivo)?.id
    || org.ramas.find((r) => (r.generos || []).some((g) => (c.generos || []).includes(g)))?.id
    || 'sin_rama';
  return { tecnica, rama };
};
