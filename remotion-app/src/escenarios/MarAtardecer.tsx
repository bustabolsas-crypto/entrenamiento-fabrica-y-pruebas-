/* MarAtardecer: el mar al atardecer, con luz de verdad (referencia de calidad: "Why Ships Measure Speed in Knots").
 * Capas: cielo degradado → estrellas arriba → sol con halo → franjas de nubes → horizonte → agua con reflejo que titila
 * → olas que se mueven → barco de vela opcional que cruza → etiquetas con números DENTRO de la escena.
 * Todo sale de useCurrentFrame(): nada de Math.random() sin semilla. Sirve vertical y horizontal. */
import React from 'react';
import { Cara, type Emocion } from '../components/Cara';
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';

type Etiqueta = { texto: string; sub?: string; x?: number; y?: number; desde?: number };
type Props = {
  duracionFrames?: number;
  cuenta?: string;
  horizonte?: number; // 0 a 1, dónde queda la línea del mar (por defecto 0.52)
  hora?: 'atardecer' | 'noche' | 'dia';
  barco?: boolean | { desde?: number; hasta?: number; y?: number; escala?: number };
  etiquetas?: Etiqueta[];
  satelite?: boolean; // satélite que cruza el cielo y le manda señal al barco (GPS) — el espacio DENTRO del mundo
  bandera?: string; // texto pintado en un banderín largo que ondea desde el mástil (números dentro de un objeto)
  titulo?: { texto: string; claves?: string[]; y?: number }; // título que brilla en el cielo (gancho o cierre sin fondo negro)
  jalon?: { texto?: string; aleja?: boolean }; // de noche con Luna: línea Luna→mar con placa (ej. "384,000 km") y el agua que se levanta;
  // aleja: la Luna se va alejando despacito (para "se aleja 3.8 cm al año")
  luna?: boolean | 'se-va';
  caraLuna?: boolean | Emocion; // la Luna es PROTAGONISTA: ojos y boca (triste cuando se va) // 'se-va': la Luna se desvanece durante la escena (el evento se VE).
  // de noche: true = Luna llena alta con cráteres; false = noche sin Luna (sin astro). Sin poner: el astro de siempre en el horizonte
};

