/* Pantalla — "grabación de pantalla" hecha con código, para las lecciones del curso (horizontal 1920×1080).
 * Una ventana con sombra sobre papel (estilo Screen Studio): la terminal escribe los comandos y va sacando
 * la salida REAL (copiada de correr el kit de verdad), y luego la cámara hace zoom a la línea importante y
 * aparece una anotación a mano ("esto quiere decir que ya quedó").
 * modo: 'terminal' (comandos + salida) | 'editor' (un archivo con números de línea) | 'imagen' | 'video'.
 * Todo se reparte según la duración de la escena (que la pone la voz).
 */
import { AbsoluteFill, Img, Loop, OffthreadVideo, interpolate, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { C, MONO, Marco, Papel, TITULO, Texto, entrada, facil } from './diseno';
import { useT } from '../../idioma';

interface Marca { buscar: string; texto: string }
interface Props {
  modo?: 'terminal' | 'editor' | 'imagen' | 'video' | 'telefono';
  titulo?: string; // texto arriba de la pantalla (qué estamos haciendo)
  ventana?: string; // nombre en la barra de la ventana
  lineas?: string[]; // terminal: "$ comando" o salida; "..." = espera (ruedita). editor: líneas del archivo
  marcas?: Marca[]; // a qué línea hacer zoom y qué anotar
  imagen?: string;
  video?: string;
  nota?: string; // anotación para imagen/video
  proporcion?: number; // ancho/alto de la imagen (lo pone armar-curso), para marcar zonas
  videoFrames?: number; // duración del video: si es más corto que la escena, se repite
  leccion?: string;
  curso?: string;
  seccion?: string;
  avance?: [number, number];
  duracionFrames: number;
}

const VENTANA = { x: 210, y: 180, w: 1500, h: 730 };
const RUEDITA = '⠋⠙⠹⠸⠼⠴⠦⠧⠇⠏';

const colorSalida = (l: string) => {
  const t = l.toLowerCase();
  if (/error|no se encontr|not found/.test(t)) return '#FF8A7A';
  if (/warn|aviso|vulnerabilit/.test(t)) return C.termAmarillo;
  if (/added|listo|✓|hoja de revisión|video listo|found 0/.test(t)) return C.termVerde;
  if (/^\s*[>#]/.test(l)) return C.termGris;
  return C.termTexto;
};

// colores de un JSON sencillo (llaves en azul, textos en verde, números en amarillo)
const ColorJSON = ({ l }: { l: string }) => (
  <>
    {l.split(/("(?:[^"\\]|\\.)*"\s*:|"(?:[^"\\]|\\.)*"|\b\d+(?:\.\d+)?\b)/).map((p, i) => {
      if (/^".*"\s*:$/.test(p)) return <span key={i} style={{ color: C.termAzul }}>{p}</span>;
      if (/^".*"$/.test(p)) return <span key={i} style={{ color: C.termVerde }}>{p}</span>;
      if (/^\d/.test(p)) return <span key={i} style={{ color: C.termAmarillo }}>{p}</span>;
      return <span key={i} style={{ color: C.termTexto }}>{p}</span>;
    })}
  </>
);

// si el video dura menos que la escena, se repite (no se queda congelado)
const VideoEnBucle = ({ src, frames, D, fit }: { src: string; frames?: number; D: number; fit: 'cover' | 'contain' }) => {
  const v = <OffthreadVideo src={staticFile(src)} muted style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: fit }} />;
  return frames && frames < D ? <Loop durationInFrames={frames}>{v}</Loop> : v;
};

export const Pantalla = ({ modo = 'terminal', titulo, ventana, lineas = [], marcas = [], imagen, video, nota, proporcion, videoFrames, leccion, curso: cursoProp, seccion, avance, duracionFrames: D }: Props) => {
  const T = useT();
  const curso = cursoProp ?? T.cursoFabrica;
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const ent = entrada(frame, fps, 0);
  // letra más chica si hay líneas largas (que nada se salga de la ventana)
  // como una terminal de verdad: las líneas largas bajan al siguiente renglón (no se achica la letra)
  const LETRA = 30;
  const ALTO_LINEA = 46;
  const CABEN = Math.floor((VENTANA.w - 88) / (0.6 * LETRA)); // letras por renglón
  const largoDe = (l: string) => (l.startsWith('$ ') ? l.length + 21 : l.startsWith('» ') ? l.length + 2 : modo === 'editor' ? l.length + 4 : l.length);
  const filas = lineas.map((l) => Math.max(1, Math.ceil(largoDe(l) / CABEN)));
  const filaIni = filas.map((_, i) => filas.slice(0, i).reduce((a, b) => a + b, 0));
  const VISIBLES = Math.floor((VENTANA.h - 70 - 72) / ALTO_LINEA) - 1;

  // ── línea de tiempo: cuándo aparece cada línea ──
  // vis = desde cuándo se ve la línea; ini/fin = cuándo se escribe (comandos, ~14 letras por segundo, como una persona)
  const eventos: { vis: number; ini: number; fin: number }[] = [];
  let t = 10;
  for (const l of lineas) {
    if (modo === 'editor') { eventos.push({ vis: t, ini: t, fin: t }); t += 2; continue; }
    if (l.startsWith('$ ') || l.startsWith('» ')) { const vis = t; t += 14; const dur = Math.max(10, (l.length - 2) / 0.47); eventos.push({ vis, ini: t, fin: t + dur }); t += dur + 10; }
    else if (l === '...') { eventos.push({ vis: t, ini: t, fin: t + 80 }); t += 80; }
    else if (l.startsWith('● ')) { t += 10; eventos.push({ vis: t, ini: t, fin: t }); t += 6; }
    else { eventos.push({ vis: t, ini: t, fin: t }); t += 3; }
  }
  // si no cabe, se acelera todo parejo (pero nunca más del doble)
  const limite = D * (marcas.length ? 0.55 : 0.85);
  const k = t > limite ? Math.max(0.5, limite / t) : 1;
  const ev = eventos.map((e) => ({ vis: e.vis * k, ini: e.ini * k, fin: e.fin * k }));
  const finSalida = t * k;

  // cuántas líneas ya se ven
  const vistas = ev.filter((e) => frame >= e.vis).length;
  // si son más de las que caben, la terminal se va recorriendo hacia arriba
  const filasVistas = vistas ? filaIni[vistas - 1] + filas[vistas - 1] : 0;
  const recorrido = modo === 'terminal' ? Math.max(0, filasVistas + 1 - VISIBLES) * ALTO_LINEA : 0;
  // posición (dentro de la ventana) del centro de una línea
  const yLinea = (idx: number) => 70 + 36 + (filaIni[idx] ?? 0) * ALTO_LINEA - recorrido + (filas[idx] ?? 1) * ALTO_LINEA / 2;

  // ── marcas: zoom + anotación, repartidas en lo que queda de la escena ──
  // En terminal/editor la marca busca un texto; en imagen es una zona "x,y,ancho,alto" (fracciones de la imagen).
  const iniMarcas = modo === 'imagen' ? D * 0.22 : Math.max(finSalida + 12, D * 0.3);
  const tramo = marcas.length ? (D * 0.94 - iniMarcas) / marcas.length : 0;
  const cuerpo = { x: VENTANA.x, y: VENTANA.y + 70, w: VENTANA.w, h: VENTANA.h - 70 };
  // dónde queda la imagen dentro de la ventana (objectFit contain)
  const imgRect = (() => {
    const pr = proporcion || cuerpo.w / cuerpo.h;
    const w = Math.min(cuerpo.w, cuerpo.h * pr);
    const h = w / pr;
    return { x: cuerpo.x + (cuerpo.w - w) / 2, y: cuerpo.y + (cuerpo.h - h) / 2, w, h };
  })();
  const marcasPos = marcas.map((m, i) => {
    const zona = /^[\d.]+,[\d.]+,[\d.]+,[\d.]+$/.test(m.buscar) ? m.buscar.split(',').map(Number) : null;
    let idx = zona ? -1 : lineas.findIndex((l) => l.includes(m.buscar));
    if (!zona && idx < 0) idx = 0;
    // rectángulo (en la pantalla) que hay que enseñar
    const rect = zona
      ? { x: imgRect.x + zona[0] * imgRect.w, y: imgRect.y + zona[1] * imgRect.h, w: zona[2] * imgRect.w, h: zona[3] * imgRect.h }
      : { x: cuerpo.x + 44, y: VENTANA.y + yLinea(idx) - (filas[idx] ?? 1) * ALTO_LINEA / 2, w: Math.min(CABEN, largoDe(lineas[idx] || '')) * 0.6 * LETRA, h: (filas[idx] ?? 1) * ALTO_LINEA };
    return { ...m, idx, zona, rect, ini: iniMarcas + i * tramo, fin: iniMarcas + (i + 1) * tramo };
  });
  const activa = marcasPos.find((m) => frame >= m.ini && frame < m.fin + (m === marcasPos[marcasPos.length - 1] ? 999 : 0));

  // ── cámara (como Screen Studio): un "visor" que se acerca SIN salirse de la ventana ──
  // Con zoom 1.5 el visor (1280×720) cabe dentro de la ventana: no se ven bordes ni el fondo, se ve como pantalla real.
  // Reglas para TODOS los modos: zoom máximo 1.25 en terminal (se ve la ventana completa) y 1.5 en imágenes,
  // el recuadro queda con 48 px libres, y el visor no sale más de 40 px fuera de la ventana.
  const visorPara = (r?: { x: number; y: number; w: number; h: number }) => {
    if (!r) return { z: 1, x: 0, y: 0 };
    const MARGEN = 48;
    const z = Math.max(1.15, Math.min(modo === 'imagen' ? 1.5 : 1.25, 1920 / (r.w + MARGEN * 2 + 120), 1080 / (r.h + MARGEN * 2 + 260)));
    const vw = 1920 / z;
    const vh = 1080 / z;
    const cx = r.x + r.w / 2;
    const cy = r.y + r.h / 2;
    const xMin = VENTANA.x - 40, xMax = VENTANA.x + VENTANA.w + 40 - vw;
    const yMin = VENTANA.y - 40, yMax = VENTANA.y + VENTANA.h + 40 - vh;
    // primero que el recuadro quepa completo (con margen); luego, lo más centrado posible dentro de la ventana
    let x = modo === 'imagen' ? cx - vw / 2 : Math.min(cx - vw / 2, r.x - 80);
    x = Math.min(Math.max(x, r.x + r.w + MARGEN - vw), r.x - MARGEN);
    let y = cy - vh * 0.42;
    y = Math.min(Math.max(y, r.y + r.h + MARGEN + 120 / z - vh), r.y - MARGEN);
    x = xMax >= xMin ? Math.min(Math.max(x, xMin), xMax) : (VENTANA.x + VENTANA.w / 2) - vw / 2;
    y = yMax >= yMin ? Math.min(Math.max(y, yMin), yMax) : (VENTANA.y + VENTANA.h / 2) - vh / 2;
    return { z, x, y };
  };
  // Cada marca: se acerca, se queda, y antes de la siguiente se abre a la vista completa (1 s) para no perder de dónde viene.
  const camara = (() => {
    if (!marcasPos.length) { const z = 1 + (modo === 'imagen' || modo === 'video' ? interpolate(frame, [0, D], [0, 0.04]) : 0); return { z, x: (1920 - 1920 / z) / 2, y: (1080 - 1080 / z) / 2 }; }
    const base = { z: 1, x: 0, y: 0 };
    const m = activa;
    if (!m) return base;
    const i = marcasPos.indexOf(m);
    const ultima = i === marcasPos.length - 1;
    const pIn = facil(interpolate(frame, [m.ini + 10, m.ini + 34], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }));
    const pOut = facil(interpolate(frame, ultima ? [D - 28, D - 4] : [m.fin - 30, m.fin - 8], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }));
    const p = pIn * (1 - pOut);
    const o = visorPara(m.rect);
    return { z: interpolate(p, [0, 1], [1, o.z]), x: interpolate(p, [0, 1], [0, o.x]), y: interpolate(p, [0, 1], [0, o.y]) };
  })();
  // ── puntero del mouse: viaja a la línea o zona ANTES de que salga el recuadro (como si alguien lo señalara) ──
  const puntero = (() => {
    if (!marcasPos.length || modo === 'video' || modo === 'telefono') return null;
    let pos = { x: VENTANA.x + VENTANA.w * 0.72, y: VENTANA.y + VENTANA.h * 0.82 };
    for (const mk of marcasPos) {
      const destino = mk.zona ? { x: mk.rect.x + mk.rect.w - 40, y: mk.rect.y + mk.rect.h - 52 } : { x: mk.rect.x + Math.min(mk.rect.w, 900) + 26, y: mk.rect.y + mk.rect.h * 0.6 };
      const q = facil(interpolate(frame, [mk.ini - 4, mk.ini + 12], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }));
      pos = { x: interpolate(q, [0, 1], [pos.x, destino.x]), y: interpolate(q, [0, 1], [pos.y, destino.y]) };
    }
    return pos;
  })();
  const marcaVisible = (mk?: typeof activa) => Boolean(mk && frame >= mk.ini + 12);

  // interpolar x/y en "pantalla" y z por separado da un movimiento curvo; se compensa usando el centro del visor
  const transformCamara = `scale(${camara.z}) translate(${-camara.x}px, ${-camara.y}px)`;

  const cursorVisible = Math.floor(frame / 15) % 2 === 0;
  // carpeta del prompt: si la escena hace "cd", antes de eso estamos en la carpeta de inicio (~)
  const iCd = lineas.findIndex((l) => l.startsWith('$ cd '));
  const destinoCd = iCd >= 0 ? lineas[iCd].slice(5).trim().replace(/\/+$/, '').split('/').pop() : '';
  const carpeta = `~/${destinoCd || (ventana || '').split('— ')[1] || T.carpetaKit}`;
  // antes del primer "cd" estás en tu carpeta de inicio (~); después, en la carpeta a la que entraste
  const carpetaEn = (i: number) => {
    if (iCd < 0) return carpeta;
    if (i <= iCd) return '~';
    const ultimoCd = lineas.slice(0, i).map((l, k) => (l.startsWith('$ cd ') ? k : -1)).filter((k) => k >= 0).pop()!;
    return `~/${lineas[ultimoCd].slice(5).trim().replace(/\/+$/, '').split('/').pop()}`;
  };

  const cuerpoTerminal = (
    <div style={{ position: 'absolute', left: 0, right: 0, top: 70, bottom: 0, overflow: 'hidden', padding: '36px 44px', fontFamily: MONO, fontVariantLigatures: 'none', fontSize: LETRA, lineHeight: `${ALTO_LINEA}px`, color: C.termTexto }}>
      <div style={{ transform: `translateY(${-recorrido}px)` }}>
        {lineas.map((l, i) => {
          const e = ev[i];
          if (!e || frame < e.vis) return <div key={i} style={{ height: ALTO_LINEA * filas[i] }} />;
          const marcada = activa && activa.idx === i && marcaVisible(activa);
          const estiloMarca = marcada ? { background: '#FFE14D24', boxShadow: '0 0 0 3px #FFE14D', borderRadius: 4, width: 'fit-content', maxWidth: '100%' } : {};
          if (modo === 'editor')
            return (
              <div key={i} style={{ display: 'flex', height: ALTO_LINEA, whiteSpace: 'pre', margin: '0 -12px', padding: '0 12px', ...estiloMarca }}>
                <span style={{ width: 54, color: '#5f5a52', textAlign: 'right', marginRight: 26, flex: 'none' }}>{i + 1}</span>
                <ColorJSON l={l} />
              </div>
            );
          if (l.startsWith('$ ')) {
            const cmd = l.slice(2);
            const n = Math.floor(interpolate(frame, [e.ini, e.fin], [0, cmd.length], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }));
            const escribiendo = frame < e.fin + 6 || i === lineas.length - 1;
            return (
              <div key={i} style={{ minHeight: ALTO_LINEA, whiteSpace: 'pre-wrap', overflowWrap: 'anywhere', margin: '0 -12px', padding: '0 12px', ...estiloMarca }}>
                <span style={{ color: C.termVerde }}>{carpetaEn(i)}</span>
                <span style={{ color: C.termGris }}> $ </span>
                <span>{cmd.slice(0, n)}</span>
                {escribiendo && cursorVisible ? <span style={{ background: C.termTexto, color: C.term }}> </span> : null}
              </div>
            );
          }
          if (l.startsWith('» ')) {
            const txt = l.slice(2);
            const n = Math.floor(interpolate(frame, [e.ini, e.fin], [0, txt.length], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }));
            return (
              <div key={i} style={{ minHeight: ALTO_LINEA, whiteSpace: 'pre-wrap', overflowWrap: 'anywhere', margin: '6px -12px', padding: '4px 12px', background: '#ffffff0d', borderLeft: `3px solid ${C.termAzul}`, ...estiloMarca }}>
                <span style={{ color: C.termAzul }}>&gt; </span>
                <span>{txt.slice(0, n)}</span>
                {frame < e.fin + 6 && cursorVisible ? <span style={{ background: C.termTexto }}> </span> : null}
              </div>
            );
          }
          if (l.startsWith('● ')) {
            return (
              <div key={i} style={{ minHeight: ALTO_LINEA, whiteSpace: 'pre-wrap', overflowWrap: 'anywhere', margin: '0 -12px', padding: '0 12px', color: C.termTexto, ...estiloMarca }}>
                <span style={{ color: C.termVerde }}>● </span>{l.slice(2)}
              </div>
            );
          }
          if (l === '...') {
            const girando = frame < e.fin;
            return <div key={i} style={{ height: ALTO_LINEA, color: C.termGris }}>{girando ? `${RUEDITA[Math.floor(frame / 3) % RUEDITA.length]} ${T.trabajando}…` : ''}</div>;
          }
          return <div key={i} style={{ minHeight: ALTO_LINEA, whiteSpace: 'pre-wrap', overflowWrap: 'anywhere', color: colorSalida(l), margin: '0 -12px', padding: '0 12px', ...estiloMarca }}>{l}</div>;
        })}
        {/* prompt vacío al final: así se ve "ya terminó, puedes escribir" */}
        {modo === 'terminal' && frame > finSalida + 4 && !lineas[lineas.length - 1]?.startsWith('$ ') ? (
          <div style={{ height: ALTO_LINEA, whiteSpace: 'pre' }}>
            <span style={{ color: C.termVerde }}>{carpeta}</span>
            <span style={{ color: C.termGris }}> $ </span>
            {cursorVisible ? <span style={{ background: C.termTexto }}> </span> : null}
          </div>
        ) : null}
      </div>
    </div>
  );

  const cuerpoMedia = (
    <div style={{ position: 'absolute', left: 0, right: 0, top: 70, bottom: 0, background: '#111', overflow: 'hidden' }}>
      {imagen ? <Img src={staticFile(imagen)} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'contain' }} /> : null}
      {video ? <VideoEnBucle src={video} frames={videoFrames} D={D} fit="contain" /> : null}
    </div>
  );

  // anotación a mano, fuera de la ventana (no se hace zoom con ella: siempre se lee)
  const anotacion = activa && marcaVisible(activa) ? activa.texto : modo === 'imagen' || modo === 'video' || modo === 'telefono' ? nota : undefined;
  const pAnot = activa ? entrada(frame, fps, activa.ini + 16) : entrada(frame, fps, D * 0.35);

  return (
    <AbsoluteFill>
      <Papel frame={frame} pantalla />
      <Marco leccion={leccion} curso={curso} seccion={seccion} avance={avance} frame={frame} duracion={D} pantalla />
      {titulo ? (
        <div style={{ position: 'absolute', left: 0, right: 0, top: 100, textAlign: 'center', fontFamily: TITULO, fontWeight: 900, fontSize: 54, letterSpacing: -2, color: C.sobrePantalla, opacity: interpolate(camara.z, [1, 1.06], [1, 0], { extrapolateRight: 'clamp' }) * ent }}>
          <Texto t={titulo} />
        </div>
      ) : null}
      {modo === 'telefono' ? (
        <div style={{ position: 'absolute', left: 960 - 225, top: 170 + (1 - ent) * 60, width: 450, height: 800, opacity: ent, borderRadius: 64, background: '#151412', padding: 16, boxShadow: '0 40px 80px #00000045', transform: `scale(${interpolate(frame, [0, D], [1, 1.03])})` }}>
          <div style={{ position: 'relative', width: '100%', height: '100%', borderRadius: 50, overflow: 'hidden', background: '#000' }}>
            {video ? <VideoEnBucle src={video} frames={videoFrames} D={D} fit="cover" /> : null}
            {imagen ? <Img src={staticFile(imagen)} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover' }} /> : null}
            <div style={{ position: 'absolute', top: 14, left: '50%', marginLeft: -55, width: 110, height: 30, borderRadius: 15, background: '#000' }} />
          </div>
        </div>
      ) : null}
      <AbsoluteFill style={{ display: modo === 'telefono' ? 'none' : undefined, transform: transformCamara, transformOrigin: '0 0' }}>
        <div style={{ position: 'absolute', left: VENTANA.x, top: VENTANA.y + (1 - ent) * 60, width: VENTANA.w, height: VENTANA.h, opacity: ent, borderRadius: 22, overflow: 'hidden', background: C.term, boxShadow: '0 40px 80px #00000040, 0 0 0 1px #00000030' }}>
          <div style={{ position: 'absolute', left: 0, right: 0, top: 0, height: 70, background: C.termBarra, display: 'flex', alignItems: 'center', padding: '0 26px', gap: 12 }}>
            {['#FF5F57', '#FEBC2E', '#28C840'].map((c) => <div key={c} style={{ width: 18, height: 18, borderRadius: 9, background: c }} />)}
            <div style={{ position: 'absolute', left: 0, right: 0, textAlign: 'center', fontFamily: TITULO, fontWeight: 600, fontSize: 24, color: C.termGris }}>{ventana || (modo === 'terminal' ? `Terminal — ${T.carpetaKit}` : '')}</div>
          </div>
          {modo === 'terminal' || modo === 'editor' ? cuerpoTerminal : cuerpoMedia}
        </div>
        {puntero && frame > 8 ? (
          <svg width={34} height={46} viewBox="0 0 34 46" style={{ position: 'absolute', left: puntero.x, top: puntero.y, filter: 'drop-shadow(0 3px 4px #0006)', opacity: ent }}>
            <path d="M2 2 L2 36 L11 28 L17 43 L24 40 L18 25 L30 25 Z" fill="#fff" stroke="#111" strokeWidth={2.5} strokeLinejoin="round" />
          </svg>
        ) : null}
        {activa?.zona && marcaVisible(activa) ? (() => {
          const p = entrada(frame, fps, activa.ini + 14);
          return <div style={{ position: 'absolute', left: activa.rect.x - 6, top: activa.rect.y - 6, width: activa.rect.w + 12, height: activa.rect.h + 12, border: `4px solid ${C.acento}`, borderRadius: 10, boxShadow: '0 0 0 6px #00000033', opacity: p }} />;
        })() : null}
      </AbsoluteFill>
      {anotacion ? (
        <div style={{ position: 'absolute', ...(modo === 'telefono' ? { left: 1240, width: 560, top: 480 } : { left: 0, right: 0, bottom: 64, justifyContent: 'center' }), display: 'flex', opacity: pAnot, transform: `translateY(${(1 - pAnot) * 20}px) rotate(-1deg)` }}>
          <div style={{ background: '#0D0D0D', color: '#fff', fontFamily: TITULO, fontWeight: 700, fontSize: 40, padding: '18px 34px', borderRadius: 4, boxShadow: '0 16px 30px #0004', display: 'flex', alignItems: 'center', gap: 18, maxWidth: 1500 }}>
            <div style={{ width: 16, height: 16, background: C.acentoPill, flex: 'none' }} />
            <span><Texto t={anotacion} oscuro /></span>
          </div>
        </div>
      ) : null}
    </AbsoluteFill>
  );
};
