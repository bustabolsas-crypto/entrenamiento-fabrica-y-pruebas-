/* SOMBRA: estilo de motivación (referencias: "Almost half never did", "Millionaires for a weekend").
 * Fondo negro, foco de luz desde arriba, figuras de palito blancas, texto grande que se arma palabra por palabra con una palabra en rojo.
 * Pieza única EscenaSombra con modos:
 *  - multitud: cuadrícula de figuras; una parte se "apaga" (se vuelve gris y se cae) para mostrar porcentajes.
 *  - solo: una figura en el foco (camina, parada, sentada en escritorio, cae).
 *  - escalera: una figura sube escalones.
 *  - circulo: aro de progreso con un número o año al centro y una figura al lado.
 *  - meta: una figura frente a una línea de salida/meta que no cruza (o sí).
 */
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { SANS } from '../../fuentes';

const ROJO = '#ff2d3d';

/** Figura de palito. pose: parada | camina | sentada | cae | brazos */
export const Palito = ({ x, y, alto = 300, pose = 'parada', f = 0, color = '#fff', fase = 0 }: { x: number; y: number; alto?: number; pose?: string; f?: number; color?: string; fase?: number }) => {
  const s = alto / 300;
  const paso = Math.sin((f + fase) / 6);
  const g = 14 * s;
  let pierna1 = `M 0 170 L ${-30} 300`, pierna2 = `M 0 170 L ${30} 300`, brazo1 = `M 0 85 L -50 160`, brazo2 = `M 0 85 L 50 160`, rot = 0, cuerpo = 'M 0 60 L 0 170';
  if (pose === 'camina') { pierna1 = `M 0 170 L ${paso * 45} 300`; pierna2 = `M 0 170 L ${-paso * 45} 300`; brazo1 = `M 0 85 L ${-paso * 40} 160`; brazo2 = `M 0 85 L ${paso * 40} 160`; }
  if (pose === 'sentada') { pierna1 = 'M 0 170 L 60 175 L 60 300'; pierna2 = 'M 0 170 L 70 172 L 75 300'; brazo1 = 'M 0 85 L 70 130'; brazo2 = 'M 0 85 L 80 125'; }
  if (pose === 'brazos') { brazo1 = 'M 0 85 L -60 20'; brazo2 = 'M 0 85 L 60 20'; }
  if (pose === 'cae') rot = 80;
  return (
    <g transform={`translate(${x} ${y - alto}) scale(${s}) rotate(${rot} 0 300)`}>
      <circle cx={0} cy={30} r={30} fill={color} />
      {[cuerpo, pierna1, pierna2, brazo1, brazo2].map((d, i) => <path key={i} d={d} stroke={color} strokeWidth={g / s} strokeLinecap="round" strokeLinejoin="round" fill="none" />)}
    </g>
  );
};

const Foco = ({ x = 540, ancho = 520, f }: { x?: number; ancho?: number; f: number }) => (
  <svg width="1080" height="1920" style={{ position: 'absolute', inset: 0 }}>
    <defs>
      <linearGradient id="haz" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff" stopOpacity="0.22" /><stop offset="1" stopColor="#fff" stopOpacity="0.04" /></linearGradient>
      <radialGradient id="piso"><stop offset="0" stopColor="#fff" stopOpacity="0.25" /><stop offset="1" stopColor="#fff" stopOpacity="0" /></radialGradient>
    </defs>
    <path d={`M ${x - 40} 0 L ${x + 40} 0 L ${x + ancho / 2} 1300 L ${x - ancho / 2} 1300 Z`} fill="url(#haz)" opacity={0.9 + 0.1 * Math.sin(f / 13)} />
    <ellipse cx={x} cy={1300} rx={ancho / 2} ry={50} fill="url(#piso)" />
  </svg>
);

