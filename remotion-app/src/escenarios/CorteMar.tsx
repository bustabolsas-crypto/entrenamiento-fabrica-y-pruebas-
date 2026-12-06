/* CorteMar: de lado, con la paleta del MISMO atardecer: una montaña de roca a la izquierda, un río que baja hasta el mar
 * a la derecha y el sol arriba. Para explicar de dónde sale la sal del mar (o cualquier cosa que viaja de la tierra al mar).
 * momento: 'lluvia'   → llueve sobre la montaña y se desprenden granitos de la roca
 *          'rio'      → los granitos de sal bajan por el río hasta el mar
 *          'evapora'  → el sol evapora el agua (vapor sube a una nube) y la sal se queda en el mar
 *          'capa'     → la sal se junta en el fondo y sube contra una regla (el número va en la regla)
 *          'siglos'   → pasan muchos días rápido (el sol cruza el cielo una y otra vez) y la sal del mar se va juntando
 * Todo el dibujo vive arriba de y≈0.7: abajo queda el fondo del mar quieto para los subtítulos.
 * texto: placa de la regla en 'capa' (ej. "150 m"). */
import React from 'react';
import { PALETAS } from './MarAtardecer';
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from 'remotion';

type Props = {
  duracionFrames?: number;
  cuenta?: string;
  momento?: 'lluvia' | 'rio' | 'evapora' | 'capa' | 'siglos';
  texto?: string;
  hora?: 'atardecer' | 'noche' | 'dia';
};
const clamp = { extrapolateLeft: 'clamp' as const, extrapolateRight: 'clamp' as const };
const azar = (i: number) => { const x = Math.sin(i * 12.9898 + 78.233) * 43758.5453; return x - Math.floor(x); };

