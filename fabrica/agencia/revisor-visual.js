// Revisor visual: mira los cuadros YA DIBUJADOS de cada escena (antes del render completo).
//  1. Mide con código: escenas oscuras, vacías o quietas (los 3 cuadros casi iguales).
//  2. Le enseña cada escena a la IA (con visión) para revisar: coincide con la voz, texto legible, nada encimado...
//  3. Regresa arreglos concretos (props o pieza) que se aplican solos.
import { execFileSync } from 'child_process';
import { BIN } from '../lib/rutas.js';
import { pedirJSON } from '../lib/llm.js';
import { validarGuion } from '../lib/guion.js';
import { promptsPara } from './prompts.js';
import { idiomaDelGuion } from '../lib/idioma.js';

// Imagen → pixeles grises chiquitos (48 px de ancho) usando ffmpeg (sin librerías extra)
const grises = (png) => {
  const buf = execFileSync(BIN.ffmpeg, ['-loglevel', 'error', '-i', png, '-vf', 'scale=48:86,format=gray', '-f', 'rawvideo', '-'], { maxBuffer: 1 << 20 });
  return Uint8Array.from(buf);
};
const estadistica = (px) => {
  const n = px.length;
  let s = 0;
  for (const v of px) s += v;
  const media = s / n;
  let q = 0;
  for (const v of px) q += (v - media) ** 2;
  return { media, desviacion: Math.sqrt(q / n) };
};
const diferencia = (a, b) => {
  let d = 0;
  for (let i = 0; i < Math.min(a.length, b.length); i++) d += Math.abs(a[i] - b[i]);
  return d / Math.min(a.length, b.length);
};

/** filas: [[cuadroInicio, cuadroMitad, cuadroFinal], ...] por escena → lista de hechos medidos. */
export const medirCuadros = (filas) => {
  const hechos = [];
  const porEscena = [];
  filas.forEach((cuadros, i) => {
    const px = cuadros.map(grises);
    const est = px.map(estadistica);
    const mov = Math.max(diferencia(px[0], px[1]), diferencia(px[1], px[2]));
    const malas = [];
    if (est.every((e) => e.media < 22)) malas.push('muy oscura');
    if (est.every((e) => e.desviacion < 12)) malas.push('casi vacía (pantalla plana)');
    if (mov < 1.2) malas.push('quieta (los 3 cuadros casi iguales)');
    if (malas.length) hechos.push(`escena ${i + 1}: ${malas.join(', ')}`);
    porEscena.push({ escena: i + 1, movimiento: Math.round(mov * 10) / 10, malas });
  });
  return { hechos, porEscena };
};

export const revisarVisual = async ({ guion, filas, indice }) => {
  const { hechos, porEscena } = medirCuadros(filas.map((f) => f.cuadros));
  // el revisor ve los cuadros en el idioma del video (en inglés además marca cualquier palabra en español: "ingles")
  const idioma = idiomaDelGuion(guion);
  const P = promptsPara(idioma);
  const r = await pedirJSON(P.promptRevisorVisual({ indice }), P.pedidoRevisorVisual(guion, hechos), {
    rol: 'visual', imagenes: filas.map((f) => f.imagen), temperatura: 0.2,
  });
  const escenas = Array.isArray(r.escenas) ? r.escenas : [];
  const checks = ['coincide', 'legible', 'limpio', 'vivo', 'lleno', ...(idioma === 'en' ? ['ingles'] : [])];
  let si = 0;
  let total = 0;
  for (const e of escenas) for (const c of checks) if (typeof e[c] === 'boolean') { total++; if (e[c]) si++; }
  // las mediciones de código pesan aunque la IA no las vea
  const castigo = porEscena.reduce((s, e) => s + e.malas.length * 4, 0);
  const puntaje = Math.max(0, Math.round((total ? (si / total) * 100 : 70) - castigo));
  const cambios = escenas.filter((e) => e.arreglo && (e.arreglo.pieza || (e.arreglo.props && Object.keys(e.arreglo.props).length)) && checks.some((c) => e[c] === false))
    .map((e) => ({ escena: Number(e.escena), problema: e.problema, ...e.arreglo }));
  return { puntaje, cambios, problemas: escenas.filter((e) => e.problema).map((e) => `escena ${e.escena}: ${e.problema}`).concat(hechos), leccion: r.leccion, medidas: porEscena };
};

/** Aplica arreglos al guion. Un arreglo que deja la escena inválida (props obligatorias faltantes) se descarta. */
export const aplicarCambios = (guion, cambios, indice) => {
  const nuevo = JSON.parse(JSON.stringify(guion));
  const aplicados = [];
  for (const c of cambios) {
    const i = c.escena - 1;
    const e = nuevo.escenas[i];
    if (!e) continue;
    const antes = JSON.parse(JSON.stringify(e));
    if (c.pieza && c.pieza !== e.pieza) { e.pieza = c.pieza; e.props = { ...(c.props || {}) }; }
    else if (c.props) e.props = { ...(e.props || {}), ...c.props };
    const prueba = validarGuion({ escenas: [e] }, indice);
    if (prueba.errores.length || prueba.faltantes.length) { nuevo.escenas[i] = antes; continue; }
    aplicados.push(`escena ${c.escena}: ${c.problema || 'ajuste visual'}`);
  }
  return { guion: nuevo, aplicados };
};
