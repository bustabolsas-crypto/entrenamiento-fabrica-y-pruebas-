/* Base del estilo documental de ciencia: papel viejo, tinta café, sujetos "grabados" en puntitos
 * (semitono) y utilidades para dibujar caminos y mover cosas sobre ellos.
 */
import type { CSSProperties, ReactNode } from 'react';
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { SERIF, MANO } from '../../fuentes';

export const TINTA = '#3b2a1a';
export const PAPEL = '#efe4cc';
export const ROJO = '#b8432f';
export const OCRE = '#c98a2b';
export const VERDE = '#5b7a3a';

/** Hoja de papel con fibras, manchas suaves y orillas más oscuras. */
export const Papel = ({ children, color = PAPEL }: { children?: ReactNode; color?: string }) => (
  <AbsoluteFill style={{ background: color }}>
    <svg width={1080} height={1920} style={{ position: 'absolute', inset: 0 }}>
      <filter id="fibras-papel">
        <feTurbulence type="fractalNoise" baseFrequency="0.8 0.04" numOctaves={3} seed={4} />
        <feColorMatrix values="0 0 0 0 0.23  0 0 0 0 0.16  0 0 0 0 0.1  0 0 0 0.10 0" />
      </filter>
      <filter id="manchas-papel">
        <feTurbulence type="fractalNoise" baseFrequency="0.006" numOctaves={2} seed={9} />
        <feColorMatrix values="0 0 0 0 0.55  0 0 0 0 0.38  0 0 0 0 0.18  0 0 0 0.35 -0.08" />
      </filter>
      <rect width={1080} height={1920} filter="url(#fibras-papel)" />
      <rect width={1080} height={1920} filter="url(#manchas-papel)" />
    </svg>
    <AbsoluteFill style={{ boxShadow: 'inset 0 0 220px rgba(80,50,20,0.45)' }} />
    {children}
  </AbsoluteFill>
);

/** Un dibujo (ícono SVG en data URI) convertido a grabado de libro viejo:
 *  contorno de pluma + color lavado + sombras hechas de puntitos (semitono). Todo se multiplica sobre el papel. */
export const Semitono = ({ src, tamano, color = TINTA, punto = 9, tinte = 0.45, style }: { src?: string; tamano: number; color?: string; punto?: number; tinte?: number; style?: CSSProperties }) => {
  if (!src) return null;
  const mascara: CSSProperties = { maskImage: `url("${src}")`, WebkitMaskImage: `url("${src}")`, maskSize: 'contain', WebkitMaskSize: 'contain', maskRepeat: 'no-repeat', WebkitMaskRepeat: 'no-repeat', maskPosition: 'center', WebkitMaskPosition: 'center' };
  const b = Math.max(2, tamano / 150);
  const capa: CSSProperties = { position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'contain' };
  return (
    <div style={{ position: 'relative', width: tamano, height: tamano, mixBlendMode: 'multiply', isolation: 'isolate', ...style }}>
      {/* 1. contorno: silueta de tinta con sombras alrededor */}
      <img src={src} style={{ ...capa, filter: `brightness(0) drop-shadow(${b}px 0 0 ${color}) drop-shadow(-${b}px 0 0 ${color}) drop-shadow(0 ${b}px 0 ${color}) drop-shadow(0 -${b}px 0 ${color})` }} />
      {/* 2. relleno blanco (con multiply queda color papel) */}
      <img src={src} style={{ ...capa, filter: 'brightness(0) invert(1)' }} />
      {/* 3. color lavado */}
      <img src={src} style={{ ...capa, opacity: tinte, filter: 'sepia(0.75) saturate(0.8)' }} />
      {/* 4. puntitos donde el dibujo es oscuro */}
      <div style={{ ...capa, ...mascara, mixBlendMode: 'multiply', background: `radial-gradient(circle, ${color} 34%, transparent 38%) 0 0 / ${punto}px ${punto}px, #fff` }}>
        <img src={src} style={{ ...capa, mixBlendMode: 'screen', filter: 'grayscale(1) contrast(1.8) brightness(1.35)' }} />
      </div>
    </div>
  );
};

