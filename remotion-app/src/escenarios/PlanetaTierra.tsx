/* PlanetaTierra: la Tierra en el espacio, girando de verdad (continentes y nubes se desplazan), con atmósfera que brilla,
 * lado de noche, estrellas y satélites opcionales en órbita. Sirve para "en todo el mundo", GPS, satélites, distancias,
 * población, el planeta visto desde lejos. Todo sale de useCurrentFrame(). */
import React from 'react';
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';

type Props = {
  duracionFrames?: number;
  cuenta?: string;
  satelites?: number; // 0 a 6
  acercar?: boolean; // la cámara se acerca al planeta durante la escena
  etiqueta?: string; // texto chico que aparece arriba, ej. "8,000 millones"
};

const azar = (i: number) => {
  const x = Math.sin(i * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
};

// continentes: manchas fijas en un "mapa" de 0 a 1 que se desplaza (giro)
// 7 continentes, cada uno armado con 14 manchas juntas (así se ven como tierra, no como lunares)
const CENTROS = [[0.08, 0.32], [0.16, 0.62], [0.42, 0.3], [0.47, 0.58], [0.66, 0.34], [0.8, 0.66], [0.3, 0.86]];
const MANCHAS = CENTROS.flatMap(([cu, cv], c) => Array.from({ length: 14 }).map((_, i) => ({
  u: cu + (azar(c * 50 + i * 3.1) - 0.5) * 0.12, v: cv + (azar(c * 70 + i * 5.7) - 0.5) * 0.2,
  r: 0.03 + azar(c * 90 + i * 9.3) * 0.05, verde: azar(c * 30 + i * 2.2) > 0.3,
})));
const NUBES = Array.from({ length: 18 }).map((_, i) => ({ u: azar(i * 7.7 + 1), v: 0.1 + azar(i * 4.4) * 0.8, r: 0.03 + azar(i * 6.6) * 0.06 }));

const Satelite: React.FC<{ s: number }> = ({ s }) => (
  <svg width={70 * s} height={40 * s} viewBox="0 0 70 40">
    <rect x="26" y="12" width="18" height="16" rx="3" fill="#d9dde6" />
    <rect x="0" y="15" width="24" height="10" fill="#2b5fb8" stroke="#9fc2ff" strokeWidth="1" />
    <rect x="46" y="15" width="24" height="10" fill="#2b5fb8" stroke="#9fc2ff" strokeWidth="1" />
    <circle cx="35" cy="10" r="3" fill="#ffcf5a" />
  </svg>
);

export const PlanetaTierra: React.FC<Props> = ({ duracionFrames = 120, satelites = 3, acercar = false, etiqueta }) => {
  const f = useCurrentFrame();
  const { width: W, height: H, fps } = useVideoConfig();
  const k = W / 1080;
  const zoom = acercar ? interpolate(f, [0, duracionFrames], [1, 1.35]) : 1;
  const R = Math.min(W, H) * 0.3 * zoom;
  const cx = W / 2, cy = H * 0.46;
  const giro = f / 600; // vueltas del mapa
  const entra = spring({ frame: f, fps, config: { damping: 18 } });

  // proyecta (u,v) del mapa a la esfera: solo lo que queda de frente
  const proyecta = (u: number, v: number) => {
    const lon = ((u + giro) % 1) * Math.PI * 2 - Math.PI; // -π..π
    const lat = (0.5 - v) * Math.PI;
    if (Math.abs(lon) > Math.PI / 2) return null;
    return { x: cx + R * Math.sin(lon) * Math.cos(lat), y: cy - R * Math.sin(lat), esc: Math.cos(lon) * Math.cos(lat) };
  };

  return (
    <AbsoluteFill style={{ background: 'radial-gradient(ellipse at 50% 40%, #0c1230 0%, #05060f 70%)', overflow: 'hidden' }}>
      {/* estrellas */}
      <svg width={W} height={H} style={{ position: 'absolute', inset: 0 }}>
        {Array.from({ length: 120 }).map((_, i) => (
          <circle key={i} cx={azar(i * 7) * W} cy={azar(i * 3) * H} r={0.8 + azar(i) * 1.8} fill="#fff" opacity={0.25 + 0.5 * Math.abs(Math.sin(f / 15 + i))} />
        ))}
      </svg>
      {/* atmósfera */}
      <div style={{ position: 'absolute', left: cx - R * 1.35, top: cy - R * 1.35, width: R * 2.7, height: R * 2.7, borderRadius: '50%',
        background: 'radial-gradient(circle, rgba(90,170,255,0.0) 52%, rgba(90,170,255,0.45) 57%, rgba(90,170,255,0.12) 64%, transparent 72%)', opacity: entra }} />
      <svg width={W} height={H} style={{ position: 'absolute', inset: 0, opacity: entra }}>
        <defs>
          <radialGradient id="oceano" cx="38%" cy="35%" r="75%">
            <stop offset="0" stopColor="#3f8ee6" /><stop offset="0.6" stopColor="#1c4fa3" /><stop offset="1" stopColor="#0a2152" />
          </radialGradient>
          <radialGradient id="noche" cx="85%" cy="70%" r="90%">
            <stop offset="0.35" stopColor="rgba(0,0,10,0)" /><stop offset="1" stopColor="rgba(0,0,10,0.75)" />
          </radialGradient>
          <radialGradient id="brillo" cx="32%" cy="28%" r="45%"><stop offset="0" stopColor="rgba(255,255,255,0.22)" /><stop offset="1" stopColor="rgba(255,255,255,0)" /></radialGradient>
          <clipPath id="esfera"><circle cx={cx} cy={cy} r={R} /></clipPath>
        </defs>
        <circle cx={cx} cy={cy} r={R} fill="url(#oceano)" />
        <filter id="suave"><feGaussianBlur stdDeviation={R * 0.012} /></filter>
        <g clipPath="url(#esfera)">
          {MANCHAS.map((m, i) => {
            const p = proyecta(m.u, m.v);
            if (!p) return null;
            const r = m.r * R * 1.6;
            return <ellipse key={i} cx={p.x} cy={p.y} rx={r * Math.max(0.15, p.esc)} ry={r * 0.8} fill={m.verde ? '#3f9c4a' : '#b89a5e'} opacity={0.95} filter="url(#suave)" />;
          })}
          {NUBES.map((n, i) => {
            const p = proyecta(n.u + giro * 0.6, n.v);
            if (!p) return null;
            const r = n.r * R * 1.8;
            return <ellipse key={`n${i}`} cx={p.x} cy={p.y} rx={r * Math.max(0.2, p.esc) * 1.6} ry={r * 0.5} fill="#fff" opacity={0.75} />;
          })}
          <circle cx={cx} cy={cy} r={R} fill="url(#noche)" />
        </g>
        <circle cx={cx} cy={cy} r={R} fill="url(#brillo)" />
      </svg>
      {/* satélites en órbita (pasan por delante y por detrás) */}
      {Array.from({ length: Math.min(6, satelites) }).map((_, i) => {
        const a = f / (70 + i * 25) + (i * Math.PI * 2) / Math.max(1, satelites);
        const rx = R * (1.35 + i * 0.12), ry = R * (0.45 + i * 0.1);
        const x = cx + Math.cos(a) * rx, y = cy + Math.sin(a) * ry - R * 0.1 * i;
        const delante = Math.sin(a) > 0;
        return (
          <div key={i} style={{ position: 'absolute', left: x - 35 * k, top: y - 20 * k, transform: `rotate(${(a * 180) / Math.PI / 6}deg) scale(${delante ? 1 : 0.75})`,
            opacity: delante ? 1 : 0.35, zIndex: delante ? 2 : 0 }}>
            <Satelite s={k * 2} />
          </div>
        );
      })}
      {etiqueta && (
        <div style={{ position: 'absolute', left: 0, right: 0, top: H * 0.13, textAlign: 'center', fontFamily: 'Inter, system-ui, sans-serif',
          color: '#cfe3ff', fontWeight: 900, fontSize: 96 * k, textShadow: '0 0 30px rgba(90,170,255,0.7)', opacity: interpolate(f, [10, 25], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }) }}>
          {etiqueta}
        </div>
      )}
    </AbsoluteFill>
  );
};
