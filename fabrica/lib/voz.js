// Voz por escena + tiempos por palabra. Usa Edge TTS (voz.py). Si no hay conexión, puede estimar
// los tiempos (modo sin voz) para que al menos salga el video con subtítulos.
import { tx } from './kit-idioma.js';
import fs from 'fs';
import path from 'path';
import { execFileSync } from 'child_process';
import crypto from 'crypto';
import { BIN, RUTAS, log } from './rutas.js';

export const duracionAudio = (archivo) =>
  parseFloat(
    execFileSync(BIN.ffprobe, ['-v', 'error', '-show_entries', 'format=duration', '-of', 'default=nw=1:nk=1', archivo])
      .toString().trim()
  );

// Reparte el tiempo entre palabras según su largo (para modo sin voz o audio externo).
export const estimarPalabras = (texto, duracion, desde = 0) => {
  const palabras = texto.split(/\s+/).filter(Boolean);
  const pesos = palabras.map((p) => p.length + 2);
  const total = pesos.reduce((a, b) => a + b, 0) || 1;
  let t = desde;
  return palabras.map((p, i) => {
    const d = (pesos[i] / total) * duracion;
    const r = { texto: p, inicio: +t.toFixed(3), fin: +(t + d * 0.92).toFixed(3) };
    t += d;
    return r;
  });
};

// Quita signos sueltos que Edge TTS a veces manda como "palabras".
const limpiar = (palabras) => palabras.filter((p) => /[\p{L}\p{N}]/u.test(p.texto));

/**
 * Genera un mp3 por escena. Devuelve [{archivo, duracion, palabras}] con tiempos relativos a cada escena.
 * opciones.modo: 'edge' (por defecto) | 'estimado' (sin audio, solo tiempos)
 */
// Catálogo de voces (config/voces.json): nombre corto → voz de Edge + velocidad + tono
export const resolverVoz = (nombre) => {
  const f = path.join(RUTAS.raiz, 'config/voces.json');
  const cat = fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : {};
  const v = cat[nombre];
  // respaldo: voz local (sin internet) que se usa SOLO si Microsoft falla
  const mujer = /mujer|Dalia|Paloma|Salome|Camila|Paola|Elena|Ximena|Ava|Emma/i.test(`${v?.genero} ${nombre}`);
  const ingles = /^en-/i.test(v?.id || nombre);
  // inglés: Kokoro en inglés (af_heart / am_michael); español: Piper mexicano (hombre) o Kokoro (mujer)
  const respaldo = v?.respaldo || (ingles ? (mujer ? 'af_heart' : 'am_michael') : (mujer ? 'ef_dora' : 'piper:es_MX-claude-high'));
  return v && typeof v === 'object' ? { id: v.id, velocidad: v.velocidad || '+5%', tono: v.tono || '+0Hz', respaldo } : { id: nombre, velocidad: '+5%', tono: '+0Hz', respaldo };
};

// Caché de voces (VOZ_CACHE=carpeta): cada escena se guarda por (voz + velocidad + tono + texto).
// Así una compu con internet genera SOLO las voces de Microsoft y otra hace los videos con esas mismas voces.
// Solo se guardan voces de Microsoft: si salió la de respaldo, no se guarda (para no "congelar" una voz mala).
const claveVoz = (voz, velocidad, tono, texto) => crypto.createHash('sha1').update([voz, velocidad, tono, texto].join('|')).digest('hex').slice(0, 16);

export const generarVoces = (escenas, opciones) => {
  const cache = opciones.cache || process.env.VOZ_CACHE;
  if (!cache || opciones.modo === 'estimado' || opciones.modo === 'local') return generarVocesSinCache(escenas, opciones);
  const { voz, velocidad = '+5%', tono = '+0Hz', carpeta } = opciones;
  fs.mkdirSync(cache, { recursive: true });
  fs.mkdirSync(carpeta, { recursive: true });
  const claves = escenas.map((e) => claveVoz(voz, velocidad, tono, e.narracion));
  const faltan = escenas.map((e, i) => i).filter((i) => !fs.existsSync(path.join(cache, `${claves[i]}.mp3`)));
  if (faltan.length) {
    if (opciones.soloCache) throw new Error(`Faltan ${faltan.length} voces en ${cache}. Genéralas primero en la compu con internet (npm run curso -- --voces).`);
    const nuevas = generarVocesSinCache(faltan.map((i) => escenas[i]), { ...opciones, carpeta: path.join(carpeta, 'nuevas') });
    if (nuevas.respaldo) log(tx('  ⚠ Salió la voz de respaldo: NO se guarda en la caché.', '  ⚠ The backup voice was used: it is NOT saved to the cache.'));
    nuevas.forEach((r, k) => {
      const i = faltan[k];
      if (nuevas.respaldo) { escenas[i]._temporal = r; return; }
      fs.copyFileSync(r.archivo, path.join(cache, `${claves[i]}.mp3`));
      fs.writeFileSync(path.join(cache, `${claves[i]}.json`), JSON.stringify({ texto: escenas[i].narracion, voz, velocidad, tono, palabras: r.palabras }));
    });
  }
  log(tx(`  Voz: ${voz} (${escenas.length - faltan.length} de la caché, ${faltan.length} nuevas${faltan.length && escenas.some((e) => e._temporal) ? ' con voz de respaldo, sin guardar' : ''})`, `  Voice: ${voz} (${escenas.length - faltan.length} from cache, ${faltan.length} new${faltan.length && escenas.some((e) => e._temporal) ? ' with the backup voice, not saved' : ''})`));
  return escenas.map((e, i) => {
    if (e._temporal) { const r = e._temporal; delete e._temporal; return r; }
    const archivo = path.join(carpeta, `esc${i + 1}.mp3`);
    fs.copyFileSync(path.join(cache, `${claves[i]}.mp3`), archivo);
    const meta = JSON.parse(fs.readFileSync(path.join(cache, `${claves[i]}.json`), 'utf8'));
    return { archivo, duracion: duracionAudio(archivo), palabras: meta.palabras };
  });
};

