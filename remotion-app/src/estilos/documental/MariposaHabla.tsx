/* MariposaHabla: una mariposa monarca de caricatura (alas que aletean, cara que parpadea) que le habla al público con un globo.
 * Sirve para CORTAR A OTRO PLANO en videos de animales: del mapa o la ficha a la protagonista explicando (7 dic, Marcelo).
 * fondo: 'bosque' (oyameles con sol), 'pradera' (flores y algodoncillo), 'cielo' (vuela entre nubes).
 * cuantas > 1: más mariposas alrededor (enjambre), cada una aleteando a su ritmo.
 */
import React from 'react';
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { Cara, type Emocion } from '../../components/Cara';

const L = '#1d1712';
const azar = (i: number) => Math.abs(Math.sin(i * 91.7 + 3.1) * 4373.13) % 1;

const Ala = ({ lado, aleteo, chica }: { lado: 1 | -1; aleteo: number; chica?: boolean }) => (
  <g transform={`scale(${lado * aleteo} 1)`}>
    {/* ala de arriba */}
    <path d="M 0 -10 C 60 -170 250 -230 300 -150 C 330 -90 260 -10 0 10 Z" fill="#f08c00" stroke={L} strokeWidth={10} strokeLinejoin="round" />
    {/* ala de abajo */}
    <path d="M 0 10 C 140 20 240 70 220 160 C 200 230 80 200 0 40 Z" fill="#f76707" stroke={L} strokeWidth={10} strokeLinejoin="round" />
    {!chica && (
      <>
        <path d="M 10 -5 C 90 -90 180 -150 270 -150 M 20 0 C 110 -50 200 -70 290 -100 M 10 20 C 90 50 170 90 200 150" stroke={L} strokeWidth={7} fill="none" />
        <path d="M 230 -205 C 290 -195 330 -140 300 -100 C 320 -150 280 -190 230 -205 Z" fill={L} />
        {[[260, -160], [285, -130], [300, -100], [210, 170], [180, 190]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r={9} fill="#fff" />)}
      </>
    )}
  </g>
);

export const Mariposa = ({ x, y, e, f, fase = 0, exp, chica }: { x: number; y: number; e: number; f: number; fase?: number; exp?: Emocion; chica?: boolean }) => {
  const aleteo = 0.35 + 0.65 * Math.abs(Math.cos((f + fase) / 5));
  return (
    <g transform={`translate(${x} ${y}) scale(${e})`}>
      <Ala lado={1} aleteo={aleteo} chica={chica} />
      <Ala lado={-1} aleteo={aleteo} chica={chica} />
      {/* cuerpo y cabeza */}
      <ellipse cx={0} cy={40} rx={26} ry={110} fill="#2b2118" stroke={L} strokeWidth={8} />
      <circle cx={0} cy={-90} r={exp ? 70 : 34} fill={exp ? "#ffd8a8" : "#2b2118"} stroke={L} strokeWidth={8} />
      <path d={`M -14 ${exp ? -150 : -116} Q -60 ${exp ? -230 : -170} -80 ${exp ? -220 : -160} M 14 ${exp ? -150 : -116} Q 60 ${exp ? -230 : -170} 80 ${exp ? -220 : -160}`} stroke={L} strokeWidth={7} fill="none" strokeLinecap="round" />
      <circle cx={-80} cy={exp ? -220 : -160} r={10} fill={L} /><circle cx={80} cy={exp ? -220 : -160} r={10} fill={L} />
    </g>
  );
};

