/* Looks 2D: Bauhaus, Memphis y Synthwave. Las mismas piezas (Portada, Dato, Lista, TextoCinetico) cambian de look con `look`.
 * Cada look define su fondo animado, su paleta y cómo se ven los títulos.
 */
import type { CSSProperties, ReactNode } from 'react';
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { SANS, SERIF, MANO } from '../../fuentes';
import { Papel } from '../documental/base';

export type Look = 'bauhaus' | 'memphis' | 'synthwave' | 'oscuro' | 'vangogh' | 'psicodelico' | 'documental' | 'cartoon';

export const PALETAS: Record<Look, { fondo: string; texto: string; acentos: string[] }> = {
  bauhaus: { fondo: '#f1e9da', texto: '#141414', acentos: ['#d62828', '#1d4e9e', '#f2b705', '#141414'] },
  memphis: { fondo: '#ffe6f1', texto: '#141414', acentos: ['#ff4fa3', '#2ec4f1', '#ffd23f', '#7b61ff', '#00c49a'] },
  synthwave: { fondo: '#160626', texto: '#ffffff', acentos: ['#ff3ea5', '#21d4fd', '#ffcf3f', '#b14cff'] },
  oscuro: { fondo: '#0b0b0f', texto: '#ffffff', acentos: ['#facc15', '#38bdf8', '#f472b6', '#4ade80'] },
  vangogh: { fondo: '#13265c', texto: '#fff4c2', acentos: ['#f6c945', '#7fb2e5', '#e98a3a', '#ffffff'] },
  documental: { fondo: '#efe4cc', texto: '#3b2a1a', acentos: ['#b8432f', '#c98a2b', '#5b7a3a', '#3b2a1a'] },
  psicodelico: { fondo: '#2a0845', texto: '#ffffff', acentos: ['#ff3cac', '#ffe53b', '#2bd2ff', '#7cff4f'] },
  // cartoon: el mismo cielo y pasto de las escenas con personajes, para que los datos no rompan el estilo
  cartoon: { fondo: '#7cc8f2', texto: '#ffffff', acentos: ['#ffd23f', '#e63946', '#3a86ff', '#2a9d8f'] },
};
export const paleta = (l?: string) => PALETAS[(l as Look) in PALETAS ? (l as Look) : 'oscuro'];

export const useEntra = (retraso = 0, rigidez = 150, amort = 13) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return spring({ frame: frame - retraso, fps, config: { damping: amort, stiffness: rigidez, mass: 0.8 } });
};

const azar = (i: number) => Math.abs(Math.sin(i * 78.233) * 43758.5453) % 1;

// ── Fondos ──────────────────────────────────────────────────────────────────
const FondoBauhaus = () => {
  const a = useEntra(0, 90, 16);
  const frame = useCurrentFrame();
  const P = PALETAS.bauhaus;
  return (
    <AbsoluteFill style={{ background: P.fondo, overflow: 'hidden' }}>
      <div style={{ position: 'absolute', width: 620, height: 620, borderRadius: '50%', background: P.acentos[0], left: -180 + (1 - a) * -300, top: 1180, transform: `rotate(${frame * 0.2}deg)` }} />
      <div style={{ position: 'absolute', width: 520, height: 520, borderRadius: '0 0 0 100%', background: P.acentos[1], right: -60, top: -60 + (1 - a) * -400 }} />
      <div style={{ position: 'absolute', right: 80, top: 1350, width: 0, height: 0, borderLeft: '170px solid transparent', borderRight: '170px solid transparent', borderBottom: `300px solid ${P.acentos[2]}`, transform: `translateX(${(1 - a) * 500}px) rotate(${12 + Math.sin(frame / 30) * 3}deg)` }} />
      <div style={{ position: 'absolute', left: 70, top: 120, width: 26, height: 560 * a, background: P.acentos[3] }} />
      <div style={{ position: 'absolute', left: 70, top: 1760, width: 940 * a, height: 26, background: P.acentos[3] }} />
      <AbsoluteFill style={{ backgroundImage: 'radial-gradient(rgba(0,0,0,0.07) 1px, transparent 1px)', backgroundSize: '6px 6px', mixBlendMode: 'multiply' }} />
    </AbsoluteFill>
  );
};

