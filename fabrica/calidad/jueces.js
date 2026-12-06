// Los 3 jueces (Claude, Gemini, local) sobre los mismos videos: guardar, comparar y aprender.
// - contenido/calidad/jueces.jsonl: una línea por (video, juez) con respuestas y calificación.
// - contenido/calidad/instrucciones-<juez>.md: lo que cada juez IA aprendió al compararse (se le agrega a su prompt).
// Uso: node fabrica/calidad/jueces.js comparar      → tabla y en qué preguntas difieren
//      node fabrica/calidad/jueces.js agregar <archivo.jsonl>  → suma resultados (del workflow o de Claude)
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { PREGUNTAS } from './preguntas.js';

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const CARPETA = path.join(RAIZ, 'contenido/calidad');
export const ARCHIVO = path.join(CARPETA, 'jueces.jsonl');

export const leerInstruccionesExtra = (juez) => {
  const f = path.join(CARPETA, `instrucciones-${juez}.md`);
  return fs.existsSync(f) ? fs.readFileSync(f, 'utf8').trim() : '';
};

export const leer = () =>
  fs.existsSync(ARCHIVO) ? fs.readFileSync(ARCHIVO, 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l)) : [];

export const agregar = (filas) => {
  fs.mkdirSync(CARPETA, { recursive: true });
  const fecha = new Date().toISOString();
  fs.appendFileSync(ARCHIVO, filas.filter((f) => !f.error).map((f) => JSON.stringify({ fecha, ...f })).join('\n') + '\n');
};

/** Nombre corto para juntar el mismo video aunque venga con otro nombre de archivo. */
export const clave = (video) => String(video).replace(/\.mp4$/, '').replace(/^datos_que_no_sabias--\d{4}-\d{2}-\d{2}-/, '').replace(/-WhatsApp_Video.*$/, '');

/** Última calificación de cada juez por video + diferencias por pregunta. */
export const comparar = (filas = leer()) => {
  const porVideo = {};
  for (const f of filas) (porVideo[clave(f.video)] ??= {})[f.juez] = f; // la última gana
  const jueces = ['claude', 'gemini', 'local'];
  const tabla = Object.entries(porVideo).map(([video, j]) => ({ video, ...Object.fromEntries(jueces.map((k) => [k, j[k]?.calificacion ?? null])) }));
  const difPreguntas = {};
  for (const j of Object.values(porVideo)) {
    const ref = j.claude?.respuestas;
    if (!ref) continue;
    for (const juez of ['gemini', 'local']) {
      const r = j[juez]?.respuestas;
      if (!r) continue;
      for (const p of PREGUNTAS) {
        if (r[p.id] === undefined || ref[p.id] === undefined) continue;
        const k = `${juez}:${p.id}`;
        difPreguntas[k] ??= { iguales: 0, distintas: 0 };
        difPreguntas[k][r[p.id] === ref[p.id] ? 'iguales' : 'distintas']++;
      }
    }
  }
  const error = (juez) => {
    const pares = tabla.filter((t) => t.claude != null && t[juez] != null);
    return pares.length ? +(pares.reduce((s, t) => s + Math.abs(t[juez] - t.claude), 0) / pares.length).toFixed(2) : null;
  };
  return { tabla, difPreguntas, errorMedio: { gemini: error('gemini'), local: error('local') } };
};

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [cmd, arch] = process.argv.slice(2);
  if (cmd === 'agregar') {
    agregar(fs.readFileSync(arch, 'utf8').split('\n').filter((l) => l.startsWith('{')).map((l) => JSON.parse(l)));
    console.log('Agregado a', path.relative(RAIZ, ARCHIVO));
  } else {
    const { tabla, difPreguntas, errorMedio } = comparar();
    console.log('video | claude | gemini | local');
    for (const t of tabla) console.log(`${t.video.slice(0, 48).padEnd(48)} | ${t.claude ?? '-'} | ${t.gemini ?? '-'} | ${t.local ?? '-'}`);
    console.log('\nError medio contra Claude:', errorMedio);
    const malas = Object.entries(difPreguntas).filter(([, v]) => v.distintas > v.iguales).map(([k, v]) => `${k} (${v.distintas}/${v.iguales + v.distintas})`);
    if (malas.length) console.log('Preguntas donde NO coinciden con Claude:', malas.join(', '));
  }
}
