#!/usr/bin/env node
// COLA DE GUIONES en GitHub (rama `guiones`): Claude escribe los guiones y las compus solo los renderizan.
// Así no se gasta Gemini en escribir; si la cola se acaba, la fábrica usa Gemini de respaldo y nunca se para.
//
//   npm run cola-guiones -- subir <guion.json | carpeta> [más...]   revisa cada guion y lo sube a la cola
//   npm run cola-guiones -- subir <carpeta> --probar                solo revisa, no sube nada
//   npm run cola-guiones -- encargo --cuenta <id> --cantidad N      arma el "encargo" para Claude: estilos, formatos,
//                                                                  temas calientes, lecciones y las mismas reglas que usa la agencia
//   npm run cola-guiones -- ver                                     cuántos guiones quedan por cuenta
//   npm run cola-guiones -- bajar --cuenta <id> --cantidad N        los pasa a guiones/pendientes (la fábrica lo hace sola)
//   npm run cola-guiones -- espera                                  todo lo que les falta a los guiones en espera (lista de trabajo)
//   npm run cola-guiones -- liberar                                 los que ya tienen todo regresan a la cola
//
// En la rama:  cola/<cuenta>/<fecha>-<titulo>.json   (los guiones que se pueden hacer)
//              espera/<cuenta>/...json               (les falta algo: pieza, fondo o ícono; Claude lo hace todo junto)
//              usados/<compu>.json                    (cuáles ya agarró cada compu, para no repetir)
// Instrucciones completas (y el texto de la tarea programada): COLA-GUIONES.md
import fs from 'fs';
import path from 'path';
import { RUTAS, log, slug, asegurarCarpetas } from './lib/rutas.js';
import { cargarConfig } from './lib/cuentas.js';
import { cargarIndice } from './lib/catalogo.js';
import { validarGuion } from './lib/guion.js';
import { subirArchivos, leerRama } from './lib/rama-git.js';
import { revisarReglas, resumenFallas, reglasProducto, variedadLote } from './agencia/reglas.js';
import { prepararGuionNoticia, noticiasVigentes, guionVigente } from './noticias/cola.js';
import { dirigir } from './agencia/director-auto.js';
import { idCompu } from './agencia/compartir.js';

const RAMA = () => process.env.RAMA_GUIONES || 'guiones';

/**
 * El "encargo" para quien escribe los guiones (Claude): lo mismo que la agencia le da a Gemini (prompts del guionista,
 * director y crítico, lecciones, temas calientes), más el estilo y el formato de cada video. Lo deja en un .md.
 */
/** Parte del encargo para cuentas de noticias: las noticias vigentes con sus fuentes y cómo escribir el guion. */
const seccionNoticias = (cantidad, yaHechas, bloqueNoticia, idioma = 'es') => {
  const lista = noticiasVigentes({ idioma }).filter((n) => !yaHechas.has(n.id)).slice(0, Math.max(cantidad * 2, 4));
  const como = [
    '## Noticias del día (un guion por noticia)',
    '- Cada guion lleva `"noticia": "<id>"` (el id de abajo) y, en CADA escena que dice un dato, `"fuente": N` (el número de la fuente).',
    '- Solo datos de esas fuentes: ni una cifra, nombre, fecha o causa que no venga ahí. Las preguntas y el CTA no llevan fuente.',
    '- Nada de personas ni personajes: mapas, flechas, números, gráficas y titulares. No pongas la escena de fuentes: la pone el código.',
    '- `cola-guiones subir` lo revisa con las mismas reglas que la agencia (verificar.js) y rechaza lo que no cumpla.',
  ];
  if (!lista.length) {
    return [...como, '',
      '**No hay noticias vigentes en la rama.** Opciones:',
      `1. En una compu con internet: \`npm run noticias -- --subir-cola${idioma === 'en' ? ' --cuenta news_today' : ''}\`.`,
      `2. O búscalas tú en la web (medios grandes${idioma === 'en' ? ' EN INGLÉS' : ''}, de las últimas 36 h, mínimo 2 medios por noticia) y arma un JSON así:`,
      `\`\`\`json\n{ "buscado": "2026-11-28T12:00:00Z", "idioma": "${idioma}", "noticias": [ { "id": "palabras-clave-del-titular", "titular": "...", "resumen": "...",\n  "fecha": "2026-11-28T09:00:00Z", "fuentes": [ { "medio": "${idioma === 'en' ? 'BBC News' : 'BBC Mundo'}", "titulo": "...", "link": "https://...", "fecha": "2026-11-28T09:00:00Z", "resumen": "...", "texto": "párrafos de la nota con las cifras" } ] } ] }\n\`\`\``,
      `y súbelo: \`npm run noticias -- --subir-cola --desde mis-noticias.json${idioma === 'en' ? ' --cuenta news_today' : ''}\`. Después vuelve a pedir el encargo.`].join('\n');
  }
  return [...como, '', ...lista.map((n) => `### id: \`${n.id}\` · ${n.medios} medio(s)\n${bloqueNoticia(n)}`)].join('\n');
};

