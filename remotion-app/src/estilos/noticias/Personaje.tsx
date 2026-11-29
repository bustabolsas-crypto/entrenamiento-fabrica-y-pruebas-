/* Personaje — Silueta brillante de una persona (sin rostro ni foto) con tarjeta de nombre y cargo, o un "?" si es un misterio. */
import { useCurrentFrame } from 'remotion';
import { EscenarioNoticias, Silueta, useAparece, tono, SANS } from './base';

interface Props { nombre?: string; cargo?: string; misterio?: boolean; titulo?: string; tono?: string; duracionFrames: number }

export const Personaje = ({ nombre, cargo, misterio = false, titulo, tono: t, duracionFrames }: Props) => {
  const frame = useCurrentFrame();
  const c = tono(t);
  const a = useAparece(0, 120, 14);
  const tarjeta = useAparece(10, 150, 13);
  return (
    <EscenarioNoticias t={t} titulo={titulo} duracionFrames={duracionFrames}>
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 30 }}>
        <div style={{ position: 'relative', opacity: a, transform: `translateY(${(1 - a) * 60 + Math.sin(frame / 20) * 4}px)` }}>
          {misterio ? <div style={{ position: 'absolute', top: -110, left: 0, right: 0, textAlign: 'center', fontFamily: SANS, fontWeight: 900, fontSize: 110, color: '#fbbf24', textShadow: '0 0 30px #fbbf24' }}>?</div> : null}
          <Silueta alto={520} t={misterio ? 'ambar' : t} />
        </div>
        {nombre ? (
          <div style={{ border: `2px solid ${c.neon}`, background: '#000c', borderRadius: 14, padding: '16px 30px', textAlign: 'center', opacity: tarjeta, transform: `scale(${tarjeta})`, boxShadow: `0 0 26px ${c.neon}55` }}>
            <div style={{ fontFamily: SANS, fontWeight: 900, fontSize: 44, color: '#fff', textTransform: 'uppercase' }}>{nombre}</div>
            {cargo ? <div style={{ fontFamily: SANS, fontWeight: 700, fontSize: 24, color: c.neon, letterSpacing: 3, textTransform: 'uppercase', marginTop: 4 }}>{cargo}</div> : null}
          </div>
        ) : null}
      </div>
    </EscenarioNoticias>
  );
};
