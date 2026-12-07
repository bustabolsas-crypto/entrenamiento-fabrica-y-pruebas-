/* Escena — Envuelve cada pieza con una transición de entrada y un movimiento de cámara.
 *
 * transicion: 'corte' | 'deslizar' | 'subir' | 'zoom' | 'desenfoque' | 'barrido' | 'destello'
 *   | 'iris' (círculo que se abre) | 'reloj' (barrido de manecillas) | 'persiana' (franjas) | 'latigo' (paneo rapidísimo) | 'quemado' (película que se quema)
 *   (ideas de reactvideoeditor/remotion-templates, MIT, reescritas para la escena de entrada)
 * camara:     'fija' | 'empuje' | 'alejar' | 'paneo-izq' | 'paneo-der' | 'flotar'
 * encuadre:   {tipo: general | medio | primerPlano, x, y} acerca la toma a un punto (una cara, un objeto)
 * sacudidas:  frames (relativos a la escena) donde la cámara tiembla, p. ej. cuando suena un golpe.
 */
import type { ReactNode } from 'react';
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';

export type Transicion = 'corte' | 'deslizar' | 'subir' | 'zoom' | 'desenfoque' | 'barrido' | 'destello' | 'iris' | 'reloj' | 'persiana' | 'latigo' | 'quemado';
export type Camara = 'fija' | 'empuje' | 'alejar' | 'paneo-izq' | 'paneo-der' | 'flotar';

export type Filtro = 'pintado' | 'ondas' | 'acuarela' | 'vhs';

interface EscenaProps {
  children: ReactNode;
  duracion: number;
  transicion?: Transicion;
  camara?: Camara;
  encuadre?: { tipo?: 'general' | 'medio' | 'primerPlano'; x?: number; y?: number };
  sacudidas?: number[];
  filtro?: Filtro; // vuelve pintada / deformada toda la escena
  tomas?: Toma[]; // cortes dentro de la escena: desde ese frame se usa otro encuadre
}

type Encuadre = { tipo?: 'general' | 'medio' | 'primerPlano'; x?: number; y?: number; zoom?: number };
export interface Toma { frame: number; encuadre: Encuadre | null; viaje?: boolean }

/** Pose de cámara de un encuadre: cuánto acerca y a qué punto mira. */
const poseDe = (e?: Encuadre | null) => ({
  zoom: e?.zoom ?? (e?.tipo === 'primerPlano' ? 2 : e?.tipo === 'medio' ? 1.45 : 1),
  fx: e?.x ?? 540,
  fy: e?.y ?? 900,
});

/* Filtros SVG que se aplican a toda la escena:
 *  pintado   trazos de óleo que "hierven" (estilo Van Gogh)
 *  ondas     deformación líquida + colores que giran (psicodélico)
 *  acuarela  bordes suaves y manchados
 *  vhs       líneas y desfase de color de cinta vieja
 */
const DefsFiltro = ({ tipo, frame, id }: { tipo: Filtro; frame: number; id: string }) => {
  const semilla = Math.floor(frame / 4);
  return (
    <svg width={0} height={0} style={{ position: 'absolute' }}>
      <defs>
        <filter id={id} x="-5%" y="-5%" width="110%" height="110%">
          {tipo === 'pintado' ? (<>
            <feTurbulence type="fractalNoise" baseFrequency="0.018 0.03" numOctaves={2} seed={semilla} result="ruido" />
            <feDisplacementMap in="SourceGraphic" in2="ruido" scale={9} xChannelSelector="R" yChannelSelector="G" result="d" />
            <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves={1} seed={3} result="grano" />
            <feColorMatrix in="grano" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 0.10 0" result="g2" />
            <feComposite in="g2" in2="d" operator="over" />
          </>) : null}
          {tipo === 'ondas' ? (<>
            <feTurbulence type="turbulence" baseFrequency={`${0.004 + 0.002 * Math.sin(frame / 30)} 0.01`} numOctaves={2} seed={7} result="ruido" />
            <feDisplacementMap in="SourceGraphic" in2="ruido" scale={20 + 8 * Math.sin(frame / 12)} xChannelSelector="R" yChannelSelector="B" />
          </>) : null}
          {tipo === 'acuarela' ? (<>
            <feTurbulence type="fractalNoise" baseFrequency="0.04" numOctaves={3} seed={semilla % 3} result="ruido" />
            <feDisplacementMap in="SourceGraphic" in2="ruido" scale={10} xChannelSelector="R" yChannelSelector="G" result="d" />
            <feGaussianBlur in="d" stdDeviation={1.4} />
          </>) : null}
          {tipo === 'vhs' ? (<>
            <feOffset in="SourceGraphic" dx={8 + 4 * Math.sin(frame / 3)} dy={0} result="r" />
            <feColorMatrix in="r" type="matrix" values="1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0" result="rojo" />
            <feOffset in="SourceGraphic" dx={-8} dy={0} result="b" />
            <feColorMatrix in="b" type="matrix" values="0 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 1 0" result="cian" />
            <feBlend in="rojo" in2="cian" mode="screen" />
          </>) : null}
        </filter>
      </defs>
    </svg>
  );
};

