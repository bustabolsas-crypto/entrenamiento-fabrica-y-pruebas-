#!/usr/bin/env node
// Convierte UN guion (JSON) en un MP4.
//   node fabrica/producir.js guiones/pendientes/mi-guion.json
// Opciones:
//   --sin-voz           no llama a Edge TTS; estima tiempos (video mudo con subtítulos, útil para probar). En inglés: --no-voice
//   --voz-archivo X.mp3 usa un audio ya grabado para todo el video (reparte tiempos por escena)
//   --hilos N           hilos de render (por defecto: la mitad de los núcleos)
//   --revisar           no renderiza el video: saca 3 cuadros por escena en una imagen (output/revision/)
//   --revision-visual   antes del render, un agente con visión revisa los cuadros y corrige (usa la IA)
//   --voz-local         usa la voz de respaldo (sin internet) en lugar de Microsoft
//   --2k / --4k         exporta en 1440×2560 o 2160×3840 (por defecto 1080×1920; tarda ~1.8× / ~3.5× más)
import fs from 'fs';
import path from 'path';
import os from 'os';
import { fileURLToPath } from 'url';
import { bundle } from '@remotion/bundler';
import { renderMedia, renderStill, selectComposition } from '@remotion/renderer';
import { tx } from './lib/kit-idioma.js';
import { espanolEnGuion, espanolEnCuadros, idiomaDelGuion, resumenIdioma, permitidasDe, palabrasEnEspanol } from './lib/idioma.js';
import { prepararCine3D } from './lib/blender.js';
import { execFileSync, spawnSync } from 'child_process';
import { RUTAS, BIN, log, slug, asegurarCarpetas } from './lib/rutas.js';
import { leerGuion } from './lib/leer-guion.js';
import { cargarCuenta } from './lib/cuentas.js';
import { construirIndice } from './lib/catalogo.js';
import { validarGuion, registrarFaltantes, calcularTiempos } from './lib/guion.js';
import { resolverVoz, generarVoces, unirVoces, duracionAudio, estimarPalabras } from './lib/voz.js';
import { resolverIconos } from './lib/recursos.js';
import { asegurarToma3D } from './lib/tomas3d.js';
import { estilosDeCuenta } from './lib/elegir.js';
import { cargarEstilo, prepararNarracion, marcarEnfasis, planearEscenas } from './lib/estilo.js';

// Las piezas 3D necesitan WebGL. 'swangle' dibuja con el procesador (sirve sin tarjeta de video).
// Si tu compu tiene GPU, prueba: export GL=angle
const OPCIONES_CHROME = { gl: process.env.GL || 'swangle' };
// Calidad de exportación: 1080 (normal), 2k (1440×2560), 4k (2160×3840)
const ESCALAS = { 1080: 1, '2k': 4 / 3, '4k': 2 };

let bundleCache = null;
export const obtenerBundle = async () => {
  if (bundleCache) return bundleCache;
  const { sinComponente, sinFicha } = construirIndice();
  if (sinComponente.length) log(tx(`  Aviso: fichas sin componente (no se usarán): ${sinComponente.join(', ')}`, `  Note: catalog cards with no component (won't be used): ${sinComponente.join(', ')}`));
  if (sinFicha.length) log(tx(`  Aviso: componentes sin ficha en el catálogo: ${sinFicha.join(', ')}`, `  Note: components with no catalog card: ${sinFicha.join(', ')}`));
  log(tx('Empaquetando Remotion (una sola vez por corrida)...', 'Bundling Remotion (once per run)...'));
  bundleCache = await bundle({ entryPoint: RUTAS.entrada, publicDir: RUTAS.public });
  // cada paquete pesa ~300 MB en la carpeta temporal: se borra al terminar (error real: 118 paquetes llenaron el disco)
  const dir = bundleCache;
  process.on('exit', () => { try { fs.rmSync(dir, { recursive: true, force: true }); } catch { /* ya no estaba */ } });
  return bundleCache;
};

const elegir = (lista) => lista[Math.floor(Math.random() * lista.length)];

