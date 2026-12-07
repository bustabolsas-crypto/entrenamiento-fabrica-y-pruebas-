/* BarcoCorte: vista partida arriba/abajo del agua en el MISMO mar (MarAtardecer arriba). Abajo se ve el casco cortado
 * de un barco de ACERO (placas grises con remaches, fondo rojo, puente y chimenea): por dentro es hueco (aire).
 * carga: true pone contenedores en la cubierta (para barcos gigantes de carga).
 * momento: 'clavo'  → un clavo de acero cae y se hunde hasta el fondo con burbujas
 *          'hueco'  → el casco por dentro se ilumina: casi todo es aire
 *          'empuje' → flechas del agua empujan el casco hacia arriba
 *          'agua'   → aparece el bloque de agua que el barco aparta, con su placa (ej. "= peso del barco")
 * texto: placa de latón pegada al casco o al bloque de agua. */
import React from 'react';
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { MarAtardecer, PALETAS } from './MarAtardecer';
import { useT } from '../idioma';

type Props = {
  duracionFrames?: number;
  cuenta?: string;
  momento?: 'clavo' | 'hueco' | 'empuje' | 'agua' | 'pesa' | 'inunda'; // pesa: balanza en el muelle, 1 litro de acero contra 8 de agua; inunda: le entra agua y se hunde
  aguaDulce?: boolean; // río: se hunde un poco más que en el mar
  texto?: string;
  carga?: boolean;
  hora?: 'atardecer' | 'noche' | 'dia';
  cara?: boolean | 'feliz' | 'asustado' | 'sorprendido' | 'orgulloso'; // el barco es el PROTAGONISTA: ojos que parpadean y miran + boca (base 10: protagonista que actúa)
  mira?: number; // -1 izquierda … 1 derecha (a dónde miran los ojos)
};
const clamp = { extrapolateLeft: 'clamp' as const, extrapolateRight: 'clamp' as const };

