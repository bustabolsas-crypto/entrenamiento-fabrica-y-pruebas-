/* CieloNubes: el MUNDO del cielo (aviones, clima, aves, globos, paracaidistas). Mismo nivel que MarAtardecer:
 * cielo degradado con sol y halo, 3 capas de nubes con paralaje (las de cerca pasan más rápido), suelo lejano abajo,
 * avión opcional que cruza con estela, letrero remolcado por el avión (números dentro de un objeto) y título en el cielo.
 * Todo sale de useCurrentFrame(): nada de Math.random() sin semilla. */
import React from 'react';
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { Cara } from '../components/Cara';

type Props = {
  duracionFrames?: number;
  cuenta?: string;
  hora?: 'dia' | 'atardecer';
  altura?: 'alto' | 'bajo'; // alto: encima de las nubes; bajo: se ve el suelo con campos y ciudad
  avion?: boolean | { desde?: number; hasta?: number; y?: number; escala?: number; cara?: boolean | 'feliz' | 'asustado' | 'frio' | 'orgulloso' };
  // cara: el avión es el PROTAGONISTA (ojos en la cabina que parpadean y boca según la emoción; 'frio' tirita)
  letrero?: string; // texto en el letrero que remolca el avión, ej. "900 km/h"
  titulo?: { texto: string; claves?: string[]; y?: number };
  // nube PROTAGONISTA (7 dic: el cielo se veía vacío): una nube grande con cara al centro que respira, flota y llueve si se pide
  nube?: { cara?: 'feliz' | 'triste' | 'asustado' | 'sorprendido' | 'orgulloso' | 'dormido'; y?: number; escala?: number; llueve?: boolean; gotitas?: boolean };
};