const FormaMemphis = ({ i }: { i: number }) => {
  const frame = useCurrentFrame();
  const P = PALETAS.memphis;
  const c = P.acentos[i % P.acentos.length];
  const x = azar(i) * 1000;
  const y = azar(i + 50) * 1820;
  const rot = frame * (azar(i + 9) * 1.2 - 0.6) + i * 40;
  const flota = Math.sin(frame / 22 + i) * 12;
  const tipo = i % 5;
  const base: CSSProperties = { position: 'absolute', left: x, top: y + flota, transform: `rotate(${rot}deg)` };
  if (tipo === 0) return <div style={{ ...base, width: 70, height: 70, borderRadius: '50%', border: `10px solid ${c}` }} />;
  if (tipo === 1) return <div style={{ ...base, width: 0, height: 0, borderLeft: '40px solid transparent', borderRight: '40px solid transparent', borderBottom: `70px solid ${c}` }} />;
  if (tipo === 2) return <svg style={base} width="140" height="40" viewBox="0 0 140 40"><path d="M0 20 Q 17 0 35 20 T 70 20 T 105 20 T 140 20" stroke={c} strokeWidth="9" fill="none" strokeLinecap="round" /></svg>;
  if (tipo === 3) return <svg style={base} width="120" height="40" viewBox="0 0 120 40"><path d="M0 35 L20 5 L40 35 L60 5 L80 35 L100 5 L120 35" stroke="#141414" strokeWidth="7" fill="none" /></svg>;
  return <div style={{ ...base, width: 60, height: 60, background: c, border: '5px solid #141414' }} />;
};

const FondoMemphis = () => (
  <AbsoluteFill style={{ background: PALETAS.memphis.fondo, overflow: 'hidden' }}>
    <AbsoluteFill style={{ backgroundImage: 'radial-gradient(#14141433 3px, transparent 3px)', backgroundSize: '44px 44px' }} />
    {Array.from({ length: 16 }).map((_, i) => <FormaMemphis key={i} i={i} />)}
  </AbsoluteFill>
);

const FondoSynthwave = () => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{ background: 'linear-gradient(180deg, #0c0221 0%, #2b0a4a 40%, #6a0f6b 58%, #160626 58%)', overflow: 'hidden' }}>
      {Array.from({ length: 40 }).map((_, i) => (
        <div key={i} style={{ position: 'absolute', left: azar(i) * 1080, top: azar(i + 3) * 900, width: 3, height: 3, borderRadius: 3, background: '#fff', opacity: 0.3 + 0.7 * ((Math.sin(frame / 10 + i) + 1) / 2) }} />
      ))}
      <div style={{ position: 'absolute', left: 540 - 300, top: 520, width: 600, height: 600, borderRadius: '50%', background: 'linear-gradient(180deg, #ffd23f 0%, #ff6a3d 45%, #ff3ea5 80%)', boxShadow: '0 0 120px #ff3ea5aa',
        WebkitMaskImage: 'linear-gradient(180deg, black 52%, transparent 52%), repeating-linear-gradient(180deg, black 0 34px, transparent 34px 48px)' }} />
      <svg width="1080" height="260" style={{ position: 'absolute', top: 870 }} viewBox="0 0 1080 260"><path d="M0 260 L0 170 L150 60 L260 150 L380 30 L520 170 L640 80 L780 190 L900 70 L1080 180 L1080 260 Z" fill="#1a0533" stroke="#b14cff" strokeWidth="3" /></svg>
      <div style={{ position: 'absolute', top: 1114, left: '-100%', width: '300%', height: 1200, transformOrigin: 'top center', transform: 'perspective(600px) rotateX(70deg)',
        backgroundImage: 'linear-gradient(#ff3ea5 3px, transparent 3px), linear-gradient(90deg, #ff3ea5 3px, transparent 3px)', backgroundSize: '100px 100px', backgroundPosition: `0 ${frame * 4}px`, opacity: 0.85 }} />
      <div style={{ position: 'absolute', top: 1110, left: 0, right: 0, height: 4, background: '#ff3ea5', boxShadow: '0 0 30px #ff3ea5' }} />
    </AbsoluteFill>
  );
};

const FondoOscuro = () => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{ background: 'radial-gradient(ellipse at 50% 40%, #1c1c26 0%, #0b0b0f 70%)' }}>
      <AbsoluteFill style={{ backgroundImage: 'radial-gradient(#ffffff10 2px, transparent 2px)', backgroundSize: '40px 40px', backgroundPosition: `${frame * 0.3}px 0` }} />
    </AbsoluteFill>
  );
};