const generarVocesSinCache = (escenas, { voz, velocidad = '+5%', tono = '+0Hz', respaldo = 'piper:es_MX-claude-high', carpeta, modo = 'edge', sinRespaldo = false }) => {
  fs.mkdirSync(carpeta, { recursive: true });

  if (modo === 'estimado') {
    return escenas.map((e) => {
      const duracion = Math.max(1.6, e.narracion.length / 15);
      return { archivo: null, duracion, palabras: estimarPalabras(e.narracion, duracion) };
    });
  }

  const pedido = {
    voz,
    velocidad,
    tono,
    segmentos: escenas.map((e, i) => ({ texto: e.narracion, archivo: path.join(carpeta, `esc${i + 1}.mp3`) })),
  };
  const archivoPedido = path.join(carpeta, 'pedido-voz.json');
  fs.writeFileSync(archivoPedido, JSON.stringify(pedido));
  let salida;
  let salidaMicrosoft = false;
  // Siempre primero la buena (Microsoft). Solo si falla, la de respaldo en tu compu.
  if (modo !== 'local') {
    try {
      log(tx(`  Voz: ${voz} (${escenas.length} escenas)`, `  Voice: ${voz} (${escenas.length} scenes)`));
      salida = execFileSync(BIN.python, [RUTAS.vozPy, archivoPedido], { maxBuffer: 20 * 1024 * 1024, stdio: ['ignore', 'pipe', 'pipe'] }).toString();
      salidaMicrosoft = true;
    } catch (e) {
      // cursos y videos que se venden: mejor fallar (y volver a intentar después) que salir con la voz de respaldo
      if (sinRespaldo) throw new Error(tx(`Microsoft falló y este guion no acepta la voz de respaldo (${String(e.stderr || e.message).split('\n').filter(Boolean).pop()})`, `Microsoft failed and this script doesn't accept the backup voice (${String(e.stderr || e.message).split('\n').filter(Boolean).pop()})`));
      log(tx(`  ⚠ Microsoft falló (${String(e.stderr || e.message).split('\n').filter(Boolean).pop()}). Uso la voz de respaldo: ${respaldo}`, `  ⚠ Microsoft failed (${String(e.stderr || e.message).split('\n').filter(Boolean).pop()}). Using the backup voice: ${respaldo}`));
    }
  }
  if (!salida) {
    fs.writeFileSync(archivoPedido, JSON.stringify({ ...pedido, voz: respaldo }));
    if (modo === 'local') log(tx(`  Voz local: ${respaldo} (${escenas.length} escenas)`, `  Local voice: ${respaldo} (${escenas.length} scenes)`));
    salida = execFileSync(BIN.python, [RUTAS.vozLocalPy, archivoPedido], { maxBuffer: 20 * 1024 * 1024 }).toString();
  }
  const resultados = JSON.parse(salida);
  const usoRespaldo = !salidaMicrosoft;
  const lista = resultados.map((r, i) => {
    const duracion = duracionAudio(r.archivo);
    const palabras = limpiar(r.palabras);
    return {
      archivo: r.archivo,
      duracion,
      palabras: palabras.length ? palabras : estimarPalabras(escenas[i].narracion, duracion),
    };
  });
  lista.respaldo = usoRespaldo;
  return lista;
};

// Une los mp3 de cada escena dejando un silencio entre ellas, en un solo archivo.
export const unirVoces = (segmentos, huecos, destino) => {
  const entradas = [];
  const filtros = [];
  segmentos.forEach((s, i) => {
    entradas.push('-i', s.archivo);
    const recorte = s.recorte ? `atrim=start=${s.recorte.desde.toFixed(3)}:end=${s.recorte.hasta.toFixed(3)},asetpts=PTS-STARTPTS,` : '';
    filtros.push(`[${i}:a]${recorte}aresample=44100,apad=pad_dur=${huecos[i].toFixed(3)}[a${i}]`);
  });
  const concat = segmentos.map((_, i) => `[a${i}]`).join('') + `concat=n=${segmentos.length}:v=0:a=1[out]`;
  execFileSync(BIN.ffmpeg, [
    '-y', '-loglevel', 'error', ...entradas,
    '-filter_complex', [...filtros, concat].join(';'),
    '-map', '[out]', '-ac', '2', '-b:a', '160k', destino,
  ]);
  return destino;
};
