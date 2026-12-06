/* RadioBarco: el puente de mando del barco. Por el ventanal grande se ve el MISMO mar (MarAtardecer).
 * avion: true → por el ventanal cruza un avión (para "barcos y aviones"). banderas: ['uk','fr'] → banderas dentro de la pantalla.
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
  avion?: boolean;
  banderas?: ('uk' | 'fr' | 'mx' | 'us')[];
  operador?: boolean; // un radiotelegrafista de uniforme con audífonos, sentado frente al radio ("un oficial de radio")
  emergencia?: boolean; // tormenta en el ventanal, barco ladeado y alarma roja (para el gancho "en una emergencia")
};
const clamp = { extrapolateLeft: 'clamp' as const, extrapolateRight: 'clamp' as const };

export const RadioBarco: React.FC<Props> = ({ duracionFrames = 120, pantalla = 'MAYDAY', veces = 1, placa, hora = 'atardecer', avion = false, banderas = [], emergencia = false, operador = false }) => {
  const f = useCurrentFrame();
  const { width: W, height: H, fps } = useVideoConfig();
  const k = W / 1080;
  const D = duracionFrames;
  const n = Math.max(1, Math.min(3, veces));
  const inicios = Array.from({ length: n }, (_, i) => D * (0.02 + (i * 0.75) / n)); // el texto sale desde el inicio (error real: pantalla vacía)
  const dichas = inicios.filter((t) => f >= t).length;
  const ultimo = dichas > 0 ? inicios[dichas - 1] : 0;
  const pulso = dichas > 0 ? spring({ frame: f - ultimo, fps, config: { damping: 9 } }) : 0;
  const venTop = H * 0.09, venBot = H * 0.4; // ventanal
  const radX = W * 0.08, radY = H * 0.45, radW = W * 0.64, radH = 330 * k;
  const avX = interpolate(f, [0, D], [W * 1.05, -W * 0.25]);

  return (
    <AbsoluteFill style={{ overflow: 'hidden', background: 'linear-gradient(180deg,#3b4d63 0%,#2a3a4e 55%,#1d2938 100%)' }}>
      {/* ventanal del puente con el mar */}
      <div style={{ position: 'absolute', left: W * 0.04, top: venTop, width: W * 0.92, height: venBot - venTop, borderRadius: 26 * k, overflow: 'hidden',
        border: `${18 * k}px solid #c9ced6`, boxShadow: `0 0 0 ${6 * k}px #6b7584, inset 0 0 ${30 * k}px rgba(0,0,0,0.35)` }}>
        <div style={{ position: 'absolute', left: -W * 0.04, top: -venTop, width: W, height: H }}>
          <MarAtardecer duracionFrames={D} hora={emergencia ? 'noche' : hora} horizonte={0.3} />
        </div>
        {/* barco de vapor de acero (de la época del radio, 1923), no un galeón */}
        <svg width={W} height={venBot - venTop} style={{ position: 'absolute', left: -W * 0.04, top: 0 }}>
          <g transform={`translate(${W * 0.62} ${H * 0.3 - venTop + 6 * k}) rotate(${emergencia ? Math.sin(f / 9) * 14 : Math.sin(f / 30) * 2})`}>
            <path d={`M${-150 * k} ${-30 * k} L${150 * k} ${-30 * k} L${120 * k} ${10 * k} L${-130 * k} ${10 * k} Z`} fill="#2b2f36" />
            <rect x={-60 * k} y={-70 * k} width={110 * k} height={40 * k} fill="#e9edf2" />
            <rect x={-10 * k} y={-120 * k} width={30 * k} height={50 * k} fill="#c0392b" />
            <rect x={-10 * k} y={-128 * k} width={30 * k} height={10 * k} fill="#111" />
          </g>
          {emergencia && (
            <>
              <rect x={0} y={0} width={W} height={venBot - venTop} fill="#1a1f2b" opacity={0.45} />
              {Array.from({ length: 50 }).map((_, i) => {
                const x = ((i * 97) % 100) / 100 * W, t = ((f / 10 + (i * 37) % 100 / 100) % 1), y = t * (venBot - venTop);
                return <line key={i} x1={x} y1={y} x2={x - 14 * k} y2={y + 40 * k} stroke="#cfe0ff" strokeWidth={3 * k} opacity={0.6} />;
              })}
              {Math.floor(f / 4) % 9 === 0 && <rect x={0} y={0} width={W} height={venBot - venTop} fill="#ffffff" opacity={0.5} />}
            </>
          )}
        </svg>
        {avion && (
          <svg width={W} height={venBot - venTop} style={{ position: 'absolute', left: -W * 0.04, top: 0 }}>
            <line x1={avX + 120 * k} y1={150 * k} x2={W * 1.4} y2={150 * k} stroke="#ffffff" strokeWidth={8 * k} opacity={0.5} strokeLinecap="round" />
            <g transform={`translate(${avX} ${190 * k}) scale(1.9)`}>
              <ellipse cx={0} cy={0} rx={110 * k} ry={16 * k} fill="#f2f4f7" />
              <path d={`M${-10 * k} 0 L${40 * k} ${-70 * k} L${60 * k} ${-70 * k} L${40 * k} 0 Z`} fill="#d5dae2" />
              <path d={`M${-10 * k} 0 L${40 * k} ${60 * k} L${60 * k} ${60 * k} L${40 * k} 0 Z`} fill="#c2c8d2" />
              <path d={`M${80 * k} ${-6 * k} L${108 * k} ${-50 * k} L${120 * k} ${-50 * k} L${112 * k} ${-6 * k} Z`} fill="#c0392b" />
              {[0, 1, 2, 3, 4].map((i) => <circle key={i} cx={(-70 + i * 22) * k} cy={-3 * k} r={4 * k} fill="#1f3550" />)}
            </g>
          </svg>
        )}
        {/* parteluces del ventanal */}
        {[1, 2].map((i) => <div key={i} style={{ position: 'absolute', left: `${(i * 100) / 3}%`, top: 0, width: 14 * k, height: '100%', background: '#c9ced6', transform: 'translateX(-50%)' }} />)}
      </div>
      {emergencia && <AbsoluteFill style={{ background: '#ff1e1e', opacity: 0.18 * (0.5 + 0.5 * Math.sin(f / 4)), pointerEvents: 'none', zIndex: 5 }} />}
      {/* consola del puente (abajo): luces y botones */}
      <svg width={W} height={H} style={{ position: 'absolute', inset: 0 }}>
        <rect x={0} y={H * 0.62} width={W} height={H * 0.38} fill="#1a2330" />
        <rect x={0} y={H * 0.62} width={W} height={14 * k} fill="#6b7584" />
        {Array.from({ length: 10 }).map((_, i) => (
          <circle key={i} cx={W * 0.08 + i * W * 0.093} cy={H * 0.66} r={14 * k} fill={['#3cff6a', '#ffd27a', '#ff5a4f'][i % 3]} opacity={0.35 + 0.65 * ((Math.sin(f / 7 + i * 1.7) + 1) / 2)} />
        ))}
      </svg>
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
      <div style={{ position: 'absolute', left: radX, top: radY, width: radW, height: radH, borderRadius: 24 * k, background: 'linear-gradient(180deg,#8d97a6,#4e5866)',
        border: `${6 * k}px solid #232b36`, boxShadow: `0 ${20 * k}px ${40 * k}px rgba(0,0,0,0.5)` }}>
        {/* pantalla con el mensaje */}
        <div style={{ position: 'absolute', left: 30 * k, top: 30 * k, width: radW - 60 * k, height: 150 * k, borderRadius: 14 * k, background: '#0c1a10',
          border: `${4 * k}px solid #1c0f05`, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 20 * k,
          fontFamily: 'ui-monospace, Menlo, monospace', fontWeight: 900, fontSize: 86 * k, color: '#7dff9a', textShadow: `0 0 ${20 * k}px #3cff6a`,
          transform: `scale(${1 + 0.05 * pulso * (1 - pulso) * 4})` }}>
          {dichas > 0 && banderas.map((b) => <Bandera key={b} pais={b} k={k} />)}{dichas > 0 ? pantalla : ''}{dichas > 1 && <span style={{ fontSize: 56 * k, color: '#ffd27a' }}>×{dichas}</span>}
        </div>
        {/* perillas y bocina */}
        {[0, 1, 2].map((i) => (
          <div key={i} style={{ position: 'absolute', left: (60 + i * 120) * k, top: 210 * k, width: 80 * k, height: 80 * k, borderRadius: '50%', background: 'radial-gradient(circle at 40% 35%,#e8d6a8,#7a5a2a)',
            transform: `rotate(${f * (i + 1) * 0.5}deg)`, border: `${4 * k}px solid #2a180a` }}>
            <div style={{ position: 'absolute', left: 36 * k, top: 6 * k, width: 8 * k, height: 26 * k, background: '#2a180a', borderRadius: 4 * k }} />
          </div>
        ))}
        <div style={{ position: 'absolute', right: 40 * k, top: 200 * k, width: 200 * k, height: 100 * k, borderRadius: 12 * k,
          background: 'repeating-linear-gradient(90deg,#232b36 0 8px,#5d6776 8px 16px)' }} />
        {placa && (
          <div style={{ position: 'absolute', left: '50%', top: -74 * k, transform: 'translateX(-50%)', padding: `${6 * k}px ${26 * k}px`, borderRadius: 12 * k,
            background: 'linear-gradient(180deg,#f6d58a,#a97a2c)', border: `${4 * k}px solid #6b4a14`, fontFamily: 'Inter, system-ui, sans-serif', fontWeight: 900, fontSize: 52 * k, color: '#3a2406' }}>
            {placa}
          </div>
        )}
      </div>
      {operador && (
        <svg width={W} height={H} style={{ position: 'absolute', inset: 0, zIndex: 4 }}>
          {/* radiotelegrafista de espaldas a la cámara, a la derecha del radio: gorra, audífonos, uniforme y la boca que se mueve al hablar */}
          <g transform={`translate(${W * 0.8} ${H * 0.6})`}>
            <rect x={-150 * k} y={60 * k} width={300 * k} height={420 * k} rx={90 * k} fill="#1f2f5a" />
            {[0, 1, 2].map((i) => <circle key={i} cx={0} cy={(130 + i * 70) * k} r={10 * k} fill="#e8c27a" />)}
            <rect x={-40 * k} y={20 * k} width={80 * k} height={60 * k} fill="#e0a77a" />
            <circle cx={0} cy={-40 * k} r={95 * k} fill="#e0a77a" />
            <path d={`M${-100 * k} ${-60 * k} Q0 ${-200 * k} ${100 * k} ${-60 * k} L${120 * k} ${-50 * k} L${-120 * k} ${-50 * k} Z`} fill="#1f2f5a" />
            <rect x={-60 * k} y={-110 * k} width={120 * k} height={20 * k} fill="#e8c27a" />
            <path d={`M${-98 * k} ${-40 * k} Q0 ${-180 * k} ${98 * k} ${-40 * k}`} stroke="#222" strokeWidth={16 * k} fill="none" />
            <rect x={-122 * k} y={-70 * k} width={44 * k} height={70 * k} rx={14 * k} fill="#333" />
            <rect x={78 * k} y={-70 * k} width={44 * k} height={70 * k} rx={14 * k} fill="#333" />
            <circle cx={-30 * k} cy={-50 * k} r={10 * k} fill="#222" />
            <ellipse cx={-55 * k} cy={10 * k} rx={22 * k} ry={(6 + 10 * pulso) * k} fill="#7a2e22" />
            <line x1={-120 * k} y1={160 * k} x2={-330 * k} y2={60 * k} stroke="#1f2f5a" strokeWidth={50 * k} strokeLinecap="round" />
            <circle cx={-340 * k} cy={55 * k} r={30 * k} fill="#e0a77a" />
          </g>
        </svg>
      )}
      {/* mano del marinero con el micrófono (se acerca al hablar) */}
      <svg width={W} height={H} style={{ position: 'absolute', inset: 0, display: operador ? 'none' : undefined }}>
        <g transform={`translate(${W * 0.8} ${H * 0.58 - 20 * k * pulso})`}>
          <path d={`M${40 * k} ${-10 * k} L${320 * k} ${60 * k} L${300 * k} ${170 * k} L${-20 * k} ${70 * k} Z`} fill="#2a3f7a" />
          <ellipse cx={0} cy={20 * k} rx={70 * k} ry={58 * k} fill="#e0a77a" />
          <rect x={-40 * k} y={-130 * k} width={80 * k} height={120 * k} rx={36 * k} fill="#2b2b2b" />
          {Array.from({ length: 5 }).map((_, i) => <line key={i} x1={-30 * k} y1={(-110 + i * 18) * k} x2={30 * k} y2={(-110 + i * 18) * k} stroke="#6a6a6a" strokeWidth={4 * k} />)}
          <path d={`M0 ${30 * k} Q${-140 * k} ${80 * k} ${-260 * k} ${-60 * k}`} stroke="#1a1a1a" strokeWidth={8 * k} fill="none" />
        </g>
      </svg>
    </AbsoluteFill>
  );
};