export const armarEncargo = async (cuentaId, cantidad) => {
  const { cargarCuenta } = await import('./lib/cuentas.js');
  const { construirIndice } = await import('./lib/catalogo.js');
  const { elegirEstilos, cargarEstiloJSON, leerReceta } = await import('./lib/elegir.js');
  const { temasCalientes } = await import('./lib/formatos.js');
  const { elegirFormato, tecnicaDeEstilo } = await import('./agencia/index.js');
  const { leccionesPara } = await import('./agencia/lecciones.js');
  const { promptsPara } = await import('./agencia/prompts.js');
  const cuenta = cargarCuenta(cuentaId);
  const idioma = cuenta.idioma === 'en' ? 'en' : 'es';
  const P = promptsPara(idioma); // cuenta en inglés: los agentes del encargo son los del paquete en inglés
  const duracion = cuenta.duracion || 'corto';
  const { indice } = construirIndice();
  const estilos = elegirEstilos(cuenta, cantidad);
  let enCola = [];
  const idsNoticiasEnCola = new Set();
  try {
    enCola = leerRama(RAMA(), `cola/${cuentaId}/`).map(({ contenido }) => {
      try { const g = JSON.parse(contenido); if (g._noticia?.id) idsNoticiasEnCola.add(g._noticia.id); return g.titulo; } catch { return null; }
    }).filter(Boolean);
  } catch { /* sin internet */ }
  // estrategia de venta (config/ventas.json): qué video vende el curso, qué tipo de video del producto toca...
  const { planDeVenta, bloqueVenta, cargarProducto } = await import('./lib/ventas.js');
  const plan = planDeVenta(cuentaId, cuenta, cantidad) || [];
  const productos = {};
  const videos = estilos.map((estilo, i) => {
    const v = plan[i];
    const f = elegirFormato({ cuenta, estilo, duracion, pedido: v?.formato && v.formato !== 'anuncio_directo' ? v.formato : undefined });
    if (v?.producto && !productos[v.producto]) { try { productos[v.producto] = cargarProducto(v.producto); } catch (e) { productos[v.producto] = { error: e.message }; } }
    const venta = v ? `\n   💰 ${v.formato === 'anuncio_directo' ? 'ANUNCIO DIRECTO: no lo escribas, sale con `npm run producto -- ' + v.producto + ' --guiones 1`' : bloqueVenta(v, idioma).trim() || `vende: ${v.producto} (${v.tipo})`}` : '';
    return `${i + 1}. estilo **${estilo}**${f ? ` · formato **${f.id}** (${f.nombre}): ${f.estructura}${f.gancho ? ` · gancho: ${f.gancho}` : ''}` : ''}${venta}`;
  });
  const partes = [
    `# Encargo de guiones: ${cuentaId} (${cuenta.handle || ''}) · ${cantidad} video(s)`,
    'Escribe cada guion como JSON (uno por archivo) con: `cuenta`, `estilo`, `titulo`, `descripcionPost`, `hashtags`, `gancho`, `formato`, `escenas: [{narracion, pieza, props}]`.',
    'Haz tú el trabajo de los 3 agentes de abajo (guionista → director → crítico) y luego: `npm run cola-guiones -- subir <carpeta> --probar`; corrige lo rechazado y súbelo sin `--probar`.',
    idioma === 'en' ? '## ⚠ CUENTA EN INGLÉS\nTodo lo que se oye o se ve (narración, textos de props, stickers, título, descripción, hashtags) en inglés NATIVO de EE. UU., escrito desde cero (no traducido). Pon `"idioma": "en"` en cada guion; si el tema necesita una palabra en español, va en `espanolPermitido`. Antes de subir, `npm run revisar-guion -- <guion>`: la guardia de idioma rechaza cualquier palabra en español.' : null,
    `## Videos\n${videos.join('\n')}`,
    ...Object.entries(productos).map(([id, p]) => (p.error ? `## Producto ${id}\n⚠ ${p.error}` : `## Producto ${id}\n${P.bloqueProducto(p)}\n${P.pedidoDirector({ titulo: '', frases: [] }, p).split('\n\n').slice(1).join('\n\n')}`)),
    plan.some((v) => v.aviso) ? `## Aviso obligatorio en la descripción\n${plan.find((v) => v.aviso).aviso}` : null,
    cuenta.noticias ? seccionNoticias(cantidad, idsNoticiasEnCola, P.bloqueNoticia, idioma) : null,
    (() => {
      const top = Object.entries(leerAprendido()).sort((a, b) => b[1].veces - a[1].veces).slice(0, 12);
      return top.length ? `## Errores que ya cometiste al escribir guiones (no los repitas)\n${top.map(([t, v]) => `- ${t} (${v.veces} vez/veces)`).join('\n')}` : null;
    })(),
    `## No repitas (ya están en la cola)\n${enCola.length ? enCola.map((x) => `- ${x}`).join('\n') : '(nada)'}`,
    `## Temas calientes${idioma === 'en' ? ' (EE. UU.)' : ''}\n${temasCalientes(7, idioma).slice(-15).map((x) => `- ${typeof x === 'string' ? x : x.tema || JSON.stringify(x)}`).join('\n') || '(ninguno)'}`,
  ];
  for (const estilo of [...new Set(estilos)]) {
    const lecciones = leccionesPara(12, { tecnica: tecnicaDeEstilo(estilo), idioma });
    const preferidas = cargarEstiloJSON(estilo).piezas || [];
    partes.push(`## Estilo ${estilo}\n### Receta\n${leerReceta(estilo) || '(sin receta)'}\n### Director visual\n${P.promptDirector({ cuenta, estilo, indice, preferidas, lecciones })}`);
  }
  partes.push(`## Guionista\n${P.promptGuionista({ cuenta, duracion, lecciones: leccionesPara(12, { idioma }) })}`);
  partes.push(`## Crítico (revisa así cada guion antes de subirlo)\n${P.promptCritico({ cuenta, indice })}`);
  if (idioma === 'en') partes.push(`## Editor nativo (último filtro de idioma)\n${P.promptEditorNativo()}`);
  const archivo = path.join(RUTAS.raiz, 'output', `encargo-${cuentaId}.md`);
  fs.mkdirSync(path.dirname(archivo), { recursive: true });
  fs.writeFileSync(archivo, partes.filter(Boolean).join('\n\n') + '\n');
  return archivo;
};