// pseudoaleatorio con semilla (mismo resultado en cada cuadro)
const azar = (i: number) => {
  const x = Math.sin(i * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
};

export const PALETAS = {
  atardecer: { cielo: ['#1b0f3a', '#5a2a6e', '#c0466b', '#f39a4a', '#ffd27a'], agua: ['#7a3a6e', '#4a2160', '#1c0f33'], sol: '#fff1b8', halo: '#ffb347' },
  noche: { cielo: ['#05060f', '#0d1330', '#1b2350', '#2d3366', '#3b3f75'], agua: ['#1a1f45', '#10142f', '#05060f'], sol: '#e8edff', halo: '#8fa2ff' },
  dia: { cielo: ['#3d7bd9', '#62a0e8', '#8cc2f2', '#bfe0f7', '#e6f4fb'], agua: ['#2f7bbf', '#1f5c95', '#123a63'], sol: '#fffbe6', halo: '#fff0a8' },
};

// Banderín largo que ondea desde la punta del mástil hacia atrás (a la derecha, el barco avanza a la izquierda), con texto pintado
const Banderin: React.FC<{ texto: string; f: number; escala: number }> = ({ texto, f, escala }) => {
  const largo = Math.max(220, texto.length * 19 + 50); // en unidades del barco
  const alto = 46;
  const N = 24;
  const onda = (t: number) => Math.sin(f / 5 - t * 7) * 9 * t;
  const pts = (signo: number) => Array.from({ length: N + 1 }, (_, i) => { const t = i / N; return [t * largo, onda(t) + signo * (alto / 2) * (1 - t * 0.35)]; });
  const d = 'M' + [...pts(-1), ...pts(1).reverse()].map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join(' L') + ' Z';
  const linea = 'M' + Array.from({ length: N + 1 }, (_, i) => { const t = i / N; return `${(t * largo).toFixed(1)} ${(onda(t) + 10).toFixed(1)}`; }).join(' L');
  return (
    <svg width={(largo + 20) * escala} height={(alto + 50) * escala} viewBox={`-10 ${-alto / 2 - 25} ${largo + 20} ${alto + 50}`} style={{ position: 'absolute', left: -10 * escala, top: (-alto / 2 - 25) * escala, overflow: 'visible' }}>
      <path d={d} fill="#b8322f" stroke="#7a1c1a" strokeWidth={2} />
      <path id="bandTxt" d={linea} fill="none" />
      <text fontFamily="Inter, system-ui, sans-serif" fontWeight={900} fontSize={30} fill="#fff3d6" letterSpacing={1}>
        <textPath href="#bandTxt" startOffset="48%" textAnchor="middle">{texto}</textPath>
      </text>
    </svg>
  );
};

// Satélite chiquito con paneles solares y luz que parpadea
const Satelite: React.FC<{ f: number; k: number }> = ({ f, k }) => (
  <svg width={220 * k} height={110 * k} viewBox="-110 -55 220 110" style={{ overflow: 'visible' }}>
    <g transform={`rotate(${-12 + Math.sin(f / 30) * 4})`}>
      {[-1, 1].map((l) => (
        <g key={l}>
          <rect x={l < 0 ? -100 : 30} y={-18} width={70} height={36} fill="#1f3c7a" stroke="#9ab6ff" strokeWidth={2} />
          {[1, 2, 3].map((c) => <line key={c} x1={(l < 0 ? -100 : 30) + c * 17.5} y1={-18} x2={(l < 0 ? -100 : 30) + c * 17.5} y2={18} stroke="#9ab6ff" strokeWidth={1} />)}
        </g>
      ))}
      <rect x={-30} y={-6} width={60} height={12} fill="#888" />
      <rect x={-22} y={-24} width={44} height={48} rx={6} fill="#e7c36a" stroke="#8a6a1e" strokeWidth={2} />
      <path d="M0 24 L0 40 M-12 48 Q0 34 12 48" stroke="#ddd" strokeWidth={3} fill="none" />
      <circle cx={0} cy={-30} r={5} fill="#ff5a4f" opacity={Math.sin(f / 4) > 0 ? 1 : 0.2} />
    </g>
  </svg>
);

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

export const MarAtardecer: React.FC<Props> = ({ duracionFrames = 120, horizonte = 0.52, hora = 'atardecer', barco, etiquetas = [], satelite, bandera, titulo, luna, jalon, caraLuna }) => {
  const f = useCurrentFrame();
  const { width: W, height: H, fps } = useVideoConfig();
  const P = PALETAS[hora] ?? PALETAS.atardecer;
  const hy = H * horizonte;
  const solR = Math.min(W, H) * 0.11;
  const esLuna = hora === 'noche' && (luna === true || luna === 'se-va');
  const opLuna = luna === 'se-va' ? interpolate(f, [duracionFrames * 0.3, duracionFrames * 0.85], [1, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }) : 1;
  const sinAstro = hora === 'noche' && luna === false;
  const solX = esLuna ? W * 0.66 : W * 0.5;
  const solY = esLuna ? H * 0.2 + Math.sin(f / 60) * 4 : hy - solR * 0.35 + interpolate(f, [0, duracionFrames], [0, solR * 0.25]); // baja despacito
  const respira = 1 + 0.04 * Math.sin(f / 18);
  const conJalon = !!jalon && esLuna;
  const aleja = conJalon && jalon?.aleja ? interpolate(f, [0, duracionFrames], [0, 1], { extrapolateRight: 'clamp' }) : 0;
  const bulto = conJalon ? spring({ frame: f - duracionFrames * 0.15, fps, config: { damping: 18 } }) * (0.85 + 0.15 * Math.sin(f / 10)) : 0;

  const b = barco === true ? {} : barco || null;
  const bx = b ? interpolate(f, [0, duracionFrames], [W * (b.desde ?? 1.1), W * (b.hasta ?? 0.55)], { extrapolateRight: 'clamp' }) : 0;
  const bEsc = (b?.escala ?? 1.8) * (W / 1080);
  const bY = hy + (b?.y ?? 0.06) * H;
  const balanceo = Math.sin(f / 14) * 2;
  const k = W / 1080;
  // satélite: cruza el cielo de izquierda a derecha y manda pulsos al barco
  const satX = interpolate(f, [0, duracionFrames], [W * 0.12, W * 0.78]);
  const satY = H * 0.13 + Math.sin(f / 40) * 10 * k;
  const blancoX = b ? bx : W * 0.5;
  const blancoY = b ? bY - 250 * bEsc : hy;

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
      {!sinAstro && (<div style={{ opacity: opLuna, transform: luna === 'se-va' ? `scale(${0.6 + 0.4 * opLuna})` : aleja ? `translateY(${-aleja * 60 * (W / 1080)}px) scale(${1 - 0.25 * aleja})` : undefined, transformOrigin: `${solX}px ${solY}px`, position: 'absolute', inset: 0 }}>
      {/* halo del sol */}
      <div style={{ position: 'absolute', left: solX - solR * 6, top: solY - solR * 6, width: solR * 12, height: solR * 12, borderRadius: '50%',
        background: `radial-gradient(circle, ${P.halo}aa 0%, ${P.halo}44 22%, ${P.halo}11 45%, transparent 70%)`, transform: `scale(${respira})` }} />
      {/* sol (o Luna llena con cráteres) */}
      <div style={{ position: 'absolute', left: solX - solR, top: solY - solR, width: solR * 2, height: solR * 2, borderRadius: '50%',
        background: esLuna ? 'radial-gradient(circle at 40% 38%, #ffffff 0%, #e9ecf7 55%, #b9c0dc 100%)' : `radial-gradient(circle at 50% 45%, #ffffff 0%, ${P.sol} 45%, ${P.halo} 100%)`, boxShadow: `0 0 ${solR}px ${P.halo}` }}>
        {esLuna && [[0.3, 0.35, 0.16], [0.62, 0.58, 0.22], [0.45, 0.72, 0.1], [0.7, 0.3, 0.09]].map(([x, y, r], i) => (
          <div key={i} style={{ position: 'absolute', left: (x - r) * solR * 2, top: (y - r) * solR * 2, width: r * solR * 4, height: r * solR * 4, borderRadius: '50%', background: caraLuna ? 'rgba(140,150,185,0.18)' : 'rgba(140,150,185,0.45)' }} />
        ))}
      </div>
      {esLuna && caraLuna && <Cara cx={solX} cy={solY} r={solR} exp={caraLuna} />}
      </div>)}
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
          return <rect key={i} x={solX - ancho / 2 + dx} y={y} width={ancho} height={2 + t * 6} rx={3} fill={P.sol} opacity={sinAstro ? 0 : (1 - t) * (esLuna ? 0.45 : 0.75)} />;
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
      {/* satélite (GPS) con su señal al barco */}
      {satelite && (
        <>
          <svg width={W} height={H} style={{ position: 'absolute', inset: 0 }}>
            <line x1={satX} y1={satY} x2={blancoX} y2={blancoY} stroke="#9fd0ff" strokeWidth={2 * k} strokeDasharray={`${10 * k} ${14 * k}`} opacity={0.45} />
            {[0, 1, 2].map((i) => {
              const t = ((f / 40 + i / 3) % 1);
              return <circle key={i} cx={satX + (blancoX - satX) * t} cy={satY + (blancoY - satY) * t} r={(8 + 10 * t) * k} fill="none" stroke="#bfe3ff" strokeWidth={3 * k} opacity={1 - t} />;
            })}
          </svg>
          <div style={{ position: 'absolute', left: satX - 110 * k * 1.6, top: satY - 55 * k * 1.6 }}><Satelite f={f} k={k * 1.6} /></div>
        </>
      )}
      {/* barco */}
      {b && (
        <div style={{ position: 'absolute', left: bx - 130 * bEsc, top: bY - 280 * bEsc, transform: `rotate(${balanceo}deg)`, transformOrigin: '50% 95%' }}>
          <Barco escala={bEsc} />
          {bandera && (
            <div style={{ position: 'absolute', left: 99 * bEsc, top: 22 * bEsc }}>
              <Banderin texto={bandera} f={f} escala={Math.min(bEsc, 1.5 * k)} />
            </div>
          )}
          <div style={{ position: 'absolute', left: 0, right: 0, top: 285 * bEsc, height: 40 * bEsc, opacity: 0.35,
            background: `radial-gradient(ellipse at 50% 0%, #000 0%, transparent 70%)` }} />
        </div>
      )}
      {/* jalón de la Luna: línea punteada Luna→mar, flechitas que suben y el agua que se levanta debajo */}
      {conJalon && (() => {
        const lx = solX, ly = solY - aleja * 60 * k + solR * (1 - 0.25 * aleja), my = hy + 60 * k;
        return (
          <>
            <svg width={W} height={H} style={{ position: 'absolute', inset: 0 }}>
              <path d={`M${lx - 340 * k} ${hy + 2} Q${lx} ${hy - 230 * k * bulto} ${lx + 340 * k} ${hy + 2} Z`} fill={P.agua[0]} />
              <path d={`M${lx - 340 * k} ${hy + 2} Q${lx} ${hy - 230 * k * bulto} ${lx + 340 * k} ${hy + 2}`} fill="none" stroke={P.sol} strokeWidth={4 * k} opacity={0.8} />
              <line x1={lx} y1={ly + 10 * k} x2={lx} y2={my} stroke="#e8edff" strokeWidth={4 * k} strokeDasharray={`${14 * k} ${12 * k}`} opacity={0.8} />
              {[0, 1, 2].map((i) => {
                const t = ((f / 45 + i / 3) % 1);
                const y = my - (my - ly) * t;
                return <polygon key={i} points={`${lx - 18 * k},${y + 14 * k} ${lx + 18 * k},${y + 14 * k} ${lx},${y - 12 * k}`} fill="#e8edff" opacity={Math.sin(t * Math.PI)} />;
              })}
            </svg>
            {jalon?.texto && (
              <div style={{ position: 'absolute', left: lx, top: (ly + my) / 2, transform: 'translate(-50%,-50%)', padding: `${8 * k}px ${26 * k}px`, borderRadius: 14 * k,
                background: 'linear-gradient(180deg,#f6d58a,#a97a2c)', border: `${4 * k}px solid #6b4a14`, fontFamily: 'Inter, system-ui, sans-serif', fontWeight: 900,
                fontSize: 56 * k, color: '#3a2406', whiteSpace: 'nowrap', boxShadow: `0 ${6 * k}px ${16 * k}px rgba(0,0,0,0.35)` }}>
                {jalon.texto}
              </div>
            )}
          </>
        );
      })()}
      {/* sin la Luna la noche se pone más oscura (se VE la diferencia) */}
      {luna === 'se-va' && <AbsoluteFill style={{ background: '#000008', opacity: (1 - opLuna) * 0.3 }} />} {/* nunca a negro (error real: el gancho de la Luna se quedaba casi negro) */}
      {/* título que brilla en el cielo: palabras una por una, las claves en dorado */}
      {titulo?.texto && (
        <div style={{ position: 'absolute', left: W * 0.08, right: W * 0.08, top: (titulo.y ?? 0.2) * H, textAlign: 'center', fontFamily: 'Inter, system-ui, sans-serif',
          fontWeight: 900, fontSize: 92 * k, lineHeight: 1.08, color: '#fff6e0', textShadow: '0 0 40px rgba(255,170,80,0.7), 0 4px 18px rgba(30,10,40,0.6)' }}>
          {titulo.texto.split(/\s+/).map((w, i) => {
            const s2 = spring({ frame: f - i * 2, fps, config: { damping: 14, stiffness: 180 } }); // completo en ~0.5 s: no compite con el subtítulo del CTA
            const clave = (titulo.claves || []).some((c) => w.toLowerCase().replace(/[^a-záéíóúñü0-9]/g, '') === c.toLowerCase());
            return <span key={i} style={{ display: 'inline-block', marginRight: '0.25em', opacity: s2, transform: `translateY(${(1 - s2) * 30}px)`, color: clave ? '#ffc861' : undefined }}>{w}</span>;
          })}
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
