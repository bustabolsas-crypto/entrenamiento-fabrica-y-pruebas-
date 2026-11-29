#!/usr/bin/env node
/**
 * CLIPS DE JUEGO: de una carpeta de videos de gameplay → un guion (y si quieres, el video).
 *
 *   npm run clips -- --carpeta <carpeta con videos> --cuenta gta_momentos [--tipo top|historia] [--cantidad 6]
 *                    [--titulo "TOP 6 MOMENTOS MÁS LOCOS DE GTA 6"] [--tema "..."] [--largo 7] [--producir] [--sin-voz]
 *
 * tipo "top":      los N momentos más fuertes (explosiones, choques, gritos) en cuenta regresiva, con un comentario
 *                  corto en cada uno. Si hay IA (Gemini), VE 3 cuadros de cada clip y escribe el comentario.
 * tipo "cortes":   de un stream o video largo, N cortos SEPARADOS (15-45 s) donde explotó el chat o pasó algo fuerte,
 *                  con subtítulos de lo que dicen (Whisper) y un gancho arriba que escribe la IA.
 * --horizontal (con top): versión larga para YouTube en 16:9, con cortinilla de capítulo antes de cada lugar,
 *                  capítulos con tiempos en la descripción y miniatura (ej. --cantidad 20 --largo 12).
 * tipo "historia": una historia narrada (de --tema con IA, o --texto) con el gameplay de fondo (el formato "historia + gameplay").
 *
 * IMPORTANTE: usa solo videos que tengas derecho a usar (tu propio gameplay, o clips con permiso del creador).
 * Subir clips de otros sin permiso = reclamos de copyright y canales sin monetizar.
 */
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { spawnSync } from 'child_process';
import { RUTAS, log, slug, asegurarCarpetas } from '../lib/rutas.js';
import { cargarCuenta } from '../lib/cuentas.js';
import { pedirJSON } from '../lib/llm.js';
import { analizar, mejoresMomentos, infoVideo } from './analizar.js';

const args = process.argv.slice(2);
const opt = (n, def) => { const i = args.indexOf(`--${n}`); return i >= 0 && args[i + 1] && !args[i + 1].startsWith('--') ? args[i + 1] : def; };
const carpeta = opt('carpeta');
const cuentaId = opt('cuenta', 'gta_momentos');
const tipo = opt('tipo', 'top');
const cantidad = Number(opt('cantidad', 6));
const largo = Number(opt('largo', 7));
const tema = opt('tema', '');
const horizontal = args.includes('--horizontal');
if (!carpeta || !fs.existsSync(carpeta)) {
  console.error('Uso: npm run clips -- --carpeta <carpeta con videos .mp4/.mov/.mkv/.webm> [--cuenta id] [--tipo top|historia] [--producir]');
  process.exit(1);
}
const cuenta = cargarCuenta(cuentaId);
const juego = opt('juego', cuenta.juego || 'GTA 6');
const titulo = opt('titulo', tipo === 'top' ? `TOP ${cantidad} MOMENTOS MÁS LOCOS DE ${juego}` : '');
const hayIA = process.env.LLM !== 'ninguno' && (process.env.GEMINI_API_KEY || process.env.LLM === 'grabado' || process.env.OPENAI_API_KEY || process.env.LLM_URL);

// 1. Videos de la carpeta → enlazados dentro de public/clips
const videos = fs.readdirSync(carpeta).filter((f) => /\.(mp4|mov|mkv|webm|m4v)$/i.test(f)).map((f) => path.resolve(carpeta, f));
if (!videos.length) { console.error(`No hay videos en ${carpeta}`); process.exit(1); }
const enPublic = (archivo) => {
  const id = crypto.createHash('md5').update(archivo).digest('hex').slice(0, 8);
  const dir = path.join(RUTAS.public, 'clips', id);
  fs.mkdirSync(dir, { recursive: true });
  const destino = path.join(dir, slug(path.basename(archivo, path.extname(archivo))) + path.extname(archivo).toLowerCase());
  if (!fs.existsSync(destino)) {
    // enlace duro (no ocupa espacio extra y Remotion sí lo sirve; los enlaces simbólicos daban 404). Otro disco: copia
    try { fs.linkSync(archivo, destino); } catch { fs.copyFileSync(archivo, destino); }
  }
  return path.relative(RUTAS.public, destino).split(path.sep).join('/');
};