const DUR_TRANSICION = 10; // frames

// Ruido suave y determinista (mismo resultado en cada render).
const ruido = (x: number) => Math.sin(x * 12.9898) * 43758.5453 % 1;

export const Escena = ({ children, duracion, transicion = 'corte', camara = 'empuje', sacudidas = [], filtro, encuadre: encuadreBase, tomas = [] }: EscenaProps) => {
  const frame = useCurrentFrame();
  // Toma actual: la última que ya empezó (corte seco); antes de la primera, el encuadre de la escena
  const { fps } = useVideoConfig();
  const iToma = tomas.reduce((k, t, j) => (frame >= t.frame ? j : k), -1);
  const tomaActual = iToma >= 0 ? tomas[iToma] : undefined;
  const encuadre = tomaActual ? tomaActual.encuadre ?? undefined : encuadreBase;
  // viaje: la cámara se desliza al nuevo encuadre (sin corte) en ~0.7 s; corte: salto seco con golpe
  const desdeCorte = tomaActual && !tomaActual.viaje ? frame - tomaActual.frame : 999;
  const previo = iToma > 0 ? tomas[iToma - 1].encuadre : encuadreBase;
  const k = tomaActual?.viaje ? spring({ frame: frame - tomaActual.frame, fps, config: { damping: 22, stiffness: 70, mass: 1 } }) : 1;
  const pA = poseDe(tomaActual?.viaje ? previo : encuadre), pB = poseDe(encuadre);
  const pose = { zoom: pA.zoom + (pB.zoom - pA.zoom) * k, fx: pA.fx + (pB.fx - pA.fx) * k, fy: pA.fy + (pB.fy - pA.fy) * k };
  const p = Math.min(1, frame / DUR_TRANSICION);
  const entrada = spring({ frame, fps, config: { damping: 18, stiffness: 160, mass: 0.7 } });
  const avance = frame / Math.max(1, duracion);

  // ── Cámara ──
  let escala = 1;
  let x = 0;
  let y = 0;
  switch (camara) {
    case 'empuje': escala = interpolate(avance, [0, 1], [1, 1.07]); break;
    case 'alejar': escala = interpolate(avance, [0, 1], [1.1, 1]); break;
    case 'paneo-izq': escala = 1.08; x = interpolate(avance, [0, 1], [40, -40]); break;
    case 'paneo-der': escala = 1.08; x = interpolate(avance, [0, 1], [-40, 40]); break;
    case 'flotar': escala = 1.03; y = Math.sin(frame / 25) * 10; x = Math.cos(frame / 33) * 8; break;
    default: break;
  }

  // ── Encuadre: acercamiento a un punto (plano medio o primer plano), además del movimiento de cámara ──
  const zoomEncuadre = pose.zoom; // medio 1.45, primer plano 2 (las reacciones se ven en la cara), o el zoom que diga el guion
  escala *= zoomEncuadre;
  const origen = '50% 50%';
  if (zoomEncuadre > 1.001) {
    // mover la toma para que lo enfocado quede al centro, sin enseñar las orillas del cuadro
    const fx = pose.fx;
    const fy = pose.fy;
    const mx = (escala - 1) * 540;
    const my = (escala - 1) * 960;
    x += Math.max(-mx, Math.min(mx, -(fx - 540) * escala));
    y += Math.max(-my, Math.min(my, -(fy - 760) * escala));
  }

  // ── Golpe de corte: al entrar una toma nueva la imagen "aterriza" (3% más grande que se asienta en ~8 frames) ──
  if (desdeCorte < 10) escala *= 1 + 0.03 * Math.exp(-desdeCorte / 3);

  // ── Durante una transición con desenfoque la orilla se ve transparente: se agranda un poco para taparla ──
  if (['deslizar', 'zoom', 'desenfoque'].includes(transicion) && p < 1) escala *= 1 + (1 - p) * 0.08;

  // ── Que el movimiento nunca enseñe las orillas del cuadro (franjas negras) ──
  { const mx = Math.max(0, (escala - 1) * 540); const my = Math.max(0, (escala - 1) * 960); x = Math.max(-mx, Math.min(mx, x)); y = Math.max(-my, Math.min(my, y)); }

  // ── Sacudidas (decaen en ~12 frames) ──
  for (const s of sacudidas) {
    const d = frame - s;
    if (d >= 0 && d < 14) {
      const fuerza = 26 * Math.exp(-d / 4);
      x += ruido(frame + s) * fuerza;
      y += ruido(frame * 1.7 + s) * fuerza;
    }
  }

  // ── Transición de entrada ──
  let opacidad = 1;
  let filtroCss = 'none';
  const filtroSvg = filtro;
  const idFiltro = `filtro-${filtro ?? 'x'}-${duracion}`;
  let clip = 'none';
  let destello = 0;
  let quemado = 0;
  switch (transicion) {
    case 'iris':
      clip = `circle(${interpolate(entrada, [0, 1], [0, 75])}% at 50% 45%)`;
      break;
    case 'reloj': {
      const a = Math.min(1, entrada) * 360;
      const pts = ['50% 50%', '50% -20%'];
      for (let g = 0; g <= a; g += 10) { const r = (g * Math.PI) / 180; pts.push(`${50 + 120 * Math.sin(r)}% ${50 - 120 * Math.cos(r)}%`); }
      clip = entrada >= 1 ? 'none' : `polygon(${pts.join(',')})`;
      break;
    }
    case 'persiana': {
      const n = 8, alto = 100 / n, abierto = Math.min(1, entrada) * alto;
      const pts: string[] = [];
      for (let i = 0; i < n; i++) { const y0 = i * alto; pts.push(`0% ${y0}%`, `100% ${y0}%`, `100% ${y0 + abierto}%`, `0% ${y0 + abierto}%`, `0% ${y0}%`); }
      clip = entrada >= 1 ? 'none' : `polygon(evenodd, ${pts.join(',')})`;
      break;
    }
    case 'latigo':
      x += (1 - entrada) * 900;
      escala *= 1 + Math.max(0, 1 - entrada) * 0.12;
      filtroCss = `blur(${Math.max(0, 1 - p) * 24}px)`;
      break;
    case 'quemado':
      quemado = interpolate(frame, [0, 3, 12], [0, 1, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
      break;
    case 'deslizar':
      // se desliza poquito y se agranda lo justo para no enseñar la orilla (antes: franja oscura de 260 px)
      x += (1 - entrada) * 60;
      escala *= 1 + Math.max(0, 1 - entrada) * 0.14;
      opacidad = interpolate(p, [0, 1], [0.75, 1]);
      filtroCss = `blur(${(1 - p) * 14}px)`;
      break;
    case 'subir':
      y += (1 - entrada) * 80;
      escala *= 1 + Math.max(0, 1 - entrada) * 0.1;
      opacidad = p;
      break;
    case 'zoom':
      escala *= interpolate(entrada, [0, 1], [1.25, 1]);
      opacidad = interpolate(p, [0, 1], [0.75, 1]);
      filtroCss = `blur(${(1 - p) * 10}px)`;
      break;
    case 'desenfoque':
      opacidad = p;
      filtroCss = `blur(${(1 - p) * 30}px)`;
      break;
    case 'barrido':
      clip = `inset(0 ${(1 - entrada) * 100}% 0 0)`;
      break;
    case 'destello':
      destello = interpolate(frame, [0, 2, 9], [0, 0.85, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
      escala *= interpolate(entrada, [0, 1], [1.08, 1]);
      break;
    default:
      break;
  }

  return (
    <AbsoluteFill style={{ overflow: 'hidden' }}>
      {filtroSvg ? <DefsFiltro tipo={filtroSvg} frame={frame} id={idFiltro} /> : null}
      <AbsoluteFill style={{
        transform: `translate(${x}px, ${y}px) scale(${escala})`,
        transformOrigin: origen,
        opacity: opacidad,
        filter: [filtroCss, filtroSvg ? `url(#${idFiltro})` : '', filtroSvg === 'ondas' ? `hue-rotate(${frame * 3}deg) saturate(1.5)` : '', filtroSvg === 'vhs' ? 'contrast(1.1) saturate(0.85)' : ''].filter((f) => f && f !== 'none').join(' ') || 'none',
        clipPath: clip,
      }}>
        {children}
        {filtroSvg === 'vhs' ? (<>
          <AbsoluteFill style={{ backgroundImage: 'repeating-linear-gradient(180deg, #0000 0 3px, #0005 3px 5px)', pointerEvents: 'none' }} />
          {/* banda de "tracking" que baja por la pantalla */}
          <div style={{ position: 'absolute', left: 0, right: 0, top: ((frame * 23) % 2200) - 200, height: 90, background: 'linear-gradient(180deg, #fff0, #ffffff22 40%, #ffffff44 50%, #ffffff22 60%, #fff0)', mixBlendMode: 'screen', pointerEvents: 'none' }} />
          <div style={{ position: 'absolute', left: 50, top: 70, fontFamily: 'monospace', fontSize: 52, color: '#fff', textShadow: '3px 0 #f00, -3px 0 #0ff', opacity: Math.floor(frame / 15) % 2 ? 1 : 0.4 }}>▶ PLAY</div>
        </>) : null}
      </AbsoluteFill>
      {destello > 0 ? <AbsoluteFill style={{ background: '#fff', opacity: destello }} /> : null}
      {quemado > 0 ? <AbsoluteFill style={{ background: 'radial-gradient(ellipse at 20% 60%, #fff3c4 0%, #ff9a3c 30%, #c2410c 60%, transparent 85%)', opacity: quemado, mixBlendMode: 'screen' }} /> : null}
    </AbsoluteFill>
  );
};
