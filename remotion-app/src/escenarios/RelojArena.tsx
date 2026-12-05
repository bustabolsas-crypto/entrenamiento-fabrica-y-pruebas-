/* RelojArena: reloj de arena grande en un camarote de barco (luz de lámpara cálida, mesa de madera, mapa viejo).
 * La arena cae de verdad durante la escena (la de arriba baja, la de abajo sube, hilo que cae con granos).
 * Opcional: contador encima ("28 s") que avanza junto con la arena. Todo sale de useCurrentFrame(). */
import React from 'react';
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { MarAtardecer } from './MarAtardecer';

type Props = {
  duracionFrames?: number;
  cuenta?: string;
  segundos?: number; // si viene, muestra un contador de 0 a ese número mientras cae la arena
  etiqueta?: string; // texto chico debajo del contador, ej. "segundos"
  lugar?: 'camarote' | 'oscuro' | 'cubierta'; // 'cubierta': sobre la borda, con el mismo mar del atardecer detrás
};

const azar = (i: number) => {
  const x = Math.sin(i * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
};

export const RelojArena: React.FC<Props> = ({ duracionFrames = 120, segundos, etiqueta, lugar = 'camarote' }) => {
  const f = useCurrentFrame();
  const { width: W, height: H, fps } = useVideoConfig();
  const k = W / 1080;
  // primero lo VOLTEAN (giro de 180° con un pequeño rebote) y luego empieza a caer la arena
  const volteo = spring({ frame: f - 2, fps, config: { damping: 11, stiffness: 120, mass: 0.8 } });
  const giro = interpolate(volteo, [0, 1], [180, 0]);
  const p = interpolate(f, [22, duracionFrames - 6], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const entra = spring({ frame: f, fps, config: { damping: 16 } });
  const parpadeo = 0.92 + 0.08 * Math.sin(f / 5) * Math.sin(f / 13);

  // medidas del reloj (en un lienzo de 600 x 900, escalado)
  const RW = 600, RH = 900;
  const esc = Math.min((W * 0.62) / RW, (H * 0.5) / RH);
  const cx = W / 2, cy = lugar === 'cubierta' ? H * 0.72 - 380 * esc : H * 0.5; // en cubierta la base se apoya en la borda

  // arena: arriba se vacía, abajo se llena
  const arribaNivel = 1 - p; // 1 lleno → 0 vacío
  const abajoNivel = p;

  return (
    <AbsoluteFill style={{ overflow: 'hidden', background: lugar === 'oscuro' ? '#0b0a12' : '#1a120c' }}>
      {/* pared de madera con vetas */}
      {lugar === 'camarote' && (
        <AbsoluteFill style={{ background: 'linear-gradient(180deg, #2b1d12 0%, #3a2616 55%, #24170d 100%)' }}>
          {Array.from({ length: 9 }).map((_, i) => (
            <div key={i} style={{ position: 'absolute', left: (i / 9) * W, top: 0, width: 3 * k, height: H * 0.7, background: 'rgba(0,0,0,0.25)' }} />
          ))}
        </AbsoluteFill>
      )}
      {/* cubierta: el mar del video detrás (desenfocado) y la borda de madera donde se apoya el reloj */}
      {lugar === 'cubierta' && (
        <>
          <AbsoluteFill style={{ filter: 'blur(4px)', transform: 'scale(1.05)' }}>
            <MarAtardecer duracionFrames={duracionFrames} horizonte={0.5} />
          </AbsoluteFill>
          <div style={{ position: 'absolute', left: 0, top: H * 0.72, width: W, height: H * 0.28, background: 'linear-gradient(180deg,#6b4524 0%,#3c2412 12%,#24150a 100%)' }} />
          <div style={{ position: 'absolute', left: 0, top: H * 0.72, width: W, height: 8 * k, background: '#c08a52', opacity: 0.7 }} />
        </>
      )}
      {/* luz de la lámpara */}
      <div style={{ position: 'absolute', left: W * 0.78 - 500 * k, top: H * 0.12 - 500 * k, width: 1000 * k, height: 1000 * k, borderRadius: '50%',
        background: 'radial-gradient(circle, rgba(255,190,90,0.45) 0%, rgba(255,160,60,0.15) 35%, transparent 65%)', opacity: lugar === 'cubierta' ? 0 : parpadeo }} />
      {lugar === 'camarote' && (
        <svg width={W} height={H} style={{ position: 'absolute', inset: 0 }}>
          {/* lámpara colgante */}
          <line x1={W * 0.78} y1={0} x2={W * 0.78} y2={H * 0.09} stroke="#120a05" strokeWidth={4 * k} />
          <rect x={W * 0.78 - 34 * k} y={H * 0.09} width={68 * k} height={96 * k} rx={10 * k} fill="#5b3b1c" />
          <rect x={W * 0.78 - 24 * k} y={H * 0.09 + 12 * k} width={48 * k} height={72 * k} rx={6 * k} fill={`rgba(255,${200 + 20 * parpadeo},120,${0.9 * parpadeo})`} />
          {/* mesa */}
          <rect x={0} y={H * 0.7} width={W} height={H * 0.3} fill="#4a2f17" />
          <rect x={0} y={H * 0.7} width={W} height={10 * k} fill="#6b4524" />
          {/* mapa viejo sobre la mesa */}
          <g transform={`translate(${W * 0.12}, ${H * 0.72}) rotate(-4)`}>
            <rect width={W * 0.76} height={H * 0.17} rx={6 * k} fill="#e8d3a6" />
            {Array.from({ length: 6 }).map((_, i) => (
              <path key={i} d={`M ${20 * k} ${(30 + i * 40) * k} q ${W * 0.2} ${-20 * k} ${W * 0.36} ${10 * k} t ${W * 0.34} ${-6 * k}`} stroke="rgba(120,80,40,0.35)" strokeWidth={2 * k} fill="none" />
            ))}
            <circle cx={W * 0.6} cy={H * 0.08} r={30 * k} stroke="rgba(150,40,30,0.6)" strokeWidth={3 * k} fill="none" />
          </g>
        </svg>
      )}
      {/* reloj */}
      <svg width={RW * esc} height={RH * esc} viewBox={`0 0 ${RW} ${RH}`}
        style={{ position: 'absolute', left: cx - (RW * esc) / 2, top: cy - (RH * esc) / 2, transform: `scale(${0.85 + 0.15 * entra}) rotate(${giro}deg)`, opacity: entra }}>
        <defs>
          <linearGradient id="madera" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#9a6534" /><stop offset="1" stopColor="#5a3518" /></linearGradient>
          <linearGradient id="vidrio" x1="0" x2="1"><stop offset="0" stopColor="rgba(255,255,255,0.28)" /><stop offset="0.35" stopColor="rgba(255,255,255,0.06)" /><stop offset="1" stopColor="rgba(255,255,255,0.18)" /></linearGradient>
          <linearGradient id="arena" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#f3d08a" /><stop offset="1" stopColor="#c99645" /></linearGradient>
          <clipPath id="arriba"><path d="M150 130 L450 130 Q450 300 318 420 L282 420 Q150 300 150 130 Z" /></clipPath>
          <clipPath id="abajo"><path d="M282 480 L318 480 Q450 600 450 770 L150 770 Q150 600 282 480 Z" /></clipPath>
        </defs>
        {/* tapas y postes */}
        <rect x="90" y="70" width="420" height="60" rx="14" fill="url(#madera)" />
        <rect x="90" y="770" width="420" height="60" rx="14" fill="url(#madera)" />
        {[118, 470].map((x) => <rect key={x} x={x} y="130" width="14" height="640" rx="6" fill="#6b4220" />)}
        {/* arena de arriba (baja) */}
        <g clipPath="url(#arriba)">
          <rect x="140" y={130 + (1 - arribaNivel) * 290} width="320" height="300" fill="url(#arena)" />
        </g>
        {/* arena de abajo (sube, en montoncito) */}
        <g clipPath="url(#abajo)">
          <path d={`M140 770 L140 ${770 - abajoNivel * 230} Q300 ${770 - abajoNivel * 300} 460 ${770 - abajoNivel * 230} L460 770 Z`} fill="url(#arena)" />
        </g>
        {/* hilo de arena y granos */}
        {p < 0.995 && <rect x="297" y="415" width="6" height={355 - abajoNivel * 280} fill="#e9c27a" />}
        {p < 0.995 && Array.from({ length: 10 }).map((_, i) => {
          const t = ((f * 0.08 + azar(i)) % 1);
          return <circle key={i} cx={300 + (azar(i * 3) - 0.5) * 8} cy={430 + t * (330 - abajoNivel * 260)} r={2.2} fill="#ffe0a0" />;
        })}
        {/* vidrio */}
        <path d="M150 130 L450 130 Q450 300 318 420 L318 480 Q450 600 450 770 L150 770 Q150 600 282 480 L282 420 Q150 300 150 130 Z"
          fill="url(#vidrio)" stroke="rgba(255,255,255,0.45)" strokeWidth="4" />
        <path d="M180 160 Q190 280 270 380" stroke="rgba(255,255,255,0.5)" strokeWidth="8" fill="none" strokeLinecap="round" />
      </svg>
      {/* contador */}
      {segundos != null && lugar === 'cubierta' && (() => {
        const topReloj = cy - (RH * esc) / 2; // borde de arriba del reloj
        const capY = topReloj + 100 * esc; // centro de la tapa de arriba (y 70-130 del lienzo)
        return (
          <div style={{ position: 'absolute', left: cx, top: capY, transform: `translate(-50%,-50%) scale(${0.85 + 0.15 * entra})`, opacity: entra,
            padding: `${4 * k}px ${34 * k}px`, borderRadius: 16 * k, background: 'linear-gradient(180deg,#f6d58a,#a97a2c)', border: `${4 * k}px solid #6b4a14`,
            boxShadow: `0 0 ${30 * k}px rgba(255,190,80,0.55)`, fontFamily: 'Inter, system-ui, sans-serif', color: '#3a2406', fontWeight: 900, whiteSpace: 'nowrap', display: 'flex', alignItems: 'baseline', gap: 10 * k }}>
            <span style={{ fontSize: 96 * k, lineHeight: 1.05 }}>{Math.round(p * segundos)}</span>
            {etiqueta && <span style={{ fontSize: 64 * k }}>{etiqueta}</span>}
          </div>
        );
      })()}
      {segundos != null && lugar !== 'cubierta' && (
        <div style={{ position: 'absolute', left: 0, right: 0, top: H * 0.15, textAlign: 'center', fontFamily: 'Inter, system-ui, sans-serif',
          color: '#ffe3a3', textShadow: '0 0 30px rgba(255,180,80,0.6)', opacity: entra }}>
          <div style={{ fontSize: 150 * k, fontWeight: 900, lineHeight: 1 }}>{Math.round(p * segundos)}</div>
          {etiqueta && <div style={{ fontSize: 44 * k, fontWeight: 700, opacity: 0.85 }}>{etiqueta}</div>}
        </div>
      )}
    </AbsoluteFill>
  );
};