/** Revisa un guion como lo haría la agencia (catálogo + reglas) y le pasa el director automático. */
export const prepararGuion = (g, { cfg = cargarConfig(), indice = cargarIndice(), noticias } = {}) => {
  const problemas = [];
  const cuenta = cfg.cuentas[g.cuenta];
  if (!cuenta) problemas.push(`la cuenta "${g.cuenta}" no existe en config/cuentas.json`);
  if (!g.estilo) problemas.push('falta "estilo"');
  else if (cuenta?.estilos && !cuenta.estilos[g.estilo]) problemas.push(`la cuenta ${g.cuenta} no usa el estilo "${g.estilo}" (usa: ${Object.keys(cuenta.estilos).join(', ')})`);
  if (!g.titulo) problemas.push('falta "titulo"');
  if (problemas.length) return { ok: false, problemas };

  // cuentas de noticias: el guion trae "noticia": "<id>" y "fuente": N por escena; se revisa con verificar.js y se le ponen
  // las fuentes reales (ver fabrica/noticias/cola.js)
  if (cuenta.noticias) {
    const idiomaN = cuenta.idioma === 'en' ? 'en' : 'es';
    const rn = prepararGuionNoticia(g, (typeof noticias === 'function' ? noticias(idiomaN) : noticias) || noticiasVigentes({ idioma: idiomaN }), idiomaN);
    if (!rn.ok) return { ok: false, problemas: rn.problemas.map((p) => `noticia: ${p}`) };
    g = rn.guion;
  }

  // Lo que le falte a la fábrica (pieza, fondo, ícono) NO rechaza el guion: se escribe el mejor video posible
  // y lo que falte se construye después, todo junto (ver COLA-GUIONES.md, "Flujo del día")
  const { errores, faltantes } = validarGuion(g, indice);
  problemas.push(...errores);
  // cuentas que venden un producto: si el guion usa la foto del producto, va al final (VENDER-CON-HISTORIAS.md)
  if ((cuenta.vende?.tipo === 'producto' || cuenta.vende?.tipo === 'tienda') && g.escenas?.some((e) => e.pieza === 'Producto') && !/anuncio/.test(g.formato || '')) problemas.push(...reglasProducto(g));
  const reglasCrudas = revisarReglas(g, { duracion: g.duracion });
  const iconos = reglasCrudas.fallas.filter((x) => x.regla === 'icono-inexistente');
  iconos.forEach((x) => faltantes.push({ id: `Icono-${(x.detalle.match(/"([^"]+)"/) || [])[1] || '?'}`, escena: x.escena, descripcion: x.detalle }));
  const sinIconos = reglasCrudas.fallas.filter((x) => x.regla !== 'icono-inexistente');
  const graves = sinIconos.filter((x) => x.grave).length;
  const puntaje = Math.max(0, 100 - graves * 12 - (sinIconos.length - graves) * 4);
  const reglas = { ...reglasCrudas, fallas: sinIconos, puntaje, aprobado: graves === 0 && puntaje >= 75 };
  if (!reglas.aprobado) problemas.push(`reglas: ${reglas.puntaje}/100 (mínimo 75 y sin fallas graves)\n${resumenFallas(reglas)}`);
  if (problemas.length) return { ok: false, problemas, puntaje: reglas.puntaje };
  if (faltantes.length) return { ok: true, faltantes, guion: { ...g, _espera: { faltan: [...new Set(faltantes.map((x) => x.id))], detalle: faltantes, desde: new Date().toISOString() } }, puntaje };

  const { guion: dirigido, notas } = dirigir({ ...g });
  const final = {
    cuenta: g.cuenta,
    estilo: g.estilo,
    titulo: g.titulo,
    descripcionPost: g.descripcionPost,
    hashtags: g.hashtags,
    gancho: g.gancho,
    formato: g.formato,
    ...(g.duracion ? { duracion: g.duracion } : {}),
    ...(g.voz ? { voz: g.voz } : {}),
    escenas: dirigido.escenas,
    ...(g._noticia ? { _noticia: g._noticia } : {}),
    _cola: { autor: g._autor || 'claude', puntaje: reglas.puntaje, director: notas, subido: new Date().toISOString() },
  };
  return { ok: true, guion: final, puntaje: reglas.puntaje };
};

