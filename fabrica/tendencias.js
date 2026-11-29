#!/usr/bin/env node
/**
 * TENDENCIAS: ¿qué está pegando? Busca en YouTube (Shorts y largos) los videos con más vistas de cada búsqueda,
 * y la IA los agrupa por FORMATO (la estructura que se repite), no por tema. Los temas mueren en una semana;
 * los formatos duran meses. Lo nuevo se propone para contenido/formatos.json.
 *
 *   npm run tendencias                                  → búsquedas de todas las cuentas + las de siempre
 *   npm run tendencias -- --buscar "qué pasaría si" --buscar "datos curiosos" [--cantidad 40] [--largos]
 *   npm run tendencias -- --en                          → lo que pega en EE. UU. (búsquedas en inglés + las de las cuentas en inglés)
 *
 * Deja: output/tendencias/<fecha>.md, y actualiza SOLO el catálogo vivo:
 *   - contenido/formatos-vivos.json: formatos nuevos (estado "probando") y la fuerza de los que ya están
 *   - contenido/temas-calientes.json: los temas que se repiten esta semana (el guionista los usa si le quedan a la cuenta)
 *   Con --en: contenido/temas-calientes-en.json, y en los formatos fuerzaEn/vistoEn/ganchoEn; los nuevos llevan "mercado": "us".
 *   Así una cuenta en inglés sigue lo que pega allá, no lo que pega en México.
 * Necesita yt-dlp. La IA (Gemini) es opcional: sin ella solo sale la lista ordenada por vistas.
 */
import fs from 'fs';
import path from 'path';
import { spawnSync } from 'child_process';
import { RUTAS, log } from './lib/rutas.js';
import { pedirJSON } from './lib/llm.js';
import { cargarFormatos, leerVivos, guardarVivos, archTemas } from './lib/formatos.js';

const args = process.argv.slice(2);
const todos = (n) => args.flatMap((a, i) => (a === `--${n}` && args[i + 1] ? [args[i + 1]] : []));
const opt = (n, def) => { const i = args.indexOf(`--${n}`); return i >= 0 && args[i + 1] && !args[i + 1].startsWith('--') ? args[i + 1] : def; };
const cantidad = Number(opt('cantidad', 30));
const largos = args.includes('--largos');
const EN = args.includes('--en'); // mercado de EE. UU.
const YTDLP = process.env.YTDLP ? [process.env.YTDLP] : ['python3', '-m', 'yt_dlp'];
const hayIA = process.env.LLM !== 'ninguno' && (process.env.GEMINI_API_KEY || process.env.LLM === 'grabado' || process.env.OPENAI_API_KEY || process.env.LLM_URL);

// lo que se revisa siempre, por mercado (en inglés: búsquedas que haría alguien de EE. UU., no traducidas)
const SIEMPRE_EN = ['what would happen if', 'facts you didnt know', 'did you know facts', 'true stories', 'unsolved mysteries', 'explained simply', 'easy recipes', 'viral products', 'gta 6', 'news today explained'];
const SIEMPRE = ['qué pasaría si', 'datos curiosos', 'curiosidades del mundo', 'historias reales increíbles', 'misterios sin resolver', 'explicado fácil', 'recetas fáciles', 'productos virales', 'gta 6', 'noticias hoy explicadas'];

/** Convierte la salida de yt-dlp (-J --flat-playlist) en videos ordenados por vistas. */
export const leerBusqueda = (json, { soloCortos = true } = {}) => {
  const d = typeof json === 'string' ? JSON.parse(json) : json;
  return (d.entries || [])
    .filter((e) => e && e.id && (e.view_count || 0) > 0)
    .filter((e) => (soloCortos ? !e.duration || e.duration <= 180 : (e.duration || 0) >= 300))
    .map((e) => ({ id: e.id, titulo: e.title || '', canal: e.channel || e.uploader || '', vistas: e.view_count || 0, duracion: e.duration || 0, link: e.url?.startsWith('http') ? e.url : `https://www.youtube.com/watch?v=${e.id}` }))
    .sort((a, b) => b.vistas - a.vistas);
};