/** Texto que se arma palabra por palabra; la palabra entre *asteriscos* sale en rojo. */
const Frase = ({ texto, f, dur, top = 230, tam = 96 }: { texto: string; f: number; dur: number; top?: number; tam?: number }) => {
  const palabras = texto.split(/\s+/).filter(Boolean);
  const paso = Math.min(8, (dur * 0.55) / Math.max(1, palabras.length));
  return (
    <div style={{ position: 'absolute', top, left: 60, right: 60, textAlign: 'center', fontFamily: SANS, fontWeight: 900, fontSize: tam, lineHeight: 1.02, color: '#fff', textTransform: 'uppercase', letterSpacing: -1 }}>
      {palabras.map((p, i) => {
        const rojo = /^\*.*\*[.,!?…]*$/.test(p);
        const limpio = p.replace(/\*/g, '');
        const t = interpolate(f - i * paso, [0, 6], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
        return <span key={i} style={{ display: 'inline-block', marginRight: '0.25em', opacity: t, transform: `translateY(${(1 - t) * 30}px)`, color: rojo ? ROJO : '#fff', textShadow: rojo ? `0 0 30px ${ROJO}88` : 'none' }}>{limpio}</span>;
      })}
    </div>
  );
};

interface Props {
  modo?: 'multitud' | 'solo' | 'escalera' | 'circulo' | 'meta';
  frase?: string; apagar?: number; filas?: number; columnas?: number; pose?: string; centro?: string; progreso?: number;
  escritorio?: boolean; cruza?: boolean; etiqueta?: string; duracionFrames: number;
}
export const EscenaSombra = ({ modo = 'solo', frase = '', apagar = 0, filas = 4, columnas = 5, pose = 'parada', centro, progreso = 0.75, escritorio = false, cruza = false, etiqueta, duracionFrames }: Props) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const dur = duracionFrames;
  const zoom = interpolate(f, [0, dur], [1, 1.06]);
  let dibujo: JSX.Element | null = null;

  if (modo === 'multitud') {
    const total = filas * columnas;
    const apagadas = Math.round(total * apagar);
    const t = interpolate(f, [dur * 0.35, dur * 0.7], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
    const orden = Array.from({ length: total }, (_, i) => i).sort((a, b) => Math.sin(a * 91.7) - Math.sin(b * 91.7));
    const apagada = new Set(orden.slice(0, Math.round(apagadas * t)));
    const W = 900 / columnas, H = 900 / filas;
    dibujo = (
      <svg width="1080" height="1920" style={{ position: 'absolute', inset: 0 }}>
        {Array.from({ length: total }, (_, i) => {
          const c = i % columnas, r = Math.floor(i / columnas);
          const off = apagada.has(i);
          return <Palito key={i} x={90 + W * (c + 0.5)} y={720 + H * (r + 1) - 20} alto={H * 0.78} pose={off ? 'cae' : 'parada'} color={off ? '#444' : '#fff'} f={f} />;
        })}
      </svg>
    );
  } else if (modo === 'escalera') {
    const pasos = 6;
    const t = interpolate(f, [8, dur * 0.85], [0, pasos - 0.01], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
    const k = Math.floor(t), u = t - k;
    const ex = (i: number) => 200 + i * 120, ey = (i: number) => 1500 - i * 110;
    const x = ex(k) + u * 120, y = ey(k) - Math.sin(u * Math.PI) * 40 - u * 110;
    dibujo = (
      <svg width="1080" height="1920" style={{ position: 'absolute', inset: 0 }}>
        {Array.from({ length: pasos + 1 }, (_, i) => <rect key={i} x={ex(i) - 60} y={ey(i)} width={130} height={1920} fill={i <= k ? '#2a2a2a' : '#1a1a1a'} stroke="#fff" strokeWidth={4} />)}
        <Palito x={x} y={y} alto={220} pose="camina" f={f} />
      </svg>
    );
  } else if (modo === 'circulo') {
    const R = 280, C = 2 * Math.PI * R;
    const p = interpolate(f, [6, dur * 0.7], [0, progreso], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
    dibujo = (
      <svg width="1080" height="1920" style={{ position: 'absolute', inset: 0 }}>
        <circle cx={540} cy={1000} r={R} fill="none" stroke="#222" strokeWidth={26} />
        <circle cx={540} cy={1000} r={R} fill="none" stroke={ROJO} strokeWidth={26} strokeDasharray={C} strokeDashoffset={C * (1 - p)} transform="rotate(-90 540 1000)" strokeLinecap="round" />
        <circle cx={540 + Math.sin(p * Math.PI * 2) * R} cy={1000 - Math.cos(p * Math.PI * 2) * R} r={16} fill="#fff" />
        {centro ? <text x={540} y={1035} textAnchor="middle" fontFamily={SANS} fontWeight={900} fontSize={120} fill="#fff">{centro}</text> : null}
        <Palito x={210} y={1420} alto={260} pose={pose} f={f} />
      </svg>
    );
  } else if (modo === 'meta') {
    const avanza = cruza ? interpolate(f, [8, dur * 0.8], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }) : Math.min(0.35, interpolate(f, [8, dur * 0.5], [0, 0.35], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }));
    const x = 200 + avanza * 640;
    const anda = cruza || avanza < 0.35;
    dibujo = (
      <svg width="1080" height="1920" style={{ position: 'absolute', inset: 0 }}>
        <line x1={0} y1={1420} x2={1080} y2={1420} stroke="#333" strokeWidth={4} />
        {Array.from({ length: 10 }, (_, i) => <rect key={i} x={760 + (i % 2) * 20} y={1260 + Math.floor(i / 2) * 32} width={20} height={32} fill={(i + Math.floor(i / 2)) % 2 ? '#fff' : '#000'} />)}
        <text x={790} y={1240} textAnchor="middle" fontFamily={SANS} fontWeight={900} fontSize={44} fill="#fff">{etiqueta ?? 'START'}</text>
        <Palito x={x} y={1420} alto={260} pose={anda ? 'camina' : 'parada'} f={anda ? f : 0} />
      </svg>
    );
  } else {
    dibujo = (
      <svg width="1080" height="1920" style={{ position: 'absolute', inset: 0 }}>
        {escritorio ? <g><rect x={600} y={1260} width={300} height={22} fill="#fff" /><line x1={620} y1={1282} x2={620} y2={1420} stroke="#fff" strokeWidth={10} /><line x1={880} y1={1282} x2={880} y2={1420} stroke="#fff" strokeWidth={10} /><rect x={690} y={1200} width={120} height={60} fill="none" stroke="#fff" strokeWidth={6} /></g> : null}
        <Palito x={escritorio ? 520 : 540} y={1420} alto={300} pose={pose} f={f} />
      </svg>
    );
  }

  return (
    <AbsoluteFill style={{ background: '#050505' }}>
      <div style={{ position: 'absolute', inset: 0, transform: `scale(${zoom})` }}>
        <Foco f={f} ancho={modo === 'multitud' ? 1100 : 560} />
        {dibujo}
      </div>
      <Frase texto={frase} f={f} dur={dur} />
      <AbsoluteFill style={{ background: 'radial-gradient(ellipse at 50% 50%, transparent 55%, rgba(0,0,0,.8) 100%)', pointerEvents: 'none' }} />
      {spring({ frame: f, fps }) < 1 ? null : null}
    </AbsoluteFill>
  );
};