const juntarArchivos = (rutas) => rutas.flatMap((r) => {
  if (!fs.existsSync(r)) { log(`⚠ no existe: ${r}`); return []; }
  if (fs.statSync(r).isDirectory()) return fs.readdirSync(r).filter((f) => f.endsWith('.json')).sort().map((f) => path.join(r, f));
  return [r];
});

// ---- lo que Claude aprende de sus propios rechazos (rama guiones: aprendido/claude.json) ----
// Cada rechazo de `subir` se guarda como regla general (sin números de escena ni textos). El encargo trae las que más se
// repiten, para que Claude no vuelva a cometer el mismo error. El director general también las puede leer.
export const normalizarFalla = (p) => String(p).split('\n')[0]
  .replace(/^\s*-\s*/, '').replace(/^\[(GRAVE|leve)\]\s*/i, '').replace(/^(noticia|reglas):\s*/i, '').replace(/^[ÚU]ltima escena:\s*/i, '').replace(/^escena \d+:\s*/i, '')
  .replace(/"[^"]*"/g, '"…"').replace(/\d+([.,]\d+)?/g, 'N').replace(/\s+/g, ' ').trim().slice(0, 180);
export const leerAprendido = () => { try { return JSON.parse(leerRama(RAMA(), 'aprendido/claude.json')[0]?.contenido || '{}'); } catch { return {}; } };
const anotarRechazos = (rechazados) => {
  const nuevas = new Set(rechazados.flatMap((r) => r.problemas.flatMap((p) => String(p).split('\n').filter((l) => l.trim() && !/^reglas: \d+\/100/.test(l.trim())).map(normalizarFalla))).filter((x) => x.length > 12));
  if (!nuevas.size) return;
  try {
    const aprendido = leerAprendido();
    const hoy = new Date().toISOString().slice(0, 10);
    for (const t of nuevas) aprendido[t] = { veces: (aprendido[t]?.veces || 0) + 1, ultima: hoy };
    subirArchivos(RAMA(), { 'aprendido/claude.json': JSON.stringify(aprendido, null, 1) + '\n' }, `aprendido: ${nuevas.size} falla(s) de guiones`);
    log(`📚 ${nuevas.size} falla(s) anotadas para no repetirlas (aprendido/claude.json)`);
  } catch { /* sin internet: no pasa nada */ }
};

