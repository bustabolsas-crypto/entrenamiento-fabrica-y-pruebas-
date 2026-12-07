/* Cara — ojos que parpadean y miran + cejas + boca según la emoción, para volver PROTAGONISTA a un objeto
 * (la Luna, una boya, un planeta). Base 10: un protagonista que actúa en casi todas las tomas.
 * Se dibuja en un <svg> absoluto encima del objeto: cx, cy = centro de la cara; r = radio del objeto. */
import React from 'react';
import { useCurrentFrame, useVideoConfig } from 'remotion';

export type Emocion = 'feliz' | 'triste' | 'asustado' | 'sorprendido' | 'orgulloso' | 'dormido';
export const Cara: React.FC<{ cx: number; cy: number; r: number; exp?: Emocion | boolean; mira?: number; color?: string }> = ({ cx, cy, r, exp: e = 'feliz', mira = 0, color = '#1c2330' }) => {
  const f = useCurrentFrame();
  const { width: W, height: H } = useVideoConfig();
  const exp: Emocion = e === true ? 'feliz' : (e || 'feliz') as Emocion;
  const u = r / 100;
  const parp = exp === 'dormido' ? 0.08 : ((f + 11) % 97) < 4 ? 0.12 : 1;
  const susto = exp === 'asustado' || exp === 'sorprendido';
  const ojoR = 17 * u, oy = cy - 12 * u, mx = (mira * 6 + Math.sin(f / 37) * 2.5) * u;
  const cejaY = oy - ojoR - (susto ? 14 : 7) * u;
  const by = cy + 30 * u;
  return (
    <svg width={W} height={H} style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}>
      {[-1, 1].map((s) => {
        const ox = cx + s * 30 * u;
        const inclina = exp === 'triste' ? s * 7 * u : exp === 'orgulloso' ? s * -5 * u : 0;
        return (
          <g key={s}>
            <ellipse cx={ox} cy={oy} rx={ojoR} ry={ojoR * parp * (susto ? 1.15 : 1)} fill="#ffffff" stroke={color} strokeWidth={3.5 * u} />
            {parp > 0.5 && <circle cx={ox + mx} cy={oy + 3 * u + (exp === 'triste' ? 3 * u : 0)} r={(susto ? 5.5 : 8) * u} fill={color} />}
            {parp > 0.5 && <circle cx={ox + mx + 2.5 * u} cy={oy} r={2.5 * u} fill="#ffffff" />}
            <line x1={ox - 15 * u} y1={cejaY - inclina} x2={ox + 15 * u} y2={cejaY + inclina} stroke={color} strokeWidth={4.5 * u} strokeLinecap="round" />
          </g>
        );
      })}
      {susto
        ? <ellipse cx={cx} cy={by} rx={9 * u} ry={(12 + Math.sin(f / 3) * 2) * u} fill="#5a1f1f" stroke={color} strokeWidth={3.5 * u} />
        : exp === 'triste'
          ? <path d={`M${cx - 18 * u} ${by + 6 * u} Q${cx} ${by - 10 * u} ${cx + 18 * u} ${by + 6 * u}`} stroke={color} strokeWidth={4.5 * u} fill="none" strokeLinecap="round" />
          : <path d={`M${cx - 20 * u} ${by - 4 * u} Q${cx} ${by + (exp === 'orgulloso' ? 12 : 16) * u} ${cx + 20 * u} ${by - 4 * u}`} stroke={color} strokeWidth={4.5 * u} fill="none" strokeLinecap="round" />}
      {exp === 'feliz' && [-1, 1].map((s) => <ellipse key={s} cx={cx + s * 48 * u} cy={cy + 18 * u} rx={9 * u} ry={5 * u} fill="#ff8fa3" opacity={0.5} />)}
      {exp === 'triste' && <path d={`M${cx + 36 * u} ${oy + 14 * u} q${4 * u} ${8 * u} 0 ${12 * u} q${-4 * u} ${-4 * u} 0 ${-12 * u}`} fill="#7fd3ff" transform={`translate(0 ${(f % 40) * 0.5 * u})`} />}
    </svg>
  );
};
