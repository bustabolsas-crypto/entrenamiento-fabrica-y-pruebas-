/* EdificioSilueta — Fachada con ventanas encendidas y una silueta que entra o sale por la puerta. */
import { useCurrentFrame, interpolate } from 'remotion';
import { EscenarioNoticias, Silueta, tono, SANS } from './base';

interface Props { nombre?: string; accion?: 'entra' | 'sale' | 'quieto'; titulo?: string; subtitulo?: string; tono?: string; duracionFrames: number }

const azar = (i: number) => Math.abs(Math.sin(i * 91.7) * 1000) % 1;

export const EdificioSilueta = ({ nombre, accion = 'sale', titulo, subtitulo, tono: t, duracionFrames }: Props) => {
  const frame = useCurrentFrame();
  const c = tono(t);
  const p = interpolate(frame, [8, duracionFrames - 12], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const x = accion === 'entra' ? interpolate(p, [0, 1], [-330, 0]) : accion === 'sale' ? interpolate(p, [0, 1], [0, -330]) : 0;
  const cols = 8;
  const filas = 9;
  return (
    <EscenarioNoticias t={t} titulo={titulo} subtitulo={subtitulo} duracionFrames={duracionFrames}>
      <div style={{ position: 'relative', width: 620, height: 640 }}>
        {nombre ? <div style={{ position: 'absolute', top: -60, left: 0, right: 0, textAlign: 'center', fontFamily: SANS, fontWeight: 900, letterSpacing: 8, fontSize: 34, color: c.neon }}>{nombre}</div> : null}
        <div style={{ position: 'absolute', top: -12, left: 60, right: 60, height: 3, background: c.neon, opacity: 0.6 }} />
        <div style={{ display: 'grid', gridTemplateColumns: `repeat(${cols}, 1fr)`, gap: 10, padding: 24, background: '#050a07', border: `2px solid ${c.neon}44`, height: '100%', boxSizing: 'border-box' }}>
          {Array.from({ length: cols * filas }).map((_, i) => {
            const on = azar(i) > 0.35 ? 0.25 + 0.6 * ((Math.sin(frame / 10 + i) + 1) / 2) * azar(i + 7) : 0.07;
            return <div key={i} style={{ background: c.neon, opacity: on, borderRadius: 2 }} />;
          })}
        </div>
        {/* puerta */}
        <div style={{ position: 'absolute', bottom: 0, left: 250, width: 120, height: 190, background: c.neon, opacity: 0.85, boxShadow: `0 0 40px ${c.neon}` }} />
        <div style={{ position: 'absolute', bottom: 0, left: 262 + x, width: 96, display: 'flex', justifyContent: 'center' }}>
          <Silueta alto={175} t={t} paso={accion === 'quieto' ? 0 : frame / 3} brillo={false} />
        </div>
      </div>
    </EscenarioNoticias>
  );
};