/** Revisa y sube guiones a la cola. Regresa { subidos, rechazados }. */
export const subirACola = (rutas, { probar = false } = {}) => {
  const cfg = cargarConfig();
  const indice = cargarIndice();
  const fecha = new Date().toISOString().slice(0, 10);
  const archivos = {};
  const rechazados = [];
  // se leen una sola vez por idioma, solo si hay guiones de noticias
  const cacheNoticias = {};
  const noticias = (idioma) => (cacheNoticias[idioma] ??= noticiasVigentes({ idioma }));
  const aceptados = [];
  for (const archivo of juntarArchivos(rutas)) {
    let g;
    try { g = JSON.parse(fs.readFileSync(archivo, 'utf8')); } catch (e) { rechazados.push({ archivo, problemas: [`no es JSON válido: ${e.message}`] }); continue; }
    const r = prepararGuion(g, { cfg, indice, noticias });
    if (!r.ok) { rechazados.push({ archivo, problemas: r.problemas }); continue; }
    const ruta = `${r.faltantes ? 'espera' : 'cola'}/${g.cuenta}/${fecha}-${g.cuenta}-${slug(g.titulo)}.json`;
    archivos[ruta] = JSON.stringify(r.guion, null, 2) + '\n';
    aceptados.push({ archivo, ruta, guion: r.guion });
    log(`  ${r.faltantes ? '⏸' : '✓'} ${path.basename(archivo)} → ${ruta} (${r.puntaje}/100)${r.faltantes ? ` · falta: ${r.guion._espera.faltan.join(', ')}` : ''}`);
  }
  // variedad del lote: que no salgan todos iguales (mismo estilo/luz)
  for (const m of variedadLote(aceptados)) {
    const a = aceptados.find((x) => x.archivo === m.archivo);
    if (a) delete archivos[a.ruta];
    rechazados.push({ archivo: m.archivo, problemas: [m.problema] });
  }
  rechazados.forEach((x) => log(`  ✗ ${path.basename(x.archivo)}:\n     - ${x.problemas.join('\n     - ')}`));
  if (rechazados.length) anotarRechazos(rechazados);
  const subidos = Object.keys(archivos);
  if (subidos.length && !probar) {
    const estado = subirArchivos(RAMA(), archivos, `cola: ${subidos.length} guion(es) (${subidos.filter((x) => x.startsWith('espera/')).length} en espera)`);
    log(`⬆ ${subidos.length} guion(es) en la rama "${RAMA()}" (${estado})`);
  } else if (probar) log(`(prueba: no se subió nada; ${subidos.length} pasan, ${rechazados.length} no)`);
  return { subidos, rechazados };
};

const leerUsados = () => {
  const usados = new Set();
  const mios = [];
  const yo = `usados/${idCompu()}.json`;
  for (const { ruta, contenido } of leerRama(RAMA(), 'usados/')) {
    try {
      const lista = JSON.parse(contenido);
      lista.forEach((x) => usados.add(x));
      if (ruta === yo) mios.push(...lista);
    } catch { /* archivo roto: se ignora */ }
  }
  return { usados, mios, yo };
};

