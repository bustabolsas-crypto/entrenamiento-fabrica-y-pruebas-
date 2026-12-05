/* ManoCuerda: primer plano de una mano (manga azul de marinero, puño blanco) que sostiene una cuerda trenzada que corre
 * entre sus dedos. Pasan nudos y se cuentan (1, 2, 3…) con el número grande que brinca en cada nudo.
 * Fondo: mar al atardecer desenfocado y barandal de madera. Opcional: reloj de arena chico en la esquina.
 * Todo sale de useCurrentFrame(). */
import React from 'react';
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { MarAtardecer } from './MarAtardecer';

type Props = {
  duracionFrames?: number;
  cuenta?: string;
  nudos?: number; // cuántos nudos pasan en la escena (por defecto 5)
  unidad?: string; // texto junto al último número, ej. "nudos"
  reloj?: boolean;
  marca?: string; // distancia marcada entre dos nudos, sobre la cuerda (ej. "14 m")
  piel?: string;
};

export const ManoCuerda: React.FC<Props> = ({ duracionFrames = 150, nudos = 5, unidad = '', reloj = true, marca, piel = '#e0a77a' }) => {
  const f = useCurrentFrame();
  const { width: W, height: H, fps } = useVideoConfig();
  const k = (W / 1080) * 1.7; // primer plano: todo grande
  const kTexto = W / 1080;
  const cuerdaY = H * 0.5;
  const sep = W * 0.42; // distancia entre nudos
  const manoX = W * 0.36; // donde está la mano: ahí se "cuenta" el nudo
  // velocidad constante: el nudo i pasa por la mano en tiempos[i]; el número sube JUSTO cuando cruza
  const t0 = duracionFrames * 0.16, t1 = duracionFrames * 0.84;
  const dt = nudos > 1 ? (t1 - t0) / (nudos - 1) : t1 - t0;
  const vel = sep / dt;
  const x0 = W * 0.72; // donde está el nudo 0 cuando recorrido = 0
  const contacto = manoX + 175 * k; // donde el nudo TOCA los dedos (orilla derecha de la mano + medio nudo): ahí se cuenta
  const recorrido = (x0 - contacto) + (f - t0) * vel; // en t0 el nudo 0 toca la mano
  const tiempos = Array.from({ length: nudos }, (_, i) => t0 + i * dt);
  const contados = tiempos.filter((t) => f >= t).length;
  const fCruce = contados > 0 ? tiempos[contados - 1] : 0;
  const brinco = contados > 0 ? spring({ frame: f - fCruce, fps, config: { damping: 8, stiffness: 140 } }) : 0;
  const tiron = Math.sin(f / 4) * 3 * k;
  const p = interpolate(f, [0, duracionFrames], [0, 1]);

  return (
    <AbsoluteFill style={{ overflow: 'hidden' }}>
      {/* fondo: el MISMO mar del video, desenfocado (primer plano) */}
      <AbsoluteFill style={{ filter: 'blur(5px)', transform: 'scale(1.06)' }}>
        <MarAtardecer duracionFrames={duracionFrames} horizonte={0.56} />
      </AbsoluteFill>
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
          {Array.from({ length: nudos + 3 }).map((_, i) => {
            const x = x0 + i * sep - recorrido;
            if (x < -100 || x > W + 100) return null;
            return (
              <g key={i}>
                <ellipse cx={x} cy={cuerdaY} rx={40 * k} ry={44 * k} fill="#a87a42" />
                <ellipse cx={x} cy={cuerdaY} rx={40 * k} ry={44 * k} fill="url(#sombraCuerda)" />
                <path d={`M${x - 26 * k} ${cuerdaY - 30 * k} Q${x} ${cuerdaY} ${x + 26 * k} ${cuerdaY + 30 * k}`} stroke="#6f4c22" strokeWidth={8 * k} fill="none" />
              </g>
            );
          })}
          {/* distancia marcada entre dos nudos, se mueve con la cuerda */}
          {marca && Array.from({ length: nudos + 2 }).map((_, i) => {
            const a = x0 + i * sep - recorrido, b = a + sep;
            if (!(a <= W * 0.66 && b > W * 0.66)) return null; // solo el tramo que está delante de la mano
            const y = cuerdaY - 80 * k;
            const cx = Math.min(W * 0.8, Math.max(W * 0.6, (a + b) / 2)); // la etiqueta siempre dentro de la pantalla
            return (
              <g key={`m${i}`}>
                <path d={`M${a} ${cuerdaY - 46 * k} L${a} ${y} L${b} ${y} L${b} ${cuerdaY - 46 * k}`} stroke="#ffe3a3" strokeWidth={4 * kTexto} fill="none" />
                <rect x={cx - 110 * kTexto} y={y - 80 * kTexto} width={220 * kTexto} height={90 * kTexto} rx={14 * kTexto} fill="#2a160a" stroke="#ffd27a" strokeWidth={3 * kTexto} />
                <text x={cx} y={y - 14 * kTexto} textAnchor="middle" fontFamily="Inter, system-ui, sans-serif" fontWeight={900} fontSize={64 * kTexto} fill="#ffe3a3">{marca}</text>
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
      {/* contador: placa de latón pegada a la mano, sube cuando un nudo cruza */}
      {contados > 0 && (
        <div style={{ position: 'absolute', left: manoX + 40 * k, top: cuerdaY - 200 * k, transform: `translate(-50%,-50%) scale(${0.75 + 0.25 * brinco})`,
          minWidth: 170 * kTexto, padding: `${8 * kTexto}px ${30 * kTexto}px`, borderRadius: 26 * kTexto, textAlign: 'center',
          background: 'linear-gradient(180deg,#f6d58a,#a97a2c)', border: `${4 * kTexto}px solid #6b4a14`, boxShadow: `0 0 ${40 * kTexto}px rgba(255,190,80,0.6)`,
          fontFamily: 'Inter, system-ui, sans-serif', color: '#3a2406', fontWeight: 900, whiteSpace: 'nowrap' }}>
          <div style={{ fontSize: 120 * kTexto, lineHeight: 1.05 }}>{contados}</div>
          {unidad && contados === nudos && <div style={{ fontSize: 40 * kTexto, marginTop: -4 * kTexto }}>{unidad}</div>}
        </div>
      )}
      {/* reloj de arena chico */}
      {reloj && (
        <svg width={140 * kTexto * 1.4} height={220 * kTexto * 1.4} viewBox="0 0 140 220" style={{ position: 'absolute', left: W * 0.66, top: H * 0.66 - 220 * kTexto * 1.4 }}>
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
