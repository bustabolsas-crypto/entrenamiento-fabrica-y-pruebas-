/* Recorrido: mapa de explorador (curvas de nivel, cuadrícula, rosa de los vientos). La ruta punteada se
 * dibuja de punto en punto, el viajero (cualquier ícono) avanza por ella y cada parada se marca con sello y nota.
 */
import { interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { Papel, NotaMano, TituloDoc, curva, largos, puntoEn, aRuta, tiempoDe, TINTA, ROJO, OCRE, type Pt } from './base';
import { Icono } from '../../recursos/Icono';
import { SERIF } from '../../fuentes';

interface Parada { texto?: string; x: number; y: number; iconoSvg?: string; icono?: string; aparece?: number }
interface Props { titulo?: string; items: Parada[]; viajero?: { icono?: string; iconoSvg?: string }; distancia?: string; duracionFrames: number }

const azar = (n: number) => { const x = Math.sin(n * 53.1 + 7.7) * 43758.5453; return x - Math.floor(x); };
const ZONA = { x: 90, y: 360, w: 900, h: 980 };

// Curvas de nivel: anillos ondulados alrededor de 3 "montes"
const curvasNivel = () => {
  const out: string[] = [];
  [[300, 620], [760, 1050], [820, 480]].forEach(([cx, cy], m) => {
    for (let r = 1; r <= 6; r++) {
      const pts: Pt[] = [];
      for (let k = 0; k <= 36; k++) {
        const a = (k / 36) * Math.PI * 2;
        const rr = r * 34 + Math.sin(a * 3 + m * 2 + r) * 12 + Math.sin(a * 5 + r) * 6;
        pts.push([cx + Math.cos(a) * rr * 1.3, cy + Math.sin(a) * rr]);
      }
      out.push(aRuta(pts) + ' Z');
    }
  });
  return out;
};
const NIVELES = curvasNivel();

export const Recorrido = ({ titulo, items = [], viajero, distancia, duracionFrames }: Props) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const paradas = items.slice(0, 7);
  const pos = (p: Parada): Pt => [ZONA.x + p.x * ZONA.w, ZONA.y + p.y * ZONA.h];
  const ruta = curva(paradas.map(pos), 24);
  const acc = largos(ruta);
  // avance: la ruta llega a la parada i cuando ésta aparece
  const n = Math.max(1, paradas.length - 1);
  let avance = 0;
  paradas.forEach((_, i) => {
    if (i === 0) return;
    const t0 = tiempoDe(paradas, i, fps, duracionFrames, 10) - 18;
    const p = interpolate(frame, [t0, t0 + 18], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
    if (p > 0) avance = (i - 1 + p) / n;
  });
  const cabeza = puntoEn(ruta, acc, avance);
  const brujula = frame * 0.3;

  return (
    <Papel>
      {titulo ? <TituloDoc texto={titulo} y={110} /> : null}
      <svg width={1080} height={1920} style={{ position: 'absolute', inset: 0 }}>
        {/* cuadrícula con coordenadas */}
        {Array.from({ length: 10 }, (_, i) => <line key={`v${i}`} x1={ZONA.x + (i * ZONA.w) / 9} y1={ZONA.y} x2={ZONA.x + (i * ZONA.w) / 9} y2={ZONA.y + ZONA.h} stroke={TINTA} strokeWidth={1} opacity={0.18} />)}
        {Array.from({ length: 11 }, (_, i) => <line key={`h${i}`} x1={ZONA.x} y1={ZONA.y + (i * ZONA.h) / 10} x2={ZONA.x + ZONA.w} y2={ZONA.y + (i * ZONA.h) / 10} stroke={TINTA} strokeWidth={1} opacity={0.18} />)}
        <rect x={ZONA.x} y={ZONA.y} width={ZONA.w} height={ZONA.h} fill="none" stroke={TINTA} strokeWidth={4} />
        {NIVELES.map((d, i) => <path key={i} d={d} fill="none" stroke={OCRE} strokeWidth={2} opacity={0.55} />)}
        {/* ríos */}
        <path d="M 90 900 C 260 860 330 980 470 940 S 700 820 990 880" fill="none" stroke="#5f8fb0" strokeWidth={6} opacity={0.6} />
        {/* ruta completa, tenue */}
        <path d={aRuta(ruta)} fill="none" stroke={TINTA} strokeWidth={3} strokeDasharray="4 14" opacity={0.25} />
        {/* rosa de los vientos */}
        <g transform={`translate(890 1230) rotate(${Math.sin(brujula / 10) * 6})`}>
          <circle r={62} fill="none" stroke={TINTA} strokeWidth={3} />
          <path d="M 0 -78 L 12 0 L 0 78 L -12 0 Z" fill={TINTA} />
          <path d="M -78 0 L 0 10 L 78 0 L 0 -10 Z" fill={TINTA} opacity={0.5} />
          <text y={-88} textAnchor="middle" fontFamily={SERIF} fontSize={34} fontWeight={800} fill={TINTA}>N</text>
        </g>
      </svg>
      {/* tramo ya recorrido */}
      <svg width={1080} height={1920} style={{ position: 'absolute', inset: 0 }}>
        <path d={aRuta(ruta.slice(0, Math.max(2, Math.ceil(ruta.length * avance) + 1)))} fill="none" stroke={ROJO} strokeWidth={7} strokeDasharray="18 12" strokeLinecap="round" />
      </svg>

      {/* paradas */}
      {paradas.map((p, i) => {
        const t = frame - tiempoDe(paradas, i, fps, duracionFrames, 10);
        if (t < 0) return null;
        const [x, y] = pos(p);
        const s = spring({ frame: t, fps, config: { damping: 9, stiffness: 200 } });
        const revela = interpolate(t, [6, 18], [0, 100], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
        const izq = x > 640;
        return (
          <div key={i}>
            <div style={{ position: 'absolute', left: x - 34, top: y - 34, width: 68, height: 68, borderRadius: '50%', border: `6px solid ${ROJO}`, background: '#efe4cc', transform: `scale(${s}) rotate(${-12 + azar(i) * 24}deg)`, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              {p.iconoSvg ? <Icono svg={p.iconoSvg} tamano={44} /> : <div style={{ fontFamily: SERIF, fontWeight: 800, fontSize: 34, color: ROJO }}>{i + 1}</div>}
            </div>
            {p.texto ? (
              <div style={{ position: 'absolute', top: y - 30, ...(izq ? { right: 1080 - x + 50 } : { left: x + 50 }), clipPath: `inset(0 ${100 - revela}% 0 0)`, background: '#efe4cce6', padding: '0 10px', borderRadius: 8 }}>
                <NotaMano texto={p.texto} tamano={50} />
              </div>
            ) : null}
          </div>
        );
      })}

      {/* el viajero en la punta de la ruta */}
      {viajero?.iconoSvg && paradas.length ? (
        <div style={{ position: 'absolute', left: cabeza.x - 55, top: cabeza.y - 95 + Math.abs(Math.sin(frame / 4)) * -8 }}>
          <Icono svg={viajero.iconoSvg} tamano={110} style={{ filter: 'drop-shadow(0 8px 6px rgba(60,40,20,0.35))' }} />
        </div>
      ) : null}

      {distancia ? (
        <div style={{ position: 'absolute', left: 110, top: 1270, fontFamily: SERIF, fontStyle: 'italic', fontSize: 44, color: TINTA, opacity: interpolate(avance, [0.6, 1], [0, 1], { extrapolateLeft: 'clamp' }) }}>{distancia}</div>
      ) : null}
    </Papel>
  );
};