/** Cielo de remolinos con pinceladas cortas que siguen un flujo, estrellas con halo y una luna. */
const FondoVanGogh = () => {
  const frame = useCurrentFrame();
  const trazos = [];
  const colores = ['#1d3f8f', '#2f5fb3', '#5b8fd6', '#9cc3ee', '#f6c945', '#ffffff'];
  for (let i = 0; i < 520; i++) {
    const x = azar(i) * 1080;
    const y = azar(i + 900) * 1500;
    // campo de flujo: remolinos alrededor de dos centros + viento horizontal
    const ang = Math.atan2(y - 520, x - 380) + Math.PI / 2 + Math.sin((x + y) / 260 + frame / 60) * 0.6;
    const ang2 = Math.atan2(y - 900, x - 760) - Math.PI / 2;
    const a = (azar(i + 3) > 0.5 ? ang : ang2) * 0.7 + Math.sin(y / 120 + frame / 50) * 0.3;
    const L = 26 + azar(i + 5) * 30;
    const c = colores[Math.floor(azar(i + 7) * (y < 1100 ? 4 : 3))];
    trazos.push(<line key={i} x1={x} y1={y} x2={x + Math.cos(a) * L} y2={y + Math.sin(a) * L} stroke={c} strokeWidth={9 + azar(i + 11) * 6} strokeLinecap="round" opacity={0.85} />);
  }
  return (
    <AbsoluteFill style={{ background: 'linear-gradient(180deg, #0f1f4d 0%, #1c3a7a 55%, #2b4f2f 78%, #1d3320 100%)' }}>
      <svg width={1080} height={1920} style={{ position: 'absolute', inset: 0 }}>
        {trazos}
        {[[180, 260], [860, 380], [520, 180], [760, 760], [300, 820]].map(([x, y], i) => (
          <g key={i}>
            <circle cx={x} cy={y} r={46 + Math.sin(frame / 10 + i) * 6} fill="none" stroke="#f6c945" strokeWidth={10} opacity={0.7} />
            <circle cx={x} cy={y} r={22} fill="#fff4c2" />
          </g>
        ))}
        <circle cx={900} cy={170} r={80} fill="#f6c945" />
        <circle cx={930} cy={150} r={70} fill="#13265c" />
        <path d="M 0 1500 Q 200 1380 380 1460 T 760 1420 T 1080 1470 L 1080 1920 L 0 1920 Z" fill="#23402a" />
        <path d="M 120 1520 Q 140 1200 170 1010 Q 200 1200 230 1520 Z" fill="#0d1f12" />
      </svg>
    </AbsoluteFill>
  );
};

/** Psicodélico: anillos concéntricos y rayos de colores que giran y laten. */
const FondoPsicodelico = () => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{ background: '#2a0845', overflow: 'hidden' }}>
      <div style={{ position: 'absolute', left: '50%', top: '45%', width: 3000, height: 3000, transform: `translate(-50%, -50%) rotate(${frame * 0.8}deg)`,
        background: 'repeating-conic-gradient(from 0deg, #ff3cac 0deg 10deg, #ffe53b 10deg 20deg, #2bd2ff 20deg 30deg, #7cff4f 30deg 40deg)' }} />
      <div style={{ position: 'absolute', left: '50%', top: '45%', width: 2600, height: 2600, transform: 'translate(-50%, -50%)', borderRadius: '50%',
        background: `repeating-radial-gradient(circle, transparent 0 ${40 + Math.sin(frame / 8) * 8}px, #2a0845cc ${42 + Math.sin(frame / 8) * 8}px ${80 + Math.sin(frame / 8) * 10}px)` }} />
      <AbsoluteFill style={{ background: 'radial-gradient(circle at 50% 45%, #2a084500 0%, #2a0845aa 70%)' }} />
      {/* franja oscura al centro para que el texto se lea */}
      <AbsoluteFill style={{ background: 'radial-gradient(ellipse 75% 20% at 50% 44%, #2a0845f0 0%, #2a0845c0 55%, #2a084500 100%)' }} />
    </AbsoluteFill>
  );
};

