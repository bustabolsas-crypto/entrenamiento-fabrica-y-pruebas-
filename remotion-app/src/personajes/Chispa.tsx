/* Chispa — La mascota propia de la fábrica. Personaje dibujado con código (SVG), se puede usar en cualquier estilo.
 *
 * pose:      'normal' | 'senalar' | 'saludar' | 'pensar' | 'celebrar'
 * expresion: 'feliz' | 'sorprendido' | 'pensando' | 'preocupado' | 'emocionado'
 * hablando:  mueve la boca
 * mirando:   'izq' | 'der' (hacia dónde voltea y señala)
 *
 * Se anima sola: respira, parpadea, y cada pose tiene su movimiento.
 */
import { useCurrentFrame } from 'remotion';

export type PoseChispa = 'normal' | 'senalar' | 'saludar' | 'pensar' | 'celebrar';
export type ExpresionChispa = 'feliz' | 'sorprendido' | 'pensando' | 'preocupado' | 'emocionado';

interface Props {
  pose?: PoseChispa;
  expresion?: ExpresionChispa;
  hablando?: boolean;
  mirando?: 'izq' | 'der';
  tam?: number;
  color?: string;
  colorPuntero?: string;
}

const CONTORNO = '#2b1d00';

export const Chispa = ({ pose = 'normal', expresion = 'feliz', hablando = false, mirando = 'der', tam = 360, color = '#ffc93c', colorPuntero = '#8b5a2b' }: Props) => {
  const frame = useCurrentFrame();
  const respira = Math.sin(frame / 14) * 3;
  const brinco = pose === 'celebrar' ? Math.abs(Math.sin(frame / 6)) * -22 : 0;
  const parpadeo = frame % 96 > 90 ? 0.1 : 1;
  const boca = hablando ? (Math.sin(frame / 2.6) + 1) / 2 : 0;
  const ojoX = mirando === 'der' ? 4 : -4;

  // Brazos: ángulo del hombro (grados, 0 = hacia abajo, positivo hacia afuera)
  let brazoDer = 20;
  let brazoIzq = 20;
  if (pose === 'senalar') brazoDer = 115 + Math.sin(frame / 9) * 4;
  if (pose === 'saludar') brazoDer = 150 + Math.sin(frame / 4) * 18;
  if (pose === 'pensar') brazoIzq = 140;
  if (pose === 'celebrar') { brazoDer = 155 + Math.sin(frame / 5) * 10; brazoIzq = 155 - Math.sin(frame / 5) * 10; }

  const brazo = (lado: 1 | -1, ang: number, puntero: boolean) => {
    const sx = 100 + lado * 62;
    const sy = 150;
    const rad = (ang * Math.PI) / 180;
    const L = 62;
    const hx = sx + lado * Math.sin(rad) * L;
    const hy = sy + Math.cos(rad) * L;
    const px = hx + lado * Math.sin(rad) * 120;
    const py = hy + Math.cos(rad) * 120;
    return (
      <g>
        <path d={`M ${sx} ${sy} Q ${(sx + hx) / 2 + lado * 8} ${(sy + hy) / 2} ${hx} ${hy}`} stroke={CONTORNO} strokeWidth={14} fill="none" strokeLinecap="round" />
        <path d={`M ${sx} ${sy} Q ${(sx + hx) / 2 + lado * 8} ${(sy + hy) / 2} ${hx} ${hy}`} stroke={color} strokeWidth={7} fill="none" strokeLinecap="round" />
        {puntero ? <line x1={hx} y1={hy} x2={px} y2={py} stroke={colorPuntero} strokeWidth={8} strokeLinecap="round" /> : null}
        {puntero ? <circle cx={px} cy={py} r={7} fill="#fff" stroke={CONTORNO} strokeWidth={3} /> : null}
        <circle cx={hx} cy={hy} r={13} fill={color} stroke={CONTORNO} strokeWidth={5} />
      </g>
    );
  };

  // Cejas y boca según expresión
  const cejas: Record<ExpresionChispa, [number, number]> = { feliz: [0, 0], sorprendido: [-10, 0], pensando: [-4, 12], preocupado: [2, -14], emocionado: [-8, 0] };
  const [cejaY, cejaRot] = cejas[expresion] ?? [0, 0];
  const bocaAbierta = expresion === 'sorprendido' ? 1 : Math.max(boca, expresion === 'emocionado' ? 0.6 : 0);

  const espejo = mirando === 'izq';
  return (
    <svg width={tam} height={tam * 1.3} viewBox="-40 -40 280 340" style={{ overflow: 'visible', transform: espejo ? 'scaleX(-1)' : undefined }}>
      <g transform={`translate(0 ${brinco})`}>
        {/* sombra */}
        <ellipse cx={100} cy={286 - brinco} rx={70} ry={12} fill="#0004" />
        {/* piernas */}
        <rect x={68} y={238} width={22} height={42} rx={11} fill={color} stroke={CONTORNO} strokeWidth={5} />
        <rect x={110} y={238} width={22} height={42} rx={11} fill={color} stroke={CONTORNO} strokeWidth={5} />
        {/* brazo de atrás */}
        {brazo(-1, brazoIzq, false)}
        {/* cuerpo */}
        <g transform={`translate(100 150) scale(${1 + respira * 0.004}, ${1 - respira * 0.004}) translate(-100 -150)`}>
          <path d="M 100 30 C 160 30 178 90 176 150 C 174 220 140 250 100 250 C 60 250 26 220 24 150 C 22 90 40 30 100 30 Z" fill={color} stroke={CONTORNO} strokeWidth={6} />
          {/* brillo */}
          <path d="M 62 62 C 72 50 88 46 98 46" stroke="#fff8" strokeWidth={8} fill="none" strokeLinecap="round" />
          {/* antena tipo chispa */}
          <path d="M 100 30 L 92 6 L 104 14 L 100 -10" stroke={CONTORNO} strokeWidth={5} fill="none" strokeLinejoin="round" />
          <circle cx={100} cy={-12} r={8} fill="#ff7a59" stroke={CONTORNO} strokeWidth={4} />
          {/* mejillas */}
          <ellipse cx={58} cy={132} rx={13} ry={8} fill="#ff8a7a88" />
          <ellipse cx={142} cy={132} rx={13} ry={8} fill="#ff8a7a88" />
          {/* ojos */}
          {[72, 128].map((x) => (
            <g key={x} transform={`translate(${x} 104) scale(1 ${parpadeo})`}>
              <ellipse cx={0} cy={0} rx={17} ry={expresion === 'sorprendido' ? 22 : 19} fill="#fff" stroke={CONTORNO} strokeWidth={4} />
              <circle cx={ojoX} cy={2} r={expresion === 'sorprendido' ? 7 : 9} fill={CONTORNO} />
              <circle cx={ojoX + 3} cy={-3} r={3} fill="#fff" />
            </g>
          ))}
          {/* cejas */}
          <line x1={58} y1={76 + cejaY} x2={86} y2={76 + cejaY} stroke={CONTORNO} strokeWidth={5} strokeLinecap="round" transform={`rotate(${cejaRot} 72 ${76 + cejaY})`} />
          <line x1={114} y1={76 + cejaY} x2={142} y2={76 + cejaY} stroke={CONTORNO} strokeWidth={5} strokeLinecap="round" transform={`rotate(${-cejaRot} 128 ${76 + cejaY})`} />
          {/* boca */}
          {expresion === 'preocupado' && bocaAbierta < 0.2
            ? <path d="M 84 160 Q 100 148 116 160" stroke={CONTORNO} strokeWidth={5} fill="none" strokeLinecap="round" />
            : expresion === 'pensando' && bocaAbierta < 0.2
              ? <path d="M 88 158 L 114 154" stroke={CONTORNO} strokeWidth={5} fill="none" strokeLinecap="round" />
              : <path d={`M 80 150 Q 100 ${160 + bocaAbierta * 26} 120 150 Q 100 ${156 + bocaAbierta * 6} 80 150 Z`} fill={bocaAbierta > 0.2 ? '#7a1f1f' : 'none'} stroke={CONTORNO} strokeWidth={5} strokeLinejoin="round" />}
        </g>
        {/* brazo de adelante */}
        {brazo(1, brazoDer, pose === 'senalar')}
        {pose === 'pensar' ? <circle cx={40} cy={30} r={10} fill="#fff" stroke={CONTORNO} strokeWidth={3} opacity={0.9} /> : null}
      </g>
    </svg>
  );
};