log(`🎮 Analizando ${videos.length} video(s) de ${carpeta}...`);
const analisis = videos.map((v) => { const a = analizar(v); log(`  ${path.basename(v)}: ${a.duracion.toFixed(0)} s, ${a.cortes.length} cambios de imagen`); return a; });

// cuadros de un momento, para que la IA vea qué pasa
const cuadros = (archivo, desde, hasta, n = 3) => {
  const dir = path.join(RUTAS.raiz, '.trabajo-clips');
  fs.mkdirSync(dir, { recursive: true });
  return Array.from({ length: n }, (_, k) => {
    const t = desde + ((hasta - desde) * (k + 0.5)) / n;
    const png = path.join(dir, `${crypto.createHash('md5').update(`${archivo}${t}`).digest('hex').slice(0, 10)}.png`);
    if (!fs.existsSync(png)) spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-ss', String(t), '-i', archivo, '-frames:v', '1', '-vf', 'scale=480:-2', png]);
    return png;
  }).filter((p) => fs.existsSync(p));
};

const escenas = [];
let tituloVideo = titulo;
let descripcion = '';
let textosMini = null; // texto de la miniatura de YouTube (lo propone la IA)

// Transcribe un pedazo (subtítulos palabra por palabra). Sin faster-whisper: sin subtítulos, pero no se detiene.
// ENCUADRE A LA CARA (como OpusClip / AutoFlip): si en el pedazo hay una cara grande casi todo el tiempo (MrBeast,
// podcasts, alguien hablando a cámara), la toma vertical la sigue; si no (gameplay, facecam chiquita), el horizontal con fondo borroso.
const decidirEncuadre = (archivo, desde, hasta) => {
  const pedido = opt('encuadre', cuenta.encuadre || 'relleno');
  if (pedido !== 'auto' && pedido !== 'cara') return { encuadre: pedido };
  const r = spawnSync('python3', [path.join(RUTAS.raiz, 'fabrica/clips/encuadre.py'), archivo, '--desde', String(desde), '--dura', String(hasta - desde)], { encoding: 'utf8', maxBuffer: 16 * 1024 * 1024 });
  let e = null;
  try { e = JSON.parse(r.stdout); } catch { log(`  (encuadre a la cara no disponible: ${String(r.stderr || '').trim().split('\n').pop()})`); }
  if (!e) return { encuadre: 'relleno' };
  const sirve = pedido === 'cara' || (e.caras >= 0.6 && e.tam >= 0.12);
  log(`  🎯 encuadre: ${sirve ? 'a la cara' : 'relleno'} (caras en ${Math.round(e.caras * 100)}% del clip, tamaño ${Math.round(e.tam * 100)}%)`);
  return sirve ? { encuadre: 'cara', camino: e.camino, aspecto: e.aspecto } : { encuadre: 'relleno' };
};

