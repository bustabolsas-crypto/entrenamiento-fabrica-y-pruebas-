/* BarcoCorte: vista partida arriba/abajo del agua en el MISMO mar (MarAtardecer arriba). Abajo se ve el casco cortado:
 * por dentro es hueco (aire). Para explicar por qué flota.
 * momento: 'clavo'  → un clavo de acero cae y se hunde hasta el fondo con burbujas
 *          'hueco'  → el casco por dentro se ilumina: casi todo es aire
 *          'empuje' → flechas del agua empujan el casco hacia arriba
 *          'agua'   → aparece el bloque de agua que el barco aparta, con su placa (ej. "= peso del barco")
 * texto: placa de latón pegada al casco o al bloque de agua. */
import React from 'react';
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { MarAtardecer } from './MarAtardecer';

type Props = {
  duracionFrames?: number;
  cuenta?: string;
  momento?: 'clavo' | 'hueco' | 'empuje' | 'agua';
  texto?: string;
};
const clamp = { extrapolateLeft: 'clamp' as const, extrapolateRight: 'clamp' as const };

export const BarcoCorte: React.FC<Props> = ({ duracionFrames = 120, momento = 'empuje', texto }) => {
  const f = useCurrentFrame();
  const { width: W, height: H, fps } = useVideoConfig();
  const k = W / 1080;
  const D = duracionFrames;
  const agua = H * 0.42; // línea del agua
  const meceo = Math.sin(f / 16) * 5 * k;
  const cx = W * 0.56, ancho = 560 * k, calado = 230 * k;
  const casco = `M${cx - ancho / 2} ${agua - 70 * k} L${cx + ancho / 2} ${agua - 70 * k} L${cx + ancho / 2 - 70 * k} ${agua + calado} L${cx - ancho / 2 + 90 * k} ${agua + calado} Z`;
  const interior = `M${cx - ancho / 2 + 26 * k} ${agua - 50 * k} L${cx + ancho / 2 - 26 * k} ${agua - 50 * k} L${cx + ancho / 2 - 86 * k} ${agua + calado - 22 * k} L${cx - ancho / 2 + 110 * k} ${agua + calado - 22 * k} Z`;
  const luz = momento === 'hueco' ? interpolate(f, [D * 0.1, D * 0.35], [0, 1], clamp) : momento === 'agua' ? 0.4 : 0;
  const sAgua = momento === 'agua' ? spring({ frame: f - D * 0.15, fps, config: { damping: 14 } }) : 0;
  const clavoY = momento === 'clavo' ? interpolate(f, [D * 0.1, D * 0.75], [agua - 260 * k, H * 0.8], { ...clamp, easing: (t) => t * t * (3 - 2 * t) }) : 0;

  return (
    <AbsoluteFill style={{ overflow: 'hidden' }}>
      {/* arriba: el mismo mar al atardecer */}
      <AbsoluteFill style={{ clipPath: `inset(0 0 ${H - agua}px 0)` }}>
        <MarAtardecer duracionFrames={D} horizonte={0.36} />
      </AbsoluteFill>
      <svg width={W} height={H} style={{ position: 'absolute', inset: 0 }}>
        <defs>
          <linearGradient id="bcBajo" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0" stopColor="#6a3a7a" /><stop offset="0.5" stopColor="#2e1a55" /><stop offset="1" stopColor="#0d0820" />
          </linearGradient>
          <linearGradient id="bcCasco" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#5b3a1e" /><stop offset="1" stopColor="#2a180a" /></linearGradient>
        </defs>
        {/* abajo del agua */}
        <rect x={0} y={agua} width={W} height={H - agua} fill="url(#bcBajo)" />
        {Array.from({ length: 6 }).map((_, i) => (
          <polygon key={i} points={`${W * (0.1 + i * 0.17)},${agua} ${W * (0.16 + i * 0.17)},${agua} ${W * (0.05 + i * 0.17)},${H} ${W * (0.0 + i * 0.17)},${H}`} fill="#ffd9a0" opacity={0.05 + 0.03 * Math.sin(f / 20 + i)} />
        ))}
        <rect x={0} y={H * 0.9} width={W} height={H * 0.1} fill="#1a1030" />
        {/* bloque de agua apartada (momento 'agua') */}
        {sAgua > 0 && (
          <path d={casco} transform={`translate(${-W * 0.22 * sAgua} 0)`} fill="#7fc4ff" opacity={0.28 * sAgua} stroke="#bfe3ff" strokeWidth={4 * k} strokeDasharray={`${14 * k} ${10 * k}`} />
        )}
        {/* el barco: casco cortado + cubierta + mástil */}
        <g transform={`translate(0 ${meceo})`}>
          <rect x={cx - 8 * k} y={agua - 420 * k} width={16 * k} height={360 * k} fill="#4a2b12" />
          <path d={`M${cx + 8 * k} ${agua - 400 * k} Q${cx + 200 * k} ${agua - 260 * k} ${cx + 8 * k} ${agua - 110 * k} Z`} fill="#f3ead3" />
          <path d={`M${cx - 8 * k} ${agua - 380 * k} Q${cx - 170 * k} ${agua - 250 * k} ${cx - 8 * k} ${agua - 120 * k} Z`} fill="#efe4c8" />
          <path d={casco} fill="url(#bcCasco)" stroke="#1c0f05" strokeWidth={5 * k} />
          <path d={interior} fill="#f7e6c4" opacity={0.18 + 0.6 * luz} />
          {[0.25, 0.5, 0.75].map((t, i) => (
            <line key={i} x1={cx - ancho / 2 + 40 * k} y1={agua - 50 * k + (calado + 30 * k) * t} x2={cx + ancho / 2 - 40 * k} y2={agua - 50 * k + (calado + 30 * k) * t} stroke="#2a180a" strokeWidth={4 * k} opacity={0.6} />
          ))}
          {luz > 0.3 && <text x={cx} y={agua + calado * 0.45} textAnchor="middle" fontFamily="Inter, system-ui, sans-serif" fontWeight={900} fontSize={64 * k} fill="#5b3a1e" opacity={luz}>aire</text>}
        </g>
        {/* flechas del agua empujando hacia arriba */}
        {momento === 'empuje' && [-0.3, -0.1, 0.1, 0.3].map((t, i) => {
          const s = interpolate(f, [D * (0.1 + i * 0.08), D * (0.3 + i * 0.08)], [0, 1], clamp);
          const x = cx + t * ancho, y0 = agua + calado + 190 * k, y1 = agua + calado + 30 * k;
          const yy = y0 - (y0 - y1) * s + Math.sin(f / 6 + i) * 4 * k;
          return (
            <g key={i} opacity={s}>
              <line x1={x} y1={y0} x2={x} y2={yy} stroke="#9fe0ff" strokeWidth={12 * k} strokeLinecap="round" />
              <polygon points={`${x - 26 * k},${yy + 10 * k} ${x + 26 * k},${yy + 10 * k} ${x},${yy - 30 * k}`} fill="#9fe0ff" />
            </g>
          );
        })}
        {/* clavo de acero que se hunde */}
        {momento === 'clavo' && (
          <g transform={`translate(${W * 0.2} ${clavoY}) rotate(${interpolate(f, [D * 0.1, D * 0.75], [10, 70], clamp)}) scale(2)`}>
            <rect x={-8 * k} y={-70 * k} width={16 * k} height={140 * k} fill="#9aa3b2" stroke="#4a5160" strokeWidth={3 * k} />
            <rect x={-26 * k} y={-80 * k} width={52 * k} height={14 * k} rx={4 * k} fill="#9aa3b2" stroke="#4a5160" strokeWidth={3 * k} />
            <polygon points={`${-8 * k},${70 * k} ${8 * k},${70 * k} 0,${96 * k}`} fill="#9aa3b2" />
          </g>
        )}
        {momento === 'clavo' && clavoY > agua && Array.from({ length: 6 }).map((_, i) => {
          const t = ((f / 18 + i / 6) % 1);
          return <circle key={i} cx={W * 0.2 + Math.sin(i * 3 + f / 5) * 18 * k} cy={clavoY - t * 220 * k} r={(5 + 5 * (1 - t)) * k} fill="none" stroke="#cfeaff" strokeWidth={2 * k} opacity={1 - t} />;
        })}
      </svg>
      {/* placa de latón (dentro de un objeto: el casco o el bloque de agua) */}
      {texto && (
        <div style={{ position: 'absolute', left: momento === 'agua' ? cx - W * 0.22 * sAgua : momento === 'clavo' ? W * 0.2 : cx,
          top: momento === 'clavo' ? Math.min(clavoY - 200 * k, H * 0.66) : momento === 'agua' ? agua + calado + 90 * k : agua + calado * 0.62, transform: 'translate(-50%,-50%)', padding: `${8 * k}px ${26 * k}px`,
          borderRadius: 14 * k, background: 'linear-gradient(180deg,#f6d58a,#a97a2c)', border: `${4 * k}px solid #6b4a14`, opacity: momento === 'agua' ? sAgua : 1,
          fontFamily: 'Inter, system-ui, sans-serif', fontWeight: 900, color: '#3a2406', fontSize: 50 * k, whiteSpace: 'nowrap' }}>
          {texto}
        </div>
      )}
    </AbsoluteFill>
  );
};
