/* Base del estilo Periodismo de datos neón: fondo oscuro con cuadrícula, tono verde (bien) o rojo (mal),
 * títulos gruesos en mayúsculas con brillo. Referencia: historias de empresas/noticias por capítulos ("11 días").
 */
import type { CSSProperties, ReactNode } from 'react';
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { SANS, MONO } from '../../fuentes';

export { SANS, MONO };

export const TONOS = {
  verde: { neon: '#4ade80', fuerte: '#22c55e', fondo: '#04140b', luz: '#16a34a' },
  rojo: { neon: '#fb4d6d', fuerte: '#e11d48', fondo: '#16050a', luz: '#be123c' },
  ambar: { neon: '#fbbf24', fuerte: '#f59e0b', fondo: '#151005', luz: '#b45309' },
  azul: { neon: '#60a5fa', fuerte: '#3b82f6', fondo: '#050b18', luz: '#1d4ed8' },
};
export type Tono = keyof typeof TONOS;
export const tono = (t?: string) => TONOS[(t as Tono) in TONOS ? (t as Tono) : 'verde'];

export const useAparece = (retraso = 0, rigidez = 140, amortiguacion = 15) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return spring({ frame: frame - retraso, fps, config: { damping: amortiguacion, stiffness: rigidez, mass: 0.8 } });
};

export const useAvance = (desde: number, hasta: number) => {
  const frame = useCurrentFrame();
  return interpolate(frame, [desde, hasta], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
};

/** Fondo: color muy oscuro del tono, cuadrícula fina, brillo central y viñeta. */
export const FondoNoticias = ({ t = 'verde' }: { t?: string }) => {
  const c = tono(t);
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{ background: c.fondo }}>
      <AbsoluteFill style={{
        backgroundImage: `linear-gradient(${c.neon}12 1px, transparent 1px), linear-gradient(90deg, ${c.neon}12 1px, transparent 1px)`,
        backgroundSize: '60px 60px', backgroundPosition: `0 ${frame * 0.4}px`,
      }} />
      <AbsoluteFill style={{ background: `radial-gradient(ellipse 65% 45% at 50% 42%, ${c.luz}44 0%, transparent 70%)` }} />
      <AbsoluteFill style={{ background: 'radial-gradient(ellipse at center, transparent 50%, rgba(0,0,0,0.8) 100%)' }} />
    </AbsoluteFill>
  );
};

