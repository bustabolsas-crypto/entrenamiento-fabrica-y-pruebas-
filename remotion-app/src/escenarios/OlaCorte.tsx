/* OlaCorte: el mar cortado de lado para ver CÓMO se mueve una ola (mundo "mar", mismo cielo que MarAtardecer).
 * momento:
 *   'viento'   → el viento sopla sobre el agua lisa y van creciendo las olitas
 *   'circulos' → corte bajo el agua: cada gotita da vueltas en su lugar (la ola avanza, el agua no); una boya sube y baja sin avanzar
 *   'orilla'   → la ola llega a la playa: el fondo sube, la ola se hace alta y la cresta se va adelantando
 *   'rompe'    → primer plano de la cresta que se adelanta, se enrosca y revienta en espuma
 *   'gigante'  → ola enorme junto a un faro para dar escala (placa con la altura)
 * texto: placa dentro de la escena (ej. "26 m"). Todo sale de useCurrentFrame(). */
import React from 'react';
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from 'remotion';
import { PALETAS } from './MarAtardecer';

type Props = {
  duracionFrames?: number;
  cuenta?: string;
  momento?: 'viento' | 'circulos' | 'orilla' | 'rompe' | 'gigante';
  texto?: string;
  hora?: 'atardecer' | 'dia' | 'noche';
};
const clamp = { extrapolateLeft: 'clamp' as const, extrapolateRight: 'clamp' as const };

