/* CurvaHorizonte: el mar al atardecer con la curva de la Tierra exagerada. Un vigía (en la playa o arriba de un faro)
 * mira hacia el barco; su línea de vista toca el mar en el horizonte (boya con la distancia, el número va en la boya).
 * El barco se aleja sobre la curva y se esconde de abajo hacia arriba detrás de la línea de vista.
 * observador: 'playa' (bajito, ve cerca) | 'alto' (faro, ve mucho más lejos). */
import React from 'react';
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from 'remotion';

type Props = {
  duracionFrames?: number;
  cuenta?: string;
  observador?: 'playa' | 'alto';
  distancia?: string; // texto de la boya, ej. "4.7 km"
  barco?: boolean;
};

export const CurvaHorizonte: React.FC<Props> = ({ duracionFrames = 120, observador = 'playa', distancia, barco = true }) => {
  const f = useCurrentFrame();
  const { width: W, height: H } = useVideoConfig();
  const k = W / 1080;
  // la Tierra: un círculo enorme cuyo tope está en y = H*0.62
  const R = W * 2.2;
  const cx = W * 0.2, cy = H * 0.62 + R;
  const enCurva = (ang: number) => ({ x: cx + R * Math.sin(ang), y: cy - R * Math.cos(ang) });
  // vigía en ang 0 (arriba del círculo, a la izquierda de la pantalla)
  const altura = (observador === 'alto' ? 380 : 90) * k;
  const ojo = { x: cx, y: H * 0.62 - altura };
  // ángulo del punto de tangencia (horizonte) desde el ojo
  const angT = Math.acos(R / (R + altura));
  const tang = enCurva(angT);
  // el barco se aleja: de ang pequeño a más allá del horizonte
  const angB = interpolate(f, [0, duracionFrames], [angT * 0.6, angT * 1.25]);
  const b = enCurva(angB);
  const rotB = (angB * 180) / Math.PI;
  const solX = W * 0.8, solY = H * 0.45;

  return (
    <AbsoluteFill style={{ overflow: 'hidden', background: 'linear-gradient(180deg,#1b0f3a 0%,#5a2a6e 30%,#c0466b 52%,#f39a4a 64%,#ffd27a 72%)' }}>
      <div style={{ position: 'absolute', left: solX - 110 * k, top: solY - 110 * k, width: 220 * k, height: 220 * k, borderRadius: '50%',
        background: 'radial-gradient(circle at 50% 45%,#fff 0%,#fff1b8 50%,#ffb347 100%)', boxShadow: `0 0 ${140 * k}px #ffb347` }} />
      <svg width={W} height={H} style={{ position: 'absolute', inset: 0 }}>
        <defs>
          <linearGradient id="chMar" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#7a3a6e" /><stop offset="0.15" stopColor="#4a2160" /><stop offset="1" stopColor="#1c0f33" /></linearGradient>
          <clipPath id="chVisible"><polygon points={`${ojo.x},${ojo.y} ${tang.x + (tang.x - ojo.x) * 3},${tang.y + (tang.y - ojo.y) * 3} ${W * 3},${-H} ${-W},${-H}`} /></clipPath>
        </defs>
        {/* barco (solo se ve la parte arriba de la línea de vista) */}
        {barco && (
          <>
            <g transform={`translate(${b.x} ${b.y}) rotate(${rotB})`} opacity={0.25}>
              <Barquito k={k * 1.7} />
            </g>
            <g clipPath="url(#chVisible)">
              <g transform={`translate(${b.x} ${b.y}) rotate(${rotB})`}><Barquito k={k * 1.7} /></g>
            </g>
          </>
        )}
        {/* la Tierra (mar curvo) */}
        <circle cx={cx} cy={cy} r={R} fill="url(#chMar)" />
        <circle cx={cx} cy={cy} r={R} fill="none" stroke="#ffd27a" strokeWidth={4 * k} opacity={0.6} />
        {/* línea de vista del vigía, tocando el horizonte */}
        <line x1={ojo.x} y1={ojo.y} x2={tang.x + (tang.x - ojo.x) * 0.6} y2={tang.y + (tang.y - ojo.y) * 0.6} stroke="#ffffff" strokeWidth={4 * k} strokeDasharray={`${16 * k} ${12 * k}`} opacity={0.9} />
        {/* vigía: faro o persona */}
        {observador === 'alto' ? (
          <g>
            <polygon points={`${cx - 40 * k},${H * 0.62} ${cx + 40 * k},${H * 0.62} ${cx + 24 * k},${ojo.y + 30 * k} ${cx - 24 * k},${ojo.y + 30 * k}`} fill="#f2ead8" />
            {[0.25, 0.5, 0.75].map((t, i) => <rect key={i} x={cx - 40 * k + 16 * k * t} y={H * 0.62 - (H * 0.62 - ojo.y - 30 * k) * t - 14 * k} width={80 * k - 32 * k * t} height={28 * k} fill="#c0392b" />)}
            <rect x={cx - 30 * k} y={ojo.y - 10 * k} width={60 * k} height={40 * k} fill="#ffe9a8" />
          </g>
        ) : (
          <g>
            <circle cx={cx} cy={ojo.y} r={16 * k} fill="#2a1a3a" />
            <rect x={cx - 14 * k} y={ojo.y + 14 * k} width={28 * k} height={H * 0.62 - ojo.y - 14 * k} rx={10 * k} fill="#2a1a3a" />
          </g>
        )}
        <circle cx={ojo.x} cy={ojo.y} r={8 * k} fill="#ffd27a" />
        {/* boya en el horizonte */}
        <g transform={`translate(${tang.x} ${tang.y}) rotate(${(angT * 180) / Math.PI}) scale(1.8)`}>
          <path d={`M${-22 * k} 0 L${22 * k} 0 L${14 * k} ${-50 * k} L${-14 * k} ${-50 * k} Z`} fill="#c0392b" />
          <circle cx={0} cy={-62 * k} r={10 * k} fill={Math.sin(f / 5) > 0 ? '#fff6a0' : '#a08a40'} />
        </g>
      </svg>
      {distancia && (
        <div style={{ position: 'absolute', left: Math.min(tang.x, W * 0.72), top: tang.y - 240 * k, transform: 'translateX(-50%)', padding: `${8 * k}px ${26 * k}px`, borderRadius: 14 * k,
          background: 'linear-gradient(180deg,#f6d58a,#a97a2c)', border: `${4 * k}px solid #6b4a14`, fontFamily: 'Inter, system-ui, sans-serif', fontWeight: 900,
          fontSize: 56 * k, color: '#3a2406', whiteSpace: 'nowrap' }}>
          {distancia}
        </div>
      )}
    </AbsoluteFill>
  );
};

const Barquito: React.FC<{ k: number }> = ({ k }) => (
  <g>
    <path d={`M${-90 * k} 0 L${90 * k} 0 L${70 * k} ${-34 * k} L${-70 * k} ${-34 * k} Z`} transform="scale(1,-1)" fill="#5b3a1e" />
    <rect x={-4 * k} y={-200 * k} width={8 * k} height={170 * k} fill="#3a2412" />
    <path d={`M${4 * k} ${-190 * k} Q${80 * k} ${-120 * k} ${4 * k} ${-40 * k} Z`} fill="#f3ead3" />
    <path d={`M${-4 * k} ${-170 * k} Q${-60 * k} ${-110 * k} ${-4 * k} ${-50 * k} Z`} fill="#efe4c8" />
  </g>
);
