// Memoria de la agencia: cada video deja una "lección" (el error más grave que encontraron los críticos).
// Las lecciones que más se repiten se le dan a los agentes en los siguientes videos, para que no se repitan.
//
// Dos archivos:
//   contenido/lecciones.json             las fijas (van en git, se editan a mano)
//   contenido/lecciones-aprendidas.json  las que van aprendiendo los críticos solos (se quedan en cada compu,
//                                        no van en git para que nunca traben un `git pull`)
//   contenido/lecciones-equipo.json      las de las OTRAS compus (las baja compartir.js a diario)
//   contenido/lecciones-director.json    las que el director general pulió y repartió (npm run director)
// Una lección que aprendieron varias compus por su cuenta pesa más: es "lo mejor de lo mejor".
import fs from 'fs';
import path from 'path';
import { RUTAS } from '../lib/rutas.js';

const FIJAS = path.join(RUTAS.raiz, 'contenido', 'lecciones.json');
// La agencia en inglés tiene sus propias fijas (escritas en inglés) y solo recibe lecciones marcadas "idioma": "en".
// Una lección sin "idioma" es de la agencia en español. Así un agente nunca recibe instrucciones en el otro idioma.
const FIJAS_EN = path.join(RUTAS.raiz, 'contenido', 'lecciones-en.json');
const fijasDe = (idioma) => (idioma === 'en' ? FIJAS_EN : FIJAS);
const deIdioma = (idioma) => (l) => (l.idioma || 'es') === idioma;
const ARCHIVO = path.join(RUTAS.raiz, 'contenido', 'lecciones-aprendidas.json');
const EQUIPO = path.join(RUTAS.raiz, 'contenido', 'lecciones-equipo.json');
// las que el DIRECTOR GENERAL ya pulió y repartió a todos los equipos (las baja compartir.js de la rama `lecciones`)
const DIRECTOR = path.join(RUTAS.raiz, 'contenido', 'lecciones-director.json');
const MAX = 60;
export const ARCHIVOS = { fijas: FIJAS, fijasEn: FIJAS_EN, aprendidas: ARCHIVO, equipo: EQUIPO, director: DIRECTOR };

const leerArchivo = (f) => { try { return fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : []; } catch { return []; } };
const leer = () => leerArchivo(ARCHIVO);
const palabras = (s) => new Set(String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').split(/[^a-z0-9ñ]+/).filter((w) => w.length > 3));
const parecido = (a, b) => {
  const A = palabras(a);
  const B = palabras(b);
  if (!A.size || !B.size) return 0;
  let comun = 0;
  for (const w of A) if (B.has(w)) comun++;
  return comun / Math.min(A.size, B.size);
};

/** Junta lecciones parecidas de varias compus: suma las veces y cuenta en cuántas compus salió. */
export const juntarLecciones = (lista) => {
  const juntas = [];
  for (const l of lista) {
    const igual = juntas.find((j) => parecido(j.texto, l.texto) >= 0.6);
    if (igual) { igual.veces += l.veces || 1; igual.compus.add(l.compu || 'esta'); igual.fija ||= !!l.fija; }
    else juntas.push({ texto: l.texto, veces: l.veces || 1, compus: new Set([l.compu || 'esta']), fija: !!l.fija });
  }
  return juntas
    .map((j) => ({ ...j, compus: j.compus.size }))
    .sort((a, b) => (b.fija ? 1 : 0) - (a.fija ? 1 : 0) || b.compus - a.compus || b.veces - a.veces);
};

/** Las lecciones más importantes: las fijas, luego las que salieron en más compus, luego las que más se repiten. */
// Cada lección puede ser de una técnica (2d, 3d, 2d+3d, clips) o de todos (sin técnica).
// Un equipo recibe las de todos + las de su técnica.
export const leccionesPara = (n = 12, { tecnica, idioma = 'es' } = {}) =>
  juntarLecciones([
    ...leerArchivo(fijasDe(idioma)).map((l) => ({ ...l, fija: true })),
    ...leerArchivo(DIRECTOR).filter(deIdioma(idioma)).map((l) => ({ ...l, fija: true })),
    ...leer().filter(deIdioma(idioma)), ...leerArchivo(EQUIPO).filter(deIdioma(idioma)),
  ].filter((l) => !tecnica || !l.tecnica || l.tecnica === tecnica))
    .slice(0, n).map((l) => l.texto);

/** Agrega una lección (si ya hay una parecida, solo le suma una vez). */
export const anotarLeccion = (texto, origen = 'critico', { tecnica, idioma = 'es' } = {}) => {
  if (!texto || String(texto).trim().length < 12) return;
  const lista = leer();
  if (leerArchivo(fijasDe(idioma)).some((l) => parecido(l.texto, texto) >= 0.6)) return; // ya es una lección fija
  const igual = lista.find((l) => deIdioma(idioma)(l) && parecido(l.texto, texto) >= 0.6);
  if (igual) { igual.veces += 1; igual.ultima = new Date().toISOString().slice(0, 10); }
  else lista.push({ texto: String(texto).trim(), veces: 1, origen, ...(tecnica ? { tecnica } : {}), ...(idioma !== 'es' ? { idioma } : {}), ultima: new Date().toISOString().slice(0, 10) });
  lista.sort((a, b) => (b.fija ? 1 : 0) - (a.fija ? 1 : 0) || b.veces - a.veces);
  fs.mkdirSync(path.dirname(ARCHIVO), { recursive: true });
  fs.writeFileSync(ARCHIVO, JSON.stringify(lista.slice(0, MAX), null, 2) + '\n');
};
