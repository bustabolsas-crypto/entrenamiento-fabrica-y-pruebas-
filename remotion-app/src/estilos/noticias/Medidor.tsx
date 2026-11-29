/* Medidor — Medio círculo con aguja que se mueve a un valor (0 a 100), con zonas y etiquetas. */
import { useCurrentFrame, interpolate, Easing } from 'remotion';
import { EscenarioNoticias, tono, SANS, MONO } from './base';

interface Props { valor: number; texto?: string; detalle?: string; zonas?: string[]; titulo?: string; tono?: string; duracionFrames: number }

export const Medidor = ({ valor, texto, detalle, zonas = ['BAJO', 'MEDIO', 'ALTO'], titulo, tono: t, duracionFrames }: Props) => {
  const frame = useCurrentFrame();
  const c = tono(t);
  const p = interpolate(frame, [8, 46], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.out(Easing.back(1.6)) });
  const v = Math.max(0, Math.min(100, valor)) * p;
  const ang = -180 + (v / 100) * 180;
  const R = 330;
  const arco = (a0: number, a1: number) => {
    const r = (a: number) => [400 + R * Math.cos((a * Math.PI) / 180), 400 + R * Math.sin((a * Math.PI) / 180)];
    const [x0, y0] = r(a0); const [x1, y1] = r(a1);
    return `M ${x0} ${y0} A ${R} ${R} 0 0 1 ${x1} ${y1}`;
  };
  const colores = ['#4ade80', '#fbbf24', '#fb4d6d'];
  return (
    <EscenarioNoticias t={t} titulo={titulo} duracionFrames={duracionFrames}>
      <svg width={800} height={560} viewBox="0 0 800 560">
        {zonas.slice(0, 3).map((z, i) => {
          const a0 = -180 + i * 60; const a1 = a0 + 58;
          const am = ((a0 + a1) / 2) * (Math.PI / 180);
          return (
            <g key={i}>
              <path d={arco(a0, a1)} stroke={colores[i]} strokeWidth={34} fill="none" opacity={0.85} style={{ filter: `drop-shadow(0 0 10px ${colores[i]})` }} />
              <text x={400 + (R + 50) * Math.cos(am)} y={400 + (R + 50) * Math.sin(am)} textAnchor="middle" fill={colores[i]} fontFamily={SANS} fontWeight={800} fontSize={22} letterSpacing={2}>{z}</text>
            </g>
          );
        })}
        <line x1={400} y1={400} x2={400 + (R - 60) * Math.cos((ang * Math.PI) / 180)} y2={400 + (R - 60) * Math.sin((ang * Math.PI) / 180)} stroke="#fff" strokeWidth={12} strokeLinecap="round" style={{ filter: 'drop-shadow(0 0 10px #fff)' }} />
        <circle cx={400} cy={400} r={26} fill="#fff" />
        <text x={400} y={490} textAnchor="middle" fill="#fff" fontFamily={MONO} fontWeight={600} fontSize={64}>{texto ?? `${Math.round(v)}%`}</text>
        {detalle ? <text x={400} y={540} textAnchor="middle" fill={c.neon} fontFamily={SANS} fontWeight={700} fontSize={26} letterSpacing={2}>{detalle.toUpperCase()}</text> : null}
      </svg>
    </EscenarioNoticias>
  );
};