// "musica" puede ser un tipo ("lofi") o varios (["lofi", "documental"]): se elige uno al azar.
// Si falta la carpeta de ese tipo, avisa (corre: npm run musica).
// los tipos de música también con nombre en inglés (kit en inglés): "happy" = la carpeta "alegre"
const MUSICA_EN = { happy: 'alegre', fun: 'divertida', mystery: 'misterio', suspense: 'suspenso', chill: 'lofi', lofi: 'lofi', corporate: 'corporativa', epic: 'epica', cinematic: 'cinematica', documentary: 'documental', energetic: 'energetica', emotional: 'emotiva', kids: 'infantil', news: 'noticias', tech: 'tecno', horror: 'terror', none: 'ninguna' };
// La pista se elige por el título (siempre la misma para el mismo video, distinta entre videos): al azar se repetía mucho
// la misma canción (7 dic, Marcelo: "hay que variarle más"). 41 pistas CC0 nuevas en curiosa/documental/misterio/energetica.
const hashTexto = (t) => { let h = 2166136261; for (const c of String(t || '')) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0; return h; };
const elegirMusica = (pedido, semilla) => {
  const porSemilla = (lista, sal) => (semilla ? lista[hashTexto(semilla + sal) % lista.length] : elegir(lista));
  const elegida = Array.isArray(pedido) ? porSemilla(pedido, 'cat') : pedido;
  const categoria = MUSICA_EN[elegida] || elegida;
  if (!categoria || categoria === 'ninguna') return undefined;
  if (!fs.existsSync(path.join(RUTAS.musica, categoria))) log(tx(`  Aviso: no hay música "${categoria}". Corre: npm run musica`, `  Note: no "${categoria}" music yet. Run: npm run music`));
  const dir = path.join(RUTAS.musica, categoria);
  if (!fs.existsSync(dir)) return undefined;
  const pistas = fs.readdirSync(dir).filter((f) => /\.(mp3|m4a|wav|ogg)$/i.test(f));
  return pistas.length ? `musica/${categoria}/${porSemilla(pistas.sort(), 'pista')}` : undefined;
};

// La música generada empieza con una intro bajita (~8 s): el gancho quedaba casi en silencio.
// Se mide con ffmpeg en qué segundo ya suena fuerte y desde ahí empieza (se guarda en un .json junto a la pista).
const inicioMusica = (ruta) => {
  if (!ruta) return 0;
  const archivo = path.join(RUTAS.public, ruta);
  const cache = `${archivo}.inicio.json`;
  try { return JSON.parse(fs.readFileSync(cache, 'utf8')).segundo; } catch { /* no medido aún */ }
  let segundo = 0;
  try {
    const vol = [];
    for (let s = 0; s < 12; s++) {
      // ffmpeg escribe el volumen en stderr
      const out = spawnSync(BIN.ffmpeg || 'ffmpeg', ['-hide_banner', '-ss', String(s), '-t', '1', '-i', archivo, '-af', 'volumedetect', '-f', 'null', '-'], { encoding: 'utf8' }).stderr || '';
      vol.push(Number((out.match(/mean_volume: (-?[\d.]+)/) || [])[1] ?? -90));
    }
    const fuerte = Math.max(...vol);
    if (fuerte <= -80) throw new Error('sin medida');
    segundo = Math.max(0, vol.findIndex((v) => v >= fuerte - 4));
    fs.writeFileSync(cache, JSON.stringify({ segundo }));
  } catch { /* sin ffmpeg: desde el principio */ }
  return segundo;
};

/**
 * Hoja de revisión: 3 cuadros por escena (inicio, medio, final) en una sola imagen.
 * Sirve para revisar un guion en segundos antes de gastar minutos en el render (la IA también la puede leer).
 */
const hojaDeRevision = async ({ bundleDir, inputProps, escenas, id, escala = parseFloat(process.env.REVISION_ESCALA || '0.25'), sufijo = '' }) => {
  const browserExecutable = process.env.NAVEGADOR || null;
  const composition = await selectComposition({ serveUrl: bundleDir, id: inputProps.formato === 'horizontal' ? 'VideoHorizontal' : 'VideoFabrica', inputProps, browserExecutable, chromiumOptions: OPCIONES_CHROME });
  const dir = path.join(RUTAS.trabajo, id, `cuadros${sufijo}`);
  fs.rmSync(dir, { recursive: true, force: true });
  fs.mkdirSync(dir, { recursive: true });
  const filas = [];
  for (const [i, e] of escenas.entries()) {
    const cuadros = [];
    for (const [j, p] of [0.25, 0.6, 0.92].entries()) {
      const frame = Math.min(composition.durationInFrames - 1, e.inicio + Math.round(e.duracion * p));
      const archivo = path.join(dir, `e${String(i + 1).padStart(2, '0')}-${j}.png`);
      await renderStill({ composition, serveUrl: bundleDir, output: archivo, frame, inputProps, browserExecutable, chromiumOptions: OPCIONES_CHROME, scale: escala });
      cuadros.push(archivo);
    }
    // la fila de la escena (3 cuadros lado a lado): es lo que ve el revisor visual
    const imagen = path.join(dir, `fila-${String(i + 1).padStart(2, '0')}.png`);
    execFileSync(BIN.ffmpeg, ['-y', '-loglevel', 'error', ...cuadros.flatMap((c) => ['-i', c]), '-filter_complex', 'hstack=inputs=3', imagen], { shell: false });
    filas.push({ cuadros, imagen });
    log(tx(`  revisión: escena ${i + 1}/${escenas.length}`, `  review: scene ${i + 1}/${escenas.length}`));
  }
  const dirSalida = path.join(RUTAS.output, 'revision');
  fs.mkdirSync(dirSalida, { recursive: true });
  const hoja = path.join(dirSalida, `${id}${sufijo}.png`);
  execFileSync(BIN.ffmpeg, ['-y', '-loglevel', 'error', '-framerate', '1', '-pattern_type', 'glob', '-i', path.join(dir, 'e*.png'),
    '-filter_complex', `tile=3x${escenas.length}:padding=6:color=white`, '-frames:v', '1', hoja], { shell: false });
  return { hoja, filas };
};