const Bandera: React.FC<{ pais: 'uk' | 'fr' | 'mx' | 'us'; k: number }> = ({ pais, k }) => {
  const w = 120 * k, h = 80 * k;
  return (
    <svg width={w} height={h} viewBox="0 0 60 40" style={{ borderRadius: 4 * k, boxShadow: `0 0 ${10 * k}px rgba(0,0,0,0.6)` }}>
      {pais === 'fr' && (<><rect width={20} height={40} fill="#0055a4" /><rect x={20} width={20} height={40} fill="#fff" /><rect x={40} width={20} height={40} fill="#ef4135" /></>)}
      {pais === 'mx' && (<><rect width={20} height={40} fill="#006847" /><rect x={20} width={20} height={40} fill="#fff" /><rect x={40} width={20} height={40} fill="#ce1126" /><circle cx={30} cy={20} r={5} fill="#8a5a2e" /></>)}
      {pais === 'uk' && (<><rect width={60} height={40} fill="#012169" /><path d="M0 0 L60 40 M60 0 L0 40" stroke="#fff" strokeWidth={8} /><path d="M0 0 L60 40 M60 0 L0 40" stroke="#c8102e" strokeWidth={3} />
        <path d="M30 0 V40 M0 20 H60" stroke="#fff" strokeWidth={12} /><path d="M30 0 V40 M0 20 H60" stroke="#c8102e" strokeWidth={7} /></>)}
      {pais === 'us' && (<>{Array.from({ length: 7 }).map((_, i) => <rect key={i} y={i * 6} width={60} height={3} fill="#b22234" />)}<rect width={26} height={21} fill="#3c3b6e" /></>)}
    </svg>
  );
};
