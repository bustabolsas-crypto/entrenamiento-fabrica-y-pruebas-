/* ManoCuerda: primer plano de una mano (manga azul de marinero, puño blanco) que sostiene una cuerda trenzada que corre
 * entre sus dedos. Pasan nudos y se cuentan (1, 2, 3…) con el número grande que brinca en cada nudo.
 * Fondo: mar al atardecer desenfocado y barandal de madera. Opcional: reloj de arena chico en la esquina.
 * Todo sale de useCurrentFrame(). */
import React from 'react';
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';

type Props = {
  duracionFrames?: number;
  cuenta?: string;
  nudos?: number; // cuántos nudos pasan en la escena (por defecto 5)
  unidad?: string; // texto junto al último número, ej. "nudos"
  reloj?: boolean;
  piel?: string;
};

export const ManoCuerda: React.FC<Props> = ({ duracionFrames = 150, nudos = 5, unidad = '', reloj = true, piel = '#e0a77a' }) => {
  const f = useCurrentFrame();
  const { width: W, height: H, fps } = useVideoConfig();
  const k = (W / 1080) * 1.7; // primer plano: todo grande
  const kTexto = W / 1080;
  const cuerdaY = H * 0.5;
  const sep = W * 0.42; // distancia entre nudos
  const recorrido = interpolate(f, [6, duracionFrames - 10], [0, nudos * sep], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const manoX = W * 0.36; // donde está la mano: ahí se "cuenta" el nudo
  const contados = Math.min(nudos, Math.floor((recorrido + W * 0.3) / sep));
  const ultimoCruce = contados > 0 ? (contados * sep - W * 0.3) : 0;
  const fCruce = interpolate(ultimoCruce, [0, nudos * sep], [6, duracionFrames - 10]);
  const brinco = contados > 0 ? spring({ frame: f - fCruce, fps, config: { damping: 8, stiffness: 140 } }) : 0;
  const tiron = Math.sin(f / 4) * 3 * k;
  const p = interpolate(f, [0, duracionFrames], [0, 1]);

  return (
    <AbsoluteFill style={{ overflow: 'hidden' }}>
      {/* fondo: atardecer desenfocado */}
      <AbsoluteFill style={{ background: 'linear-gradient(180deg, #3a1d52 0%, #a8436a 38%, #f0904b 52%, #6b2f63 60%, #24123a 100%)', filter: 'blur(2px)' }} />
      <div style={{ position: 'absolute', left: W * 0.55 - 220 * k, top: H * 0.5 - 220 * k, width: 440 * k, height: 440 * k, borderRadius: '50%',
        background: 'radial-gradient(circle, rgba(255,230,160,0.9) 0%, rgba(255,170,80,0.35) 40%, transparent 70%)', filter: 'blur(10px)' }} />
      {/* barandal de madera abajo */}
      <div style={{ position: 'absolute', left: 0, top: H * 0.66, width: W, height: 40 * kTexto, background: 'linear-gradient(180deg,#6b4524,#3c2412)' }} />
      {Array.from({ length: 7 }).map((_, i) => (
        <div key={i} style={{ position: 'absolute', left: (i / 6) * W - 14 * kTexto, top: H * 0.66, width: 28 * kTexto, height: H * 0.34, background: 'linear-gradient(90deg,#4a2e17,#6b4524,#3c2412)' }} />
      ))}
      <svg width={W} height={H} style={{ position: 'absolute', inset: 0 }}>
        <defs>
          <pattern id="trenza" width={36 * k} height={46 * k} patternUnits="userSpaceOnUse" patternTransform={`translate(${-recorrido} 0) rotate(0)`}>
            <rect width={36 * k} height={46 * k} fill="#c89a5c" />
            <path d={`M0 ${46 * k} L${36 * k} 0`} stroke="#8a6334" strokeWidth={9 * k} />
            <path d={`M${-18 * k} ${46 * k} L${18 * k} 0`} stroke="#e3be84" strokeWidth={4 * k} />
          </pattern>
          <linearGradient id="sombraCuerda" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="rgba(255,255,255,0.25)" /><stop offset="0.5" stopColor="rgba(0,0,0,0)" /><stop offset="1" stopColor="rgba(0,0,0,0.45)" /></linearGradient>
          <linearGradient id="manga" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#2a3f7a" /><stop offset="1" stopColor="#141f45" /></linearGradient>
          <linearGradient id="pielG" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor={piel} /><stop offset="1" stopColor="#b97c52" /></linearGradient>
        </defs>
        {/* cuerda */}
        <g transform={`translate(0 ${tiron})`}>
          <rect x={-20} y={cuerdaY - 23 * k} width={W + 40} height={46 * k} fill="url(#trenza)" />
          <rect x={-20} y={cuerdaY - 23 * k} width={W + 40} height={46 * k} fill="url(#sombraCuerda)" />
          {Array.from({ length: nudos + 2 }).map((_, i) => {
            const x = W * 1.0 + i * sep - recorrido - W * 0.28;
            if (x < -100 || x > W + 100) return null;
            return (
              <g key={i}>
                <ellipse cx={x} cy={cuerdaY} rx={40 * k} ry={44 * k} fill="#a87a42" />
                <ellipse cx={x} cy={cuerdaY} rx={40 * k} ry={44 * k} fill="url(#sombraCuerda)" />
                <path d={`M${x - 26 * k} ${cuerdaY - 30 * k} Q${x} ${cuerdaY} ${x + 26 * k} ${cuerdaY + 30 * k}`} stroke="#6f4c22" strokeWidth={8 * k} fill="none" />
              </g>
            );
          })}
        </g>
        {/* mano: manga, puño y dedos que envuelven la cuerda */}
        <g transform={`translate(${manoX} ${cuerdaY + tiron})`}>
          <path d={`M${-420 * k} ${-300 * k} L${-60 * k} ${-140 * k} L${-60 * k} ${40 * k} L${-420 * k} ${120 * k} Z`} fill="url(#manga)" />
          <rect x={-90 * k} y={-150 * k} width={50 * k} height={200 * k} rx={10 * k} fill="#f2f2f2" transform="rotate(-8)" />
          {/* palma detrás de la cuerda */}
          <path d={`M${-50 * k} ${-120 * k} Q${60 * k} ${-150 * k} ${150 * k} ${-60 * k} L${150 * k} ${-10 * k} L${-50 * k} ${-10 * k} Z`} fill="url(#pielG)" />
          {/* dedos delante de la cuerda */}
          {[0, 1, 2, 3].map((i) => (
            <g key={i} transform={`translate(${(-20 + i * 44) * k} ${-6 * k})`}>
              <rect x={0} y={-30 * k} width={40 * k} height={86 * k} rx={20 * k} fill="url(#pielG)" stroke="#9c6640" strokeWidth={2 * k} />
              <path d={`M${6 * k} ${30 * k} Q${20 * k} ${40 * k} ${34 * k} ${30 * k}`} stroke="#9c6640" strokeWidth={2 * k} fill="none" />
            </g>
          ))}
          {/* pulgar */}
          <path d={`M${-40 * k} ${-60 * k} Q${-10 * k} ${-110 * k} ${60 * k} ${-70 * k}`} stroke="url(#pielG)" strokeWidth={42 * k} strokeLinecap="round" fill="none" />
        </g>
      </svg>
      {/* contador de nudos */}
      {contados > 0 && (
        <div style={{ position: 'absolute', left: W * 0.5, top: H * 0.24, transform: `translate(-50%,-50%) scale(${0.7 + 0.3 * brinco})`,
          fontFamily: 'Inter, system-ui, sans-serif', color: '#ffe3a3', fontWeight: 900, fontSize: 180 * kTexto, textShadow: '0 0 40px rgba(255,180,80,0.8)', whiteSpace: 'nowrap' }}>
          {contados}
          {unidad && contados === nudos && <span style={{ fontSize: 70 * kTexto, marginLeft: 14 * kTexto }}>{unidad}</span>}
        </div>
      )}
      {/* reloj de arena chico */}
      {reloj && (
        <svg width={140 * kTexto * 1.4} height={220 * kTexto * 1.4} viewBox="0 0 140 220" style={{ position: 'absolute', right: 60 * kTexto, top: H * 0.8 }}>
          <rect x="10" y="4" width="120" height="16" rx="5" fill="#7a4b22" />
          <rect x="10" y="200" width="120" height="16" rx="5" fill="#7a4b22" />
          <path d="M28 20 L112 20 Q112 70 74 104 L74 116 Q112 150 112 200 L28 200 Q28 150 66 116 L66 104 Q28 70 28 20 Z" fill="rgba(255,255,255,0.15)" stroke="rgba(255,255,255,0.5)" strokeWidth="2" />
          <path d={`M${28 + 40 * p} ${20 + 70 * p} L${112 - 40 * p} ${20 + 70 * p} Q 90 90 70 104 Q 50 90 ${28 + 40 * p} ${20 + 70 * p} Z`} fill="#e9c27a" opacity={1 - p * 0.9} />
          <path d={`M28 200 L28 ${200 - 50 * p} Q70 ${200 - 80 * p} 112 ${200 - 50 * p} L112 200 Z`} fill="#e9c27a" />
          <rect x="68" y="104" width="4" height={96 - 50 * p} fill="#e9c27a" />
        </svg>
      )}
    </AbsoluteFill>
  );
};
