/* GraficaLinea — Línea con brillo que se dibuja, puntos, eje Y con valores y una marca de "RÉCORD" opcional. */
import { useCurrentFrame, interpolate, Easing } from 'remotion';
import { EscenarioNoticias, tono, SANS, MONO } from './base';

interface Props { valores: number[]; titulo?: string; subtitulo?: string; marca?: { indice: number; texto: string }; prefijo?: string; tono?: string; duracionFrames: number }

export const GraficaLinea = ({ valores, titulo, subtitulo, marca, prefijo = '', tono: t, duracionFrames }: Props) => {
  const frame = useCurrentFrame();
  const c = tono(t);
  const W = 860; const H = 560;
  const lista = valores?.length ? valores : [1, 2];
  const min = Math.min(...lista); const max = Math.max(...lista);
  const rango = max - min || 1;
  const lo = min - rango * 0.15; const hi = max + rango * 0.15;
  const pts = lista.map((v, i) => [80 + (i / (lista.length - 1)) * (W - 120), 20 + (1 - (v - lo) / (hi - lo)) * (H - 60)]);
  const p = interpolate(frame, [6, Math.min(duracionFrames - 10, 60)], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.inOut(Easing.cubic) });
  const n = (pts.length - 1) * p;
  const visibles = pts.slice(0, Math.floor(n) + 1);
  const resto = n - Math.floor(n);
  const sig = pts[Math.floor(n) + 1];
  const punta = sig ? [visibles[visibles.length - 1][0] + (sig[0] - visibles[visibles.length - 1][0]) * resto, visibles[visibles.length - 1][1] + (sig[1] - visibles[visibles.length - 1][1]) * resto] : visibles[visibles.length - 1];
  const camino = [...visibles, punta].map((q, i) => `${i ? 'L' : 'M'} ${q[0]} ${q[1]}`).join(' ');
  const ticks = [0, 1, 2, 3].map((k) => lo + ((hi - lo) * k) / 3);
  return (
    <EscenarioNoticias t={t} titulo={titulo} subtitulo={subtitulo} duracionFrames={duracionFrames}>
      <svg width={W} height={H} style={{ overflow: 'visible' }}>
        {ticks.map((v, k) => {
          const y = 20 + (1 - (v - lo) / (hi - lo)) * (H - 60);
          return <g key={k}><line x1={70} x2={W} y1={y} y2={y} stroke="#ffffff18" /><text x={60} y={y + 8} textAnchor="end" fill="#ffffff66" fontSize={22} fontFamily={MONO}>{prefijo}{Math.round(v).toLocaleString('es-MX')}</text></g>;
        })}
        <path d={`${camino} L ${punta[0]} ${H - 40} L ${pts[0][0]} ${H - 40} Z`} fill={`${c.neon}22`} />
        <path d={camino} stroke={c.neon} strokeWidth={6} fill="none" strokeLinejoin="round" style={{ filter: `drop-shadow(0 0 10px ${c.neon})` }} />
        <circle cx={punta[0]} cy={punta[1]} r={13} fill="#fff" style={{ filter: `drop-shadow(0 0 14px ${c.neon})` }} />
        {marca && p * (pts.length - 1) >= marca.indice ? (
          <g>
            <circle cx={pts[marca.indice][0]} cy={pts[marca.indice][1]} r={30} fill={`${c.neon}44`} />
            <foreignObject x={pts[marca.indice][0] - 160} y={pts[marca.indice][1] - 80} width={320} height={50}>
              <div style={{ display: 'flex', justifyContent: 'center' }}>
                <span style={{ fontFamily: SANS, fontWeight: 800, fontSize: 22, color: '#fff', border: `2px solid ${c.neon}`, background: '#000a', borderRadius: 8, padding: '4px 12px', letterSpacing: 2 }}>{marca.texto}</span>
              </div>
            </foreignObject>
          </g>
        ) : null}
      </svg>
    </EscenarioNoticias>
  );
};