/**
 * Guardia de idioma con OCR: dibuja 2 cuadros por escena más grandes y lee el texto con tesseract.
 * Atrapa textos fijos dentro de las piezas (botones, etiquetas, fechas) que no vienen en el guion.
 * Regresa los hallazgos ([] = limpio) o null si no hay tesseract.
 */
const espanolEnVideo = async ({ bundleDir, inputProps, escenas, id, permitidas }) => {
  const browserExecutable = process.env.NAVEGADOR || null;
  const composition = await selectComposition({ serveUrl: bundleDir, id: inputProps.formato === 'horizontal' ? 'VideoHorizontal' : 'VideoFabrica', inputProps, browserExecutable, chromiumOptions: OPCIONES_CHROME });
  const dir = path.join(RUTAS.trabajo, id, 'ocr');
  fs.rmSync(dir, { recursive: true, force: true });
  fs.mkdirSync(dir, { recursive: true });
  const imagenes = [];
  for (const [i, e] of escenas.entries()) {
    for (const [j, p] of [0.6, 0.95].entries()) {
      const frame = Math.min(composition.durationInFrames - 1, e.inicio + Math.round(e.duracion * p));
      const archivo = path.join(dir, `escena-${String(i + 1).padStart(2, '0')}-${j}.png`);
      await renderStill({ composition, serveUrl: bundleDir, output: archivo, frame, inputProps, browserExecutable, chromiumOptions: OPCIONES_CHROME, scale: 0.6 });
      imagenes.push(archivo);
    }
  }
  return espanolEnCuadros(imagenes, { permitidas });
};

/**
 * Produce un video. Devuelve { estado: 'listo'|'en-espera'|'error', salida?, errores?, faltantes? }
 */
