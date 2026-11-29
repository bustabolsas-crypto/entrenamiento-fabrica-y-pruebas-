/* Microbios — Una lupa que deja ver por DENTRO de algo (la masa, el agua, el cuerpo) con bichitos de caricatura:
 * levaduras, bacterias, virus o células con ojos y boca que se mueven, se comen lo que haya (cubitos de azúcar)
 * y sueltan burbujas. Para explicar procesos que no se ven a simple vista (por qué se infla el pan, cómo te enfermas).
 */
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { FondoLook } from '../looks/looks';
import { SANS } from '../../fuentes';

type Criatura = 'levadura' | 'bacteria' | 'virus' | 'celula';
interface Props {
  criatura?: Criatura;
  cantidad?: number;
  dentro?: 'masa' | 'agua' | 'cuerpo' | 'tierra';
  come?: boolean; // cubitos de azúcar que se comen
  suelta?: 'burbujas' | 'nada';
  texto?: string;
  look?: string;
  duracionFrames: number;
}

const L = '#1b1b1b';
const COLOR: Record<Criatura, string> = { levadura: '#f7d154', bacteria: '#7bd389', virus: '#ff7aa2', celula: '#8ecae6' };
const INTERIOR = { masa: ['#f6e2b8', '#e8c98e'], agua: ['#bde0fe', '#9ccff5'], cuerpo: ['#ffcad4', '#f4a6b7'], tierra: ['#c9a27e', '#a7825e'] } as const;
const azar = (i: number) => Math.abs(Math.sin(i * 91.17) * 43758.5453) % 1;

// Centro y radio de la lupa
const CX = 540;
const CY = 760;
const R = 410;

const Bichito = ({ tipo, x, y, tam, come, frame, k }: { tipo: Criatura; x: number; y: number; tam: number; come: boolean; frame: number; k: number }) => {
  const c = COLOR[tipo];
  const late = 1 + Math.sin(frame / 7 + k) * 0.05;
  const boca = come ? Math.max(0, Math.sin(frame / 3 + k)) : 0.2;
  const mira = Math.sin(frame / 20 + k) * 3;
  const cuerpo = tipo === 'bacteria'
    ? <rect x={-tam * 0.75} y={-tam * 0.42} width={tam * 1.5} height={tam * 0.84} rx={tam * 0.42} fill={c} stroke={L} strokeWidth={5} />
    : tipo === 'celula'
      ? <><circle r={tam * 0.6} fill={c} stroke={L} strokeWidth={5} /><circle cx={tam * 0.22} cy={tam * 0.24} r={tam * 0.16} fill="#5aa9d6" stroke={L} strokeWidth={3} /></>
      : <ellipse rx={tam * 0.58} ry={tam * 0.5} fill={c} stroke={L} strokeWidth={5} />;
  return (
    <g transform={`translate(${x} ${y}) rotate(${Math.sin(frame / 15 + k) * 8}) scale(${late})`}>
      {tipo === 'virus' ? Array.from({ length: 8 }, (_, i) => {
        const a = (i / 8) * Math.PI * 2;
        return <g key={i}><path d={`M ${Math.cos(a) * tam * 0.5} ${Math.sin(a) * tam * 0.45} L ${Math.cos(a) * tam * 0.78} ${Math.sin(a) * tam * 0.7}`} stroke={L} strokeWidth={5} /><circle cx={Math.cos(a) * tam * 0.8} cy={Math.sin(a) * tam * 0.72} r={7} fill={c} stroke={L} strokeWidth={3} /></g>;
      }) : null}
      {tipo === 'bacteria' ? <path d={`M ${tam * 0.75} 0 q ${tam * 0.25} ${Math.sin(frame / 3 + k) * 14} ${tam * 0.45} 0`} fill="none" stroke={L} strokeWidth={4} strokeLinecap="round" /> : null}
      {cuerpo}
      {tipo === 'levadura' ? <ellipse cx={tam * 0.42} cy={-tam * 0.38} rx={tam * 0.18} ry={tam * 0.15} fill={c} stroke={L} strokeWidth={4} /> : null}
      {/* cara */}
      {[-1, 1].map((s) => (
        <g key={s}><ellipse cx={s * tam * 0.18} cy={-tam * 0.08} rx={tam * 0.11} ry={tam * 0.13} fill="#fff" stroke={L} strokeWidth={3} /><circle cx={s * tam * 0.18 + mira} cy={-tam * 0.06} r={tam * 0.055} fill={L} /></g>
      ))}
      <ellipse cx={0} cy={tam * 0.18} rx={tam * 0.13} ry={tam * (0.03 + boca * 0.1)} fill="#6b1a1a" stroke={L} strokeWidth={3} />
    </g>
  );
};