const transcribir = (archivo, desde, hasta) => {
  // si ya se transcribió todo el video, se corta de ahí (no se vuelve a pasar por Whisper)
  const cache = `${archivo}.transcripcion.json`;
  if (fs.existsSync(cache) && !(desde === 0 && hasta >= infoVideo(archivo).duracion - 1)) {
    const todo = JSON.parse(fs.readFileSync(cache, 'utf8'));
    const palabras = todo.palabras.filter((p) => p.inicio >= desde && p.fin <= hasta).map((p) => ({ ...p, inicio: +(p.inicio - desde).toFixed(3), fin: +(p.fin - desde).toFixed(3) }));
    return { idioma: todo.idioma, texto: palabras.map((p) => p.texto).join(' '), palabras };
  }
  const r = spawnSync('python3', [path.join(RUTAS.raiz, 'fabrica/clips/transcribir.py'), archivo, String(desde), String(hasta), ...(cuenta.idioma ? ['--idioma', cuenta.idioma] : [])], { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
  if (r.status !== 0) { log(`  (sin subtítulos: ${(r.stderr || '').trim().split('\n').pop()})`); return { texto: '', palabras: [] }; }
  try { return JSON.parse(r.stdout); } catch { return { texto: '', palabras: [] }; }
};

if (tipo === 'cortes') {
  // UN STREAM O VIDEO LARGO → MUCHOS CORTOS SEPARADOS (lo que hacen los clippers que más ganan)
  const guiones = [];
  const candidatos = [];
  // reglas de la campaña (la plataforma de campañas / la otra plataforma): la IA las sigue, y el aviso de "clip pagado" va al inicio
  const camp = cuenta.campana && typeof cuenta.campana === 'object' ? cuenta.campana : null;
  const [durMin, durMax] = camp?.duracion || [15, 45];
  const reglasTexto = camp?.reglas ? `\nREGLAS DE LA CAMPAÑA (si el clip no las cumple, lo rechazan y no se cobra):\n${camp.reglas.slice(0, 3000)}` : '';
  for (const a of analisis) {
    // VIDEO LARGO SIN CHAT (MrBeast, podcast): la IA lee TODO lo que se dice y escoge los momentos (como Opus Clip)
    const picoVivoA = path.join(path.dirname(a.archivo), 'pico.json');
    if (!a.picosChat?.length && !fs.existsSync(picoVivoA) && a.duracion > 240 && hayIA) {
      const cacheTr = `${a.archivo}.transcripcion.json`;
      let todo = fs.existsSync(cacheTr) ? JSON.parse(fs.readFileSync(cacheTr, 'utf8')) : null;
      if (!todo) { log(`📝 transcribiendo todo ${path.basename(a.archivo)} (${(a.duracion / 60).toFixed(0)} min, tarda un rato)...`); todo = transcribir(a.archivo, 0, a.duracion); if (todo.palabras.length) fs.writeFileSync(cacheTr, JSON.stringify(todo)); }
      if (todo.palabras.length) {
        // texto con marcas de tiempo cada ~frase
        let marcas = ''; let ultimo = -99;
        for (const p of todo.palabras) { if (p.inicio - ultimo > 8) { marcas += `\n[${p.inicio.toFixed(0)}] `; ultimo = p.inicio; } marcas += `${p.texto} `; }
        try {
          const r = await pedirJSON(
            `Eres el mejor editor de clips virales de TikTok/Shorts. Lees la transcripción completa (con segundos) de un video largo de ${cuenta.creador || 'un creador'}
y escoges los ${cantidad * 2} momentos que funcionan SOLOS como clip: empiezan con algo que engancha, tienen una historia corta y terminan en el remate.
Cada uno de ${durMin} a ${durMax} s. Sin repetir momentos. Gancho de 4 a 8 palabras en ${cuenta.idioma === 'en' ? 'inglés' : 'español'}.
Califica cada momento del 1 al 10 en cuatro cosas (como Opus Clip / SupoClip): gancho (los primeros 3 s detienen el dedo),
interes (pasa algo todo el tiempo, sin relleno), valor (se aprende algo, sorprende o da risa) y compartir (alguien se lo mandaría a un amigo).${reglasTexto}`,
            `Duración: ${a.duracion.toFixed(0)} s.\nTranscripción:${marcas.slice(0, 60000)}\n\nDevuelve JSON {"momentos": [{"desde": seg, "hasta": seg, "gancho": "...", "descripcion": "texto para publicar con 3 hashtags", "notas": {"gancho": 1-10, "interes": 1-10, "valor": 1-10, "compartir": 1-10}}]}`,
            { rol: 'momentos' },
          );
          (r.momentos || []).forEach((m) => {
            const desde = Math.max(0, Number(m.desde) || 0); const hasta = Math.min(a.duracion - 0.4, Number(m.hasta) || 0);
            // fuerza: el gancho pesa más (si no detiene el dedo, lo demás no importa)
            const n = m.notas || {};
            const fuerza = n.gancho !== undefined ? (Number(n.gancho) || 0) * 0.4 + (Number(n.interes) || 0) * 0.25 + (Number(n.valor) || 0) * 0.2 + (Number(n.compartir) || 0) * 0.15 : Number(m.fuerza) || 5;
            if (hasta - desde >= Math.min(8, durMin)) candidatos.push({ archivo: a.archivo, duracion: a.duracion, t: (desde + hasta) / 2, fuerza: 500 + fuerza, fijo: { desde, hasta, gancho: m.gancho, descripcion: m.descripcion } });
          });
          log(`  la IA escogió ${r.momentos?.length || 0} momentos`);
          if (r.momentos?.length) continue;
        } catch (e) { log(`  (la IA no pudo escoger momentos: ${e.message})`); }
      }
    }
    // primero donde explotó el chat; si no hay chat, donde sube el volumen y cambia la imagen
    const picos = a.picosChat?.length ? a.picosChat.map((p) => ({ t: p.t, fuerza: p.fuerza * 10 })) : mejoresMomentos([a], { cantidad: cantidad * 2, largo: 30, antes: 15 }).map((m) => ({ t: m.desde + m.pico, fuerza: m.fuerza }));
    // el vigilante en vivo deja pico.json con el segundo exacto donde explotó el chat
    const picoVivo = path.join(path.dirname(a.archivo), 'pico.json');
    if (fs.existsSync(picoVivo)) { const p = JSON.parse(fs.readFileSync(picoVivo, 'utf8')); picos.unshift({ t: p.t, fuerza: 1000 }); }
    if (!picos.length) picos.push({ t: a.duracion / 2, fuerza: 1 }); // clip corto (ej. clip de Twitch): todo el clip
    for (const p of picos) candidatos.push({ archivo: a.archivo, duracion: a.duracion, ...p });
  }
  candidatos.sort((x, y) => y.fuerza - x.fuerza);
  const largoCorte = Number(opt('largo', 35));
  const usados = [];
  for (const c of candidatos) {
    if (guiones.length >= cantidad) break;
    if (usados.some((u) => u.archivo === c.archivo && Math.abs(u.t - c.t) < (c.fijo ? 5 : largoCorte))) continue; // no repetir el mismo pedazo
    usados.push(c);
    let desde = c.fijo ? c.fijo.desde : Math.max(0, c.t - largoCorte * 0.45);
    let hasta = c.fijo ? c.fijo.hasta : Math.min(c.duracion - 0.4, desde + largoCorte); // margen: el último cuadro del archivo a veces no existe
    log(`✂️  corte ${guiones.length + 1}: ${path.basename(c.archivo)} ${desde.toFixed(0)}-${hasta.toFixed(0)} s (fuerza ${c.fuerza})`);
    const tr = transcribir(c.archivo, desde, hasta);
    // lo que escribía el chat en ese pedazo (ayuda a la IA a entender qué pasó)
    const chatArch = c.archivo.replace(/\.[^.]+$/, '.chat.json');
    const chat = fs.existsSync(chatArch) ? JSON.parse(fs.readFileSync(chatArch, 'utf8')).filter((m) => m.t >= desde && m.t <= hasta) : [];
    const chatTexto = chat.slice(-80).map((m) => `[${(m.t - desde).toFixed(0)}] ${m.texto}`).join(' | ').slice(0, 3000);
    let ia = c.fijo ? { sirve: true, desde: 0, hasta: hasta - desde, gancho: c.fijo.gancho, descripcion: c.fijo.descripcion } : null;
    if (hayIA && !ia) {
      try {
        ia = await pedirJSON(
          `Eres editor de clips virales para TikTok/Shorts. Recibes la transcripción (con tiempos) de un pedazo de un video y 2 cuadros.
Decide si sirve como clip que se entiende SOLO, recórtalo para que empiece justo antes de lo interesante y termine en el remate (${durMin} a ${durMax} s),
y escribe el texto de arriba (gancho de 4 a 8 palabras en ${cuenta.idioma === 'en' ? 'inglés' : 'español'}) que haga que la gente se quede.${reglasTexto}`,
          `Duración del pedazo: ${(hasta - desde).toFixed(1)} s.\nStreamer: ${cuenta.creador || 'el streamer'}. Chat en ese momento: ${chatTexto || '(sin chat)'}\nTranscripción: ${tr.palabras.map((p) => `[${p.inicio.toFixed(1)}] ${p.texto}`).join(' ').slice(0, 6000) || '(sin voz)'}\n\nDevuelve JSON {"sirve": true|false, "desde": segundo relativo, "hasta": segundo relativo, "gancho": "...", "descripcion": "texto para publicar con 3 hashtags"}`,
          { rol: 'cortes', imagenes: cuadros(c.archivo, desde, hasta, 2) },
        );
      } catch (e) { log(`  (sin IA: ${e.message})`); }
    }
    if (ia && ia.sirve === false) { log('  la IA dice que no se entiende solo: siguiente'); continue; }
    const d0 = Math.max(0, Number(ia?.desde) || 0);
    const d1 = Math.min(hasta - desde, Number(ia?.hasta) || hasta - desde);
    if (d1 - d0 >= 8) { hasta = desde + d1; desde += d0; }
    const palabras = tr.palabras.filter((p) => p.inicio >= d0 && p.fin <= d1 + 0.3).map((p) => ({ ...p, inicio: +(p.inicio - d0).toFixed(3), fin: +(p.fin - d0).toFixed(3) }));
    const gancho = ia?.gancho || opt('gancho', '');
    const g = {
      cuenta: cuentaId, estilo: 'clips', vozPropia: true, volumenMusica: 0.03,
      titulo: gancho || `${path.basename(c.archivo, path.extname(c.archivo))} ${Math.round(desde)}`,
      // las campañas piden marcar el anuncio también en el texto del post
      descripcion: [camp?.aviso && !/#ad\b/i.test(ia?.descripcion || '') ? '#ad' : '', ia?.descripcion || ''].filter(Boolean).join(' '),
      fuente: { archivo: c.archivo, desde: +desde.toFixed(2), hasta: +hasta.toFixed(2) },
      escenas: [{ pieza: 'ClipJuego', narracion: tr.texto || '', palabras, duracionMinima: +(hasta - desde).toFixed(2), props: { src: enPublic(c.archivo), desde: +desde.toFixed(2), ...decidirEncuadre(c.archivo, desde, hasta), volumen: 1, titulo: gancho || undefined, aviso: camp?.aviso || undefined } }],
      campana: camp ? { nombre: camp.nombre, link: camp.link } : undefined,
    };
    asegurarCarpetas();
    const arch = path.join(RUTAS.guiones.pendientes, `${new Date().toISOString().slice(0, 10)}-${cuentaId}-corte-${slug(g.titulo).slice(0, 40)}.json`);
    fs.writeFileSync(arch, JSON.stringify(g, null, 2));
    guiones.push(arch);
  }
  log(`✅ ${guiones.length} cortes listos en guiones/pendientes`);
  if (args.includes('--producir')) {
    const { producirVideo } = await import('../producir.js');
    for (const arch of guiones) await producirVideo(arch, { hilos: Number(opt('hilos', 0)) || undefined });
  }
  process.exit(0);
}

if (tipo === 'top') {
  const elegidos = mejoresMomentos(analisis, { cantidad, largo });
  if (!elegidos.length) { console.error('No encontré momentos (¿videos muy cortos?)'); process.exit(1); }
  // del menos fuerte al más fuerte: la cuenta regresiva termina en el #1
  const orden = [...elegidos].sort((a, b) => a.fuerza - b.fuerza);
  let textos = null;
  if (hayIA) {
    try {
      const imagenes = orden.flatMap((c) => cuadros(c.archivo, c.desde, c.hasta, 2));
      textos = await pedirJSON(
        cuenta.idioma === 'en'
          ? `You write for a TikTok channel of ${juego} clips for a US audience: funny and fast, in natural American English (never Spanish). You see frames of each clip (2 per clip, in order).
Write a SHORT comment (5 to 9 words) per clip that says what happens or roasts it, like a friend watching with you.
No strong swearing. Don't invent things that aren't visible. Every text you return (hook, comments, closing, description${horizontal ? ', titles, thumbnail' : ''}) is in English.`
          : `Eres guionista de un canal de TikTok de clips de ${juego} en español mexicano, chistoso y rápido. Ves cuadros de cada clip (2 por clip, en orden).
Escribe un comentario CORTO (5 a 9 palabras) por clip que diga qué pasa o se burle de lo que pasa, como amigo que lo ve contigo.
Nada de groserías fuertes. No inventes cosas que no se ven.`,
        `Hay ${orden.length} clips (del #${orden.length} al #1). Devuelve JSON: {"gancho": "frase de 6 a 10 palabras para los primeros 2 segundos", "comentarios": ["...", ...] (uno por clip, en el mismo orden), "cierre": "frase corta con CTA", "descripcion": "texto para publicar con 3 hashtags"${horizontal ? ', "titulos": ["nombre del momento en 2 a 4 palabras, sin número", ...] (uno por clip), "miniatura": "2 a 4 palabras para la miniatura que NO repitan el título (ej. GTA 6 SE ROMPIÓ)"' : ''}}`,
        { rol: 'clips', imagenes },
      );
    } catch (e) { log(`  (sin comentarios de IA: ${e.message})`); }
  }
  textosMini = textos?.miniatura || null;
  const en = cuenta.idioma === 'en';
  const gancho = textos?.gancho || (en ? `The ${orden.length} craziest ${juego} moments. Number one is the worst.` : `Los ${orden.length} momentos más locos de ${juego}. El número uno es el peor.`);
  const numeroDe = (n, resto = '') => (en ? `Number ${n}.${resto ? ` ${resto}` : ''}` : `Número ${n}.${resto ? ` ${resto}` : ''}`);
  const mejor = orden[orden.length - 1];
  // gancho: 2-3 s del mejor momento (justo el golpe), con el título
  escenas.push({ pieza: 'ClipJuego', narracion: gancho, duracionMinima: 2.5, props: { src: enPublic(mejor.archivo), desde: Math.max(0, mejor.desde + mejor.pico - 1.2), pico: 1.2, ...(horizontal ? {} : { titulo }) } }); // en YouTube el título ya sale junto al video
  orden.forEach((c, k) => {
    const numero = orden.length - k;
    const comentario = textos?.comentarios?.[k] || '';
    if (horizontal) {
      // YouTube largo: cortinilla "#N" + el clip completo (la cortinilla marca el capítulo en la descripción)
      // título corto del momento (nunca "Lugar 4": repite el número y no dice nada); de fondo, el mismo clip borroso
      const nombre = (textos?.titulos?.[k] || '').replace(/[.!¡¿?]+$/, '').replace(/^\s*(#?\d+|lugar\s*\d+)[\s.:-]*/i, '').trim();
      escenas.push({ pieza: 'CapituloYT', narracion: nombre ? `${en ? 'Number' : 'Número'} ${numero}: ${nombre}.` : numeroDe(numero), transicion: 'corte', duracionMinima: 1.6, props: { numero, ...(nombre ? { titulo: nombre } : {}), src: enPublic(c.archivo), desde: c.desde } });
      escenas.push({ pieza: 'ClipJuego', narracion: comentario || (en ? 'Watch this!' : '¡Mira esto!'), transicion: 'corte', duracionMinima: c.hasta - c.desde, props: { src: enPublic(c.archivo), desde: c.desde, pico: c.pico, numero } });
    } else {
      escenas.push({ pieza: 'ClipJuego', narracion: numeroDe(numero, comentario).trim(), duracionMinima: c.hasta - c.desde, props: { src: enPublic(c.archivo), desde: c.desde, pico: c.pico, numero } });
    }
  });
  if (horizontal) {
    // YouTube pide de 5 a 20 s al final para la pantalla final (video sugerido + suscribirse): pieza propia con huecos libres
    const otro = orden[0];
    escenas.push({ pieza: 'FinalYT', narracion: textos?.cierre || (en ? 'Subscribe for the next top. Which one was your favorite? Tell me in the comments.' : 'Suscríbete para el siguiente top. ¿Cuál fue tu favorito? Déjalo en los comentarios.'), transicion: 'corte', duracionMinima: 10, props: { src: enPublic(otro.archivo), desde: otro.hasta } });
  } else {
    escenas.push({ pieza: 'ClipJuego', narracion: textos?.cierre || (cuenta.idioma === 'en' ? `${cuenta.ctaEn || 'Follow for part two'}.` : `${cuenta.cta || 'Síguenos para la parte dos'}.`), duracionMinima: 2, props: { src: enPublic(mejor.archivo), desde: mejor.desde, encuadre: 'recorte', volumen: 0.3 } });
  }
  descripcion = textos?.descripcion || `${titulo} 🎮 #${juego.replace(/\s/g, '')} #gaming #clips`;
} else {
  // historia + gameplay de fondo
  let texto = opt('texto', '');
  if (!texto && hayIA) {
    const r = await pedirJSON(
      cuenta.idioma === 'en'
        ? 'Write short TikTok stories for a US audience in natural American English (never Spanish) that hook from the first line ("story with gameplay in the background" format). 110 to 150 words, short sentences, a twist at the end. Title and description in English too.'
        : `Escribe historias cortas para TikTok en español mexicano que enganchan desde la primera frase (formato "historia con gameplay de fondo"). 110 a 150 palabras, frases cortas, un giro al final.`,
      `Tema: ${tema || `algo increíble que pasó jugando ${juego}`}. Devuelve JSON {"titulo": "...", "frases": ["...", ...], "descripcion": "..."}`,
      { rol: 'historia' },
    );
    texto = (r.frases || []).join(' ');
    tituloVideo = r.titulo || tituloVideo;
    descripcion = r.descripcion || '';
  }
  if (!texto) { console.error('Para --tipo historia pon --texto "..." o configura la IA (GEMINI_API_KEY).'); process.exit(1); }
  const frases = texto.match(/[^.!?¿¡]+[.!?]+|[^.!?]+$/g).map((f) => f.trim()).filter(Boolean);
  // gameplay de fondo: pedazos seguidos de los videos (los de más acción primero)
  const tramos = mejoresMomentos(analisis, { cantidad: frases.length, largo: 9, antes: 2 });
  frases.forEach((f, k) => {
    const c = tramos[k % tramos.length];
    escenas.push({ pieza: 'ClipJuego', narracion: f, transicion: 'corte', props: { src: enPublic(c.archivo), desde: c.desde, encuadre: 'recorte', volumen: 0.15, titulo: k === 0 ? tituloVideo : undefined } });
  });
}

// 2. Guion
asegurarCarpetas();
const guion = { cuenta: cuentaId, estilo: 'clips', titulo: tituloVideo || `${juego}: clips`, descripcion, escenas, ...(horizontal ? { orientacion: 'horizontal', ...(textosMini ? { miniatura: { titulo: textosMini } } : {}) } : {}) };
const archivo = path.join(RUTAS.guiones.pendientes, `${new Date().toISOString().slice(0, 10)}-${cuentaId}-${slug(guion.titulo).slice(0, 50)}.json`);
fs.writeFileSync(archivo, JSON.stringify(guion, null, 2));
log(`✅ Guion: ${path.relative(RUTAS.raiz, archivo)} (${escenas.length} escenas)`);

if (args.includes('--producir')) {
  const { producirVideo } = await import('../producir.js');
  await producirVideo(archivo, { sinVoz: args.includes('--sin-voz'), hilos: Number(opt('hilos', 0)) || undefined });
}