export const CorteMar: React.FC<Props> = ({ duracionFrames = 120, momento = 'rio', texto, hora = 'atardecer' }) => {
  const P = PALETAS[hora] ?? PALETAS.atardecer;
  const f = useCurrentFrame();
  const { width: W, height: H } = useVideoConfig();
  const k = W / 1080;
  const D = duracionFrames;
  const marY = H * 0.42; // superficie del mar (derecha)
  const fondo = H * 0.68;
  const dias = momento === 'siglos' ? interpolate(f, [0, D], [0, 3.2]) : 0; // vueltas del sol
  const nSal = momento === 'siglos' ? Math.round(interpolate(f, [0, D * 0.9], [20, 140], clamp)) : 26;
  // río: curva de la montaña al mar
  const rio = (t: number) => ({ x: W * (0.2 + 0.42 * t), y: H * (0.22 + 0.2 * t) + Math.sin(t * 9) * 14 * k });
  const pathRio = 'M' + Array.from({ length: 30 }, (_, i) => { const p = rio(i / 29); return `${p.x.toFixed(1)} ${p.y.toFixed(1)}`; }).join(' L');
  const capa = momento === 'capa' ? interpolate(f, [D * 0.1, D * 0.85], [0, 1], clamp) : momento === 'siglos' ? interpolate(f, [0, D], [0.05, 0.3]) : momento === 'evapora' ? 0.15 : 0.05;
  const solArco = dias % 1;
  const solX = momento === 'siglos' ? W * (0.05 + 0.9 * solArco) : W * 0.78;
  const solY = momento === 'siglos' ? H * (0.2 - 0.14 * Math.sin(solArco * Math.PI)) : H * 0.05;

  return (
    <AbsoluteFill style={{ overflow: 'hidden', background: `linear-gradient(180deg,${P.cielo[0]} 0%,${P.cielo[1]} 28%,${P.cielo[2]} 48%,${P.cielo[3]} 58%,${P.cielo[4]} 62%)` }}>
      {/* sol */}
      <div style={{ position: 'absolute', left: solX - 100 * k, top: solY, width: 200 * k, height: 200 * k, borderRadius: '50%',
        background: `radial-gradient(circle at 50% 45%,#fff 0%,${P.sol} 50%,${P.halo} 100%)`, boxShadow: `0 0 ${140 * k}px ${P.halo}`,
        transform: `scale(${momento === 'evapora' ? 1.1 + 0.05 * Math.sin(f / 8) : 1})` }} />
      <svg width={W} height={H} style={{ position: 'absolute', inset: 0 }}>
        <defs>
          <linearGradient id="cmMar" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor={P.agua[0]} /><stop offset="1" stopColor={P.agua[2]} /></linearGradient>
          <linearGradient id="cmRoca" x1="0" x2="1" y1="0" y2="1"><stop offset="0" stopColor="#8a6a8a" /><stop offset="1" stopColor="#3a2440" /></linearGradient>
        </defs>
        {/* nube */}
        <g transform={`translate(${W * 0.3 + Math.sin(f / 40) * 10 * k} ${H * 0.09})`} opacity={0.95}>
          {[[-90, 10, 60], [-30, -14, 80], [50, 0, 70], [110, 16, 50]].map(([x, y, r], i) => <circle key={i} cx={x * k} cy={y * k} r={r * k} fill="#ffe2cf" />)}
        </g>
        {/* mar (corte) */}
        <rect x={W * 0.58} y={marY} width={W * 0.42} height={H - marY} fill="url(#cmMar)" />
        {/* capa de sal en el fondo */}
        <rect x={W * 0.58} y={fondo} width={W * 0.42} height={H - fondo} fill="#3a2440" />
        <rect x={W * 0.58} y={fondo - capa * (fondo - marY) * 0.85} width={W * 0.42} height={capa * (fondo - marY) * 0.85} fill="#f4f1ea" opacity={0.92} />
        {/* montaña y tierra */}
        <path d={`M0 ${H} L0 ${H * 0.2} L${W * 0.12} ${H * 0.14} L${W * 0.26} ${H * 0.21} L${W * 0.4} ${H * 0.31} L${W * 0.62} ${marY} L${W * 0.62} ${H} Z`} fill="url(#cmRoca)" />
        {[[0.08, 0.2], [0.18, 0.25], [0.12, 0.3], [0.3, 0.36]].map(([x, y], i) => <path key={i} d={`M${W * x} ${H * y} l${30 * k} ${-20 * k} l${30 * k} ${24 * k}`} stroke="#2a1830" strokeWidth={4 * k} fill="none" />)}
        {/* río */}
        <path d={pathRio} stroke="#6fb4ff" strokeWidth={22 * k} fill="none" strokeLinecap="round" opacity={0.9} />
        <path d={pathRio} stroke="#cfe9ff" strokeWidth={6 * k} fill="none" strokeDasharray={`${18 * k} ${26 * k}`} strokeDashoffset={-f * 3} opacity={0.8} />
        {/* lluvia sobre la montaña */}
        {momento === 'lluvia' && Array.from({ length: 40 }).map((_, i) => {
          const x = W * (0.02 + azar(i) * 0.4), t = ((f / 18 + azar(i * 3)) % 1);
          return <line key={i} x1={x} y1={H * 0.1 + t * H * 0.12} x2={x - 6 * k} y2={H * 0.1 + t * H * 0.12 + 26 * k} stroke="#cfe9ff" strokeWidth={3 * k} opacity={0.8} />;
        })}
        {/* granitos de sal: se desprenden de la roca, bajan por el río y llegan al mar */}
        {Array.from({ length: nSal }).map((_, i) => {
          const vel = momento === 'lluvia' ? 0.25 : 1;
          const t = ((f / (90 / vel) + azar(i * 7)) % 1);
          const p = momento === 'lluvia' ? { x: W * (0.05 + azar(i) * 0.3), y: H * (0.18 + azar(i * 5) * 0.08) + t * 60 * k } : rio(t);
          const dentro = momento !== 'lluvia' && t > 0.98;
          if (momento === 'evapora' || momento === 'capa' || momento === 'siglos') {
            // en el mar: granitos quietos que se juntan
            const x = W * (0.6 + azar(i) * 0.38), y = marY + 30 * k + azar(i * 9) * (fondo - marY - 60 * k);
            return <rect key={i} x={x} y={y} width={12 * k} height={12 * k} transform={`rotate(45 ${x} ${y})`} fill="#ffffff" opacity={0.9} />;
          }
          return <rect key={i} x={p.x} y={p.y - 6 * k} width={12 * k} height={12 * k} transform={`rotate(45 ${p.x} ${p.y})`} fill="#ffffff" opacity={dentro ? 0 : 0.95} />;
        })}
        {/* evaporación: el vapor sube del mar a la nube, la sal no */}
        {(momento === 'evapora' || momento === 'siglos') && Array.from({ length: 10 }).map((_, i) => {
          const t = ((f / 50 + i / 10) % 1);
          const x0 = W * (0.62 + (i / 10) * 0.34);
          const x = x0 + (W * 0.36 - x0) * t, y = marY - t * (marY - H * 0.1) + Math.sin(t * 12 + i) * 16 * k;
          return <path key={i} d={`M${x} ${y} q${10 * k} ${-14 * k} 0 ${-28 * k} q${-10 * k} ${-14 * k} 0 ${-28 * k}`} stroke="#ffffff" strokeWidth={5 * k} fill="none" opacity={(1 - t) * 0.8} strokeLinecap="round" />;
        })}
        {/* regla en el mar ('capa') */}
        {momento === 'capa' && (
          <g>
            <rect x={W * 0.74} y={marY - 40 * k} width={40 * k} height={fondo - marY + 40 * k} fill="#f2ead8" stroke="#3a2412" strokeWidth={3 * k} />
            {Array.from({ length: 8 }).map((_, i) => <line key={i} x1={W * 0.74} y1={fondo - i * (fondo - marY) / 7} x2={W * 0.74 + 22 * k} y2={fondo - i * (fondo - marY) / 7} stroke="#c0392b" strokeWidth={4 * k} />)}
          </g>
        )}
      </svg>
      {texto && (
        <div style={{ position: 'absolute', left: W * 0.68, top: Math.min(momento === 'capa' ? fondo - capa * (fondo - marY) * 0.85 - 70 * k : marY - 120 * k, H * 0.6), transform: 'translateX(-50%)',
          padding: `${6 * k}px ${22 * k}px`, borderRadius: 14 * k, background: 'linear-gradient(180deg,#f6d58a,#a97a2c)', border: `${4 * k}px solid #6b4a14`,
          fontFamily: 'Inter, system-ui, sans-serif', fontWeight: 900, fontSize: 50 * k, color: '#3a2406', whiteSpace: 'nowrap' }}>
          {texto}
        </div>
      )}
    </AbsoluteFill>
  );
};
