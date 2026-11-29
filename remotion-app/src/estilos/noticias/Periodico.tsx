/* Periodico — Hoja de periódico que cae girando con titular grande; sello opcional. */
import { interpolate } from 'remotion';
import { EscenarioNoticias, Etiqueta, Sello, useAparece, SANS } from './base';
import { useT } from '../../idioma';

interface Props { seccion?: string; titular: string; bajada?: string; etiqueta?: string; sello?: string; tono?: string; duracionFrames: number }

export const Periodico = ({ seccion: seccionDada, titular, bajada, etiqueta, sello, tono: t, duracionFrames }: Props) => {
  const T = useT();
  const seccion = seccionDada ?? T.edicionEspecial;
  const a = useAparece(0, 90, 13);
  return (
    <EscenarioNoticias t={t} duracionFrames={duracionFrames}>
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 26 }}>
        {etiqueta ? <Etiqueta texto={etiqueta} t={t} /> : null}
        <div style={{ position: 'relative', transform: `translateY(${(1 - a) * -700}px) rotate(${interpolate(a, [0, 1], [-25, -3])}deg)` }}>
          <div style={{ width: 760, background: '#f2efe6', padding: '34px 40px 40px', boxShadow: '0 40px 90px rgba(0,0,0,0.7)', fontFamily: SANS, color: '#1a1a1a' }}>
            <div style={{ textAlign: 'center', fontWeight: 800, letterSpacing: 4, fontSize: 24, borderBottom: '3px double #1a1a1a', paddingBottom: 10 }}>{seccion}</div>
            <div style={{ textAlign: 'center', fontWeight: 900, fontSize: titular.length > 22 ? 64 : 80, lineHeight: 1, margin: '22px 0 10px', textTransform: 'uppercase' }}>{titular}</div>
            {bajada ? <div style={{ textAlign: 'center', fontSize: 26, fontWeight: 600, color: '#444', marginBottom: 20 }}>{bajada}</div> : null}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 20 }}>
              {[0, 1, 2].map((col) => (
                <div key={col}>{Array.from({ length: 9 }).map((_, i) => <div key={i} style={{ height: 9, background: '#b9b4a8', marginBottom: 9, width: `${70 + ((i * 37 + col * 13) % 30)}%` }} />)}</div>
              ))}
            </div>
          </div>
          {sello ? <div style={{ position: 'absolute', right: -20, bottom: 60 }}><Sello texto={sello} retraso={24} /></div> : null}
        </div>
      </div>
    </EscenarioNoticias>
  );
};