/** Lo que queda en la cola, por cuenta: { cuenta: [rutas] } */
export const pendientesEnCola = () => {
  const { usados } = leerUsados();
  const porCuenta = {};
  for (const { ruta } of leerRama(RAMA(), 'cola/')) {
    if (usados.has(ruta) || !ruta.endsWith('.json')) continue;
    const cuenta = ruta.split('/')[1];
    (porCuenta[cuenta] ||= []).push(ruta);
  }
  return porCuenta;
};

/**
 * La fábrica lo llama antes de pedirle guiones a Gemini: pasa hasta `cantidad` guiones de la cola a guiones/pendientes
 * y los marca como usados por esta compu. Si no hay internet o la cola está vacía, regresa 0 y la fábrica sigue con Gemini.
 */
export const tomarDeLaCola = (cuentaId, cantidad) => {
  if (process.env.COLA_GUIONES === '0' || cantidad <= 0) return 0;
  try {
    const { usados, mios, yo } = leerUsados();
    const libres = leerRama(RAMA(), `cola/${cuentaId}/`)
      .filter(({ ruta }) => ruta.endsWith('.json') && !usados.has(ruta))
      .filter(({ contenido }) => { try { return guionVigente(JSON.parse(contenido)); } catch { return false; } }) // noticias de más de 36 h: no
      .sort((a, b) => a.ruta.localeCompare(b.ruta))
      .slice(0, cantidad);
    if (!libres.length) return 0;
    asegurarCarpetas();
    // primero se marcan como usados (si otra compu agarró los mismos al mismo tiempo, el reintento de la rama lo resuelve)
    subirArchivos(RAMA(), { [yo]: JSON.stringify([...mios, ...libres.map((x) => x.ruta)], null, 1) + '\n' }, `${idCompu()} toma ${libres.length} de ${cuentaId}`);
    for (const { ruta, contenido } of libres) fs.writeFileSync(path.join(RUTAS.guiones.pendientes, path.basename(ruta)), contenido);
    log(`📥 ${libres.length} guion(es) de la cola para ${cuentaId} (escritos por Claude, sin gastar Gemini)`);
    return libres.length;
  } catch (e) {
    log(`⚠ no pude leer la cola de guiones (${String(e.message).split('\n')[0]}); uso Gemini`);
    return 0;
  }
};

// ---- guiones en espera (les falta una pieza, un fondo o un ícono) ----
const leerHechos = () => { try { return new Set(JSON.parse(leerRama(RAMA(), 'espera-hechos.json')[0]?.contenido || '[]')); } catch { return new Set(); } };

/** Todo lo que falta en los guiones en espera, junto: { parte: [guiones] }. Es la lista de trabajo de Claude. */
export const faltaEnEspera = () => {
  const hechos = leerHechos();
  const partes = {};
  const guiones = [];
  for (const { ruta, contenido } of leerRama(RAMA(), 'espera/')) {
    if (hechos.has(ruta) || !ruta.endsWith('.json')) continue;
    let g; try { g = JSON.parse(contenido); } catch { continue; }
    guiones.push({ ruta, g });
    for (const p of g._espera?.faltan || []) (partes[p] ||= []).push(ruta);
  }
  return { partes, guiones };
};

