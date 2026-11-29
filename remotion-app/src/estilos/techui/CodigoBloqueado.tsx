/* CodigoBloqueado — Ventana con código que se tacha con una X roja y un sello (ej. "BLOQUEADO", "PROHIBIDO", "ERROR"). */
import { useCurrentFrame, interpolate } from 'remotion';
import { EscenarioTech, Vidrio, TU, MONO, color, useAparece } from './base';

interface Props { lineas: string[]; sello?: string; acento?: string; rotulo?: string; duracionFrames: number }

const colorear = (l: string) => {
  // Resaltado muy simple: palabras clave, cadenas y números.
  const partes = l.split(/(\b(?:function|const|if|return|let|for|await|async)\b|"[^"]*"|'[^']*'|\b\d+\b)/g);
  return partes.map((p, i) => {
    let c = TU.texto;
    if (/^(function|const|if|return|let|for|await|async)$/.test(p)) c = TU.violeta;
    else if (/^["']/.test(p)) c = TU.verde;
    else if (/^\d+$/.test(p)) c = TU.ambar;
    return <span key={i} style={{ color: c }}>{p}</span>;
  });
};

export const CodigoBloqueado = ({ lineas, sello = 'BLOQUEADO', acento, rotulo, duracionFrames }: Props) => {
  const frame = useCurrentFrame();
  const r = color(acento, TU.rojo);
  const entra = useAparece(0, 120, 16);
  const x1 = interpolate(frame, [18, 26], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const x2 = interpolate(frame, [24, 32], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const s = useAparece(30, 260, 9);
  const L = 520;

  return (
    <EscenarioTech acento={r} rotulo={rotulo} duracionFrames={duracionFrames}>
      <div style={{ position: 'relative', opacity: entra }}>
        <Vidrio style={{ width: 860, padding: '26px 32px 34px' }}>
          <div style={{ display: 'flex', gap: 10, marginBottom: 20 }}>
            {['#ff5f57', '#febc2e', '#28c840'].map((k) => <span key={k} style={{ width: 14, height: 14, borderRadius: 99, background: k }} />)}
          </div>
          {lineas.slice(0, 8).map((l, i) => (
            <div key={i} style={{ fontFamily: MONO, fontSize: 30, lineHeight: 1.65, whiteSpace: 'pre', opacity: 0.85 - x2 * 0.35 }}>
              <span style={{ color: TU.muyTenue, marginRight: 22 }}>{i + 1}</span>{colorear(l)}
            </div>
          ))}
        </Vidrio>
        <svg width={L} height={L} style={{ position: 'absolute', left: (860 - L) / 2, top: -40, overflow: 'visible' }}>
          <line x1={60} y1={60} x2={60 + (L - 120) * x1} y2={60 + (L - 120) * x1} stroke={r} strokeWidth={34} strokeLinecap="round" style={{ filter: `drop-shadow(0 0 18px ${r})` }} />
          <line x1={L - 60} y1={60} x2={L - 60 - (L - 120) * x2} y2={60 + (L - 120) * x2} stroke={r} strokeWidth={34} strokeLinecap="round" style={{ filter: `drop-shadow(0 0 18px ${r})` }} />
        </svg>
        <div style={{
          position: 'absolute', left: '50%', top: -90, transform: `translateX(-50%) rotate(-7deg) scale(${interpolate(s, [0, 1], [2.2, 1])})`, opacity: s,
          border: `6px solid ${r}`, color: r, borderRadius: 12, padding: '6px 30px', fontWeight: 900, fontSize: 62, letterSpacing: 4,
          background: 'rgba(20,4,4,0.85)', boxShadow: `0 0 40px ${r}66`,
        }}>{sello}</div>
      </div>
    </EscenarioTech>
  );
};
