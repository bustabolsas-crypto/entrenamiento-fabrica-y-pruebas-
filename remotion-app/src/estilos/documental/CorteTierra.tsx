/* CorteTierra: corte del suelo como en libro de ciencia. Arriba la superficie (plantas, árboles), abajo capas
 * de tierra. Las cámaras aparecen una por una, el túnel se va cavando hasta cada una y los habitantes
 * (cualquier ícono: hormiga, topo, gusano...) caminan por los túneles.
 */
import { interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { Papel, Semitono, NotaMano, TituloDoc, svgAUri, curva, largos, puntoEn, aRuta, tiempoDe, TINTA, type Pt } from './base';
import { Icono } from '../../recursos/Icono';

interface Camara { texto?: string; x: number; y: number; iconoSvg?: string; icono?: string; aparece?: number }
interface Props {
  titulo?: string;
  items: Camara[];
  habitante?: { icono?: string; iconoSvg?: string };
  cantidad?: number;
  superficie?: { icono?: string; iconoSvg?: string; x: number }[];
  suelo?: 'tierra' | 'arena' | 'nieve';
  duracionFrames: number;
}

const SUP = 560; // donde empieza la tierra
const FONDO = 1360; // hasta donde llega el corte
const COLORES = { tierra: ['#b98a5a', '#a0744a', '#8a623d', '#74512f'], arena: ['#e2c48a', '#d4b274', '#c49f5f', '#b18c4e'], nieve: ['#e9eef3', '#d5dee8', '#b98a5a', '#8a623d'] };
const azar = (n: number) => { const x = Math.sin(n * 77.7 + 1.3) * 43758.5453; return x - Math.floor(x); };

export const CorteTierra = ({ titulo, items = [], habitante, cantidad = 6, superficie = [], suelo = 'tierra', duracionFrames }: Props) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const camaras = items.slice(0, 6);
  const C = COLORES[suelo] ?? COLORES.tierra;
  const pos = (c: Camara): Pt => [90 + c.x * 900, SUP + 80 + c.y * (FONDO - SUP - 160)];

  // Túnel: entrada → cámara 1 → cámara 2 ... con curvas que bajan
  const puntos: Pt[] = [[540, SUP - 4], [540 + 40, SUP + 60]];
  camaras.forEach((c) => puntos.push(pos(c)));
  const completo = curva(puntos);
  const acc = largos(completo);
  // qué fracción del túnel ya está cavada
  const cavado = camaras.reduce((m, _, i) => {
    const t = frame - tiempoDe(camaras, i, fps, duracionFrames, 12);
    return t > 0 ? Math.max(m, (i + interpolate(t, [0, 14], [0, 1], { extrapolateRight: 'clamp' })) / camaras.length) : m;
  }, 0);

  return (
    <Papel>
      {titulo ? <TituloDoc texto={titulo} y={110} /> : null}
      <svg width={1080} height={1920} style={{ position: 'absolute', inset: 0 }}>
        <defs>
          <clipPath id="corte"><path d={`M 60 ${SUP} Q 300 ${SUP - 14} 540 ${SUP} T 1020 ${SUP} L 1020 ${FONDO} Q 540 ${FONDO + 40} 60 ${FONDO} Z`} /></clipPath>
          <pattern id="rayado-tierra" width={14} height={14} patternUnits="userSpaceOnUse" patternTransform="rotate(35)">
            <line x1={0} y1={0} x2={0} y2={14} stroke={TINTA} strokeWidth={1.4} opacity={0.25} />
          </pattern>
        </defs>
        <g clipPath="url(#corte)">
          {/* capas del suelo */}
          {C.map((c, k) => {
            const y = SUP + (k * (FONDO - SUP)) / C.length;
            return <path key={k} d={`M 0 ${y} Q 270 ${y + 18 * (k % 2 ? 1 : -1)} 540 ${y} T 1080 ${y} L 1080 ${FONDO + 60} L 0 ${FONDO + 60} Z`} fill={c} />;
          })}
          <rect x={0} y={SUP} width={1080} height={FONDO - SUP + 60} fill="url(#rayado-tierra)" />
          {/* piedritas */}
          {Array.from({ length: 40 }, (_, i) => (
            <ellipse key={i} cx={azar(i) * 1080} cy={SUP + 40 + azar(i + 9) * (FONDO - SUP)} rx={6 + azar(i + 3) * 12} ry={4 + azar(i + 4) * 7} fill="#5c4128" opacity={0.35} />
          ))}
          {/* túnel cavado */}
          <path d={aRuta(completo)} fill="none" stroke="#3a2614" strokeWidth={46} strokeLinecap="round" strokeLinejoin="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - cavado} opacity={0.9} />
          <path d={aRuta(completo)} fill="none" stroke="#5a3d22" strokeWidth={34} strokeLinecap="round" strokeLinejoin="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - cavado} />
          {/* cámaras */}
          {camaras.map((c, i) => {
            const t = frame - tiempoDe(camaras, i, fps, duracionFrames, 12) - 10;
            if (t < 0) return null;
            const s = spring({ frame: t, fps, config: { damping: 12 } });
            const [x, y] = pos(c);
            return (
              <g key={i} transform={`translate(${x} ${y}) scale(${s})`}>
                <ellipse rx={105} ry={58} fill="#3a2614" />
                <ellipse rx={95} ry={50} fill="#5a3d22" />
                <ellipse rx={95} ry={50} fill="none" stroke={TINTA} strokeWidth={3} strokeDasharray="10 8" opacity={0.6} />
              </g>
            );
          })}
        </g>
        {/* línea de la superficie y borde del corte */}
        <path d={`M 60 ${SUP} Q 300 ${SUP - 14} 540 ${SUP} T 1020 ${SUP}`} fill="none" stroke={TINTA} strokeWidth={5} />
        <path d={`M 60 ${SUP} L 60 ${FONDO} Q 540 ${FONDO + 40} 1020 ${FONDO} L 1020 ${SUP}`} fill="none" stroke={TINTA} strokeWidth={4} strokeDasharray="2 10" strokeLinecap="round" />
        {/* pasto */}
        {Array.from({ length: 46 }, (_, i) => {
          const x = 70 + i * 20.5;
          const h = 14 + azar(i) * 18;
          const m = Math.sin(frame / 12 + i) * 3;
          return <path key={i} d={`M ${x} ${SUP} q ${2 + m} ${-h / 2} ${4 + m} ${-h}`} stroke="#5b7a3a" strokeWidth={4} fill="none" strokeLinecap="round" />;
        })}
      </svg>

      {/* cosas en la superficie */}
      {superficie.slice(0, 4).map((s, i) => (
        <div key={i} style={{ position: 'absolute', left: 90 + s.x * 900 - 110, top: SUP - 210 }}>
          <Semitono src={svgAUri(s.iconoSvg)} tamano={220} punto={7} />
        </div>
      ))}

      {/* lo que hay dentro de cada cámara + su nombre */}
      {camaras.map((c, i) => {
        const t = frame - tiempoDe(camaras, i, fps, duracionFrames, 12) - 16;
        if (t < 0) return null;
        const [x, y] = pos(c);
        const s = spring({ frame: t, fps, config: { damping: 11 } });
        const revela = interpolate(t, [4, 16], [0, 100], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
        const izq = x > 540;
        return (
          <div key={i}>
            {c.iconoSvg ? <div style={{ position: 'absolute', left: x - 45, top: y - 45, transform: `scale(${s})` }}><Icono svg={c.iconoSvg} tamano={90} style={{ filter: 'sepia(0.5)' }} /></div> : null}
            {c.texto ? (
              <div style={{ position: 'absolute', top: y - 100, ...(izq ? { right: 1080 - x + 60 } : { left: x + 60 }), clipPath: `inset(0 ${100 - revela}% 0 0)`, background: '#efe4cce6', padding: '2px 14px', borderRadius: 8 }}>
                <NotaMano texto={c.texto} tamano={60} />
              </div>
            ) : null}
          </div>
        );
      })}

      {/* habitantes caminando por lo ya cavado */}
      {habitante?.iconoSvg && cavado > 0
        ? Array.from({ length: cantidad }, (_, k) => {
            const vel = 0.0035 + azar(k) * 0.003;
            const fase = (frame * vel + azar(k + 7)) % 2;
            const t = (fase < 1 ? fase : 2 - fase) * cavado; // van y vienen
            const p = puntoEn(completo, acc, t);
            const ida = fase < 1;
            return (
              <div key={k} style={{ position: 'absolute', left: p.x - 28, top: p.y - 28, transform: `rotate(${(p.ang * 180) / Math.PI + (ida ? 90 : -90)}deg)` }}>
                <Icono svg={habitante.iconoSvg} tamano={56} />
              </div>
            );
          })
        : null}
    </Papel>
  );
};
