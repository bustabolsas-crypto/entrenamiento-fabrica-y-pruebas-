// Califica un video terminado con los jueces automáticos (Medidor gratis + Gemini si hay clave)
// y regresa una guía corta de errores. La fábrica lo llama después de cada render (fabrica.js)
// y el resultado viaja en resumen-render.json → bandeja → historial (npm run calidad -- bajar).
// Apagar Gemini: CALIDAD_GEMINI=0. Apagar todo: CALIDAD=0.
import path from 'path';
import { fileURLToPath } from 'url';
import { medir } from './medidor.js';
import { PREGUNTAS } from './preguntas.js';

export const PUBLICABLE = 8.5; // ver CALIDAD-AUTOMATICA.md

const MALAS = Object.fromEntries(PREGUNTAS.map((p) => [p.id, p]));

/** Lista de errores legible a partir de las respuestas de los jueces. */
const guiaDeErrores = (jueces) => {
  const errores = new Map();
  for (const [juez, r] of Object.entries(jueces)) {
    for (const [id, v] of Object.entries(r?.respuestas ?? {})) {
      const p = MALAS[id];
      if (p && v === p.mala) errores.set(id, [...(errores.get(id) ?? []), juez]);
    }
  }
  return [...errores.entries()].map(([id, quien]) => `${id} (${quien.join('+')})`);
};

export const calificar = async (video, { gemini = process.env.CALIDAD_GEMINI !== '0' && !!process.env.GEMINI_API_KEY } = {}) => {
  const jueces = {};
  try {
    const m = medir(video);
    jueces.local = { calificacion: m.calificacion, respuestas: m.respuestas, medidas: m.medidas, problemas: m.problemas };
  } catch (e) { jueces.local = { error: String(e.message).slice(0, 160) }; }
  if (gemini) {
    try {
      const { juzgarConGemini } = await import('./juez-gemini.js');
      // Gemini varía ±1 punto entre llamadas (barco v11 8.5 vs v12 7 casi igual): se pregunta JUEZ_VECES veces (2) y se promedia
      const veces = Math.max(1, Number(process.env.JUEZ_VECES ?? 2));
      const lista = [];
      for (let v = 0; v < veces; v++) { try { lista.push(await juzgarConGemini(video)); } catch (e) { if (!lista.length && v === veces - 1) throw e; } }
      const g = { ...lista[0], calificacion: +(lista.reduce((a, x) => a + (Number(x.calificacion) || 0), 0) / lista.length).toFixed(1), tokens: lista.reduce((a, x) => a + (x.tokens || 0), 0), veces: lista.length };
      jueces.gemini = { calificacion: g.calificacion, respuestas: g.respuestas, problemas: g.problemas, falta_para_10: g.falta_para_10, lo_mejor: g.lo_mejor, tokens: g.tokens };
    } catch (e) { jueces.gemini = { error: String(e.message).slice(0, 160) }; }
  }
  const notas = Object.values(jueces).map((j) => j.calificacion).filter((n) => typeof n === 'number');
  // Promedio de los jueces (calibrado con la base 10: los 7 videos base salen 8.3-9.9 y los nuestros 3-6)
  const calificacion = notas.length ? +(notas.reduce((a, b) => a + b, 0) / notas.length).toFixed(1) : null;
  // CICLO 8.5 (regla de Marcelo, 6 dic): 10 = los videos base. Menos de 8.5 → se mejora y se vuelve a calificar.
  // 8.5 o más → se publica, y lo que faltó para el 10 se arregla en la fábrica para el siguiente video.
  return {
    calificacion,
    veredicto: calificacion == null ? 'sin-calificar' : calificacion >= PUBLICABLE ? 'publicar' : 'mejorar',
    errores: guiaDeErrores(jueces),
    faltaPara10: [
      ...guiaDeErrores(jueces),
      ...(jueces.gemini?.falta_para_10 ?? []),
      ...(jueces.gemini?.problemas ?? []).map((p) => `${p.segundo ?? '?'}s: ${p.que}`),
    ],
    jueces,
  };
};

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  for (const v of process.argv.slice(2).filter((a) => a.endsWith('.mp4'))) console.log(JSON.stringify({ video: path.basename(v), ...(await calificar(v)) }, null, 1));
}