/** Cielo con sol, nubes que pasan y lomas de pasto (como las escenas de la caricatura). */
const FondoCartoon = () => {
  const frame = useCurrentFrame();
  const nube = (x: number, y: number, e: number, v: number) => {
    const px = ((x + frame * v) % 1400) - 200;
    return (
      <svg key={`${x}-${y}`} width={260 * e} height={110 * e} viewBox="0 0 260 110" style={{ position: 'absolute', left: px, top: y }}>
        <path d="M30 95 Q5 95 12 70 Q20 45 55 55 Q65 15 110 22 Q140 0 170 30 Q215 20 225 60 Q258 62 248 88 Q244 98 225 98 Z" fill="#fff" stroke="#1b1b1b" strokeWidth={5} />
      </svg>
    );
  };
  return (
    <AbsoluteFill style={{ background: 'linear-gradient(180deg, #5bb8ef 0%, #9ad8f7 55%, #c4ebfb 100%)', overflow: 'hidden' }}>
      <div style={{ position: 'absolute', right: 90, top: 150, width: 190, height: 190, borderRadius: '50%', background: '#ffd84d', border: '6px solid #1b1b1b', transform: `rotate(${frame}deg)` }} />
      {nube(80, 260, 1, 0.6)}{nube(700, 420, 0.75, 0.9)}{nube(380, 120, 0.6, 0.4)}
      <svg width={1080} height={700} viewBox="0 0 1080 700" style={{ position: 'absolute', left: 0, bottom: 0 }}>
        <path d="M0 260 Q270 170 560 240 T1080 200 L1080 700 L0 700 Z" fill="#7ccf63" stroke="#1b1b1b" strokeWidth={6} />
        <path d="M0 380 Q300 300 620 370 T1080 340 L1080 700 L0 700 Z" fill="#5fb84a" stroke="#1b1b1b" strokeWidth={6} />
      </svg>
    </AbsoluteFill>
  );
};

export const FondoLook = ({ look }: { look?: string }) => {
  if (look === 'cartoon') return <FondoCartoon />;
  if (look === 'vangogh') return <FondoVanGogh />;
  if (look === 'documental') return <Papel />;
  if (look === 'psicodelico') return <FondoPsicodelico />;
  if (look === 'bauhaus') return <FondoBauhaus />;
  if (look === 'memphis') return <FondoMemphis />;
  if (look === 'synthwave') return <FondoSynthwave />;
  return <FondoOscuro />;
};

// ── Texto con el sello de cada look ─────────────────────────────────────────
export const estiloTitulo = (look: string | undefined, tamano: number, color?: string): CSSProperties => {
  const P = paleta(look);
  if (look === 'bauhaus') return { fontFamily: SANS, fontWeight: 900, fontSize: tamano, lineHeight: 0.92, letterSpacing: -3, textTransform: 'uppercase', color: color ?? P.texto };
  if (look === 'memphis') return {
    fontFamily: SANS, fontWeight: 900, fontSize: tamano, lineHeight: 0.95, letterSpacing: -1, color: color ?? '#fff',
    WebkitTextStroke: '8px #141414', paintOrder: 'stroke fill', textShadow: `8px 8px 0 ${P.acentos[1]}`,
  };
  if (look === 'synthwave') return {
    fontFamily: SANS, fontWeight: 900, fontStyle: 'italic', fontSize: tamano, lineHeight: 0.95, letterSpacing: -1, textTransform: 'uppercase',
    backgroundImage: 'linear-gradient(180deg, #ffffff 0%, #9be7ff 42%, #3d1a6e 50%, #ff8ad8 58%, #ffffff 100%)',
    WebkitBackgroundClip: 'text', backgroundClip: 'text', color: 'transparent',
    filter: 'drop-shadow(0 0 14px #ff3ea5) drop-shadow(0 4px 0 #b14cff)',
  };
  if (look === 'vangogh') return { fontFamily: SERIF, fontStyle: 'italic', fontWeight: 900, fontSize: tamano, lineHeight: 1, color: color ?? '#fff4c2', textShadow: '0 4px 0 #13265c, 0 0 30px #f6c94588', WebkitTextStroke: '10px #0b1a40', paintOrder: 'stroke fill' };
  if (look === 'documental') return { fontFamily: SERIF, fontWeight: 800, fontSize: tamano, lineHeight: 1, color: color ?? '#3b2a1a' };
  if (look === 'cartoon') return { fontFamily: SANS, fontWeight: 900, fontSize: tamano, lineHeight: 1, letterSpacing: -1, color: color ?? '#fff', WebkitTextStroke: `${Math.max(8, tamano * 0.09)}px #141414`, paintOrder: 'stroke fill', textShadow: '8px 8px 0 #141414' };
  if (look === 'psicodelico') return {
    fontFamily: SANS, fontWeight: 900, fontSize: tamano, lineHeight: 0.95, letterSpacing: -1, color: color ?? '#ffe53b',
    WebkitTextStroke: '10px #2a0845', paintOrder: 'stroke fill', textShadow: '8px 8px 0 #ff3cac, -6px -6px 0 #2bd2ff',
  };
  return { fontFamily: SANS, fontWeight: 900, fontSize: tamano, lineHeight: 0.95, letterSpacing: -2, color: color ?? '#fff' };
};