const Fondo = ({ fondo, f }: { fondo: string; f: number }) => {
  if (fondo === 'cielo') {
    return (
      <svg width={1080} height={1920} style={{ position: 'absolute', inset: 0 }}>
        <defs><linearGradient id="mhCielo" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#4dabf7" /><stop offset="1" stopColor="#d0ebff" /></linearGradient></defs>
        <rect width={1080} height={1920} fill="url(#mhCielo)" />
        <circle cx={860} cy={260} r={90} fill="#ffe066" stroke={L} strokeWidth={6} />
        {Array.from({ length: 5 }).map((_, i) => { const x = ((i * 300 + f * (0.6 + i * 0.15)) % 1500) - 250; const y = 200 + i * 300; return (
          <g key={i} transform={`translate(${x} ${y}) scale(${0.9 + azar(i) * 0.6})`}><path d="M0 50 Q -10 10 40 14 Q 60 -18 100 6 Q 140 -10 150 26 Q 190 30 176 56 Z" fill="#fff" stroke={L} strokeWidth={5} strokeLinejoin="round" /></g>
        ); })}
      </svg>
    );
  }
  if (fondo === 'pradera') {
    return (
      <svg width={1080} height={1920} style={{ position: 'absolute', inset: 0 }}>
        <rect width={1080} height={1920} fill="#a5d8ff" />
        <circle cx={860} cy={260} r={90} fill="#ffe066" stroke={L} strokeWidth={6} />
        <path d="M -20 1150 Q 300 1060 600 1130 T 1100 1100 L 1100 1920 L -20 1920 Z" fill="#69db7c" stroke={L} strokeWidth={6} />
        {Array.from({ length: 22 }).map((_, i) => { const x = azar(i) * 1080; const y = 1250 + azar(i + 7) * 600; const m = Math.sin(f / 14 + i) * 6; return (
          <g key={i}><path d={`M ${x} ${y} q ${m} -50 ${m * 1.5} -90`} stroke="#2b8a3e" strokeWidth={6} fill="none" />
            <circle cx={x + m * 1.5} cy={y - 90} r={16} fill={i % 3 ? '#ffd43b' : '#f783ac'} stroke={L} strokeWidth={4} /></g>
        ); })}
      </svg>
    );
  }
  // bosque de oyameles (el santuario en Michoacán)
  return (
    <svg width={1080} height={1920} style={{ position: 'absolute', inset: 0 }}>
      <rect width={1080} height={1920} fill="#d3f9d8" />
      <circle cx={850} cy={240} r={90} fill="#fff3bf" stroke={L} strokeWidth={6} />
      {Array.from({ length: 9 }).map((_, i) => { const x = i * 130 - 20 + (i % 2) * 40; const base = 1400 + (i % 3) * 60; const h = 900 + azar(i) * 300; return (
        <g key={i}>
          <rect x={x - 14} y={base - 120} width={28} height={160} fill="#8a5a35" stroke={L} strokeWidth={5} />
          {[0, 1, 2, 3].map((k) => { const w = 200 - k * 40; const y = base - 120 - k * (h / 5); return <path key={k} d={`M ${x - w / 2} ${y} L ${x} ${y - h / 3.2} L ${x + w / 2} ${y} Z`} fill={i % 2 ? '#2f9e44' : '#37b24d'} stroke={L} strokeWidth={5} strokeLinejoin="round" />; })}
          {/* racimos de mariposas colgadas en las ramas */}
          {Array.from({ length: 6 }).map((_, k) => <ellipse key={`m${k}`} cx={x - 50 + azar(i * 9 + k) * 100} cy={base - 200 - azar(i + k) * h * 0.6} rx={12} ry={18} fill="#f76707" stroke={L} strokeWidth={3} />)}
        </g>
      ); })}
      <rect x={-20} y={1450} width={1120} height={500} fill="#5c940d" stroke={L} strokeWidth={6} />
    </svg>
  );
};

export const MariposaHabla: React.FC<{ texto?: string; expresion?: Emocion; fondo?: 'bosque' | 'pradera' | 'cielo'; cuantas?: number; duracionFrames?: number }> = ({ texto, expresion = 'feliz', fondo = 'bosque', cuantas = 1 }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const entra = spring({ frame: f, fps, config: { damping: 14 } });
  const flota = Math.sin(f / 16) * 18;
  const x = 540 + Math.sin(f / 40) * 30, y = 860 + flota + (1 - entra) * 500;
  const letras = texto ? Math.floor(interpolate(f, [8, 8 + texto.length * 1.2], [0, texto.length], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })) : 0;
  return (
    <AbsoluteFill style={{ overflow: 'hidden' }}>
      <Fondo fondo={fondo} f={f} />
      <svg width={1080} height={1920} style={{ position: 'absolute', inset: 0 }}>
        {Array.from({ length: Math.max(0, cuantas - 1) }).map((_, i) => {
          const t = (f * (1.5 + azar(i) * 1.5) + i * 300) % 1400;
          return <Mariposa key={i} x={(azar(i + 3) * 1080 + t) % 1180 - 50} y={300 + azar(i + 5) * 900 + Math.sin(f / 10 + i) * 30} e={0.22 + azar(i) * 0.12} f={f} fase={i * 7} chica />;
        })}
        <Mariposa x={x} y={y} e={1.05} f={f} exp={expresion} />
      </svg>
      <Cara cx={x} cy={y - 90 * 1.05} r={70 * 1.05 * 1.15} exp={expresion} />
      {texto && (
        <div style={{ position: 'absolute', left: 90, right: 90, top: 150, padding: '28px 34px', background: '#fff', border: `8px solid ${L}`, borderRadius: 44,
          fontFamily: 'Inter, system-ui, sans-serif', fontWeight: 900, fontSize: 64, lineHeight: 1.15, color: L, textAlign: 'center', transform: `scale(${0.8 + 0.2 * entra})` }}>
          {texto.slice(0, letras)}
        </div>
      )}
    </AbsoluteFill>
  );
};
