/* RadioBarco: el cuarto de radio del barco. Por la ventanilla redonda se ve el MISMO mar (MarAtardecer).
 * Un radio de válvulas con pantalla (el texto va DENTRO de la pantalla), micrófono en la mano del marinero y ondas que salen
 * por la antena hacia el mar. Para Mayday, SOS, llamadas de auxilio, Morse, historia de la radio.
 * veces: cuántas veces se repite el mensaje (cada repetición = un pulso de ondas y el contador de la pantalla sube). */
import React from 'react';
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { MarAtardecer } from './MarAtardecer';

type Props = {
  duracionFrames?: number;
  cuenta?: string;
  pantalla?: string; // ej. "MAYDAY"
  veces?: number; // 1 a 3
  placa?: string; // placa del radio, ej. "1923"
  hora?: 'atardecer' | 'noche';
};
const clamp = { extrapolateLeft: 'clamp' as const, extrapolateRight: 'clamp' as const };

export const RadioBarco: React.FC<Props> = ({ duracionFrames = 120, pantalla = 'MAYDAY', veces = 1, placa, hora = 'atardecer' }) => {
  const f = useCurrentFrame();
  const { width: W, height: H, fps } = useVideoConfig();
  const k = W / 1080;
  const D = duracionFrames;
  const n = Math.max(1, Math.min(3, veces));
  const inicios = Array.from({ length: n }, (_, i) => D * (0.12 + (i * 0.7) / n));
  const dichas = inicios.filter((t) => f >= t).length;
  const ultimo = dichas > 0 ? inicios[dichas - 1] : 0;
  const pulso = dichas > 0 ? spring({ frame: f - ultimo, fps, config: { damping: 9 } }) : 0;
  const venX = W * 0.68, venY = H * 0.26, venR = 190 * k; // ventanilla
  const radX = W * 0.1, radY = H * 0.46, radW = W * 0.62, radH = 330 * k;

  return (
    <AbsoluteFill style={{ overflow: 'hidden', background: 'linear-gradient(180deg,#4a2e17,#2a180a)' }}>
      {/* tablas de la pared */}
      <svg width={W} height={H} style={{ position: 'absolute', inset: 0 }}>
        {Array.from({ length: 14 }).map((_, i) => <line key={i} x1={0} y1={i * 140 * k} x2={W} y2={i * 140 * k} stroke="#1c0f05" strokeWidth={3 * k} opacity={0.6} />)}
      </svg>
      {/* ventanilla con el mar */}
      <div style={{ position: 'absolute', left: venX - venR, top: venY - venR, width: venR * 2, height: venR * 2, borderRadius: '50%', overflow: 'hidden',
        border: `${22 * k}px solid #b0873e`, boxShadow: `0 0 0 ${6 * k}px #5b3a1e, inset 0 0 ${30 * k}px rgba(0,0,0,0.5)` }}>
        <div style={{ position: 'absolute', left: -(W / 2 - venR), top: -(H * 0.45 - venR), width: W, height: H }}>
          <MarAtardecer duracionFrames={D} hora={hora} horizonte={0.47} barco={{ desde: 0.62, hasta: 0.46, escala: 0.9 }} />
        </div>
        {[0, 90, 180, 270].map((a) => <div key={a} style={{ position: 'absolute', left: venR - 6 * k + Math.cos((a * Math.PI) / 180) * (venR - 8 * k), top: venR - 6 * k + Math.sin((a * Math.PI) / 180) * (venR - 8 * k), width: 12 * k, height: 12 * k, borderRadius: '50%', background: '#e0c07a' }} />)}
      </div>
      {/* ondas de radio que salen por la ventanilla en cada repetición */}
      <svg width={W} height={H} style={{ position: 'absolute', inset: 0 }}>
        {inicios.map((t0, j) => [0, 1, 2].map((r) => {
          const t = interpolate(f, [t0 + r * 5, t0 + r * 5 + 40], [0, 1], clamp);
          if (t <= 0 || t >= 1) return null;
          return <path key={`${j}-${r}`} d={`M${radX + radW * 0.85} ${radY - 40 * k} m${-60 * t * 4 * k} 0 a${60 * t * 4 * k} ${60 * t * 4 * k} 0 0 1 ${120 * t * 4 * k} 0`}
            fill="none" stroke="#ffd27a" strokeWidth={8 * k} opacity={1 - t} transform={`rotate(-35 ${radX + radW * 0.85} ${radY - 40 * k})`} />;
        }))}
        {/* antena */}
        <line x1={radX + radW * 0.85} y1={radY} x2={radX + radW * 0.85} y2={radY - 120 * k} stroke="#c9c9c9" strokeWidth={8 * k} />
        <circle cx={radX + radW * 0.85} cy={radY - 120 * k} r={12 * k} fill={pulso > 0.2 && pulso < 0.9 ? '#ff5a4f' : '#7a2a24'} />
      </svg>
      {/* el radio */}
      <div style={{ position: 'absolute', left: radX, top: radY, width: radW, height: radH, borderRadius: 24 * k, background: 'linear-gradient(180deg,#8a5a2e,#4a2b12)',
        border: `${6 * k}px solid #2a180a`, boxShadow: `0 ${20 * k}px ${40 * k}px rgba(0,0,0,0.5)` }}>
        {/* pantalla con el mensaje */}
        <div style={{ position: 'absolute', left: 30 * k, top: 30 * k, width: radW - 60 * k, height: 150 * k, borderRadius: 14 * k, background: '#0c1a10',
          border: `${4 * k}px solid #1c0f05`, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 20 * k,
          fontFamily: 'ui-monospace, Menlo, monospace', fontWeight: 900, fontSize: 86 * k, color: '#7dff9a', textShadow: `0 0 ${20 * k}px #3cff6a`,
          transform: `scale(${1 + 0.05 * pulso * (1 - pulso) * 4})` }}>
          {dichas > 0 ? pantalla : ''}{dichas > 1 && <span style={{ fontSize: 56 * k, color: '#ffd27a' }}>×{dichas}</span>}
        </div>
        {/* perillas y bocina */}
        {[0, 1, 2].map((i) => (
          <div key={i} style={{ position: 'absolute', left: (60 + i * 120) * k, top: 210 * k, width: 80 * k, height: 80 * k, borderRadius: '50%', background: 'radial-gradient(circle at 40% 35%,#e8d6a8,#7a5a2a)',
            transform: `rotate(${f * (i + 1) * 0.5}deg)`, border: `${4 * k}px solid #2a180a` }}>
            <div style={{ position: 'absolute', left: 36 * k, top: 6 * k, width: 8 * k, height: 26 * k, background: '#2a180a', borderRadius: 4 * k }} />
          </div>
        ))}
        <div style={{ position: 'absolute', right: 40 * k, top: 200 * k, width: 200 * k, height: 100 * k, borderRadius: 12 * k,
          background: 'repeating-linear-gradient(90deg,#2a180a 0 8px,#5b3a1e 8px 16px)' }} />
        {placa && (
          <div style={{ position: 'absolute', left: '50%', bottom: -30 * k, transform: 'translateX(-50%)', padding: `${6 * k}px ${26 * k}px`, borderRadius: 12 * k,
            background: 'linear-gradient(180deg,#f6d58a,#a97a2c)', border: `${4 * k}px solid #6b4a14`, fontFamily: 'Inter, system-ui, sans-serif', fontWeight: 900, fontSize: 52 * k, color: '#3a2406' }}>
            {placa}
          </div>
        )}
      </div>
      {/* mano del marinero con el micrófono (se acerca al hablar) */}
      <svg width={W} height={H} style={{ position: 'absolute', inset: 0 }}>
        <g transform={`translate(${W * 0.78} ${H * 0.72 - 20 * k * pulso})`}>
          <path d={`M${40 * k} ${40 * k} L${260 * k} ${300 * k} L${120 * k} ${360 * k} L${-40 * k} ${80 * k} Z`} fill="#2a3f7a" />
          <ellipse cx={0} cy={20 * k} rx={70 * k} ry={58 * k} fill="#e0a77a" />
          <rect x={-40 * k} y={-130 * k} width={80 * k} height={120 * k} rx={36 * k} fill="#2b2b2b" />
          {Array.from({ length: 5 }).map((_, i) => <line key={i} x1={-30 * k} y1={(-110 + i * 18) * k} x2={30 * k} y2={(-110 + i * 18) * k} stroke="#6a6a6a" strokeWidth={4 * k} />)}
          <path d={`M0 ${30 * k} Q${-140 * k} ${80 * k} ${-260 * k} ${-60 * k}`} stroke="#1a1a1a" strokeWidth={8 * k} fill="none" />
        </g>
      </svg>
    </AbsoluteFill>
  );
};
