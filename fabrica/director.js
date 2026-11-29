#!/usr/bin/env node
/**
 * EL DIRECTOR GENERAL (robot). Arriba de él solo está el dueño. Una vez al día, en la compu que tenga "director": true:
 *   1. Arma la torre de control con los reportes de todas las compus.
 *   2. Junta las lecciones que aprendió cada equipo (2D, 3D, 2D+3D, clips) en todas las compus, se queda con las que
 *      se repiten (en varias compus o muchas veces), las pule y decide si son para todos o solo para esa técnica.
 *   3. Las reparte: las sube a la rama `lecciones` (director/lecciones.json) junto con el catálogo vivo de formatos
 *      y los temas calientes. Cada compu las baja en su turno y sus equipos ya trabajan con las mejoras.
 *   4. Limpia el catálogo: los formatos nuevos que nunca pegaron se marcan "muerto".
 *   5. Deja su memo del día (output/director/<fecha>.md) y lo manda a Telegram si está configurado.
 *
 *   npm run director [-- --sin-subir]
 */
import fs from 'fs';
import path from 'path';
import { spawnSync } from 'child_process';
import { RUTAS, log } from './lib/rutas.js';
import { pedirJSON } from './lib/llm.js';
import { subirArchivos } from './lib/rama-git.js';
import { ARCHIVOS } from './agencia/lecciones.js';
import { leerVivos, guardarVivos, ARCH_VIVOS, ARCH_TEMAS, ARCH_TEMAS_EN, temasCalientes } from './lib/formatos.js';
import { fechaLocal } from './reporte.js';
import { idCompu } from './agencia/compartir.js';

const args = process.argv.slice(2);
const fecha = fechaLocal();
const hayIA = process.env.LLM !== 'ninguno' && (process.env.GEMINI_API_KEY || process.env.LLM === 'grabado' || process.env.OPENAI_API_KEY || process.env.LLM_URL);
const leer = (f, def) => { try { return fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : def; } catch { return def; } };
const memo = [`# Memo del director general · ${fecha}`, ''];

// 1. torre de control
spawnSync(process.execPath, [path.join(RUTAS.raiz, 'fabrica', 'torre.js'), '--fecha', fecha], { stdio: 'inherit', env: process.env });
const torreMd = path.join(RUTAS.output, 'torre', `${fecha}.md`);
if (fs.existsSync(torreMd)) memo.push(fs.readFileSync(torreMd, 'utf8').split('\n').slice(2, 4).join('\n'), '');