export const Microbios = ({ criatura = 'levadura', cantidad = 7, dentro = 'masa', come = true, suelta = 'burbujas', texto, look = 'cartoon', duracionFrames }: Props) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const n = Math.max(3, Math.min(14, cantidad));
  const [fondoIn, poro] = INTERIOR[dentro] ?? INTERIOR.masa;
  const abre = spring({ frame, fps, config: { damping: 13, stiffness: 140 } });
  const avance = frame / Math.max(1, duracionFrames);

  // dónde anda cada bichito (dentro de la lupa, sin salirse)
  const bichos = Array.from({ length: n }, (_, k) => {
    const a = k * 2.399 + 0.6;
    const r = R * 0.62 * Math.sqrt((k + 0.6) / n);
    const x = CX + Math.cos(a) * r + Math.sin(frame / (28 + k * 3) + k) * 26;
    const y = CY + Math.sin(a) * r + Math.cos(frame / (33 + k * 2) + k) * 22;
    return { x, y, tam: 112 + azar(k) * 34, k };
  });

  return (
    <AbsoluteFill style={{ overflow: 'hidden' }}>
      {look === 'cartoon' ? <FondoLook look="cartoon" /> : <AbsoluteFill style={{ background: 'radial-gradient(circle at 50% 40%, #23395b, #0b132b)' }} />}
      <svg width={1080} height={1920} viewBox="0 0 1080 1920" style={{ position: 'absolute', inset: 0 }}>
        <defs>
          <clipPath id="lupa-dentro"><circle cx={CX} cy={CY} r={R * abre} /></clipPath>
        </defs>
        {/* mango de la lupa */}
        <g transform={`translate(${CX + R * 0.68} ${CY + R * 0.68}) rotate(-45) scale(${abre})`}>
          <rect x={-40} y={20} width={80} height={300} rx={30} fill="#8a5a35" stroke={L} strokeWidth={8} />
          <rect x={-30} y={0} width={60} height={50} fill="#adb5bd" stroke={L} strokeWidth={6} />
        </g>
        {/* lo de adentro */}
        <g clipPath="url(#lupa-dentro)">
          <rect x={CX - R} y={CY - R} width={R * 2} height={R * 2} fill={fondoIn} />
          {Array.from({ length: 26 }, (_, i) => (
            <ellipse key={i} cx={CX - R + azar(i + 3) * R * 2} cy={CY - R + azar(i + 40) * R * 2} rx={10 + azar(i + 7) * 26} ry={8 + azar(i + 9) * 18} fill={poro} opacity={0.8} />
          ))}
          {/* cubitos de azúcar: cada uno se lo come el bichito más cercano */}
          {come ? bichos.slice(0, Math.min(n, 7)).map((b, i) => {
            const empieza = 8 + i * 9;
            const queda = interpolate(frame, [empieza, empieza + 45], [1, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
            if (queda <= 0.02) return null;
            const s = 52 * queda;
            return <rect key={i} x={b.x + b.tam * 0.3 - s / 2} y={b.y + b.tam * 0.22 - s / 2} width={s} height={s} rx={4} fill="#ffffff" stroke={L} strokeWidth={3} transform={`rotate(${12 + i * 20} ${b.x + b.tam * 0.3} ${b.y + b.tam * 0.22})`} />;
          }) : null}
          {bichos.map((b) => <Bichito key={b.k} tipo={criatura} x={b.x} y={b.y} tam={b.tam} come={come && frame < 8 + b.k * 9 + 45} frame={frame} k={b.k} />)}
          {/* burbujas que suben (gas) y crecen */}
          {suelta === 'burbujas' ? bichos.flatMap((b) => [0, 1].map((j) => {
            const nace = 20 + b.k * 7 + j * 24;
            const t = ((frame - nace) % 48 + 48) % 48;
            if (frame < nace) return null;
            const r = 8 + t * 0.55;
            return <g key={`${b.k}-${j}`}><circle cx={b.x + Math.sin(t / 6 + b.k) * 10} cy={b.y - b.tam * 0.5 - t * 4.2} r={r} fill="#ffffffaa" stroke={L} strokeWidth={3} /><circle cx={b.x - r * 0.3 + Math.sin(t / 6 + b.k) * 10} cy={b.y - b.tam * 0.5 - t * 4.2 - r * 0.3} r={r * 0.25} fill="#fff" /></g>;
          })) : null}
        </g>
        {/* aro de la lupa con brillo */}
        <circle cx={CX} cy={CY} r={R * abre} fill="none" stroke={L} strokeWidth={30} />
        <circle cx={CX} cy={CY} r={R * abre - 18} fill="none" stroke="#9ad8f7" strokeWidth={8} />
        <path d={`M ${CX - R * 0.62} ${CY - R * 0.35} A ${R * 0.72} ${R * 0.72} 0 0 1 ${CX - R * 0.28} ${CY - R * 0.66}`} fill="none" stroke="#ffffff" strokeWidth={14} strokeLinecap="round" opacity={0.7 * abre} />
      </svg>
      {texto ? (
        <div style={{ position: 'absolute', left: 0, right: 0, top: 120, display: 'flex', justifyContent: 'center', opacity: interpolate(frame, [6, 14], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }) }}>
          <div style={{ fontFamily: SANS, fontWeight: 900, fontSize: 64, color: '#141414', background: '#fff', border: '7px solid #141414', borderRadius: 40, padding: '8px 36px', boxShadow: '7px 7px 0 #141414', transform: `rotate(${-2 + Math.sin(avance * 6) * 1}deg)` }}>{texto}</div>
        </div>
      ) : null}
    </AbsoluteFill>
  );
};