const azar = (i: number) => {
  const x = Math.sin(i * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
};

const PALETAS = {
  dia: { cielo: ['#1f5fbf', '#3f86df', '#7db6ee', '#c4e2f8'], sol: '#fffbe6', halo: '#fff3b0', nube: '#ffffff', sombra: '#c9d9ee', suelo: ['#7fb069', '#4f8a43'] },
  atardecer: { cielo: ['#2b1a55', '#7a3a7a', '#e0705a', '#ffc27a'], sol: '#fff1b8', halo: '#ffb347', nube: '#ffe2cf', sombra: '#b8708a', suelo: ['#6b4a5e', '#3d2a3e'] },
};

// Nube hecha de círculos (bolitas) con sombra abajo
const Nube: React.FC<{ ancho: number; semilla: number; color: string; sombra: string; opacidad: number }> = ({ ancho, semilla, color, sombra, opacidad }) => {
  const bolas = Array.from({ length: 6 }, (_, i) => ({ x: (i / 5) * ancho * 0.8 + ancho * 0.1, r: ancho * (0.13 + azar(semilla * 7 + i) * 0.1), y: azar(semilla * 3 + i) * ancho * 0.06 }));
  const alto = ancho * 0.42;
  return (
    <svg width={ancho} height={alto} viewBox={`0 0 ${ancho} ${alto}`} style={{ overflow: 'visible', opacity: opacidad }}>
      {bolas.map((b, i) => <circle key={`s${i}`} cx={b.x} cy={alto * 0.62 + b.y + 6} r={b.r} fill={sombra} />)}
      {bolas.map((b, i) => <circle key={i} cx={b.x} cy={alto * 0.55 + b.y} r={b.r} fill={color} />)}
      <rect x={ancho * 0.1} y={alto * 0.55} width={ancho * 0.8} height={alto * 0.3} rx={alto * 0.15} fill={color} />
    </svg>
  );
};

const Avion: React.FC<{ escala: number; cara?: boolean | string; f?: number }> = ({ escala, cara, f = 0 }) => {
  const exp = cara === true ? 'feliz' : cara;
  const parp = ((f + 7) % 89) < 4 ? 0.15 : 1;
  const tirita = exp === 'frio' ? Math.sin(f * 1.7) * 1.2 : 0;
  return (
  <svg width={320 * escala} height={140 * escala} viewBox="0 0 320 140" style={{ overflow: 'visible' }}>
    <defs>
      <linearGradient id="cnFuselaje" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#ffffff" /><stop offset="1" stopColor="#c9d3e0" /></linearGradient>
    </defs>
    {/* ala de atrás */}
    <path d="M150 70 L120 20 L140 20 L190 70 Z" fill="#a9b6c8" />
    {/* fuselaje (nariz a la izquierda: avanza a la izquierda) */}
    <path d="M20 70 Q20 52 50 50 L270 50 Q300 50 305 30 L315 30 L310 72 Q300 90 270 90 L50 90 Q20 88 20 70 Z" fill="url(#cnFuselaje)" stroke="#8a97ab" strokeWidth={2} />
    {/* ventanas */}
    {Array.from({ length: 9 }).map((_, i) => <circle key={i} cx={80 + i * 20} cy={64} r={4} fill="#3b5b8a" />)}
    {!exp && <path d="M30 64 Q34 56 46 56 L46 66 Z" fill="#3b5b8a" />}
    {/* franja */}
    <rect x={40} y={76} width={250} height={6} fill="#2741ff" />
    {/* ala de adelante */}
    <path d="M140 74 L190 128 L215 128 L190 74 Z" fill="#dfe6f0" stroke="#8a97ab" strokeWidth={2} />
    {/* turbina */}
    <rect x={160} y={96} width={40} height={16} rx={8} fill="#8a97ab" />
    {exp && (
      <g transform={`translate(${tirita} 0)`}>
        {[40, 62].map((x, i) => (
          <g key={i}>
            <ellipse cx={x} cy={63} rx={9} ry={(exp === 'asustado' ? 11 : 9) * parp} fill="#ffffff" stroke="#1c2330" strokeWidth={2} />
            {parp > 0.5 && <circle cx={x - 3} cy={64} r={exp === 'asustado' ? 3 : 4.5} fill="#1c2330" />}
            <line x1={x - 8} y1={exp === 'asustado' ? 48 : 52} x2={x + 8} y2={exp === 'orgulloso' ? (i ? 54 : 50) : exp === 'frio' ? (i ? 50 : 54) : exp === 'asustado' ? 48 : 52} stroke="#1c2330" strokeWidth={2.5} strokeLinecap="round" />
          </g>
        ))}
        {exp === 'asustado' ? <ellipse cx={50} cy={80} rx={5} ry={6} fill="#5a1f1f" />
          : exp === 'frio' ? <path d="M40 80 l4 -3 l4 3 l4 -3 l4 3 l4 -3" stroke="#1c2330" strokeWidth={2} fill="none" />
          : <path d="M40 78 Q50 86 60 78" stroke="#1c2330" strokeWidth={2.5} fill="none" strokeLinecap="round" />}
        {exp === 'frio' && <text x={-4} y={40} fontSize={18} fill="#7fd3ff" fontWeight={900}>❄</text>}
      </g>
    )}
  </svg>
  );
};

export const CieloNubes: React.FC<Props> = ({ duracionFrames = 120, hora = 'dia', altura = 'alto', avion, letrero, titulo, nube }) => {
  const f = useCurrentFrame();
  const { width: W, height: H, fps } = useVideoConfig();
  const k = W / 1080;
  const P = PALETAS[hora] ?? PALETAS.dia;
  const sueloY = altura === 'bajo' ? H * 0.72 : H * 1.2; // alto: el suelo no se ve
  const solR = Math.min(W, H) * 0.09;
  const solX = W * 0.72, solY = H * (hora === 'atardecer' ? 0.5 : 0.18);

  const a = avion === true ? {} : avion || null;
  const aX = a ? interpolate(f, [0, duracionFrames], [W * (a.desde ?? 0.8), W * (a.hasta ?? 0.1)]) : 0;
  const aEsc = (a?.escala ?? 1.6) * k;
  const aY = (a?.y ?? 0.42) * H + Math.sin(f / 20) * 6 * k;

  // capas de nubes: lejos (lentas, chicas, pálidas) → cerca (rápidas, grandes)
  const capas = [
    { n: 5, y: [0.3, 0.55], ancho: 220, vel: 0.6, op: 0.55 },
    { n: 4, y: [0.45, 0.75], ancho: 380, vel: 1.4, op: 0.85 },
    { n: 3, y: [0.7, 0.95], ancho: 620, vel: 3.2, op: 1 },
  ];

  return (
    <AbsoluteFill style={{ overflow: 'hidden' }}>
      <AbsoluteFill style={{ background: `linear-gradient(180deg, ${P.cielo[0]} 0%, ${P.cielo[1]} 35%, ${P.cielo[2]} 70%, ${P.cielo[3]} 100%)` }} />
      {/* sol con halo que respira */}
      <div style={{ position: 'absolute', left: solX - solR * 5, top: solY - solR * 5, width: solR * 10, height: solR * 10, borderRadius: '50%',
        background: `radial-gradient(circle, ${P.halo}99 0%, ${P.halo}33 30%, transparent 65%)`, transform: `scale(${1 + 0.04 * Math.sin(f / 18)})` }} />
      <div style={{ position: 'absolute', left: solX - solR, top: solY - solR, width: solR * 2, height: solR * 2, borderRadius: '50%',
        background: `radial-gradient(circle at 50% 45%, #fff 0%, ${P.sol} 55%, ${P.halo} 100%)`, boxShadow: `0 0 ${solR}px ${P.halo}` }} />
      {/* suelo lejano (solo de "bajo"): campos y ciudad chiquita */}
      {altura === 'bajo' && (
        <svg width={W} height={H - sueloY} style={{ position: 'absolute', left: 0, top: sueloY }}>
          <rect width={W} height={H - sueloY} fill={P.suelo[0]} />
          {Array.from({ length: 8 }).map((_, i) => (
            <rect key={i} x={((azar(i) * W + f * 0.4) % (W + 200)) - 200} y={(i / 8) * (H - sueloY)} width={160 + azar(i * 3) * 220} height={(H - sueloY) / 9} fill={P.suelo[1]} opacity={0.5} />
          ))}
          {Array.from({ length: 14 }).map((_, i) => {
            const x = ((W * 0.15 + i * 26 * k + f * 0.4) % (W + 300)) - 100;
            const h = (12 + azar(i * 5) * 40) * k;
            return <rect key={`c${i}`} x={x} y={14 * k - h + 30 * k} width={18 * k} height={h} fill="#3a3550" opacity={0.6} />;
          })}
        </svg>
      )}
      {/* nubes con paralaje */}
      {capas.map((c, ci) => Array.from({ length: c.n }).map((_, i) => {
        const ancho = c.ancho * k * (0.8 + azar(ci * 10 + i) * 0.5);
        const x = ((azar(ci * 31 + i * 7) * (W + ancho * 2) - f * c.vel * k) % (W + ancho * 2) + (W + ancho * 2)) % (W + ancho * 2) - ancho;
        const y = H * (c.y[0] + azar(ci * 13 + i * 5) * (c.y[1] - c.y[0]));
        if (altura === 'bajo' && y > sueloY - 40) return null;
        return <div key={`${ci}-${i}`} style={{ position: 'absolute', left: x, top: y }}><Nube ancho={ancho} semilla={ci * 10 + i} color={P.nube} sombra={P.sombra} opacidad={c.op} /></div>;
      }))}
      {nube && (() => {
        const e = (nube.escala ?? 1) * k, cx = W / 2, cy = H * (nube.y ?? 0.4) + Math.sin(f / 28) * 14 * k, resp = 1 + Math.sin(f / 20) * 0.02;
        const bolas: [number, number, number][] = [[-230, 40, 140], [-110, -40, 170], [40, -80, 190], [190, -20, 160], [280, 60, 120], [0, 60, 200], [-300, 90, 100]];
        return (
          <svg width={W} height={H} style={{ position: 'absolute', inset: 0 }}>
            <g transform={`translate(${cx} ${cy}) scale(${e * resp})`}>
              {bolas.map(([x, y, r], i) => <circle key={`s${i}`} cx={x + 10} cy={y + 18} r={r} fill={P.sombra} opacity={0.35} />)}
              {bolas.map(([x, y, r], i) => <circle key={i} cx={x} cy={y} r={r} fill="#ffffff" />)}
              <rect x={-330} y={60} width={660} height={130} rx={65} fill="#ffffff" />
              {nube.gotitas && Array.from({ length: 30 }).map((_, i) => <circle key={`g${i}`} cx={-280 + azar(i) * 560} cy={-60 + azar(i + 9) * 220 + Math.sin(f / 10 + i) * 6} r={5 + (i % 3) * 2} fill="#74c0fc" opacity={0.8} />)}
            </g>
            {nube.llueve && Array.from({ length: 40 }).map((_, i) => {
              const x = cx + (-300 + azar(i) * 600) * e, y0 = cy + 170 * e, t = ((f * 18 + i * 53) % (H * 0.6));
              return <line key={`ll${i}`} x1={x} y1={y0 + t} x2={x - 6 * k} y2={y0 + t + 40 * k} stroke="#1c7ed6" strokeWidth={8 * k} strokeLinecap="round" opacity={0.95} />;
            })}
          </svg>
        );
      })()}
      {nube?.cara && <Cara cx={W / 2} cy={H * (nube.y ?? 0.4) + Math.sin(f / 28) * 14 * k + 20 * k} exp={nube.cara} r={240 * (nube.escala ?? 1) * k} />}
      {/* avión con estela y, opcional, letrero remolcado */}
      {a && (
        <>
          <svg width={W} height={H} style={{ position: 'absolute', inset: 0 }}>
            {[0, 1].map((l) => (
              <line key={l} x1={aX + 230 * aEsc} y1={aY + (100 + l * 8) * aEsc} x2={W + 400} y2={aY + (100 + l * 8) * aEsc + 30 * k} stroke="#ffffff" strokeWidth={(5 - l * 2) * k} opacity={0.6} strokeLinecap="round" />
            ))}
            {letrero && (
              <path d={`M${aX + 310 * aEsc} ${aY + 70 * aEsc} Q${aX + 322 * aEsc} ${aY + 84 * aEsc} ${aX + 338 * aEsc} ${aY + 80 * aEsc}`} stroke="#5a5a62" strokeWidth={3 * k} fill="none" />
            )}
          </svg>
          {letrero && (
            <div style={{ position: 'absolute', left: aX + 336 * aEsc, top: aY + 80 * aEsc, transform: `translateY(-50%) skewY(${Math.sin(f / 6) * 2}deg)`,
              padding: `${10 * k}px ${28 * k}px`, background: '#fff6df', border: `${4 * k}px solid #c0392b`, borderRadius: 10 * k,
              fontFamily: 'Inter, system-ui, sans-serif', fontWeight: 900, fontSize: 58 * k, color: '#c0392b', whiteSpace: 'nowrap', boxShadow: '0 6px 18px rgba(0,0,0,0.2)' }}>
              {letrero}
            </div>
          )}
          <div style={{ position: 'absolute', left: aX, top: aY, transform: `rotate(${Math.sin(f / 25) * 1.5}deg)` }}><Avion escala={aEsc} cara={a?.cara} f={f} /></div>
        </>
      )}
      {/* título en el cielo */}
      {titulo?.texto && (
        <div style={{ position: 'absolute', left: W * 0.08, right: W * 0.08, top: (titulo.y ?? 0.16) * H, textAlign: 'center', fontFamily: 'Inter, system-ui, sans-serif',
          fontWeight: 900, fontSize: 92 * k, lineHeight: 1.08, color: '#ffffff', textShadow: '0 4px 24px rgba(20,30,80,0.45)' }}>
          {titulo.texto.split(/\s+/).map((w, i) => {
            const s2 = spring({ frame: f - i * 2, fps, config: { damping: 14, stiffness: 180 } }); // completo en ~0.5 s: no compite con el subtítulo del CTA
            const clave = (titulo.claves || []).some((c) => w.toLowerCase().replace(/[^a-záéíóúñü0-9]/g, '') === c.toLowerCase());
            return <span key={i} style={{ display: 'inline-block', marginRight: '0.25em', opacity: s2, transform: `translateY(${(1 - s2) * 30}px)`, color: clave ? '#ffd24a' : undefined }}>{w}</span>;
          })}
        </div>
      )}
    </AbsoluteFill>
  );
};