export const estiloSecundario = (look: string | undefined): CSSProperties => {
  if (look === 'bauhaus') return { fontFamily: SANS, fontWeight: 700, fontSize: 52, letterSpacing: 5, textTransform: 'uppercase', color: PALETAS.bauhaus.acentos[0] };
  if (look === 'memphis') return { fontFamily: SANS, fontWeight: 800, fontSize: 54, color: '#141414', background: PALETAS.memphis.acentos[2], padding: '6px 22px', border: '5px solid #141414', transform: 'rotate(-2deg)' };
  if (look === 'synthwave') return { fontFamily: SERIF, fontStyle: 'italic', fontSize: 64, color: '#21d4fd', textShadow: '0 0 18px #21d4fd, 0 3px 0 #160626', WebkitTextStroke: '6px #160626', paintOrder: 'stroke fill' };
  if (look === 'vangogh') return { fontFamily: SERIF, fontStyle: 'italic', fontWeight: 700, fontSize: 60, color: '#f6c945', WebkitTextStroke: '8px #0b1a40', paintOrder: 'stroke fill' };
  if (look === 'documental') return { fontFamily: MANO, fontWeight: 700, fontSize: 64, color: '#b8432f' };
  if (look === 'cartoon') return { fontFamily: SANS, fontWeight: 800, fontSize: 60, color: '#141414', background: '#fff', padding: '10px 28px', borderRadius: 28, border: '6px solid #141414', boxShadow: '6px 6px 0 #141414' };
  if (look === 'psicodelico') return { fontFamily: SANS, fontWeight: 900, fontSize: 54, color: '#2a0845', background: '#7cff4f', padding: '6px 22px', borderRadius: 30, border: '5px solid #2a0845' };
  // mínimo ~52 px: lo secundario también se tiene que leer en el celular (antes 38 px)
  return { fontFamily: SANS, fontWeight: 700, fontSize: 54, color: '#d4d4d8' };
};

/** Escenario: fondo del look + contenido centrado arriba de la franja de subtítulos. */
/** Partículas suaves que flotan siempre (para que ninguna escena de texto se vea congelada). */
const Ambiente = ({ look }: { look?: string }) => {
  const frame = useCurrentFrame();
  const P = paleta(look);
  if (look === 'psicodelico' || look === 'vangogh' || look === 'cartoon') return null;
  return (
    <AbsoluteFill style={{ pointerEvents: 'none' }}>
      {Array.from({ length: 18 }, (_, i) => {
        const r = (n: number) => { const x = Math.sin((i + 1) * n * 12.9898) * 43758.5453; return x - Math.floor(x); };
        const tam = 10 + r(1) * 36;
        const vel = 0.6 + r(2) * 1.4;
        const y = ((r(3) * 2100 - frame * vel) % 2100 + 2100) % 2100 - 100;
        const x = r(4) * 1080 + Math.sin(frame / (40 + r(5) * 40) + i) * 30;
        const color = P.acentos[i % P.acentos.length];
        return <div key={i} style={{ position: 'absolute', left: x, top: y, width: tam, height: tam, borderRadius: '50%', background: color, opacity: 0.12 + r(6) * 0.18, filter: `blur(${r(7) * 3}px)` }} />;
      })}
    </AbsoluteFill>
  );
};

export const EscenarioLook = ({ look, children, duracionFrames }: { look?: string; children: ReactNode; duracionFrames: number }) => {
  const frame = useCurrentFrame();
  const salida = 1 /* sin oscurecer al final: el corte a la siguiente escena lo hace Escena */;
  // el contenido "respira": se acerca despacio y flota un poquito todo el tiempo
  const respira = 1 + interpolate(frame, [0, duracionFrames], [0, 0.05]) + Math.sin(frame / 18) * 0.008;
  const flota = Math.sin(frame / 24) * 8;
  return (
    <AbsoluteFill style={{ opacity: salida }}>
      <FondoLook look={look} />
      <Ambiente look={look} />
      <AbsoluteFill style={{ alignItems: 'center', justifyContent: 'center', paddingLeft: look === 'bauhaus' ? 130 : 110, paddingRight: 110, paddingBottom: look === 'synthwave' ? 1080 : 380, transform: `translateY(${flota}px) scale(${respira})` }}>{children}</AbsoluteFill>
    </AbsoluteFill>
  );
};