export const svgAUri = (svg?: string) => (svg ? `data:image/svg+xml;utf8,${encodeURIComponent(svg)}` : undefined);

/** Título de documental: serif con subrayado a mano que se dibuja. */
export const TituloDoc = ({ texto, sub, y = 150 }: { texto: string; sub?: string; y?: number }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const s = spring({ frame, fps, config: { damping: 14 } });
  const linea = interpolate(frame, [8, 26], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  return (
    <div style={{ position: 'absolute', top: y, left: 60, right: 60, textAlign: 'center', opacity: s, transform: `translateY(${(1 - s) * -30}px)` }}>
      <div style={{ fontFamily: SERIF, fontWeight: 800, fontSize: 82, color: TINTA, lineHeight: 1 }}>{texto}</div>
      <svg width={620} height={26} style={{ display: 'block', margin: '6px auto 0' }}>
        <path d="M 8 14 Q 160 4 310 13 T 612 10" fill="none" stroke={ROJO} strokeWidth={6} strokeLinecap="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - linea} />
      </svg>
      {sub ? <div style={{ fontFamily: SERIF, fontStyle: 'italic', fontSize: 44, color: TINTA, opacity: 0.8, marginTop: 4 }}>{sub}</div> : null}
    </div>
  );
};

/** Etiqueta escrita a mano. */
export const NotaMano = ({ texto, tamano = 52, color = TINTA, style }: { texto: string; tamano?: number; color?: string; style?: CSSProperties }) => (
  <div style={{ fontFamily: MANO, fontWeight: 700, fontSize: tamano, color, lineHeight: 1, whiteSpace: 'nowrap', ...style }}>{texto}</div>
);

// ── Caminos: curvas suaves que se dibujan y sobre las que algo puede viajar ──
export type Pt = [number, number];

/** Curva suave (Catmull-Rom) que pasa por todos los puntos; regresa muchos puntitos. */
export const curva = (pts: Pt[], pasos = 18): Pt[] => {
  if (pts.length < 2) return pts;
  const out: Pt[] = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(pts.length - 1, i + 2)];
    for (let k = 0; k < pasos; k++) {
      const t = k / pasos, t2 = t * t, t3 = t2 * t;
      const f = (a: number, b: number, c: number, d: number) => 0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3);
      out.push([f(p0[0], p1[0], p2[0], p3[0]), f(p0[1], p1[1], p2[1], p3[1])]);
    }
  }
  out.push(pts[pts.length - 1]);
  return out;
};

export const largos = (m: Pt[]) => {
  const acc = [0];
  for (let i = 1; i < m.length; i++) acc.push(acc[i - 1] + Math.hypot(m[i][0] - m[i - 1][0], m[i][1] - m[i - 1][1]));
  return acc;
};

/** Punto y ángulo a una fracción t (0 a 1) del camino. */
export const puntoEn = (m: Pt[], acc: number[], t: number): { x: number; y: number; ang: number } => {
  const L = acc[acc.length - 1] * Math.min(1, Math.max(0, t));
  let i = acc.findIndex((a) => a >= L);
  if (i <= 0) i = 1;
  const f = (L - acc[i - 1]) / Math.max(0.0001, acc[i] - acc[i - 1]);
  const [x0, y0] = m[i - 1], [x1, y1] = m[i];
  return { x: x0 + (x1 - x0) * f, y: y0 + (y1 - y0) * f, ang: Math.atan2(y1 - y0, x1 - x0) };
};

export const aRuta = (m: Pt[]) => m.map(([x, y], i) => `${i ? 'L' : 'M'} ${x.toFixed(1)} ${y.toFixed(1)}`).join(' ');

/** Cuándo entra cada elemento de una lista: su `aparece` (segundos) o repartidos en la primera mitad. */
export const tiempoDe = (items: { aparece?: number }[], i: number, fps: number, duracion: number, desde = 10) =>
  items[i]?.aparece !== undefined ? items[i].aparece! * fps : desde + (i * duracion * 0.55) / Math.max(1, items.length);