// 2. lecciones de todos los equipos → las que se repiten
const yo = idCompu();
const todas = [
  ...leer(ARCHIVOS.aprendidas, []).map((l) => ({ ...l, compu: yo })),
  ...leer(ARCHIVOS.equipo, []),
];
const palabras = (s) => new Set(String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').split(/[^a-z0-9ñ]+/).filter((w) => w.length > 3));
const parecido = (a, b) => { const A = palabras(a); const B = palabras(b); if (!A.size || !B.size) return 0; let c = 0; for (const w of A) if (B.has(w)) c++; return c / Math.min(A.size, B.size); };
// cada idioma tiene su propia agencia: las lecciones se juntan y se pulen POR IDIOMA (una sin "idioma" es de español)
const grupos = [];
for (const l of todas) {
  const idioma = l.idioma || 'es';
  const g = grupos.find((x) => x.idioma === idioma && (x.tecnica || '') === (l.tecnica || '') && parecido(x.texto, l.texto) >= 0.6);
  if (g) { g.veces += l.veces || 1; g.compus.add(l.compu || '?'); } else grupos.push({ texto: l.texto, tecnica: l.tecnica, idioma, veces: l.veces || 1, compus: new Set([l.compu || '?']) });
}
const candidatas = grupos.filter((g) => g.compus.size >= 2 || g.veces >= 3).map((g) => ({ ...g, compus: g.compus.size }));
const anteriores = leer(ARCHIVOS.director, []);
const conIdioma = (idioma) => (idioma !== 'es' ? { idioma } : {});
let promovidas = candidatas.map((g) => ({ texto: g.texto, ...(g.tecnica ? { tecnica: g.tecnica } : {}), ...conIdioma(g.idioma), desde: fecha }));
if (hayIA && candidatas.length) {
  const pulidas = [];
  for (const idioma of [...new Set(candidatas.map((c) => c.idioma))]) {
    const estas = candidatas.filter((c) => c.idioma === idioma);
    try {
      const r = await pedirJSON(
        `Eres el director general de una fábrica de videos. Tus equipos (2d, 3d, 2d+3d, clips) aprendieron estas lecciones de sus errores. Junta las repetidas, escribe cada una como UNA regla clara y accionable (máximo 30 palabras), y decide si sirve para todos los equipos (tecnica: null) o solo para una técnica. ${idioma === 'en' ? 'These lessons are for the ENGLISH agency: write every rule in natural English, never in Spanish.' : 'Escribe cada regla en español.'}`,
        `Lecciones de los equipos:\n${estas.map((c) => `- [${c.tecnica || 'todos'}] (${c.veces} veces, ${c.compus} compus) ${c.texto}`).join('\n')}\n\nYa repartidas antes (no repitas): ${anteriores.filter((a) => (a.idioma || 'es') === idioma).map((a) => a.texto).join(' | ').slice(0, 4000)}\n\nDevuelve JSON {"lecciones": [{"texto": "...", "tecnica": "2d|3d|2d+3d|clips|null"}]}`,
        { rol: 'director' },
      );
      pulidas.push(...(r.lecciones || []).filter((l) => l?.texto).map((l) => ({ texto: l.texto, ...(l.tecnica && l.tecnica !== 'null' ? { tecnica: l.tecnica } : {}), ...conIdioma(idioma), desde: fecha })));
    } catch (e) {
      log(`  (el director no pudo pulir las lecciones [${idioma}] con IA: ${e.message}; las reparto como vienen)`);
      pulidas.push(...promovidas.filter((p) => (p.idioma || 'es') === idioma));
    }
  }
  promovidas = pulidas;
}
const nuevas = promovidas.filter((p) => !anteriores.some((a) => (a.idioma || 'es') === (p.idioma || 'es') && parecido(a.texto, p.texto) >= 0.6));
const repartidas = [...nuevas, ...anteriores].slice(0, 40);
fs.writeFileSync(ARCHIVOS.director, JSON.stringify(repartidas, null, 2) + '\n');
memo.push(`## Lecciones repartidas (${nuevas.length} nuevas, ${repartidas.length} en total)`, '', ...(nuevas.length ? nuevas.map((l) => `- [${l.tecnica || 'todos'}${l.idioma ? ` · ${l.idioma}` : ''}] ${l.texto}`) : ['- Nada nuevo hoy.']), '');

// 3. catálogo: los formatos nuevos que nunca pegaron en 45 días se apagan
const vivos = leerVivos();
let apagados = 0;
for (const n of vivos.nuevos) {
  const visto = vivos.cambios[n.id]?.visto || n.visto;
  const estado = vivos.cambios[n.id]?.estado || n.estado;
  if (estado === 'probando' && visto && (Date.now() - new Date(visto).getTime()) / 86400000 > 45) { vivos.cambios[n.id] = { ...(vivos.cambios[n.id] || {}), estado: 'muerto' }; apagados++; }
}
if (apagados) guardarVivos(vivos);
const nuevosHoy = vivos.nuevos.filter((n) => n.visto === fecha);
memo.push('## Catálogo de formatos', '', `${nuevosHoy.length} formatos nuevos hoy${nuevosHoy.length ? `: ${nuevosHoy.map((n) => n.nombre).join(', ')}` : ''}. ${apagados} apagados por no pegar.`, '',
  `Temas calientes (México): ${temasCalientes(7).join(', ') || '—'}`, '',
  `Temas calientes (EE. UU.): ${temasCalientes(7, 'en').join(', ') || '—'}`, '');

// 4. repartir a todas las compus
if (!args.includes('--sin-subir')) {
  const archivos = { 'director/lecciones.json': JSON.stringify(repartidas, null, 2) + '\n' };
  if (fs.existsSync(ARCH_VIVOS)) archivos['director/formatos-vivos.json'] = fs.readFileSync(ARCH_VIVOS, 'utf8');
  if (fs.existsSync(ARCH_TEMAS)) archivos['director/temas-calientes.json'] = fs.readFileSync(ARCH_TEMAS, 'utf8');
  if (fs.existsSync(ARCH_TEMAS_EN)) archivos['director/temas-calientes-en.json'] = fs.readFileSync(ARCH_TEMAS_EN, 'utf8');
  try { log(`📤 mejoras repartidas a todas las compus: ${subirArchivos('lecciones', archivos, `Director general ${fecha}`)}`); } catch (e) { log(`⚠ no pude repartir (${String(e.message).split('\n')[0]})`); }
}

// 5. memo
const dir = path.join(RUTAS.output, 'director');
fs.mkdirSync(dir, { recursive: true });
fs.writeFileSync(path.join(dir, `${fecha}.md`), memo.join('\n'));
log(`🧠 memo del director: output/director/${fecha}.md`);
if (process.env.TELEGRAM_TOKEN && process.env.TELEGRAM_CHAT_ID) {
  await fetch(`https://api.telegram.org/bot${process.env.TELEGRAM_TOKEN}/sendMessage`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ chat_id: process.env.TELEGRAM_CHAT_ID, text: memo.join('\n').slice(0, 3900) }) }).catch(() => {});
}
