/* LineaTiempo — Línea del tiempo vertical que se dibuja: cada momento (fecha + 2-4 palabras) se enciende en orden
 * y la cámara baja con ellos. El último ("HOY") brilla más. Para "cómo llegamos aquí".
 */
import { AbsoluteFill, Easing, interpolate, useCurrentFrame } from 'remotion';
import { FondoNoticias, TituloNeon, tono, SANS, MONO } from './base';

interface Momento { fecha: string; texto: string }
interface Props { momentos: Momento[]; titulo?: string; tono?: string; duracionFrames: number }

export const LineaTiempo = ({ momentos = [], titulo, tono: t, duracionFrames }: Props) => {
  const frame = useCurrentFrame();
  const c = tono(t);
  const lista = momentos.slice(0, 5);
  const n = Math.max(1, lista.length);
  const paso = Math.max(8, Math.min(16, (duracionFrames - 20) / n));
  const SEP = 230;
  const y0 = titulo ? 470 : 380;
  const progreso = interpolate(frame, [4, 4 + paso * n], [0, n - 1 + 0.001], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.inOut(Easing.quad) });
  // si son muchos, la cámara sube para que el momento activo quede visible
  const camara = Math.max(0, y0 + progreso * SEP - 1050);
  return (
    <AbsoluteFill style={{ fontFamily: SANS }}>
      <FondoNoticias t={t} />
      {titulo ? <div style={{ position: 'absolute', top: 170, left: 50, right: 50, display: 'flex', justifyContent: 'center' }}><TituloNeon texto={titulo} t={t} tamano={titulo.length > 14 ? 84 : 110} /></div> : null}
      <div style={{ position: 'absolute', left: 0, right: 0, top: 0, transform: `translateY(${-camara}px)` }}>
        <div style={{ position: 'absolute', left: 250, top: y0, width: 8, height: (n - 1) * SEP, background: '#ffffff22', borderRadius: 4 }} />
        <div style={{ position: 'absolute', left: 250, top: y0, width: 8, height: progreso * SEP, background: c.neon, borderRadius: 4, boxShadow: `0 0 20px ${c.neon}` }} />
        {lista.map((m, i) => {
          const on = interpolate(progreso, [i - 0.35, i], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
          const ultimo = i === lista.length - 1;
          const y = y0 + i * SEP;
          return (
            <div key={i}>
              <div style={{ position: 'absolute', left: 254 - 34, top: y - 34, width: 68, height: 68, borderRadius: '50%', background: on > 0.5 ? c.neon : '#0b1210', border: `6px solid ${on > 0 ? c.neon : '#ffffff44'}`, boxShadow: on > 0.5 ? `0 0 ${ultimo ? 50 : 24}px ${c.neon}` : 'none', transform: `scale(${1 + (ultimo ? 0.25 : 0) * on + (on > 0 && on < 1 ? 0.3 : 0)})` }} />
              <div style={{ position: 'absolute', left: 40, width: 170, top: y - 26, textAlign: 'right', fontFamily: MONO, fontWeight: 600, fontSize: 34, color: on > 0.5 ? c.neon : '#ffffff55' }}>{m.fecha}</div>
              <div style={{ position: 'absolute', left: 320, right: 50, top: y - 50, opacity: interpolate(on, [0, 1], [0.25, 1]), transform: `translateX(${(1 - on) * 60}px)` }}>
                <div style={{ fontWeight: 900, fontSize: ultimo ? 64 : 54, lineHeight: 1.05, color: '#fff', textTransform: 'uppercase', textShadow: ultimo ? `0 0 26px ${c.neon}` : 'none' }}>{m.texto}</div>
              </div>
            </div>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};
