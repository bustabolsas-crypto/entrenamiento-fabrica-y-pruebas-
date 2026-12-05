/* MarAtardecer: el mar al atardecer, con luz de verdad (referencia de calidad: "Why Ships Measure Speed in Knots").
 * Capas: cielo degradado → estrellas arriba → sol con halo → franjas de nubes → horizonte → agua con reflejo que titila
 * → olas que se mueven → barco de vela opcional que cruza → etiquetas con números DENTRO de la escena.
 * Todo sale de useCurrentFrame(): nada de Math.random() sin semilla. Sirve vertical y horizontal. */
import React from 'react';
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';

type Etiqueta = { texto: string; sub?: string; x?: number; y?: number; desde?: number };
type Props = {
  duracionFrames?: number;
  cuenta?: string;
  horizonte?: number; // 0 a 1, dónde queda la línea del mar (por defecto 0.52)
  hora?: 'atardecer' | 'noche' | 'dia';
  barco?: boolean | { desde?: number; hasta?: number; y?: number; escala?: number };
  etiquetas?: Etiqueta[];
};

// pseudoaleatorio con semilla (mismo resultado en cada cuadro)
const azar = (i: number) => {
  const x = Math.sin(i * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
};

const PALETAS = {
  atardecer: { cielo: ['#1b0f3a', '#5a2a6e', '#c0466b', '#f39a4a', '#ffd27a'], agua: ['#7a3a6e', '#4a2160', '#1c0f33'], sol: '#fff1b8', halo: '#ffb347' },
  noche: { cielo: ['#05060f', '#0d1330', '#1b2350', '#2d3366', '#3b3f75'], agua: ['#1a1f45', '#10142f', '#05060f'], sol: '#e8edff', halo: '#8fa2ff' },
  dia: { cielo: ['#3d7bd9', '#62a0e8', '#8cc2f2', '#bfe0f7', '#e6f4fb'], agua: ['#2f7bbf', '#1f5c95', '#123a63'], sol: '#fffbe6', halo: '#fff0a8' },
};

const Barco: React.FC<{ escala: number }> = ({ escala }) => (
  <svg width={260 * escala} height={300 * escala} viewBox="0 0 260 300" style={{ overflow: 'visible' }}>
    <defs>
      <linearGradient id="vela" x1="0" x2="1">
        <stop offset="0" stopColor="#fff4dc" />
        <stop offset="1" stopColor="#e2c79c" />
      </linearGradient>
      <linearGradient id="casco" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#6b3f22" />
        <stop offset="1" stopColor="#2e180b" />
      </linearGradient>
    </defs>
    {/* mástiles */}
    <rect x="96" y="20" width="6" height="210" fill="#3a2414" />
    <rect x="160" y="50" width="5" height="180" fill="#3a2414" />
    {/* velas */}
    {[0, 1, 2].map((k) => (
      <path key={k} d={`M${70} ${40 + k * 58} Q 99 ${30 + k * 58} 128 ${40 + k * 58} L 124 ${88 + k * 58} Q 99 ${96 + k * 58} 74 ${88 + k * 58} Z`} fill="url(#vela)" />
    ))}
    {[0, 1].map((k) => (
      <path key={k} d={`M${138} ${70 + k * 60} Q 162 ${62 + k * 60} 186 ${70 + k * 60} L 182 ${112 + k * 60} Q 162 ${120 + k * 60} 142 ${112 + k * 60} Z`} fill="url(#vela)" />
    ))}
    <path d="M190 150 L 250 205 L 190 205 Z" fill="url(#vela)" />
    {/* casco */}
    <path d="M20 225 L 240 225 Q 232 268 200 280 L 52 280 Q 26 268 20 225 Z" fill="url(#casco)" />
    <rect x="20" y="222" width="220" height="7" fill="#c9a36b" />
    {[0, 1, 2, 3, 4, 5].map((k) => (
      <circle key={k} cx={55 + k * 30} cy={248} r={4} fill="#ffcf7a" opacity={0.9} />
    ))}
  </svg>
);

export const MarAtardecer: React.FC<Props> = ({ duracionFrames = 120, horizonte = 0.52, hora = 'atardecer', barco, etiquetas = [] }) => {
  const f = useCurrentFrame();
  const { width: W, height: H, fps } = useVideoConfig();
  const P = PALETAS[hora] ?? PALETAS.atardecer;
  const hy = H * horizonte;
  const solR = Math.min(W, H) * 0.11;
  const solX = W * 0.5;
  const solY = hy - solR * 0.35 + interpolate(f, [0, duracionFrames], [0, solR * 0.25]); // baja despacito
  const respira = 1 + 0.04 * Math.sin(f / 18);

  const b = barco === true ? {} : barco || null;
  const bx = b ? interpolate(f, [0, duracionFrames], [W * (b.desde ?? 1.1), W * (b.hasta ?? 0.55)], { extrapolateRight: 'clamp' }) : 0;
  const bEsc = (b?.escala ?? 1.8) * (W / 1080);
  const bY = hy + (b?.y ?? 0.06) * H;
  const balanceo = Math.sin(f / 14) * 2;

  return (
    <AbsoluteFill style={{ overflow: 'hidden' }}>
      {/* cielo */}
      <AbsoluteFill style={{ background: `linear-gradient(180deg, ${P.cielo[0]} 0%, ${P.cielo[1]} ${horizonte * 35}%, ${P.cielo[2]} ${horizonte * 70}%, ${P.cielo[3]} ${horizonte * 92}%, ${P.cielo[4]} ${horizonte * 100}%)` }} />
      {/* estrellas arriba */}
      <svg width={W} height={hy} style={{ position: 'absolute', left: 0, top: 0 }}>
        {hora !== 'dia' && Array.from({ length: 70 }).map((_, i) => {
          const y = azar(i * 3) * hy * 0.45;
          const o = (1 - y / (hy * 0.45)) * (0.35 + 0.35 * Math.sin(f / 9 + i));
          return <circle key={i} cx={azar(i * 7) * W} cy={y} r={1 + azar(i) * 2} fill="#fff" opacity={Math.max(0, o)} />;
        })}
      </svg>
      {/* halo del sol */}
      <div style={{ position: 'absolute', left: solX - solR * 6, top: solY - solR * 6, width: solR * 12, height: solR * 12, borderRadius: '50%',
        background: `radial-gradient(circle, ${P.halo}aa 0%, ${P.halo}44 22%, ${P.halo}11 45%, transparent 70%)`, transform: `scale(${respira})` }} />
      {/* sol */}
      <div style={{ position: 'absolute', left: solX - solR, top: solY - solR, width: solR * 2, height: solR * 2, borderRadius: '50%',
        background: `radial-gradient(circle at 50% 45%, #ffffff 0%, ${P.sol} 45%, ${P.halo} 100%)`, boxShadow: `0 0 ${solR}px ${P.halo}` }} />
      {/* franjas de nubes delante del sol */}
      {[0, 1, 2].map((k) => (
        <div key={k} style={{ position: 'absolute', top: hy - solR * (0.9 - k * 0.32), left: -W * 0.2 + ((f * (0.4 + k * 0.15)) % (W * 0.4)) - W * 0.1,
          width: W * 1.4, height: 10 + k * 8, borderRadius: 40, filter: 'blur(6px)', background: `linear-gradient(90deg, transparent, ${P.cielo[2]}88, transparent)`, opacity: 0.55 }} />
      ))}
      {/* agua */}
      <div style={{ position: 'absolute', top: hy, left: 0, width: W, height: H - hy,
        background: `linear-gradient(180deg, ${P.agua[0]} 0%, ${P.agua[1]} 45%, ${P.agua[2]} 100%)` }} />
      {/* brillo del horizonte */}
      <div style={{ position: 'absolute', top: hy - 3, left: 0, width: W, height: 6, background: `linear-gradient(90deg, transparent, ${P.sol}, transparent)`, opacity: 0.9 }} />
      {/* columna de reflejo que titila */}
      <svg width={W} height={H - hy} style={{ position: 'absolute', top: hy, left: 0 }}>
        {Array.from({ length: 46 }).map((_, i) => {
          const t = i / 46;
          const y = Math.pow(t, 1.4) * (H - hy);
          const ancho = solR * (0.5 + t * 2.6) * (0.6 + 0.4 * Math.sin(f / 6 + i * 1.7));
          const dx = Math.sin(f / 11 + i) * 14 * t;
          return <rect key={i} x={solX - ancho / 2 + dx} y={y} width={ancho} height={2 + t * 6} rx={3} fill={P.sol} opacity={(1 - t) * 0.75} />;
        })}
        {/* olas: líneas finas que se desplazan */}
        {Array.from({ length: 30 }).map((_, i) => {
          const t = (i + 1) / 31;
          const y = Math.pow(t, 1.25) * (H - hy);
          const largo = 40 + azar(i * 5) * 160 * (0.4 + t);
          const x = ((azar(i * 11) * W + f * (0.6 + t * 1.8)) % (W + largo)) - largo;
          return <rect key={`o${i}`} x={x} y={y} width={largo} height={1.5 + t * 2.5} rx={2} fill="#ffffff" opacity={0.12 + 0.18 * t} />;
        })}
      </svg>
      {/* barco */}
      {b && (
        <div style={{ position: 'absolute', left: bx - 130 * bEsc, top: bY - 280 * bEsc, transform: `rotate(${balanceo}deg)`, transformOrigin: '50% 95%' }}>
          <Barco escala={bEsc} />
          <div style={{ position: 'absolute', left: 0, right: 0, top: 285 * bEsc, height: 40 * bEsc, opacity: 0.35,
            background: `radial-gradient(ellipse at 50% 0%, #000 0%, transparent 70%)` }} />
        </div>
      )}
      {/* etiquetas dentro de la escena (números como "47 ft") */}
      {etiquetas.map((e, i) => {
        const inicio = (e.desde ?? 0.25 + i * 0.15) * duracionFrames;
        const s = spring({ frame: f - inicio, fps, config: { damping: 14 } });
        return (
          <div key={i} style={{ position: 'absolute', left: (e.x ?? 0.5) * W, top: (e.y ?? 0.62) * H, transform: `translate(-50%, -50%) scale(${s})`,
            padding: '14px 26px', borderRadius: 18, background: 'rgba(20,10,40,0.55)', border: '2px solid rgba(255,210,122,0.6)',
            boxShadow: '0 0 30px rgba(255,180,80,0.35)', color: '#ffe3a3', fontFamily: 'Inter, system-ui, sans-serif', fontWeight: 800,
            fontSize: 64 * (W / 1080), textAlign: 'center', whiteSpace: 'nowrap' }}>
            {e.texto}
            {e.sub && <span style={{ fontSize: 30 * (W / 1080), marginLeft: 8, opacity: 0.85 }}>{e.sub}</span>}
          </div>
        );
      })}
    </AbsoluteFill>
  );
};
