/* Mapa del mundo para noticias (sin internet): fronteras de Natural Earth (world-atlas, dominio público)
 * dibujadas con d3-geo. Los países se piden con su código de 2 letras ("mx", "us"), de 3 ("MEX") o su nombre en español.
 */
// @ts-ignore (sin tipos)
import { geoMercator, geoPath, geoCentroid, geoGraticule10 } from 'd3-geo';
// @ts-ignore (sin tipos)
import { feature } from 'topojson-client';
// @ts-ignore (sin tipos)
import paises from 'i18n-iso-countries';
import es from 'i18n-iso-countries/langs/es.json';
import mundo from 'world-atlas/countries-50m.json';

paises.registerLocale(es);

type Geo = { type: string; id?: string; properties: { name: string }; geometry: any };
const TODOS: Geo[] = (feature(mundo as any, (mundo as any).objects.countries) as any).features;
const POR_ID = new Map<string, Geo>(TODOS.filter((f) => f.id).map((f) => [String(f.id), f]));

const sinAcentos = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').trim();
const ALIAS: Record<string, string> = { 'ee. uu.': 'US', 'ee.uu.': 'US', eeuu: 'US', 'estados unidos': 'US', usa: 'US', uk: 'GB', 'reino unido': 'GB', inglaterra: 'GB', rusia: 'RU', 'corea del sur': 'KR', 'corea del norte': 'KP', iran: 'IR', taiwan: 'TW', 'union europea': 'EU' };

/** Código de 2 letras (en mayúsculas) a partir de lo que mande la IA. */
export const codigoPais = (x?: string): string | null => {
  if (!x) return null;
  const s = String(x).trim();
  if (/^[a-z]{2}$/i.test(s)) return s.toUpperCase();
  if (/^[a-z]{3}$/i.test(s)) return paises.alpha3ToAlpha2(s.toUpperCase()) || null;
  const a = ALIAS[sinAcentos(s)];
  if (a) return a;
  return paises.getAlpha2Code(s, 'es') || paises.getAlpha2Code(s, 'en') || null;
};

export const nombrePais = (x?: string) => {
  const c = codigoPais(x);
  return (c && paises.getName(c, 'es', { select: 'alias' })) || (c && paises.getName(c, 'es')) || x || '';
};

export const geoDePais = (x?: string): Geo | null => {
  const c = codigoPais(x);
  if (!c) return null;
  const num = paises.alpha2ToNumeric(c);
  return (num && POR_ID.get(String(num))) || null;
};

// El polígono más grande del país: sirve para encuadrar y poner la etiqueta (sin Alaska, Hawái, islas lejanas…)
const principal = (g: Geo): Geo => {
  if (g.geometry?.type !== 'MultiPolygon') return g;
  const medida = (p: any) => {
    const r = p[0];
    let a = 0;
    for (let i = 0, j = r.length - 1; i < r.length; j = i++) a += (r[j][0] + r[i][0]) * (r[j][1] - r[i][1]);
    return Math.abs(a);
  };
  const mayor = [...g.geometry.coordinates].sort((a: any, b: any) => medida(b) - medida(a))[0];
  return { ...g, geometry: { type: 'Polygon', coordinates: mayor } };
};

export const centroPais = (x?: string): [number, number] | null => {
  const g = geoDePais(x);
  return g ? geoCentroid(principal(g)) : null;
};

/** Proyección que encuadra los países de `foco` en un cuadro W×H con margen (si no hay foco, el mundo). */
export const encuadre = (foco: string[], W: number, H: number, margen = 0.18) => {
  const geos = foco.map(geoDePais).filter(Boolean).map((g) => principal(g as Geo));
  const p = geoMercator();
  const coleccion = geos.length ? { type: 'FeatureCollection', features: geos } : { type: 'Sphere' };
  p.fitExtent([[W * margen, H * margen], [W * (1 - margen), H * (1 - margen)]], coleccion as any);
  // un país chiquito no se acerca tanto que se pierda dónde está: tope de acercamiento
  // en vertical, varios países lado a lado quedan chiquitos: se acerca un poco más aunque se corten las orillas
  const k = Math.min(p.scale() * (geos.length > 1 ? 1.15 : 1), 2600);
  const centro = p.invert([W / 2, H / 2]) as [number, number];
  return { centro, escala: k };
};

/** Dibuja el mapa con una proyección dada; regresa funciones para colocar cosas encima. */
export const proyeccion = (centro: [number, number], escala: number, W: number, H: number) => {
  const p = geoMercator().center(centro).scale(escala).translate([W / 2, H / 2]).clipExtent([[-20, -20], [W + 20, H + 20]]);
  const ruta = geoPath(p);
  return { p, ruta, punto: (lonlat: [number, number]) => p(lonlat) as [number, number] };
};

export const PAISES = TODOS;
export const RETICULA = geoGraticule10();