/** Vuelve a revisar los guiones en espera: los que ya tienen todo pasan a la cola (con las piezas nuevas). */
export const liberarEspera = ({ probar = false } = {}) => {
  const cfg = cargarConfig();
  const indice = cargarIndice();
  const hechos = leerHechos();
  const archivos = {};
  const siguen = [];
  for (const { ruta, g } of faltaEnEspera().guiones) {
    const { _espera, _cola, ...limpio } = g;
    const r = prepararGuion(limpio, { cfg, indice });
    if (r.ok && !r.faltantes) {
      archivos[ruta.replace(/^espera\//, 'cola/')] = JSON.stringify(r.guion, null, 2) + '\n';
      hechos.add(ruta);
      log(`  ✓ ${ruta} ya se puede hacer → cola`);
    } else siguen.push(`${ruta} · falta: ${(r.guion?._espera?.faltan || r.problemas || []).join(', ')}`);
  }
  siguen.forEach((x) => log(`  ⏸ ${x}`));
  const n = Object.keys(archivos).length;
  if (n && !probar) {
    archivos['espera-hechos.json'] = JSON.stringify([...hechos], null, 1) + '\n';
    log(`⬆ ${n} guion(es) regresan a la cola (${subirArchivos(RAMA(), archivos, `espera → cola: ${n}`)})`);
  }
  return { liberados: n, siguen: siguen.length };
};

/** La fábrica lo llama si un guion de la cola se cortó porque le faltaba algo: lo regresa a espera/ para Claude. */
export const mandarAEspera = (archivoLocal, faltantes) => {
  try {
    const g = JSON.parse(fs.readFileSync(archivoLocal, 'utf8'));
    const ruta = `espera/${g.cuenta}/${path.basename(archivoLocal)}`;
    g._espera = { faltan: [...new Set(faltantes.map((x) => x.id))], detalle: faltantes, desde: new Date().toISOString(), compu: idCompu() };
    subirArchivos(RAMA(), { [ruta]: JSON.stringify(g, null, 2) + '\n' }, `${idCompu()}: ${path.basename(archivoLocal)} en espera`);
    log(`  ⏸ ${path.basename(archivoLocal)} regresó a la cola de espera (Claude hace lo que falta)`);
  } catch (e) { log(`  (no pude mandarlo a la espera de la rama: ${String(e.message).split('\n')[0]})`); }
};

// ---- línea de comandos ----
const esMain = process.argv[1] && path.resolve(process.argv[1]) === path.resolve(new URL(import.meta.url).pathname);
if (esMain) {
  const [accion, ...resto] = process.argv.slice(2);
  const valor = (f) => { const i = resto.indexOf(f); return i !== -1 ? resto[i + 1] : undefined; };
  if (accion === 'subir') {
    const rutas = resto.filter((x, i) => !x.startsWith('--') && !['--cuenta'].includes(resto[i - 1]));
    if (!rutas.length) { console.log('Uso: npm run cola-guiones -- subir <guion.json | carpeta> [--probar]'); process.exit(1); }
    const { rechazados } = subirACola(rutas, { probar: resto.includes('--probar') });
    process.exit(rechazados.length ? 2 : 0);
  } else if (accion === 'encargo') {
    const cuenta = valor('--cuenta');
    if (!cuenta) { console.log('Uso: npm run cola-guiones -- encargo --cuenta <id> [--cantidad N]'); process.exit(1); }
    console.log(`Encargo listo: ${await armarEncargo(cuenta, parseInt(valor('--cantidad') || '5', 10))}`);
  } else if (accion === 'ver') {
    const p = pendientesEnCola();
    const cuentas = Object.keys(p).sort();
    if (!cuentas.length) console.log('La cola está vacía (las compus usarán Gemini).');
    cuentas.forEach((c) => console.log(`${c}: ${p[c].length} guion(es)`));
  } else if (accion === 'espera') {
    const { partes, guiones } = faltaEnEspera();
    if (!guiones.length) console.log('No hay guiones en espera: a todos les alcanza lo que hay.');
    else {
      console.log(`${guiones.length} guion(es) en espera. Lo que falta (hazlo todo junto, pruébalo en chiquito y luego: npm run cola-guiones -- liberar):`);
      Object.entries(partes).sort((a, b) => b[1].length - a[1].length).forEach(([p, gs]) => console.log(`- ${p}  (lo piden ${gs.length}: ${gs.map((x) => path.basename(x)).join(', ')})`));
    }
  } else if (accion === 'liberar') {
    const r = liberarEspera({ probar: resto.includes('--probar') });
    console.log(`${r.liberados} regresan a la cola · ${r.siguen} siguen en espera`);
  } else if (accion === 'bajar') {
    const cuenta = valor('--cuenta');
    if (!cuenta) { console.log('Uso: npm run cola-guiones -- bajar --cuenta <id> [--cantidad N]'); process.exit(1); }
    const n = tomarDeLaCola(cuenta, parseInt(valor('--cantidad') || '3', 10));
    console.log(n ? `Listo: ${n} en guiones/pendientes/` : 'No había guiones en la cola para esa cuenta.');
  } else {
    console.log('Uso: npm run cola-guiones -- subir <archivos> | ver | bajar --cuenta <id> --cantidad N   (ver COLA-GUIONES.md)');
  }
}