/** Escenario estándar: fondo + título arriba opcional + etiqueta + contenido centrado. */
export const EscenarioNoticias = ({ children, t, titulo, subtitulo, etiqueta, duracionFrames }: {
  children?: ReactNode; t?: string; titulo?: string; subtitulo?: string; etiqueta?: string; duracionFrames: number;
}) => {
  const frame = useCurrentFrame();
  const salida = 1 /* sin oscurecer al final: el corte a la siguiente escena lo hace Escena */;
  return (
    <AbsoluteFill style={{ opacity: salida, fontFamily: SANS }}>
      <FondoNoticias t={t} />
      <div style={{ position: 'absolute', top: 170, left: 50, right: 50, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 14 }}>
        {etiqueta ? <Etiqueta texto={etiqueta} t={t} /> : null}
        {titulo ? <TituloNeon texto={titulo} t={t} tamano={titulo.length > 14 ? 92 : 120} /> : null}
        {subtitulo ? <Subtitulo texto={subtitulo} t={t} /> : null}
      </div>
      <AbsoluteFill style={{ alignItems: 'center', justifyContent: 'center', paddingTop: titulo ? 260 : 0, paddingBottom: 380 }}>
        <div style={{ transform: 'scale(1.15)' }}>{children}</div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

export const TituloNeon = ({ texto, t, tamano = 120, retraso = 0, style }: { texto: string; t?: string; tamano?: number; retraso?: number; style?: CSSProperties }) => {
  const c = tono(t);
  const a = useAparece(retraso, 170, 13);
  return (
    <div style={{
      fontFamily: SANS, fontWeight: 900, fontSize: tamano, lineHeight: 0.95, textTransform: 'uppercase', letterSpacing: -2,
      textAlign: 'center', color: c.neon, opacity: a, transform: `scale(${interpolate(a, [0, 1], [1.25, 1])})`,
      textShadow: `0 0 18px ${c.neon}aa, 0 0 50px ${c.fuerte}88, 0 6px 0 ${c.fondo}`,
      WebkitTextStroke: `2px ${c.fondo}`, paintOrder: 'stroke fill', ...style,
    }}>{texto}</div>
  );
};

export const Subtitulo = ({ texto, t }: { texto: string; t?: string }) => {
  const c = tono(t);
  const a = useAparece(8);
  return <div style={{ fontFamily: SANS, fontWeight: 800, fontSize: 32, letterSpacing: 4, textTransform: 'uppercase', color: c.neon, opacity: a * 0.9, textAlign: 'center' }}>{texto}</div>;
};

/** Pastilla tipo "SEGÚN THE NEW YORK TIMES" o "CAPÍTULO 1". */
export const Etiqueta = ({ texto, t, retraso = 0 }: { texto: string; t?: string; retraso?: number }) => {
  const c = tono(t);
  const a = useAparece(retraso);
  return (
    <div style={{
      fontFamily: SANS, fontWeight: 800, fontSize: 36, letterSpacing: 3, textTransform: 'uppercase', color: '#fff',
      padding: '8px 20px', borderRadius: 8, border: `2px solid ${c.neon}`, background: `${c.fuerte}33`, opacity: a,
      transform: `translateY(${(1 - a) * -14}px)`, boxShadow: `0 0 18px ${c.fuerte}66`,
    }}>{texto}</div>
  );
};

/** Silueta de persona (sin rostro): de pie o caminando. */
export const Silueta = ({ alto = 300, t, paso = 0, brillo = true }: { alto?: number; t?: string; paso?: number; brillo?: boolean }) => {
  const c = tono(t);
  const piernaA = Math.sin(paso) * 18;
  const brazo = Math.sin(paso) * 14;
  return (
    <svg width={alto * 0.45} height={alto} viewBox="0 0 90 200" style={{ overflow: 'visible', filter: brillo ? `drop-shadow(0 0 10px ${c.neon})` : 'none' }}>
      <g fill="#050505" stroke={c.neon} strokeWidth="2.5">
        <circle cx="45" cy="22" r="17" />
        <rect x="27" y="42" width="36" height="66" rx="12" />
        <rect x="16" y="46" width="12" height="54" rx="6" transform={`rotate(${brazo} 22 48)`} />
        <rect x="62" y="46" width="12" height="54" rx="6" transform={`rotate(${-brazo} 68 48)`} />
        <rect x="29" y="100" width="14" height="92" rx="7" transform={`rotate(${piernaA} 36 102)`} />
        <rect x="47" y="100" width="14" height="92" rx="7" transform={`rotate(${-piernaA} 54 102)`} />
      </g>
    </svg>
  );
};

/** Sello rojo tipo "RENUNCIÓ", "SIN CONFIRMAR". */
export const Sello = ({ texto, retraso = 0, colorSello = '#fb4d6d', rot = -8, tamano = 64 }: { texto: string; retraso?: number; colorSello?: string; rot?: number; tamano?: number }) => {
  const s = useAparece(retraso, 260, 9);
  if (s <= 0.001) return null;
  return (
    <div style={{
      fontFamily: SANS, fontWeight: 900, fontSize: tamano, letterSpacing: 3, textTransform: 'uppercase', color: colorSello,
      border: `6px solid ${colorSello}`, borderRadius: 12, padding: '4px 26px', background: 'rgba(10,2,4,0.8)',
      transform: `rotate(${rot}deg) scale(${interpolate(s, [0, 1], [2.2, 1])})`, opacity: Math.min(1, s * 1.4),
      boxShadow: `0 0 30px ${colorSello}66`, whiteSpace: 'nowrap',
    }}>{texto}</div>
  );
};