const buscar = (q) => {
  // EE. UU.: resultados en inglés y como los ve alguien de allá
  const mercado = EN ? ['--extractor-args', 'youtube:lang=en', '--geo-bypass-country', 'US'] : ['--extractor-args', 'youtube:lang=es'];
  const r = spawnSync(YTDLP[0], [...YTDLP.slice(1), ...mercado, '--flat-playlist', '-J', `ytsearch${cantidad * 2}:${largos ? q : `${q} #shorts`}`], { encoding: 'utf8', maxBuffer: 128 * 1024 * 1024 });
  if (r.status !== 0) { log(`  ❌ ${q}: ${(r.stderr || '').split('\n').filter(Boolean).pop()}`); return []; }
  return leerBusqueda(r.stdout, { soloCortos: !largos }).slice(0, cantidad);
};

const corto = (n) => (n >= 1e6 ? `${(n / 1e6).toFixed(1)}M` : n >= 1e3 ? `${Math.round(n / 1e3)}K` : String(n));

if (process.argv[1] && path.resolve(process.argv[1]).endsWith('tendencias.js')) {
  // búsquedas: las que pidan, o las de siempre + las de cada cuenta ("buscarTendencias")
  let consultas = todos('buscar');
  if (!consultas.length) {
    const cuentas = JSON.parse(fs.readFileSync(path.join(RUTAS.raiz, 'config', 'cuentas.json'), 'utf8')).cuentas;
    const delMercado = Object.values(cuentas).filter((c) => (c.idioma === 'en') === EN);
    consultas = [...new Set([...(EN ? SIEMPRE_EN : SIEMPRE), ...delMercado.flatMap((c) => c.buscarTendencias || [])])];
  }
  log(`🔎 Revisando ${consultas.length} búsquedas en YouTube ${largos ? '(videos largos)' : '(Shorts)'}${EN ? ' · EE. UU.' : ''}...`);
  const resultados = {};
  for (const q of consultas) { resultados[q] = buscar(q); log(`  ${q}: ${resultados[q].length} videos`); }

  const fecha = new Date().toISOString().slice(0, 10);
  const sufijo = `${EN ? '-en' : ''}${largos ? '-largos' : ''}`;
  const md = [`# Tendencias ${fecha} ${largos ? '(YouTube largo)' : '(Shorts)'}${EN ? ' · EE. UU.' : ''}`, ''];
  for (const [q, vs] of Object.entries(resultados)) {
    md.push(`## ${q}`, '', '| Vistas | Título | Canal | s |', '|---|---|---|---|', ...vs.slice(0, 12).map((v) => `| ${corto(v.vistas)} | [${v.titulo.replace(/\|/g, '/')}](${v.link}) | ${v.canal} | ${v.duracion || '?'} |`), '');
  }

  if (hayIA) {
    const formatos = cargarFormatos();
    const generos = [...new Set(formatos.map((f) => f.genero))];
    const lista = Object.entries(resultados).flatMap(([q, vs]) => vs.slice(0, 15).map((v) => `[${q}] ${corto(v.vistas)} · ${v.titulo}`)).join('\n');
    try {
      const r = await pedirJSON(
        `Eres analista de contenido viral${EN ? ' del mercado de Estados Unidos (videos en inglés)' : ''}. Ves títulos de videos con sus vistas y los agrupas por FORMATO (la estructura repetible:
cómo empieza, cómo avanza, cómo termina), no por tema. Nuestro catálogo ya tiene estos formatos: ${formatos.map((f) => `${f.id} (${f.nombre})`).join(', ')}.
Solo cuenta como NUEVO un formato con una estructura distinta (no el mismo con otro tema). Solo lo que de verdad está pegando.`,
        `Videos:\n${lista.slice(0, 30000)}\n\nDevuelve JSON {"resumen": "3 frases: qué está pegando", "conocidos": [{"id": "id de nuestra biblioteca", "fuerza": 1-10, "ejemplo": "título"}],
"nuevos": [{"id": "snake_case", "nombre": "...", "objetivo": "vistas|producto|curso|servicio", "genero": "uno de: ${generos.join(', ')} (o uno nuevo si no cabe)", "estructura": ["paso 1", "..."], "gancho": "ejemplo ${EN ? 'en inglés nativo de EE. UU.' : 'en español'}", "tecnicas": ["2d", "3d", "2d+3d", "clips"], "duracion": "corto|largo", "fuerza": 1-10, "por_que": "por qué funciona"}],
"temas_calientes": ["temas que se repiten esta semana${EN ? ' (escríbelos en inglés)' : ''}"]}`,
        { rol: 'tendencias' },
      );
      md.splice(2, 0, '## Qué está pegando', '', r.resumen || '', '',
        `Formatos nuestros que están pegando: ${(r.conocidos || []).sort((a, b) => b.fuerza - a.fuerza).map((c) => `**${c.id}** (${c.fuerza}/10)`).join(', ') || '—'}`, '',
        `Temas calientes: ${(r.temas_calientes || []).join(', ') || '—'}`, '',
        ...(r.nuevos?.length ? ['### Formatos nuevos (para revisar)', '', ...r.nuevos.map((n) => `- **${n.nombre}** (\`${n.id}\`): ${(n.estructura || []).join(' → ')} — ${n.por_que || ''}`), ''] : []));
      // catálogo vivo: sube la fuerza de lo que sigue pegando y agrega lo nuevo (solo en formatos-vivos.json)
      const vivos = leerVivos();
      for (const c of r.conocidos || []) {
        const f = formatos.find((x) => x.id === c.id);
        if (!f) continue;
        // cada mercado mide su propia fuerza: EE. UU. en fuerzaEn/vistoEn, México en fuerza/visto
        const antes = EN ? f.fuerzaEn ?? f.fuerza : f.fuerza;
        const fuerza = Math.round(((antes || 5) * 2 + Number(c.fuerza || 5)) / 3);
        const medida = EN ? { fuerzaEn: fuerza, vistoEn: fecha, ...(c.ejemplo && !f.ganchoEn ? { ganchoEn: c.ejemplo } : {}) } : { fuerza, visto: fecha };
        vivos.cambios[f.id] = { ...(vivos.cambios[f.id] || {}), ...medida, ...(f.estado === 'probando' && fuerza >= 7 ? { estado: 'activo' } : {}) };
      }
      let agregados = 0;
      for (const n of r.nuevos || []) {
        if (!n?.id || formatos.some((f) => f.id === n.id) || !Array.isArray(n.estructura)) continue;
        vivos.nuevos.push({ id: n.id, nombre: n.nombre, objetivo: n.objetivo || 'vistas', genero: n.genero || 'datos', estructura: n.estructura, gancho: n.gancho || '', tecnicas: n.tecnicas?.length ? n.tecnicas : ['2d'], duracion: n.duracion === 'largo' ? 'largo' : 'corto', fuerza: Math.min(10, Number(n.fuerza) || 6), estado: 'probando', origen: 'tendencias', visto: fecha, por_que: n.por_que || '', mercado: EN ? 'us' : 'mx' });
        agregados++;
      }
      guardarVivos(vivos);
      log(`  📚 catálogo: ${agregados} formatos nuevos, ${(r.conocidos || []).length} actualizados (total ${formatos.length + agregados})`);
      // temas calientes (los últimos 30 días)
      const ARCH_TEMAS = archTemas(EN ? 'en' : 'es');
      const temas = (fs.existsSync(ARCH_TEMAS) ? JSON.parse(fs.readFileSync(ARCH_TEMAS, 'utf8')) : []).filter((x) => (Date.now() - new Date(x.visto).getTime()) / 86400000 < 30);
      for (const tema of r.temas_calientes || []) if (!temas.some((x) => x.tema.toLowerCase() === String(tema).toLowerCase())) temas.push({ tema, visto: fecha });
      fs.writeFileSync(ARCH_TEMAS, JSON.stringify(temas, null, 1));
    } catch (e) { log(`  (sin análisis de la IA: ${e.message})`); }
  }
  const dir = path.join(RUTAS.output, 'tendencias');
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, `${fecha}${sufijo}.md`), md.join('\n'));
  log(`✅ output/tendencias/${fecha}${sufijo}.md`);
}