export const OlaCorte: React.FC<Props> = ({ duracionFrames = 120, momento = 'circulos', texto, hora = 'dia' }) => {
  const f = useCurrentFrame();
  const { width: W, height: H } = useVideoConfig();
  const k = W / 1080;
  const P = PALETAS[hora] ?? PALETAS.dia;
  const D = duracionFrames;
  const t = f / 30;
  const nivel = H * 0.42; // superficie del agua en reposo
  const lam = W * 0.55, kk = (2 * Math.PI) / lam, w = 2.2;
  // altura de la ola según el momento
  const A = momento === 'viento' ? interpolate(f, [0, D], [4, 46], clamp) * k : momento === 'gigante' ? 0 : 60 * k;
  const ola = (x: number, amp = A) => nivel - amp * Math.cos(kk * x - w * t);

  // superficie (path) para viento/circulos
  const sup = (amp: number) => {
    let d = `M0 ${H}`;
    for (let x = 0; x <= W; x += 12) d += ` L${x} ${ola(x, amp) + (momento === 'viento' ? Math.sin(x / 23 + t * 6) * 3 * k * (amp / (46 * k)) : 0)}`;
    return d + ` L${W} ${H} Z`;
  };

  // orilla: fondo que sube hacia la izquierda... la ola viene de la derecha y rompe a la izquierda
  const fondoY = (x: number) => interpolate(x, [0, W * 0.55, W], [nivel + 40 * k, nivel + 380 * k, H * 0.68], clamp);
  const orillaPath = () => {
    const p = interpolate(f, [0, D * 0.9], [0, 1], clamp);
    const cx = interpolate(p, [0, 1], [W * 0.8, W * 0.2]); // cresta avanzando hacia la playa
    const prof = fondoY(cx) - nivel;
    const alto = interpolate(prof, [40 * k, 380 * k], [340, 90], clamp) * k; // menos fondo → más alta
    const adelanto = interpolate(prof, [40 * k, 380 * k], [170, 0], clamp) * k; // la cresta se adelanta
    let d = `M${W} ${H} L${W} ${nivel}`;
    for (let x = W; x >= 0; x -= 10) {
      const u = (x - cx) / (200 * k);
      const g = Math.exp(-u * u);
      d += ` L${x - g * adelanto} ${nivel - g * alto}`;
    }
    return { d: d + ` L0 ${H} Z`, cx, alto, adelanto };
  };


  // vida del fondo de arena (7 dic: la mitad de abajo quedaba vacía): capas de arena, algas que se mecen, conchas,
  // estrellas de mar, piedras, un cangrejito que camina y burbujas. yAt(x) = altura de la arena en x.
  const vidaArena = (yAt: (x: number) => number) => (
    <g>
      {[0.12, 0.24, 0.36].map((q, i) => <path key={`capa${i}`} d={`M0 ${yAt(0) + H * q} Q${W * 0.5} ${yAt(W * 0.5) + H * q - 30 * k} ${W} ${yAt(W) + H * q}`} stroke="#c9a565" strokeWidth={10 * k} fill="none" opacity={0.6} />)}
      {[0.08, 0.3, 0.55, 0.78, 0.93].map((x, i) => {
        const bx = W * x, by = yAt(bx) + 6 * k, mec = Math.sin(f / (16 + i * 3) + i) * 16 * k, alto = (120 + (i * 37) % 70) * k;
        return <path key={`alga${i}`} d={`M${bx} ${by} Q${bx + mec} ${by - alto / 2} ${bx + mec * 1.6} ${by - alto}`} stroke={i % 2 ? '#2f9e44' : '#40c057'} strokeWidth={12 * k} fill="none" strokeLinecap="round" />;
      })}
      {[[0.18, '#ff8fa3'], [0.66, '#ffb347'], [0.88, '#ff7f6e']].map(([x, c], i) => {
        const sx = W * (x as number), sy = yAt(sx) + 60 * k;
        return <path key={`est${i}`} transform={`translate(${sx} ${sy}) scale(${1.3 * k}) rotate(${i * 20})`} d="M 0 -24 L 7 -8 L 24 -7 L 11 4 L 15 22 L 0 12 L -15 22 L -11 4 L -24 -7 L -7 -8 Z" fill={c as string} />;
      })}
      {[0.42, 0.72].map((x, i) => { const cx = W * x, cy = yAt(cx) + 110 * k; return <path key={`con${i}`} d={`M${cx - 26 * k} ${cy} Q${cx} ${cy - 44 * k} ${cx + 26 * k} ${cy} Z`} fill="#fff1dc" />; })}
      {[0.03, 0.6].map((x, i) => { const cx = W * x, cy = yAt(cx) + 20 * k; return <ellipse key={`pie${i}`} cx={cx} cy={cy} rx={70 * k} ry={34 * k} fill="#8d8d8d" />; })}
      {(() => { const cx = W * (0.15 + ((f * 1.2) % (W * 0.7)) / W), cy = yAt(cx) + 150 * k, pata = Math.sin(f / 3) * 6 * k; return (
        <g>
          <ellipse cx={cx} cy={cy} rx={34 * k} ry={22 * k} fill="#e8590c" />
          {[-1, 1].map((sg) => <g key={sg}><line x1={cx + sg * 24 * k} y1={cy} x2={cx + sg * 46 * k} y2={cy + 18 * k + pata * sg} stroke="#e8590c" strokeWidth={6 * k} /><circle cx={cx + sg * 40 * k} cy={cy - 26 * k} r={10 * k} fill="#e8590c" /></g>)}
          <circle cx={cx - 8 * k} cy={cy - 22 * k} r={5 * k} fill="#111" /><circle cx={cx + 8 * k} cy={cy - 22 * k} r={5 * k} fill="#111" />
        </g>
      ); })()}
    </g>
  );

  const sol = { x: W * 0.78, y: H * 0.12 };

  return (
    <AbsoluteFill style={{ overflow: 'hidden', background: `linear-gradient(180deg,${P.cielo[0]} 0%,${P.cielo[1]} 25%,${P.cielo[2]} 38%,${P.cielo[3]} 42%)` }}>
      <div style={{ position: 'absolute', left: sol.x - 80 * k, top: sol.y - 80 * k, width: 160 * k, height: 160 * k, borderRadius: '50%',
        background: `radial-gradient(circle,#fff 0%,${P.sol} 55%,${P.halo} 100%)`, boxShadow: `0 0 ${120 * k}px ${P.halo}` }} />
      <svg width={W} height={H} style={{ position: 'absolute', inset: 0 }}>
        <defs>
          <linearGradient id="ocAgua" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0" stopColor={P.agua[0]} /><stop offset="0.45" stopColor={P.agua[1]} /><stop offset="1" stopColor={P.agua[2]} />
          </linearGradient>
        </defs>
        {/* vida del cielo y del horizonte (7 dic, Marcelo: "se ve muy vacía, solo figuras moviéndose"): nubes que pasan,
            gaviotas y una islita con palmeras en el horizonte. Va detrás de la ola. */}
        {Array.from({ length: 4 }).map((_, i) => {
          const x = ((f * (0.5 + i * 0.15) + i * 330) % (W + 500)) - 250, y = H * (0.06 + (i % 3) * 0.06);
          return (
            <g key={`nube${i}`} transform={`translate(${x} ${y}) scale(${(0.8 + (i % 2) * 0.5) * k})`} opacity={0.92}>
              <ellipse cx={0} cy={0} rx={90} ry={34} fill="#ffffff" /><ellipse cx={-50} cy={8} rx={60} ry={28} fill="#ffffff" />
              <ellipse cx={45} cy={-16} rx={62} ry={40} fill="#ffffff" /><ellipse cx={0} cy={18} rx={120} ry={18} fill="#eef6ff" />
            </g>
          );
        })}
        {Array.from({ length: 3 }).map((_, i) => {
          const x = ((f * (1.4 + i * 0.3) + i * 400) % (W + 200)) - 100, y = H * (0.2 + i * 0.03) + Math.sin(f / 9 + i) * 10 * k, a = Math.sin(f / 4 + i) * 10 * k;
          return <path key={`gav${i}`} d={`M${x - 24 * k} ${y + a * 0.3} Q${x - 11 * k} ${y - 13 * k - a} ${x} ${y} Q${x + 11 * k} ${y - 13 * k - a} ${x + 24 * k} ${y + a * 0.3}`} fill="none" stroke="#2b3a55" strokeWidth={5 * k} strokeLinecap="round" />;
        })}
        {momento !== 'gigante' && (
          <g transform={`translate(${W * 0.12} ${nivel - 6 * k})`}>
            <ellipse cx={0} cy={0} rx={150 * k} ry={30 * k} fill="#e9c98f" />
            {[-40, 30].map((x, i) => (
              <g key={i} transform={`translate(${x * k} ${-10 * k}) scale(${k * (i ? 0.8 : 1)})`}>
                <path d={`M -6 0 Q 0 -90 ${14 + Math.sin(f / 25 + i) * 4} -170 L ${24 + Math.sin(f / 25 + i) * 4} -168 Q 8 -90 6 0 Z`} fill="#8a5a35" />
                {[-50, -10, 30, 80, 130].map((a, j) => <path key={j} transform={`translate(${18 + Math.sin(f / 25 + i) * 4} -168) rotate(${a + Math.sin(f / 20 + j) * 5})`} d="M 0 0 Q 40 -24 90 6 Q 46 -4 0 8 Z" fill={j % 2 ? '#2f9e44' : '#40c057'} />)}
              </g>
            ))}
          </g>
        )}

        {momento === 'viento' && (
          <>
            {Array.from({ length: 9 }).map((_, i) => {
              const y = H * (0.18 + (i % 3) * 0.06), x = ((t * 420 + i * 260) % (W + 400)) - 200;
              return <path key={i} d={`M${x} ${y} q${60 * k} ${-24 * k} ${140 * k} 0 t${140 * k} 0`} stroke="#ffffff" strokeWidth={8 * k} fill="none" strokeLinecap="round" opacity={0.75} />;
            })}
            <path d={sup(A)} fill="url(#ocAgua)" />
          </>
        )}

        {momento === 'circulos' && (
          <>
            <path d={sup(A)} fill="url(#ocAgua)" />
            {/* gotitas a distintas profundidades: cada una gira en su lugar, más chico entre más hondo */}
            {[0.25, 0.45, 0.65, 0.85].map((cxf, j) => [0, 1, 2].map((fila) => {
              const x0 = W * cxf, y0 = nivel + (70 + fila * 150) * k, r = A * Math.exp(-kk * (y0 - nivel));
              const fase = kk * x0 - w * t;
              const px = x0 + r * Math.sin(fase), py = y0 - r * Math.cos(fase);
              return (
                <g key={`${j}-${fila}`}>
                  <circle cx={x0} cy={y0} r={r} fill="none" stroke="#ffffff" strokeWidth={3 * k} strokeDasharray={`${8 * k} ${8 * k}`} opacity={0.6} />
                  <circle cx={px} cy={py} r={14 * k} fill="#ffd27a" stroke="#7a4a10" strokeWidth={3 * k} />
                </g>
              );
            }))}
            {/* boya: sube y baja, pero no avanza */}
            {(() => {
              const bx = W * 0.5, by = ola(bx);
              return (
                <g transform={`translate(${bx} ${by})`}>
                  <rect x={-8 * k} y={-150 * k} width={16 * k} height={110 * k} fill="#333" />
                  <path d={`M${-60 * k} ${-40 * k} L${60 * k} ${-40 * k} L${40 * k} ${20 * k} L${-40 * k} ${20 * k} Z`} fill="#e63946" />
                  <rect x={-60 * k} y={-60 * k} width={120 * k} height={22 * k} fill="#ffffff" />
                  <circle cx={0} cy={-160 * k} r={14 * k} fill="#ffd27a" opacity={0.5 + 0.5 * Math.sin(t * 6)} />
                </g>
              );
            })()}
            {/* la ola sí avanza: flecha que viaja con la cresta */}
            {(() => {
              const xc = ((w * t) / kk) % lam;
              return [xc, xc + lam].map((x, i) => x < W - 60 * k && (
                <g key={i}>
                  <line x1={x - 60 * k} y1={nivel - A - 70 * k} x2={x + 60 * k} y2={nivel - A - 70 * k} stroke="#ffffff" strokeWidth={8 * k} strokeLinecap="round" />
                  <polygon points={`${x + 80 * k},${nivel - A - 70 * k} ${x + 50 * k},${nivel - A - 90 * k} ${x + 50 * k},${nivel - A - 50 * k}`} fill="#ffffff" />
                </g>
              ));
            })()}
          </>
        )}

        {momento === 'orilla' && (() => {
          const o = orillaPath();
          let fondo = `M0 ${H}`;
          for (let x = 0; x <= W; x += 20) fondo += ` L${x} ${fondoY(x)}`;
          return (
            <>
              <path d={o.d} fill="url(#ocAgua)" />
              <path d={fondo + ` L${W} ${H} Z`} fill="#d8b77a" />
              <path d={fondo} stroke="#b08a4a" strokeWidth={6 * k} fill="none" />
              {vidaArena(fondoY)}
              {/* espuma en la cresta cuando ya se adelanta */}
              {o.adelanto > 50 * k && Array.from({ length: 10 }).map((_, i) => (
                <circle key={i} cx={o.cx - o.adelanto + Math.sin(i * 2 + t * 8) * 30 * k} cy={nivel - o.alto + (i % 4) * 14 * k} r={(10 + (i % 3) * 6) * k} fill="#ffffff" opacity={0.85} />
              ))}

            </>
          );
        })()}

        {momento === 'rompe' && (() => {
          // primer plano: la cresta se adelanta, se enrosca y revienta
          const p = interpolate(f, [0, D * 0.85], [0, 1], clamp);
          const cx = W * 0.55, base = H * 0.55, alto = 360 * k;
          const lean = interpolate(p, [0, 0.6, 1], [0, 220, 300]) * k;
          const caida = interpolate(p, [0.55, 1], [0, 1], clamp);
          const labio = { x: cx - lean, y: base - alto + caida * 260 * k };
          return (
            <>
              <path d={`M${W} ${H} L${W} ${base} C${cx + 260 * k} ${base} ${cx + 60 * k} ${base - alto} ${labio.x + 60 * k} ${base - alto - 10 * k}
                Q${labio.x - 40 * k} ${base - alto + 20 * k} ${labio.x} ${labio.y} Q${labio.x + 120 * k} ${labio.y - 40 * k} ${cx - 40 * k} ${base} L0 ${base + 60 * k} L0 ${H} Z`} fill="url(#ocAgua)" />
              <rect x={0} y={H * 0.68} width={W} height={H * 0.32} fill="#d8b77a" />
              {vidaArena(() => H * 0.68)}
              {caida > 0 && Array.from({ length: 22 }).map((_, i) => {
                const a = (i / 22) * Math.PI * 2, r = (40 + 160 * caida) * k * (0.5 + 0.5 * Math.abs(Math.sin(i * 7)));
                return <circle key={i} cx={labio.x + Math.cos(a) * r} cy={Math.min(base + 40 * k, labio.y + Math.sin(a) * r * 0.6)} r={(14 + (i % 4) * 8) * k * caida} fill="#ffffff" opacity={0.9} />;
              })}
            </>
          );
        })()}

        {momento === 'gigante' && (() => {
          const p = interpolate(f, [0, D], [0, 1], clamp);
          const alto = 700 * k, cx = interpolate(p, [0, 1], [W * 0.95, W * 0.62]);
          let d = `M${W} ${H} L${W} ${nivel}`;
          for (let x = W; x >= 0; x -= 10) { const u = (x - cx) / (230 * k); d += ` L${x} ${nivel - alto * Math.exp(-u * u)}`; }
          return (
            <>
              {/* faro de 26 m para comparar (8 pisos) */}
              <g transform={`translate(${W * 0.2} ${nivel + 40 * k}) scale(1.3, 0.62)`}>
                {/* faro de unos 17 m: la ola de 26 m le saca 1.5 veces */}
                <polygon points={`${-50 * k},0 ${50 * k},0 ${30 * k},${-alto} ${-30 * k},${-alto}`} fill="#f2ead8" />
                {[0.25, 0.55, 0.85].map((q, i) => <rect key={i} x={-46 * k + 16 * k * q} y={-alto * q - 18 * k} width={92 * k - 32 * k * q} height={36 * k} fill="#c0392b" />)}
                <rect x={-36 * k} y={-alto - 50 * k} width={72 * k} height={50 * k} fill="#ffe9a8" />
              </g>
              <path d={d + ` L0 ${H} Z`} fill="url(#ocAgua)" />
              {/* surfista en la cara de la ola, para la escala */}
              <g transform={`translate(${cx + 150 * k} ${nivel - alto * 0.55}) rotate(-25) scale(3)`}>
                <ellipse cx={0} cy={10 * k} rx={40 * k} ry={7 * k} fill="#ffd27a" />
                <line x1={-6 * k} y1={4 * k} x2={0} y2={-30 * k} stroke="#111" strokeWidth={7 * k} strokeLinecap="round" />
                <line x1={6 * k} y1={4 * k} x2={0} y2={-30 * k} stroke="#111" strokeWidth={7 * k} strokeLinecap="round" />
                <line x1={0} y1={-30 * k} x2={0} y2={-58 * k} stroke="#111" strokeWidth={8 * k} strokeLinecap="round" />
                <line x1={-22 * k} y1={-46 * k} x2={22 * k} y2={-46 * k} stroke="#111" strokeWidth={6 * k} strokeLinecap="round" />
                <circle cx={0} cy={-68 * k} r={9 * k} fill="#111" />
              </g>
              {Array.from({ length: 12 }).map((_, i) => <circle key={i} cx={cx - 60 * k + Math.sin(i * 3 + t * 5) * 70 * k} cy={nivel - alto + (i % 3) * 18 * k} r={(14 + (i % 4) * 7) * k} fill="#ffffff" opacity={0.9} />)}
            </>
          );
        })()}
      </svg>
      {texto && (
        <div style={{ position: 'absolute', left: W * 0.5, top: H * 0.24, transform: 'translate(-50%,-50%)', padding: `${10 * k}px ${30 * k}px`, borderRadius: 16 * k,
          background: 'linear-gradient(180deg,#f6d58a,#a97a2c)', border: `${4 * k}px solid #6b4a14`, fontFamily: 'Inter, system-ui, sans-serif', fontWeight: 900,
          fontSize: 50 * k, color: '#3a2406', whiteSpace: 'nowrap', boxShadow: `0 ${8 * k}px ${20 * k}px rgba(0,0,0,0.35)` }}>
          {texto}
        </div>
      )}
    </AbsoluteFill>
  );
};
