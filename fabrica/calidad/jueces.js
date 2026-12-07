// Los 3 jueces (Claude, Gemini, local) sobre los mismos videos: guardar, comparar y aprender.
// - contenido/calidad/jueces.jsonl: una línea por (video, juez) con respuestas y calificación.
// - contenido/calidad/instrucciones-<juez>.md: lo que cada juez IA aprendió al compararse (se le agrega a su prompt).
// Uso: npm run calidad -- comparar | entrenar | bajar | agregar <archivo.jsonl>
//      node fabrica/calidad/jueces.js comparar      → tabla y en qué preguntas difieren
//      node fabrica/calidad/jueces.js agregar <archivo.jsonl>  → suma resultados (del workflow o de Claude)
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { execFileSync } from 'child_process';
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
export const clave = (video) => String(video).replace(/\.mp4$/, '').replace(/^datos_que_no_sabias--/, '').replace(/^\d{4}-\d{2}-\d{2}-/, '').replace(/-WhatsApp_Video.*$/, '');

/** Última calificación de cada juez por video + diferencias por pregunta. */
export const comparar = (filas = leer()) => {
  const porVideo = {};
  for (const f of filas) (porVideo[clave(f.video)] ??= {})[f.juez] = f; // la última gana
  const jueces = ['base', 'marcelo', 'claude', 'gemini', 'local'];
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

/** Qué errores se repiten en los videos de la fábrica (los que hay que arreglar EN LA FÁBRICA para que no vuelvan).
 *  Escribe contenido/calidad/LECCIONES.md. Solo cuenta videos nuestros (no referencias). */
export const lecciones = (filas = leer(), ultimos = 40) => {
  const by = {};
  for (const f of filas) if (['gemini', 'local'].includes(f.juez)) (by[clave(f.video)] ??= {})[f.juez] = f;
  const nuestros = Object.entries(by).filter(([k]) => !/^[0-9a-f]{8}$/.test(k) && !/^b10-/.test(k)).slice(-ultimos);
  const cuenta = {};
  const ejemplos = {};
  for (const [video, j] of nuestros) {
    for (const p of PREGUNTAS) {
      const malo = ['gemini', 'local'].some((juez) => j[juez]?.respuestas?.[p.id] === p.mala);
      if (malo) { cuenta[p.id] = (cuenta[p.id] ?? 0) + 1; (ejemplos[p.id] ??= []).push(video); }
    }
  }
  const n = nuestros.length || 1;
  const filasT = Object.entries(cuenta).sort((a, b) => b[1] - a[1])
    .map(([id, c]) => `| ${id} | ${c}/${n} (${Math.round((100 * c) / n)}%) | ${PREGUNTAS.find((p) => p.id === id).texto} | ${ejemplos[id].slice(-3).join(', ')} |`);
  const texto = `# Lecciones: errores que más se repiten (últimos ${n} videos)\n\nGenerado por \`npm run calidad -- lecciones\`. El de arriba es el siguiente que se arregla EN LA FÁBRICA (regla, pieza o instrucción), para que no vuelva a salir.\n\n| error | videos | qué es | ejemplos |\n|---|---|---|---|\n${filasT.join('\n')}\n`;
  fs.writeFileSync(path.join(CARPETA, 'LECCIONES.md'), texto);
  return texto;
};

/** Trae las calificaciones automáticas que la fábrica dejó en los resumen-*.json de la bandeja (necesita gh). */
export const bajarDeLaBandeja = (repo = process.env.PRIVADO || 'bustabolsas-crypto/proyectos-video-v2') => {
  const yaEstan = new Set(leer().map((f) => `${clave(f.video)}|${f.juez}`));
  const lista = JSON.parse(execFileSync('gh', ['api', `repos/${repo}/releases/tags/bandeja`, '--paginate', '--jq', '[.assets[] | select(.name|startswith("resumen-")) | {id, name}]']).toString().replace(/\]\s*\[/g, ','));
  const nuevas = [];
  for (const a of lista) {
    let resumen;
    try { resumen = JSON.parse(execFileSync('gh', ['api', '-H', 'Accept: application/octet-stream', `repos/${repo}/releases/assets/${a.id}`]).toString()); } catch { continue; }
    for (const r of [].concat(resumen)) {
      if (!r?.calidad) continue;
      const video = path.basename(r.salida ?? r.guion ?? '');
      for (const [juez, j] of Object.entries(r.calidad.jueces ?? {})) {
        if (j?.calificacion == null || yaEstan.has(`${clave(video)}|${juez}`)) continue;
        nuevas.push({ video, juez, ...j });
        yaEstan.add(`${clave(video)}|${juez}`);
      }
    }
  }
  if (nuevas.length) agregar(nuevas);
  return nuevas.length;
};

/** Aprende a calificar como Claude a partir de las medidas del Medidor (regresión con freno, sin IA). */
export const entrenarLocal = async (filas = leer()) => {
  const { RASGOS } = await import('./medidor.js');
  const by = {};
  for (const f of filas) (by[clave(f.video)] ??= {})[f.juez] = f;
  // La verdad: "base" (videos que Marcelo marcó como 10) manda sobre Claude. Las grabaciones de pantalla
  // viejas (nombre de 8 letras hex, vistas a 2x y con la interfaz de TikTok) no sirven para aprender.
  const datos = Object.entries(by)
    .filter(([k, v]) => !/^[0-9a-f]{8}$/.test(k) && (v.base?.calificacion ?? v.marcelo?.calificacion ?? v.claude?.calificacion) != null && v.local?.medidas)
    .map(([, v]) => ({ x: RASGOS.map((r) => Number(v.local.medidas[r]) || 0), y: v.base?.calificacion ?? v.marcelo?.calificacion ?? v.claude.calificacion }));
  const n = datos.length, k = RASGOS.length;
  const media = RASGOS.map((_, i) => datos.reduce((s, d) => s + d.x[i], 0) / n);
  const escala = RASGOS.map((_, i) => Math.sqrt(datos.reduce((s, d) => s + (d.x[i] - media[i]) ** 2, 0) / n) || 1);
  const X = datos.map((d) => d.x.map((v, i) => (v - media[i]) / escala[i]));
  const base = datos.reduce((s, d) => s + d.y, 0) / n;
  const y = datos.map((d) => d.y - base);
  // (XᵀX + λI) w = Xᵀy  con λ grande porque hay pocos videos (evita aprenderse de memoria)
  const lambda = Math.max(2, 20 - n / 3);
  const A = Array.from({ length: k }, (_, i) => Array.from({ length: k }, (_, j) => X.reduce((s, r) => s + r[i] * r[j], 0) + (i === j ? lambda : 0)));
  const b = Array.from({ length: k }, (_, i) => X.reduce((s, r, f) => s + r[i] * y[f], 0));
  for (let c = 0; c < k; c++) { // Gauss
    const p = A[c][c];
    for (let j = c; j < k; j++) A[c][j] /= p;
    b[c] /= p;
    for (let f = 0; f < k; f++) if (f !== c) { const m = A[f][c]; for (let j = c; j < k; j++) A[f][j] -= m * A[c][j]; b[f] -= m * b[c]; }
  }
  const pesos = b.map((v) => +v.toFixed(4));
  const pred = X.map((r) => base + r.reduce((s, v, i) => s + v * pesos[i], 0));
  const error = +(pred.reduce((s, p, i) => s + Math.abs(p - datos[i].y), 0) / n).toFixed(2);
  fs.writeFileSync(path.join(CARPETA, 'modelo-local.json'), JSON.stringify({ rasgos: RASGOS, pesos, base, media, escala, n, error, fecha: new Date().toISOString() }, null, 2));
  return { n, error };
};

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [cmd, arch] = process.argv.slice(2);
  if (cmd === 'lecciones') {
    const t = lecciones();
    console.log(t);
  } else if (cmd === 'bajar') {
    const n = bajarDeLaBandeja();
    console.log(`${n} calificación(es) nuevas de la bandeja agregadas.`);
  } else if (cmd === 'entrenar') {
    const r = await entrenarLocal();
    console.log(`Modelo local entrenado con ${r.n} videos · error medio contra Claude: ${r.error}`);
  } else if (cmd === 'agregar') {
    agregar(fs.readFileSync(arch, 'utf8').split('\n').filter((l) => l.startsWith('{')).map((l) => JSON.parse(l)));
    console.log('Agregado a', path.relative(RAIZ, ARCHIVO));
  } else {
    const { tabla, difPreguntas, errorMedio } = comparar();
    console.log('video | base | marcelo | claude | gemini | local');
    for (const t of tabla) console.log(`${t.video.slice(0, 48).padEnd(48)} | ${t.base ?? '-'} | ${t.marcelo ?? '-'} | ${t.claude ?? '-'} | ${t.gemini ?? '-'} | ${t.local ?? '-'}`);
    console.log('\nError medio contra Claude:', errorMedio);
    const malas = Object.entries(difPreguntas).filter(([, v]) => v.distintas > v.iguales).map(([k, v]) => `${k} (${v.distintas}/${v.iguales + v.distintas})`);
    if (malas.length) console.log('Preguntas donde NO coinciden con Claude:', malas.join(', '));
  }
}