export const producirVideo = async (archivoGuion, opciones = {}) => {
  asegurarCarpetas();
  const guion = leerGuion(archivoGuion);
  const cuenta = cargarCuenta(guion.cuenta);
  const bundleDir = await obtenerBundle();
  const indice = JSON.parse(fs.readFileSync(RUTAS.indiceCatalogo, 'utf8'));

  // 1. Validar contra el catálogo
  const { errores, faltantes } = validarGuion(guion, indice);
  if (faltantes.length) {
    registrarFaltantes(faltantes, guion, archivoGuion);
    return { estado: 'en-espera', faltantes };
  }
  if (errores.length) return { estado: 'error', errores };

  // 1b. GUARDIA DE IDIOMA (ver INGLES.md): en un video en inglés no puede ir ni una palabra en español
  const idioma = idiomaDelGuion(guion, { [guion.cuenta]: cuenta });
  if (idioma === 'en' && !process.env.IDIOMA_SIN_GUARDIA) {
    const hallazgos = espanolEnGuion(guion);
    if (hallazgos.length) return { estado: 'error', errores: [tx(`Hay español en un guion en inglés (si es un nombre propio, agrégalo a "nombresPropios" o "espanolPermitido"):\n${resumenIdioma(hallazgos)}`, `There's Spanish in an English script (if it's a proper name, add it to "espanolPermitido"):\n${resumenIdioma(hallazgos)}`)] };
  }

  const fecha = new Date().toISOString().slice(0, 10);
  const id = `${fecha}-${slug(guion.titulo)}-${Math.random().toString(36).slice(2, 6)}`;
  const carpeta = path.join(RUTAS.trabajo, id);
  fs.mkdirSync(carpeta, { recursive: true });
  log(`▶ ${guion.titulo || id} (${cuenta.handle})`);

  // 2. Estilo y narraciones (los *asteriscos* marcan énfasis y no se leen en voz)
  const estilo = cargarEstilo(guion.estilo || cuenta.estilo || Object.keys(estilosDeCuenta(cuenta))[0]);
  const narraciones = guion.escenas.map((e) => prepararNarracion(e.narracion));
  const escenasVoz = guion.escenas.map((e, i) => ({ ...e, narracion: narraciones[i].limpia }));

  // 3. Voz
  let voces;
  let archivoVoz;
  let hueco;
  if (opciones.vozArchivo) {
    const total = duracionAudio(opciones.vozArchivo);
    const largos = escenasVoz.map((e) => e.narracion.length);
    const suma = largos.reduce((a, b) => a + b, 0);
    voces = escenasVoz.map((e, i) => {
      const d = (largos[i] / suma) * total;
      return { duracion: d, palabras: estimarPalabras(e.narracion, d) };
    });
    archivoVoz = opciones.vozArchivo;
    hueco = 0;
  } else if (guion.vozPropia) {
    // clips: la voz es la del video (el creador hablando); los subtítulos salen de su transcripción (Whisper)
    voces = escenasVoz.map((e) => ({ duracion: e.duracionMinima || 3, palabras: e.palabras || [] }));
    hueco = 0;
  } else {
    const v = resolverVoz(guion.voz || elegir(cuenta.voces));
    if (idioma === 'en' && !/^en-/i.test(v.id)) return { estado: 'error', errores: [tx(`El video es en inglés pero la voz "${v.id}" no es en inglés. Pon una voz en- en la cuenta (ej. "andrew", "ava").`, `The video is in English but the voice "${v.id}" isn't. Use an English voice in the account (e.g. "andrew", "ava").`)] };
    const modo = opciones.sinVoz ? 'estimado' : opciones.vozLocal ? 'local' : 'edge';
    voces = generarVoces(escenasVoz, { voz: v.id, velocidad: guion.velocidad || v.velocidad, tono: guion.tono || v.tono, respaldo: v.respaldo, carpeta, modo, cache: guion.vozCache && path.join(RUTAS.raiz, guion.vozCache), soloCache: opciones.soloCache, sinRespaldo: !!guion.sinRespaldo });
  }
  voces = voces.map((v, i) => ({ ...v, palabras: marcarEnfasis(marcarEnfasis(v.palabras, narraciones[i].enfasis), narraciones[i].peligro || [], 'peligro') }));
  // Sin silencios muertos entre frases (base 10: ninguna pausa > 0.25-0.9 s; los nuestros tenían 0.75-1.25 s en cada cambio de escena):
  // la voz de cada escena se recorta del inicio de la 1a palabra al final de la última (+ un respiro corto).
  if (process.env.RECORTE_VOZ !== '0' && !guion.vozPropia && !opciones.vozArchivo) {
    voces = voces.map((v) => {
      if (!v.archivo || !v.palabras?.length) return v;
      const desde = Math.max(0, v.palabras[0].inicio - 0.04);
      const hasta = Math.min(v.duracion, v.palabras[v.palabras.length - 1].fin + 0.14);
      if (hasta - desde < 0.3 || (desde < 0.05 && v.duracion - hasta < 0.05)) return v;
      return { ...v, recorte: { desde, hasta }, duracion: hasta - desde, palabras: v.palabras.map((p) => ({ ...p, inicio: +(p.inicio - desde).toFixed(3), fin: +(p.fin - desde).toFixed(3) })) };
    });
  }

  // 4. Tiempos, transiciones, cámara, efectos y props listas (se puede volver a armar si el revisor visual cambia algo)
  const armar = (g) => {
    const tiempos = calcularTiempos(g, voces, hueco === undefined ? { indice, ...(g.pausa ? { hueco: g.pausa } : {}) } : { hueco, indice });
    let vozFinal = archivoVoz;
    if (!opciones.vozArchivo && voces[0].archivo) vozFinal = unirVoces(voces, tiempos.huecos, path.join(carpeta, 'voz.mp3'));
    const plan = planearEscenas({ guion: g, estilo, indice, escenasT: tiempos.escenas, palabrasPorEscena: tiempos.palabrasPorEscena });
    plan.avisos.forEach((a) => log(`  ${tx('Aviso', 'Note')}: ${a}`));
    // lo que el código agrega al planear (onomatopeyas, stickers) también pasa por la guardia de idioma
    if (idioma === 'en' && !process.env.IDIOMA_SIN_GUARDIA) {
      const agregados = plan.escenas.flatMap((e, i) => (e.stickers || []).map((st) => ({ i, t: String(st.texto || '') })))
        .flatMap(({ i, t }) => palabrasEnEspanol(t, { permitidas: permitidasDe(g) }).map((h) => `  escena ${i + 1}: "${h.palabra}" en el sticker "${t}"`));
      if (agregados.length) return { estado: 'error', errores: [tx(`El plan agregó español a un video en inglés:\n${agregados.join('\n')}`, `The plan added Spanish to an English video:\n${agregados.join('\n')}`)] };
    }
    // Íconos de la biblioteca (pizza, cohete, bandera:mx...) → dibujo listo dentro de las props
    // biblioteca 3D: bajar los clips que pide el guion antes de renderizar (error real: 404 en el render de GitHub)
    for (const e of plan.escenas) if (e.pieza === 'Toma3D' && e.props?.toma && !asegurarToma3D(e.props.toma, e.props.luz || 'dia')) throw new Error(`Falta la toma 3D ${e.props.toma}-${e.props.luz || 'dia'} en la release biblioteca-3d`);
    // el paquete de Remotion copia public/ cuando se arma: si ya estaba armado, los clips recién bajados no están adentro (error real: 404)
    if (bundleCache && fs.existsSync(path.join(RUTAS.public, 'tomas3d'))) fs.cpSync(path.join(RUTAS.public, 'tomas3d'), path.join(bundleCache, 'public', 'tomas3d'), { recursive: true });
    const iconosFaltantes = resolverIconos(plan.escenas);
    if (iconosFaltantes.length) log(tx(`  Aviso: no encontré estos íconos (anotados en piezas-faltantes/iconos.md): ${iconosFaltantes.join(', ')}`, `  Note: couldn't find these icons (logged in piezas-faltantes/iconos.md): ${iconosFaltantes.join(', ')}`));
    // Copiar la voz dentro del bundle para que Remotion la encuentre con staticFile()
    let rutaVozPublica;
    if (vozFinal) {
      rutaVozPublica = `trabajo/${id}/voz${path.extname(vozFinal)}`;
      const destino = path.join(bundleDir, 'public', rutaVozPublica);
      fs.mkdirSync(path.dirname(destino), { recursive: true });
      fs.copyFileSync(vozFinal, destino);
    }
    const inputProps = {
      cuenta: g.cuenta,
      escenas: plan.escenas,
      efectos: plan.efectos,
      ...(plan.marcador ? { marcador: plan.marcador } : {}), // marcador encima de todo el video (base 10)
      palabras: tiempos.palabras,
      estiloSubtitulos: g.subtitulos === false ? 'ninguno' : (g.estiloSubtitulos || estilo.subtitulos || 'karaoke'),
      colorSubtitulos: g.colorSubtitulos || estilo.colorSubtitulos || undefined,
      duracionFrames: tiempos.duracionFrames,
      voz: rutaVozPublica,
      musica,
      musicaDesde: musicaDesde,
      volumenMusica: g.volumenMusica,
      etiqueta: g.etiqueta || undefined,
      subtitulos: g.subtitulos !== false,
      formato: g.orientacion === 'horizontal' ? 'horizontal' : undefined, // YouTube largo 16:9 (guion con "orientacion": "horizontal")
      idioma, // textos fijos de las piezas en el idioma del video (remotion-app/src/idioma.tsx)
    };
    return { tiempos, plan, inputProps };
  };
  const musica = elegirMusica(guion.musica || cuenta.musica, guion.titulo);
  const musicaDesde = inicioMusica(musica);
  let guionActual = guion;
  let { tiempos, plan, inputProps } = armar(guionActual);

  // Cine 3D repartido en varias compus (GitHub): solo contar las escenas 3D, o hacer solo una y dejarla en caché
  if (opciones.cineLista || opciones.cineEscena !== undefined) {
    const cine = plan.escenas.filter((e) => e.pieza === 'Cine3D');
    if (opciones.cineLista) fs.writeFileSync(opciones.cineLista, JSON.stringify(cine.map((_, i) => i)));
    if (opciones.cineEscena !== undefined && cine[opciones.cineEscena]) await prepararCine3D([cine[opciones.cineEscena]], null, { modo: 'video' });
    if (!opciones.conservarTrabajo) fs.rmSync(carpeta, { recursive: true, force: true });
    return { estado: 'cine', escenas: cine.length };
  }

  // 5. Revisor visual (agencia): mira los cuadros antes del render completo y corrige lo que se vea mal
  if (opciones.revisionVisual && !opciones.revision) {
    const { revisarVisual, aplicarCambios } = await import('./agencia/revisor-visual.js');
    const { anotarLeccion } = await import('./agencia/lecciones.js');
    const rondas = Number(process.env.AGENCIA_RONDAS_VISUALES ?? 1);
    let mejor = null;
    for (let r = 0; r <= rondas; r++) {
      await prepararCine3D(plan.escenas, bundleDir, { modo: 'cuadros' });
      const { filas } = await hojaDeRevision({ bundleDir, inputProps, escenas: plan.escenas, id, escala: 0.3, sufijo: `-v${r + 1}` });
      try {
        const rv = await revisarVisual({ guion: guionActual, filas, indice });
        log(`  👁 revisión visual ${r + 1}: ${rv.puntaje}/100${rv.problemas.length ? ` · ${rv.problemas.length} problema(s)` : ''}`);
        if (!mejor || rv.puntaje > mejor.puntaje) mejor = { puntaje: rv.puntaje, guion: guionActual };
        if (r === 0) anotarLeccion(rv.leccion, 'visual', { tecnica: guion.estilo === 'clips' ? 'clips' : ['cine3d', 'lowpoly3d', 'juguete3d', 'plastilina3d', 'caricatura3d'].includes(guion.estilo) ? '3d' : '2d', idioma: idiomaDelGuion(guion) });
        if (r === rondas || rv.puntaje >= 90 || !rv.cambios.length) break;
        const { guion: cambiado, aplicados } = aplicarCambios(guionActual, rv.cambios, indice);
        if (!aplicados.length) break;
        aplicados.forEach((a) => log(`    arreglo: ${a}`));
        guionActual = cambiado;
        ({ tiempos, plan, inputProps } = armar(guionActual));
      } catch (e) {
        log(`  Aviso: el revisor visual falló (${String(e.message).slice(0, 120)}); sigo con lo que hay.`);
        break;
      }
    }
    if (mejor && mejor.guion !== guionActual) { guionActual = mejor.guion; ({ tiempos, plan, inputProps } = armar(guionActual)); }
    if (guionActual !== guion) {
      guionActual._agencia = { ...(guionActual._agencia || {}), revisionVisual: mejor?.puntaje };
      fs.writeFileSync(archivoGuion, JSON.stringify(guionActual, null, 2) + '\n');
    }
  }

  // Guardia de idioma con OCR (videos en inglés): en revisión avisa; antes del render final, detiene
  if (idioma === 'en' && !process.env.IDIOMA_SIN_GUARDIA) {
    // el revisor visual pudo cambiar textos: se vuelve a revisar el guion antes de mirar los cuadros
    if (guionActual !== guion) {
      const otra = espanolEnGuion({ ...guionActual, idioma });
      if (otra.length && !opciones.revision) return { estado: 'error', errores: [`El revisor visual metió español en un guion en inglés:\n${resumenIdioma(otra)}`] };
    }
    await prepararCine3D(plan.escenas, bundleDir, { modo: 'cuadros' });
    const ocr = await espanolEnVideo({ bundleDir, inputProps, escenas: plan.escenas, id, permitidas: permitidasDe(guionActual) });
    if (ocr === null) log(tx('  Aviso: no hay tesseract; no pude leer los cuadros para buscar español (instálalo: sudo apt install tesseract-ocr).', '  Note: tesseract not installed; couldn\'t scan the frames for Spanish text (install it: sudo apt install tesseract-ocr).'));
    else if (ocr.length && !opciones.revision) return { estado: 'error', errores: [tx(`Se ve español en los cuadros de un video en inglés (texto fijo de alguna pieza):\n${resumenIdioma(ocr)}`, `Spanish text shows up in the frames of an English video (fixed text in some piece):\n${resumenIdioma(ocr)}`)] };
    else if (ocr.length) log(tx(`  ⚠️  ESPAÑOL EN PANTALLA (OCR):\n${resumenIdioma(ocr)}`, `  ⚠️  SPANISH ON SCREEN (OCR):\n${resumenIdioma(ocr)}`));
    else log(tx('  ✓ idioma: no se ve español en los cuadros', '  ✓ language: no Spanish visible in the frames'));
  }

  // Revisión rápida: unos cuadros por escena en una sola imagen, sin renderizar el video
  if (opciones.revision) {
    await prepararCine3D(plan.escenas, bundleDir, { modo: 'cuadros' });
    const { hoja } = await hojaDeRevision({ bundleDir, inputProps, escenas: plan.escenas, id });
    fs.rmSync(path.join(bundleDir, 'public', 'trabajo', id), { recursive: true, force: true });
    if (!opciones.conservarTrabajo) fs.rmSync(carpeta, { recursive: true, force: true });
    return { estado: 'revision', salida: hoja };
  }

  // 6. Render (las escenas Cine3D se hacen antes en Blender)
  await prepararCine3D(plan.escenas, bundleDir, { modo: 'video' });
  const calidad = String(opciones.calidad || guion.calidad || cuenta.calidad || '1080').toLowerCase();
  const dirSalida = path.join(RUTAS.output, guion.cuenta, fecha);
  fs.mkdirSync(dirSalida, { recursive: true });
  const salida = path.join(dirSalida, `${id}.mp4`);
  // Si Remotion no puede descargar su Chrome, usa uno instalado: export NAVEGADOR=/usr/bin/google-chrome
  const browserExecutable = process.env.NAVEGADOR || null;
  const composition = await selectComposition({ serveUrl: bundleDir, id: inputProps.formato === 'horizontal' ? 'VideoHorizontal' : 'VideoFabrica', inputProps, browserExecutable, chromiumOptions: OPCIONES_CHROME });
  const t0 = Date.now();
  let ultimo = -1;
  await renderMedia({
    composition,
    serveUrl: bundleDir,
    codec: 'h264',
    crf: 20,
    outputLocation: salida,
    inputProps,
    browserExecutable,
    chromiumOptions: OPCIONES_CHROME,
    // Calidad: se dibuja todo a mayor escala (nítido, no estirado)
    scale: ESCALAS[calidad] ?? 1,
    // Nunca más hilos que núcleos (si no, Remotion falla)
    concurrency: Math.min(os.cpus().length, opciones.hilos || Math.max(1, Math.floor(os.cpus().length / 2))),
    // los clips de video llenan la memoria (la compu mataba el render): caché de cuadros de video limitada (VIDEO_CACHE_MB)
    offthreadVideoCacheSizeInBytes: Number(process.env.VIDEO_CACHE_MB || 600) * 1024 * 1024,
    onProgress: ({ progress }) => {
      const p = Math.floor(progress * 10);
      if (p !== ultimo) { ultimo = p; process.stdout.write(`  render ${p * 10}%\r`); }
    },
  });
  if (process.env.NIVELAR !== '0') {
    // todo video se nivela a -14 LUFS (lo que esperan TikTok/Shorts; la base 10 va de -20 a -11 y los nuestros salían en -19); el video no se toca
    const tmp = salida.replace(/\.mp4$/, '.nivel.mp4');
    const r = spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', salida, '-c:v', 'copy', '-af', 'loudnorm=I=-14:TP=-1.5:LRA=11', '-c:a', 'aac', '-b:a', '192k', '-ar', '48000', '-shortest', '-movflags', '+faststart', tmp]);
    if (r.status === 0) fs.renameSync(tmp, salida); else fs.rmSync(tmp, { force: true });
  }
  log(tx(`  ✓ ${path.relative(RUTAS.raiz, salida)} (${(tiempos.duracionFrames / 30).toFixed(1)} s de video, ${calidad}, ${((Date.now() - t0) / 1000).toFixed(0)} s de render)`, `  ✓ ${path.relative(RUTAS.raiz, salida)} (${(tiempos.duracionFrames / 30).toFixed(1)} s of video, ${calidad}, ${((Date.now() - t0) / 1000).toFixed(0)} s to render)`));

  // 5. Texto para publicar + guion procesado (sirve para analizar qué funcionó)
  // YouTube largo: capítulos con tiempo (cada CapituloYT) en la descripción, y una miniatura 1280×720
  let capitulos = '';
  if (inputProps.formato === 'horizontal') {
    const hms = (f) => { const s = Math.floor(f / 30); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
    const caps = plan.escenas.filter((e) => e.pieza === 'CapituloYT');
    // YouTube pide que el primero sea 0:00, al menos 3 y de 10 s o más cada uno
    const lista = [{ inicio: 0, texto: 'Intro' }, ...caps.map((e) => ({ inicio: e.inicio, texto: [typeof e.props.numero === 'number' ? `#${e.props.numero}` : e.props.numero, e.props.titulo].filter(Boolean).join(' ') }))]
      .filter((c, i, l) => i === 0 || c.inicio - l[i - 1].inicio >= 300 || (i === 1 && c.inicio < 300));
    // si el primer capítulo empieza antes de 10 s, ese ocupa el 0:00 (no se pierde el #4 por una intro corta)
    if (lista[1] && lista[1].inicio < 300) lista.splice(0, 2, { ...lista[1], inicio: 0 });
    if (lista.length >= 3) capitulos = lista.map((c) => `${hms(c.inicio)} ${c.texto}`).join('\n');
    try {
      // fondo: el momento fuerte del #1 (o del primer clip); si el video no es de clips, un cuadro del video SIN subtítulos
      const clips = plan.escenas.filter((e) => e.pieza === 'ClipJuego' && e.props?.src);
      const mejor = clips.find((e) => String(e.props.numero) === '1') || clips.find((e) => e.props.numero !== undefined) || clips[0];
      const mini = guion.miniatura || {};
      let fondo = mini.src ? { src: mini.src, desde: mini.desde || 0 } : mejor ? { src: mejor.props.src, desde: (mejor.props.desde || 0) + (mejor.props.pico ?? 1) } : null;
      // de un video se saca el cuadro con ffmpeg (un cuadro fijo de video en Remotion a veces sale negro)
      if (fondo && /\.(mp4|webm|mov|mkv)$/i.test(fondo.src)) {
        const rel = `trabajo/${id}/fondo-miniatura.jpg`;
        fs.mkdirSync(path.join(bundleDir, 'public', 'trabajo', id), { recursive: true });
        const r = spawnSync(BIN.ffmpeg || 'ffmpeg', ['-y', '-loglevel', 'error', '-ss', String(fondo.desde), '-i', path.join(bundleDir, 'public', fondo.src), '-frames:v', '1', '-q:v', '2', path.join(bundleDir, 'public', rel)]);
        fondo = r.status === 0 ? { src: rel } : null;
      }
      if (!fondo && plan.escenas[0]) {
        const sinSubs = { ...inputProps, subtitulos: false, estiloSubtitulos: 'ninguno' };
        const compo = await selectComposition({ serveUrl: bundleDir, id: 'VideoHorizontal', inputProps: sinSubs, browserExecutable, chromiumOptions: OPCIONES_CHROME });
        const rel = `trabajo/${id}/fondo-miniatura.png`;
        await renderStill({ composition: compo, serveUrl: bundleDir, output: path.join(bundleDir, 'public', rel), frame: Math.round(plan.escenas[0].inicio + plan.escenas[0].duracion * 0.6), inputProps: sinSubs, browserExecutable, chromiumOptions: OPCIONES_CHROME });
        fondo = { src: rel, desde: 0 };
      }
      // "TOP 4 MOMENTOS…" → cintillo "TOP 4" + título "MOMENTOS…"
      const base = mini.titulo || guion.titulo || '';
      const top = base.match(/^\s*(top\s*\d+)\s*(.*)$/i);
      const propsMini = { titulo: top ? top[2] : base, etiqueta: mini.etiqueta || (top ? top[1].toUpperCase() : undefined), color: mini.color, ...(fondo || {}) };
      const soloMini = { cuenta: guion.cuenta, escenas: [{ pieza: 'MiniaturaYT', inicio: 0, duracion: 30, transicion: 'corte', props: propsMini }], palabras: [], subtitulos: false, estiloSubtitulos: 'ninguno', duracionFrames: 30, formato: 'horizontal' };
      const compoMini = await selectComposition({ serveUrl: bundleDir, id: 'VideoHorizontal', inputProps: soloMini, browserExecutable, chromiumOptions: OPCIONES_CHROME });
      await renderStill({ composition: compoMini, serveUrl: bundleDir, output: salida.replace(/\.mp4$/, '-miniatura.png'), frame: 0, inputProps: soloMini, browserExecutable, chromiumOptions: OPCIONES_CHROME, scale: 1280 / 1920 });
      // revisión: si el cuarto derecho salió de un solo color, el fondo no se dibujó (error real: miniatura negra lisa)
      const r = spawnSync(BIN.ffmpeg || 'ffmpeg', ['-loglevel', 'error', '-i', salida.replace(/\.mp4$/, '-miniatura.png'), '-vf', 'crop=iw/4:ih:iw*3/4:0,scale=8:8', '-f', 'rawvideo', '-pix_fmt', 'gray', '-']);
      const px = r.stdout ? [...r.stdout] : [];
      const liso = px.length && Math.max(...px) - Math.min(...px) < 6;
      log(`  🖼  ${tx('miniatura', 'thumbnail')}: ${path.relative(RUTAS.raiz, salida.replace(/\.mp4$/, '-miniatura.png'))}${liso ? tx('  ⚠️  sin imagen de fondo: ponle "miniatura": {"src": ...} al guion', '  ⚠️  no background image: add "miniatura": {"src": ...} to the script') : ''}`);
    } catch (e) { log(tx(`  (no pude hacer la miniatura: ${e.message})`, `  (couldn't make the thumbnail: ${e.message})`)); }
  }
  const post = [guion.descripcionPost || [guion.titulo, guion.descripcion].filter(Boolean).join('\n\n'), capitulos, (guion.hashtags || []).map((h) => (h.startsWith('#') ? h : `#${h}`)).join(' ')]
    .filter(Boolean).join('\n\n');
  fs.writeFileSync(salida.replace(/\.mp4$/, '.txt'), post + '\n');
  fs.writeFileSync(salida.replace(/\.mp4$/, '.json'), JSON.stringify({ ...guionActual, _render: { id, fecha, duracionSeg: tiempos.duracionFrames / 30, segundosRender: Math.round((Date.now() - t0) / 1000), maquina: process.env.COMPU_NOMBRE || '' } }, null, 2));

  fs.rmSync(path.join(bundleDir, 'public', 'trabajo', id), { recursive: true, force: true });
  if (!opciones.conservarTrabajo) fs.rmSync(carpeta, { recursive: true, force: true });
  return { estado: 'listo', salida };
};

// ── CLI ──────────────────────────────────────────────────────────────────────
const esCLI = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (esCLI) {
  const args = process.argv.slice(2);
  const valor = (flag) => { const i = args.indexOf(flag); return i !== -1 ? args[i + 1] : undefined; };
  const archivo = args.find((a, i) => !a.startsWith('--') && !['--voz-archivo', '--voice-file', '--hilos', '--threads', '--cine-lista', '--cine-escena'].includes(args[i - 1]));
  if (!archivo) {
    console.error(tx('Uso: node fabrica/producir.js <guion.json> [--revisar] [--sin-voz] [--voz-archivo audio.mp3] [--hilos N]', 'Usage: node fabrica/producir.js <script.json> [--review] [--no-voice] [--voice-file audio.mp3] [--threads N]'));
    process.exit(1);
  }
  producirVideo(path.resolve(archivo), {
    // cada opción también en inglés (kit en inglés): --no-voice, --voice-file, --threads, --review
    sinVoz: args.includes('--sin-voz') || args.includes('--no-voice'),
    vozArchivo: (valor('--voz-archivo') || valor('--voice-file')) && path.resolve(valor('--voz-archivo') || valor('--voice-file')),
    hilos: (valor('--hilos') || valor('--threads')) ? parseInt(valor('--hilos') || valor('--threads'), 10) : undefined,
    conservarTrabajo: args.includes('--conservar'),
    soloCache: args.includes('--solo-cache'),
    revision: args.includes('--revisar') || args.includes('--review'),
    revisionVisual: args.includes('--revision-visual'),
    calidad: args.includes('--4k') ? '4k' : args.includes('--2k') ? '2k' : undefined,
    vozLocal: args.includes('--voz-local'),
    cineLista: valor('--cine-lista'),
    cineEscena: valor('--cine-escena') !== undefined ? parseInt(valor('--cine-escena'), 10) : undefined,
  })
    .then((r) => {
      if (r.estado === 'revision') log(`${tx('Hoja de revisión', 'Frame sheet')}: ${path.relative(RUTAS.raiz, r.salida)}`);
      if (r.estado === 'en-espera') {
        console.log(tx(`\nEste guion necesita piezas que aún no existen: ${r.faltantes.map((f) => f.id).join(', ')}`, `\nThis script needs pieces that don't exist yet: ${r.faltantes.map((f) => f.id).join(', ')}`));
        console.log(tx('Quedaron anotadas en piezas-faltantes/.', 'They were logged in piezas-faltantes/.'));
      } else if (r.estado === 'error') {
        console.error(tx('\nEl guion tiene errores:\n- ', '\nThe script has errors:\n- ') + r.errores.join('\n- '));
        process.exit(1);
      }
    })
    .catch((e) => { console.error(e); process.exit(1); });
}
