/* Velocimetro: tablero redondo con aguja que sube con resorte hasta un valor, número grande y unidad (ej. "16 MPH").
 * Brillo en el arco, marcas cada tanto y luz de fondo. Sirve para velocidad, temperatura, presión, porcentaje, cualquier medida. */
import React from 'react';
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';

type Props = {
  duracionFrames?: number;
  cuenta?: string;
  valor: number;
  maximo?: number;
  unidad?: string;
  titulo?: string;
  color?: string;
};

const azar = (i: number) => {
  const x = Math.sin(i * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
};

export const Velocimetro: React.FC<Props> = ({ valor, maximo = 140, unidad = '', titulo, color = '#3fb8ff' }) => {
  const f = useCurrentFrame();
  const { width: W, height: H, fps } = useVideoConfig();
  const k = W / 1080;
  const s = spring({ frame: f - 8, fps, config: { damping: 9, stiffness: 60 } });
  const v = Math.max(0, valor * s);
  const R = Math.min(W, H) * 0.36;
  const cx = W / 2, cy = H * 0.47;
  // arco de -225° a 45° (270° de recorrido)
  const ang = (x: number) => (-225 + (x / maximo) * 270) * (Math.PI / 180);
  const punto = (x: number, r: number) => ({ x: cx + Math.cos(ang(x)) * r, y: cy + Math.sin(ang(x)) * r });
  const arco = (x0: number, x1: number, r: number) => {
    const a = punto(x0, r), b = punto(x1, r);
    const grande = ((x1 - x0) / maximo) * 270 > 180 ? 1 : 0;
    return `M ${a.x} ${a.y} A ${r} ${r} 0 ${grande} 1 ${b.x} ${b.y}`;
  };
  // marcas "bonitas": 1, 2, 5, 10, 20, 25, 50… según el tope
  const paso = [1, 2, 5, 10, 20, 25, 50, 100, 200, 250, 500, 1000].find((x) => maximo / x <= 8) ?? maximo / 7;
  const marcas = Math.floor(maximo / paso);
  const decimales = valor % 1 !== 0 && valor < 100 ? 1 : 0;
  const aguja = punto(v, R * 0.78);

  return (
    <AbsoluteFill style={{ background: 'radial-gradient(ellipse at 50% 45%, #1a2238 0%, #07090f 75%)' }}>
      <svg width={W} height={H} style={{ position: 'absolute', inset: 0 }}>
        {Array.from({ length: 40 }).map((_, i) => (
          <circle key={i} cx={azar(i * 7) * W} cy={azar(i * 3) * H} r={2 + azar(i) * 10} fill="#ffcf8a" opacity={0.05 + 0.08 * azar(i * 5)} />
        ))}
        <defs>
          <radialGradient id="cara" cx="50%" cy="40%" r="60%"><stop offset="0" stopColor="#2a3350" /><stop offset="1" stopColor="#0d111d" /></radialGradient>
          <filter id="brillo"><feGaussianBlur stdDeviation={8 * k} /></filter>
        </defs>
        <circle cx={cx} cy={cy} r={R * 1.08} fill="#1b1f2b" stroke="#3a4157" strokeWidth={10 * k} />
        <circle cx={cx} cy={cy} r={R} fill="url(#cara)" />
        <path d={arco(0, maximo, R * 0.9)} stroke="rgba(255,255,255,0.12)" strokeWidth={22 * k} fill="none" strokeLinecap="round" />
        {v > 0.2 && <path d={arco(0, v, R * 0.9)} stroke={color} strokeWidth={22 * k} fill="none" strokeLinecap="round" filter="url(#brillo)" opacity={0.8} />}
        {v > 0.2 && <path d={arco(0, v, R * 0.9)} stroke={color} strokeWidth={14 * k} fill="none" strokeLinecap="round" />}
        {Array.from({ length: marcas + 1 }).map((_, i) => {
          const x = i * paso, a = punto(x, R * 0.78), b = punto(x, R * 0.68), t = punto(x, R * 0.56);
          return (
            <g key={i}>
              <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke="#cfd6e6" strokeWidth={5 * k} />
              <text x={t.x} y={t.y + 14 * k} textAnchor="middle" fill="#cfd6e6" fontSize={40 * k} fontFamily="Inter, system-ui, sans-serif" fontWeight={600}>{Math.round(x)}</text>
            </g>
          );
        })}
        <line x1={cx} y1={cy} x2={aguja.x} y2={aguja.y} stroke="#ff4d5e" strokeWidth={10 * k} strokeLinecap="round" />
        <circle cx={cx} cy={cy} r={26 * k} fill="#e9edf5" />
        <circle cx={cx} cy={cy} r={12 * k} fill="#ff4d5e" />
        <text x={cx} y={cy + R * 0.48} textAnchor="middle" fill="#fff" fontSize={150 * k} fontWeight={900} fontFamily="Inter, system-ui, sans-serif">{v.toFixed(decimales)}</text>
        {unidad && <text x={cx} y={cy + R * 0.66} textAnchor="middle" fill={color} fontSize={50 * k} fontWeight={800} fontFamily="Inter, system-ui, sans-serif">{unidad}</text>}
      </svg>
      {titulo && (
        <div style={{ position: 'absolute', left: 0, right: 0, top: H * 0.1, textAlign: 'center', color: '#e6ecff', fontFamily: 'Inter, system-ui, sans-serif',
          fontWeight: 800, fontSize: 64 * k, opacity: interpolate(f, [0, 15], [0, 1], { extrapolateRight: 'clamp' }) }}>{titulo}</div>
      )}
    </AbsoluteFill>
  );
};
