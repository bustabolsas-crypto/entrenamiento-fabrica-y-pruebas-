/* Aparece — Envuelve cualquier elemento para que entre (y opcionalmente salga) con vida, en el frame que tú digas.
 *
 * modo: 'fundido' | 'escala' | 'subir' | 'bajar' | 'izquierda' | 'derecha' | 'desenfoque' | 'barrido' | 'rebote' | 'girar'
 * desde: frame en que empieza a entrar. hasta: frame en que empieza a salir (opcional). dur: frames que tarda.
 *
 * Úsalo dentro de las piezas:  <Aparece desde={20} modo="rebote"> ... </Aparece>
 */
import type { CSSProperties, ReactNode } from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';

export type ModoAparece = 'fundido' | 'escala' | 'subir' | 'bajar' | 'izquierda' | 'derecha' | 'desenfoque' | 'barrido' | 'rebote' | 'girar';

export const useAparecer = (desde = 0, hasta?: number, dur = 12) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const entra = spring({ frame: frame - desde, fps, config: { damping: 14, stiffness: 150 }, durationInFrames: dur * 2 });
  const sale = hasta !== undefined ? interpolate(frame, [hasta, hasta + dur], [1, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }) : 1;
  return { entra, sale, visible: entra * sale };
};

export const estiloAparece = (modo: ModoAparece, p: number, sale = 1): CSSProperties => {
  const v = Math.max(0, Math.min(1.2, p));
  const o = Math.min(1, v * 1.4) * sale;
  switch (modo) {
    case 'escala': return { opacity: o, transform: `scale(${0.6 + 0.4 * v})` };
    case 'subir': return { opacity: o, transform: `translateY(${(1 - v) * 80}px)` };
    case 'bajar': return { opacity: o, transform: `translateY(${(1 - v) * -80}px)` };
    case 'izquierda': return { opacity: o, transform: `translateX(${(1 - v) * -140}px)` };
    case 'derecha': return { opacity: o, transform: `translateX(${(1 - v) * 140}px)` };
    case 'desenfoque': return { opacity: o, filter: `blur(${(1 - Math.min(1, v)) * 20}px)` };
    case 'barrido': return { opacity: sale, clipPath: `inset(0 ${(1 - Math.min(1, v)) * 100}% 0 0)` };
    case 'rebote': return { opacity: o, transform: `scale(${v})` };
    case 'girar': return { opacity: o, transform: `rotate(${(1 - v) * -90}deg) scale(${0.5 + 0.5 * v})` };
    default: return { opacity: o };
  }
};

export const Aparece = ({ children, desde = 0, hasta, dur = 12, modo = 'fundido', style }: {
  children: ReactNode; desde?: number; hasta?: number; dur?: number; modo?: ModoAparece; style?: CSSProperties;
}) => {
  const { entra, sale } = useAparecer(desde, hasta, dur);
  if (entra <= 0.001) return null;
  return <div style={{ ...style, ...estiloAparece(modo, entra, sale) }}>{children}</div>;
};