export const BarcoCorte: React.FC<Props> = ({ duracionFrames = 120, momento = 'empuje', texto, carga = false, hora = 'atardecer', cara, mira = 0, aguaDulce = false }) => {
  const P = PALETAS[hora] ?? PALETAS.atardecer;
  const f = useCurrentFrame();
  const t = useT();
  const { width: W, height: H, fps } = useVideoConfig();
  const k = W / 1080;
  const D = duracionFrames;
  const agua = H * 0.42; // línea del agua
  const meceo = Math.sin(f / 16) * 5 * k;
  const cx = W * 0.56, ancho = 560 * k, calado = 230 * k;
  const casco = `M${cx - ancho / 2} ${agua - 70 * k} L${cx + ancho / 2} ${agua - 70 * k} L${cx + ancho / 2 - 70 * k} ${agua + calado} L${cx - ancho / 2 + 90 * k} ${agua + calado} Z`;
  const interior = `M${cx - ancho / 2 + 26 * k} ${agua - 50 * k} L${cx + ancho / 2 - 26 * k} ${agua - 50 * k} L${cx + ancho / 2 - 86 * k} ${agua + calado - 22 * k} L${cx - ancho / 2 + 110 * k} ${agua + calado - 22 * k} Z`;
  const lleno = momento === 'inunda' ? interpolate(f, [D * 0.1, D * 0.8], [0, 1], { ...clamp, easing: (t) => t * t }) : 0;
  const luz = momento === 'hueco' ? interpolate(f, [D * 0.1, D * 0.35], [0.4, 1], clamp) : momento === 'agua' || momento === 'empuje' ? 0.4 : momento === 'inunda' ? 0.4 * (1 - Math.min(1, lleno * 4)) : 0; // el aire de adentro se ve en todas las tomas (sin pasar por negro)
  // cuánto se hunde: con carga y en agua dulce más (se ve la física), y 'inunda' se va al fondo
  const hundimiento = (carga ? interpolate(f, [0, D * 0.5], [0, 45 * k], clamp) : 0) + (aguaDulce ? interpolate(f, [0, D * 0.5], [0, 35 * k], clamp) : 0) + lleno * 620 * k;
  const sAgua = momento === 'agua' ? spring({ frame: f - D * 0.15, fps, config: { damping: 14 } }) : 0;
  const clavoY = momento === 'clavo' ? interpolate(f, [D * 0.1, D * 0.75], [agua - 200 * k, H * 0.6], { ...clamp, easing: (t) => t * t * (3 - 2 * t) }) : 0;

  return (
    <AbsoluteFill style={{ overflow: 'hidden' }}>
      {/* arriba: el mismo mar al atardecer */}
      <AbsoluteFill style={{ clipPath: `inset(0 0 ${H - agua}px 0)` }}>
        <MarAtardecer duracionFrames={D} horizonte={0.36} hora={hora} />
      </AbsoluteFill>
      <svg width={W} height={H} style={{ position: 'absolute', inset: 0 }}>
        <defs>
          <linearGradient id="bcBajo" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0" stopColor={P.agua[0]} /><stop offset="0.5" stopColor={P.agua[1]} /><stop offset="1" stopColor={P.agua[2]} />
          </linearGradient>
          <linearGradient id="bcCasco" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#9aa4b4" /><stop offset="1" stopColor="#56606f" /></linearGradient>
          <clipPath id="bcFondo"><rect x={0} y={agua + 40 * k} width={W} height={H} /></clipPath>
        </defs>
        {/* abajo del agua */}
        <rect x={0} y={agua} width={W} height={H - agua} fill="url(#bcBajo)" />
        {Array.from({ length: 6 }).map((_, i) => (
          <polygon key={i} points={`${W * (0.1 + i * 0.17)},${agua} ${W * (0.16 + i * 0.17)},${agua} ${W * (0.05 + i * 0.17)},${H} ${W * (0.0 + i * 0.17)},${H}`} fill="#ffd9a0" opacity={0.05 + 0.03 * Math.sin(f / 20 + i)} />
        ))}
        <rect x={0} y={H * 0.7} width={W} height={H * 0.3} fill={P.agua[2]} />
        <path d={`M0 ${H * 0.7} Q${W * 0.3} ${H * 0.69} ${W * 0.6} ${H * 0.705} T${W} ${H * 0.7}`} stroke="#3a2a55" strokeWidth={6 * k} fill="none" />
        {/* fondo vivo (base 10: la mitad de abajo nunca vacía ni quieta): arena con dunas, rocas, algas que se mecen,
            peces que cruzan a distintas profundidades y burbujas que suben. Todo sale del frame (determinista). */}
        <path d={`M0 ${H * 0.86} Q${W * 0.2} ${H * 0.83} ${W * 0.42} ${H * 0.855} T${W * 0.8} ${H * 0.845} T${W} ${H * 0.86} L${W} ${H} L0 ${H} Z`} fill="#c9a26b" opacity={0.55} />
        <path d={`M0 ${H * 0.9} Q${W * 0.25} ${H * 0.875} ${W * 0.5} ${H * 0.895} T${W} ${H * 0.885} L${W} ${H} L0 ${H} Z`} fill="#a8824f" opacity={0.7} />
        {[[0.12, 0.88, 70], [0.3, 0.9, 46], [0.78, 0.875, 82], [0.92, 0.9, 50]].map(([x, y, r], i) => (
          <ellipse key={`roca${i}`} cx={W * x} cy={H * y} rx={r * k} ry={r * 0.6 * k} fill={i % 2 ? '#5b4a6b' : '#4a3d5c'} stroke="#2e2440" strokeWidth={3 * k} />
        ))}
        {[0.06, 0.2, 0.37, 0.55, 0.68, 0.86, 0.97].map((x, i) => {
          const alto = (150 + (i * 53) % 110) * k, mec = Math.sin(f / (18 + i * 3) + i) * 18 * k, base = H * (0.875 + (i % 3) * 0.012);
          return <path key={`alga${i}`} d={`M${W * x} ${base} Q${W * x + mec} ${base - alto * 0.5} ${W * x + mec * 1.6} ${base - alto}`} stroke={i % 2 ? '#2f9e6a' : '#3cb371'} strokeWidth={12 * k} fill="none" strokeLinecap="round" opacity={0.9} />;
        })}
        {[0, 1, 2, 3, 4, 5].map((i) => {
          const dir = i % 2 ? -1 : 1, vel = (1.6 + (i % 3) * 0.7) * k, y0 = H * (0.6 + (i % 4) * 0.055);
          const x0 = (((f * vel * 3 + i * 397) % (W + 400)) - 200) * 1;
          const x = dir > 0 ? x0 : W - x0, y = y0 + Math.sin(f / 12 + i) * 10 * k, t = (34 + (i % 3) * 10) * k;
          const col = ['#ffb347', '#ff7f6e', '#ffd166', '#7ee0c3', '#f4a261', '#90caf9'][i];
          return (
            <g key={`pez${i}`} transform={`translate(${x} ${y}) scale(${dir} 1)`} opacity={0.9}>
              <ellipse cx={0} cy={0} rx={t} ry={t * 0.55} fill={col} />
              <polygon points={`${-t * 0.9},0 ${-t * 1.6},${-t * 0.5} ${-t * 1.6},${t * 0.5}`} fill={col} transform={`rotate(${Math.sin(f / 4 + i) * 12} ${-t * 0.9} 0)`} />
              <circle cx={t * 0.5} cy={-t * 0.12} r={t * 0.12} fill="#1b1b2f" />
            </g>
          );
        })}
        {Array.from({ length: 10 }).map((_, i) => {
          const ciclo = 150 + (i % 4) * 40, t = (f + i * 37) % ciclo, x = W * (0.05 + ((i * 0.137) % 0.9)) + Math.sin((f + i * 11) / 9) * 8 * k;
          const y = H * 0.84 - (t / ciclo) * (H * 0.84 - agua - 30 * k);
          return <circle key={`burb${i}`} cx={x} cy={y} r={(5 + (i % 3) * 3) * k} fill="none" stroke="#d6f0ff" strokeWidth={2 * k} opacity={0.55} />;
        })}
        {/* bloque de agua apartada (momento 'agua') */}
        {sAgua > 0 && (
          <path d={casco} transform={`translate(${-W * 0.22 * sAgua} 0)`} fill="#7fc4ff" opacity={0.28 * sAgua} stroke="#bfe3ff" strokeWidth={4 * k} strokeDasharray={`${14 * k} ${10 * k}`} />
        )}
        {/* el barco de acero: casco cortado, fondo rojo, remaches, puente y chimenea */}
        <g transform={`translate(0 ${momento === 'pesa' ? H : meceo + hundimiento}) rotate(${lleno * 9} ${cx} ${agua})`}>
          {carga && [0, 1, 2].map((fila) => [0, 1, 2, 3, 4].map((c) => (
            <rect key={`${fila}-${c}`} x={cx - 250 * k + c * 66 * k} y={agua - 70 * k - (fila + 1) * 46 * k} width={62 * k} height={42 * k} rx={3 * k}
              fill={['#c0392b', '#2e86c1', '#d68910', '#1e8449', '#7d3c98'][(c + fila * 2) % 5]} stroke="#1c2330" strokeWidth={2 * k} />
          )))}
          <rect x={cx + 150 * k} y={agua - 330 * k} width={46 * k} height={110 * k} fill="#c0392b" />
          <rect x={cx + 150 * k} y={agua - 340 * k} width={46 * k} height={18 * k} fill="#1c2330" />
          <rect x={cx + 90 * k} y={agua - 230 * k} width={150 * k} height={160 * k} fill="#e8ecf0" stroke="#5a6372" strokeWidth={4 * k} />
          {!cara && [0, 1, 2].map((i) => <rect key={i} x={cx + 104 * k + i * 44 * k} y={agua - 214 * k} width={34 * k} height={26 * k} fill="#1f3550" />)}
          {cara && (() => {
            // cara en la cabina: dos ojos grandes que parpadean (cada ~3 s) y miran, cejas y boca según la emoción
            const exp = cara === true ? 'feliz' : cara;
            const parp = ((f + 17) % 95) < 4 ? 0.12 : 1;
            const ojoR = 30 * k, py = agua - 165 * k, mx = mira * 9 * k + Math.sin(f / 40) * 3 * k;
            const susto = exp === 'asustado' || exp === 'sorprendido';
            return (
              <g>
                {[cx + 130 * k, cx + 200 * k].map((ox, i) => (
                  <g key={i}>
                    <ellipse cx={ox} cy={py} rx={ojoR} ry={ojoR * parp * (susto ? 1.15 : 1)} fill="#ffffff" stroke="#1c2330" strokeWidth={4 * k} />
                    {parp > 0.5 && <circle cx={ox + mx} cy={py + 4 * k} r={(susto ? 9 : 13) * k} fill="#1c2330" />}
                    {parp > 0.5 && <circle cx={ox + mx + 4 * k} cy={py - 1 * k} r={4 * k} fill="#ffffff" />}
                    <line x1={ox - 24 * k} y1={py - ojoR - (susto ? 22 : 10) * k + (exp === 'orgulloso' ? (i ? -6 : 6) * k : 0)} x2={ox + 24 * k} y2={py - ojoR - (susto ? 22 : 10) * k + (exp === 'orgulloso' ? (i ? 6 : -6) * k : 0)} stroke="#1c2330" strokeWidth={6 * k} strokeLinecap="round" />
                  </g>
                ))}
                {susto
                  ? <ellipse cx={cx + 165 * k} cy={agua - 105 * k} rx={14 * k} ry={(18 + Math.sin(f / 3) * 3) * k} fill="#5a1f1f" stroke="#1c2330" strokeWidth={4 * k} />
                  : <path d={`M${cx + 135 * k} ${agua - 112 * k} Q${cx + 165 * k} ${agua - (exp === 'orgulloso' ? 92 : 84) * k} ${cx + 195 * k} ${agua - 112 * k}`} stroke="#1c2330" strokeWidth={6 * k} fill="none" strokeLinecap="round" />}
                {exp === 'asustado' && <path d={`M${cx + 236 * k} ${agua - 200 * k} q${8 * k} ${16 * k} 0 ${24 * k} q${-8 * k} ${-8 * k} 0 ${-24 * k}`} fill="#7fd3ff" transform={`translate(0 ${(f % 30) * 0.6 * k})`} />}
              </g>
            );
          })()}
          <path d={casco} fill="url(#bcCasco)" stroke="#2a313c" strokeWidth={5 * k} />
          <path d={casco} fill="#a8322a" clipPath="url(#bcFondo)" />
          <path d={interior} fill={luz > 0 ? '#f7e6c4' : '#1d2430'} opacity={luz > 0 ? 0.25 + 0.65 * luz : 0.85} />
          {lleno > 0 && (
            <g>
              <clipPath id="bcInterior"><path d={interior} /></clipPath>
              <rect x={cx - ancho / 2} y={agua + calado - (calado + 50 * k) * lleno} width={ancho} height={(calado + 50 * k) * lleno + 10} fill="#3d8bd9" opacity={0.85} clipPath="url(#bcInterior)" />
            </g>
          )}
          {Array.from({ length: 7 }).map((_, i) => {
            const x = cx - ancho / 2 + 50 * k + i * 76 * k;
            return (
              <g key={i}>
                <line x1={x} y1={agua - 68 * k} x2={x} y2={agua - 52 * k} stroke="#3c4452" strokeWidth={3 * k} />
                <circle cx={x + 18 * k} cy={agua - 60 * k} r={4 * k} fill="#d6dbe3" />
                <circle cx={x + 38 * k} cy={agua - 60 * k} r={4 * k} fill="#d6dbe3" />
              </g>
            );
          })}
          {luz > 0.3 && (
            <text x={cx} y={agua + calado * 0.45} textAnchor="middle" fontFamily="Inter, system-ui, sans-serif" fontWeight={900} fontSize={72 * k}
              fill="#1d4f8a" stroke="#ffffff" strokeWidth={10 * k} paintOrder="stroke" opacity={luz}>{t.aire}</text>
          )}
        </g>
        {/* flechas del agua empujando hacia arriba */}
        {momento === 'empuje' && [-0.3, -0.1, 0.1, 0.3].map((t, i) => {
          const s = interpolate(f, [D * (0.1 + i * 0.08), D * (0.3 + i * 0.08)], [0, 1], clamp);
          const x = cx + t * ancho, y0 = agua + calado + 190 * k, y1 = agua + calado + 30 * k;
          const yy = y0 - (y0 - y1) * s + Math.sin(f / 6 + i) * 4 * k;
          return (
            <g key={i} opacity={s}>
              <line x1={x} y1={y0} x2={x} y2={yy} stroke="#9fe0ff" strokeWidth={12 * k} strokeLinecap="round" />
              <polygon points={`${x - 26 * k},${yy + 10 * k} ${x + 26 * k},${yy + 10 * k} ${x},${yy - 30 * k}`} fill="#9fe0ff" />
            </g>
          );
        })}
        {/* clavo de acero que se hunde */}
        {momento === 'pesa' && (() => {
          // balanza: un cubo de acero (1 L) pesa como casi 8 cubos de agua
          const n = Math.min(8, Math.floor(interpolate(f, [D * 0.15, D * 0.7], [0, 8.99], clamp)));
          // inclinada hacia el acero; se va enderezando cubo por cubo y solo se nivela con el 8o (error real v11: se nivelaba vacía)
          const bx = W * 0.5, by = agua - 300 * k, inc = interpolate(spring({ frame: f - D * 0.15 - n * 2, fps, config: { damping: 12 } }) * n, [0, 8], [14, 0], clamp);
          const brazo = 200 * k, ang = (inc * Math.PI) / 180;
          const ly = by + Math.sin(ang) * brazo, ry = by - Math.sin(ang) * brazo;
          return (
            <g transform={`translate(${bx} ${agua}) scale(1.5) translate(${-bx} ${-agua})`}>
              <rect x={bx - 10 * k} y={by} width={20 * k} height={300 * k} fill="#5a4630" />
              <rect x={bx - 90 * k} y={by + 290 * k} width={180 * k} height={24 * k} rx={6 * k} fill="#3a2d1e" />
              <line x1={bx - brazo} y1={ly} x2={bx + brazo} y2={ry} stroke="#c9a24e" strokeWidth={12 * k} strokeLinecap="round" />
              <circle cx={bx} cy={by} r={18 * k} fill="#c9a24e" />
              {[[-1, ly], [1, ry]].map(([sg, y], i) => (
                <g key={i}>
                  <line x1={bx + sg * brazo} y1={y} x2={bx + sg * brazo - 70 * k} y2={y + 110 * k} stroke="#8d7a55" strokeWidth={3 * k} />
                  <line x1={bx + sg * brazo} y1={y} x2={bx + sg * brazo + 70 * k} y2={y + 110 * k} stroke="#8d7a55" strokeWidth={3 * k} />
                  <rect x={bx + sg * brazo - 90 * k} y={y + 108 * k} width={180 * k} height={14 * k} rx={7 * k} fill="#8d7a55" />
                </g>
              ))}
              <rect x={bx - brazo - 50 * k} y={ly + 8 * k} width={100 * k} height={100 * k} rx={6 * k} fill="#8b95a5" stroke="#3c4452" strokeWidth={5 * k} />
              <text x={bx - brazo} y={ly + 70 * k} textAnchor="middle" fontFamily="Inter, system-ui, sans-serif" fontWeight={900} fontSize={30 * k} fill="#1c2330">acero</text>
              {Array.from({ length: n }).map((_, i) => (
                <rect key={i} x={bx + brazo - 84 * k + (i % 4) * 42 * k} y={ry + 70 * k - Math.floor(i / 4) * 42 * k} width={38 * k} height={38 * k} rx={5 * k} fill="#4aa3df" stroke="#1d4f8a" strokeWidth={3 * k} />
              ))}
            </g>
          );
        })()}
        {momento === 'clavo' && (
          <g transform={`translate(${W * 0.2} ${clavoY}) rotate(${interpolate(f, [D * 0.1, D * 0.75], [10, 70], clamp)}) scale(3)`}>
            <rect x={-8 * k} y={-70 * k} width={16 * k} height={140 * k} fill="#9aa3b2" stroke="#4a5160" strokeWidth={3 * k} />
            <rect x={-26 * k} y={-80 * k} width={52 * k} height={14 * k} rx={4 * k} fill="#9aa3b2" stroke="#4a5160" strokeWidth={3 * k} />
            <polygon points={`${-8 * k},${70 * k} ${8 * k},${70 * k} 0,${96 * k}`} fill="#9aa3b2" />
          </g>
        )}
        {momento === 'clavo' && (() => {
          // salpicadura cuando el clavo entra al agua (el gancho tiene que verse fuerte)
          const tEntra = interpolate(clavoY, [agua - 40 * k, agua + 200 * k], [0, 1], clamp);
          if (tEntra <= 0 || tEntra >= 1) return null;
          return Array.from({ length: 14 }).map((_, i) => {
            const a = Math.PI * (0.15 + 0.7 * (i / 13)), r = 160 * k * Math.sin(tEntra * Math.PI);
            return <circle key={`s${i}`} cx={W * 0.2 - Math.cos(a) * r} cy={agua - Math.sin(a) * r * 0.9} r={(10 + (i % 3) * 5) * k} fill="#e8f6ff" opacity={1 - tEntra} />;
          });
        })()}
        {momento === 'clavo' && clavoY > agua && Array.from({ length: 6 }).map((_, i) => {
          const t = ((f / 18 + i / 6) % 1);
          return <circle key={i} cx={W * 0.2 + Math.sin(i * 3 + f / 5) * 18 * k} cy={clavoY - t * 220 * k} r={(5 + 5 * (1 - t)) * k} fill="none" stroke="#cfeaff" strokeWidth={2 * k} opacity={1 - t} />;
        })}
      </svg>
      {/* placa de latón (dentro de un objeto: el casco o el bloque de agua) */}
      {texto && (
        <div style={{ position: 'absolute', left: momento === 'agua' ? Math.max(W * 0.3, cx - W * 0.22 * sAgua) : momento === 'clavo' ? W * 0.2 : cx,
          top: momento === 'pesa' ? H * 0.12 : momento === 'clavo' ? Math.min(clavoY - 200 * k, H * 0.66) : momento === 'agua' ? agua + calado + 90 * k : agua + calado * 0.62, transform: 'translate(-50%,-50%)', padding: `${8 * k}px ${26 * k}px`,
          borderRadius: 14 * k, background: 'linear-gradient(180deg,#f6d58a,#a97a2c)', border: `${4 * k}px solid #6b4a14`, opacity: momento === 'agua' ? sAgua : 1,
          fontFamily: 'Inter, system-ui, sans-serif', fontWeight: 900, color: '#3a2406', fontSize: 50 * k, whiteSpace: 'nowrap' }}>
          {texto}
        </div>
      )}
    </AbsoluteFill>
  );
};
