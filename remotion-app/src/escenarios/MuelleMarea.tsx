/* MuelleMarea: un muelle de madera en el MISMO mar (MarAtardecer de fondo) con una regla de marea pintada en un poste.
 * El agua de enfrente sube y baja; la regla dice cuánto (el número va en el poste, no flotando). Una lancha amarrada sube y baja con ella.
 * Para mareas, la Luna, el mar subiendo. marea: 'normal' (sube y baja fuerte) | 'tercio' (casi nada: sin Luna).
 * animales: true → cangrejos caminando en el muelle y peces que saltan con la luz de la Luna.
 * Todo sale de useCurrentFrame(). */
import React from 'react';
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from 'remotion';
import { MarAtardecer } from './MarAtardecer';

type Props = {
  duracionFrames?: number;
  cuenta?: string;
  hora?: 'atardecer' | 'noche' | 'dia';
  luna?: boolean | 'se-va';
  caraLuna?: boolean | 'feliz' | 'triste' | 'asustado' | 'sorprendido' | 'orgulloso' | 'dormido';
  marea?: 'normal' | 'tercio' | 'cae'; // cae: empieza normal y se encoge a un tercio (la Luna se va)
  charcas?: boolean; // rocas con charcas de marea en primer plano que se secan, con un cangrejo
  etiqueta?: string; // placa en lo alto del poste, ej. "marea alta"
  animales?: boolean;
};

export const MuelleMarea: React.FC<Props> = ({ duracionFrames = 120, hora = 'noche', luna, marea = 'normal', etiqueta, animales = false, charcas = false, caraLuna }) => {
  const f = useCurrentFrame();
  const { width: W, height: H } = useVideoConfig();
  const k = W / 1080;
  const amp = (marea === 'tercio' ? 0.33 : marea === 'cae' ? interpolate(f, [0, duracionFrames * 0.8], [1, 0.33], { extrapolateRight: 'clamp' }) : 1) * 150 * k;
  // un ciclo de marea "acelerado" por escena: baja → sube
  const fase = interpolate(f, [0, duracionFrames], [-Math.PI / 2, Math.PI * 1.1]);
  const base = H * 0.6;
  const nivel = base - Math.sin(fase) * amp; // y de la superficie del agua de enfrente
  const rango = marea === 'tercio' || (marea === 'cae' && f > duracionFrames * 0.6) ? '1.3 m' : '4 m'; // cuánto sube y baja (lo que se compara)
  const posteX = W * 0.6;
  const reglaTop = base - 220 * k, reglaBot = base + 180 * k;
  const ola = (x: number) => Math.sin(x / (60 * k) + f / 8) * 8 * k;
  const puntos = Array.from({ length: 28 }, (_, i) => { const x = (i / 27) * W; return `${x.toFixed(1)},${(nivel + ola(x)).toFixed(1)}`; });

  return (
    <AbsoluteFill style={{ overflow: 'hidden' }}>
      <MarAtardecer duracionFrames={duracionFrames} hora={hora} horizonte={0.5} luna={luna} caraLuna={caraLuna} />
      <svg width={W} height={H} style={{ position: 'absolute', inset: 0 }}>
        <defs>
          <linearGradient id="mmAgua" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0" stopColor={hora === 'noche' ? '#2a3170' : '#7a3a6e'} stopOpacity={0.92} />
            <stop offset="1" stopColor={hora === 'noche' ? '#141d55' : '#2a1748'} stopOpacity={1} />
          </linearGradient>
          <linearGradient id="mmMadera" x1="0" x2="1"><stop offset="0" stopColor="#6b4220" /><stop offset="1" stopColor="#3a2412" /></linearGradient>
        </defs>
        {/* postes del muelle (detrás del agua de enfrente) */}
        {[0.48, 0.6, 0.72, 0.84].map((x, i) => (
          <rect key={i} x={W * x - 18 * k} y={base - H * 0.14} width={36 * k} height={H * 0.44} fill="url(#mmMadera)" />
        ))}
        {/* tablas del muelle */}
        <rect x={W * 0.44} y={base - H * 0.15} width={W * 0.46} height={34 * k} fill="#7a4c26" />
        <rect x={W * 0.44} y={base - H * 0.15} width={W * 0.46} height={6 * k} fill="#b07a45" />
        {/* regla de marea pintada en el poste */}
        <rect x={posteX - 34 * k} y={reglaTop} width={68 * k} height={reglaBot - reglaTop} fill="#f2ead8" stroke="#3a2412" strokeWidth={3 * k} />
        {Array.from({ length: 9 }).map((_, i) => {
          const y = reglaBot - i * 50 * k;
          return (
            <g key={i}>
              <line x1={posteX - 34 * k} y1={y} x2={posteX - (i % 2 ? 14 : 2) * k} y2={y} stroke="#c0392b" strokeWidth={4 * k} />
              {i % 2 === 0 && <text x={posteX + 4 * k} y={y + 10 * k} fontFamily="Inter, system-ui, sans-serif" fontWeight={900} fontSize={26 * k} fill="#3a2412">{i / 2}</text>}
            </g>
          );
        })}
        {/* lancha amarrada que sube y baja con el agua */}
        <g transform={`translate(${W * 0.22} ${nivel - 30 * k + ola(W * 0.22)}) rotate(${Math.sin(f / 12) * 3})`}>
          <path d={`M${-120 * k} 0 L${120 * k} 0 L${90 * k} ${50 * k} L${-90 * k} ${50 * k} Z`} fill="#c0392b" stroke="#5a1a14" strokeWidth={4 * k} />
          <rect x={-120 * k} y={-6 * k} width={240 * k} height={10 * k} fill="#f2ead8" />
          <line x1={100 * k} y1={0} x2={W * 0.48 - W * 0.22} y2={base - H * 0.15 - nivel + 30 * k} stroke="#d9b27a" strokeWidth={4 * k} />
        </g>
        {/* cangrejos que caminan de lado sobre las tablas del muelle */}
        {animales && [0, 1, 2].map((i) => {
          const x = W * [0.36, 0.8, 0.9][i] + Math.sin(f / (18 + i * 5) + i * 2) * 20 * k;
          const y = base - H * 0.15;
          const paso = Math.sin(f / 3 + i) * 5 * k;
          return (
            <g key={`c${i}`} transform={`translate(${x} ${y}) scale(1.8)`}>
              {[-1, 1].map((l) => [0, 1, 2].map((p) => (
                <line key={`${l}${p}`} x1={l * 14 * k} y1={-10 * k} x2={l * (30 + p * 6) * k} y2={(p % 2 ? paso : -paso) - 2 * k} stroke="#e0533a" strokeWidth={4 * k} />
              )))}
              <ellipse cx={0} cy={-16 * k} rx={24 * k} ry={15 * k} fill="#e0533a" />
              {[-1, 1].map((l) => <circle key={l} cx={l * 30 * k} cy={-30 * k} r={9 * k} fill="#e0533a" />)}
              {[-1, 1].map((l) => <circle key={`o${l}`} cx={l * 8 * k} cy={-32 * k} r={4 * k} fill="#fff" />)}
            </g>
          );
        })}
        {/* peces que saltan con la luz */}
        {animales && [0, 1].map((i) => {
          const per = 50 + i * 14, t = ((f + i * 25) % per) / per;
          if (t > 0.6) return null;
          const u = t / 0.6;
          const x0 = W * (0.15 + i * 0.2);
          const x = x0 + u * 160 * k, y = nivel - Math.sin(u * Math.PI) * 170 * k;
          const ang = Math.cos(u * Math.PI) * -40;
          return (
            <g key={`p${i}`} transform={`translate(${x} ${y}) rotate(${-ang}) scale(1.8)`}>
              <ellipse cx={0} cy={0} rx={34 * k} ry={13 * k} fill="#cfd8ff" />
              <polygon points={`${-30 * k},0 ${-54 * k},${-16 * k} ${-54 * k},${16 * k}`} fill="#cfd8ff" />
              <circle cx={20 * k} cy={-3 * k} r={3 * k} fill="#10142f" />
            </g>
          );
        })}
        {/* agua de enfrente: tapa la parte de abajo de postes y regla */}
        <polygon points={`0,${H} ${puntos.join(' ')} ${W},${H}`} fill="url(#mmAgua)" />
        <polyline points={puntos.join(' ')} fill="none" stroke="#ffffff" strokeOpacity={0.5} strokeWidth={4 * k} />
        {/* fondo vivo bajo el muelle (base 10: la parte de abajo nunca vacía ni quieta): arena, rocas, algas que se mecen,
            peces que cruzan y burbujas. Va debajo de las charcas y no tapa la regla. */}
        <path d={`M0 ${H * 0.87} Q${W * 0.2} ${H * 0.845} ${W * 0.42} ${H * 0.865} T${W * 0.8} ${H * 0.855} T${W} ${H * 0.87} L${W} ${H} L0 ${H} Z`} fill="#6b6a8f" opacity={0.75} />
        <path d={`M0 ${H * 0.91} Q${W * 0.25} ${H * 0.89} ${W * 0.5} ${H * 0.905} T${W} ${H * 0.895} L${W} ${H} L0 ${H} Z`} fill="#55547a" />
        {[[0.1, 0.89, 70], [0.32, 0.905, 44], [0.76, 0.885, 80], [0.93, 0.905, 48]].map(([x, y, r], i) => (
          <ellipse key={`roca${i}`} cx={W * x} cy={H * y} rx={r * k} ry={r * 0.6 * k} fill={i % 2 ? '#3f3d5e' : '#35334f'} />
        ))}
        {[0.05, 0.19, 0.36, 0.53, 0.67, 0.84, 0.97].map((x, i) => {
          const alto = (140 + (i * 53) % 110) * k, mec = Math.sin(f / (18 + i * 3) + i) * 18 * k, base = H * (0.885 + (i % 3) * 0.012);
          return <path key={`alga${i}`} d={`M${W * x} ${base} Q${W * x + mec} ${base - alto * 0.5} ${W * x + mec * 1.6} ${base - alto}`} stroke={i % 2 ? '#2f9e6a' : '#3cb371'} strokeWidth={12 * k} fill="none" strokeLinecap="round" opacity={0.85} />;
        })}
        {[0, 1, 2, 3, 4].map((i) => {
          const dir = i % 2 ? -1 : 1, vel = (1.4 + (i % 3) * 0.6) * k, y0 = H * (0.76 + (i % 4) * 0.03);
          const x0 = ((f * vel * 3 + i * 397) % (W + 400)) - 200;
          const x = dir > 0 ? x0 : W - x0, y = y0 + Math.sin(f / 12 + i) * 10 * k, t = (30 + (i % 3) * 10) * k;
          const col = ['#ffb347', '#ff7f6e', '#ffd166', '#7ee0c3', '#90caf9'][i];
          return (
            <g key={`pez${i}`} transform={`translate(${x} ${y}) scale(${dir} 1)`} opacity={0.9}>
              <ellipse cx={0} cy={0} rx={t} ry={t * 0.55} fill={col} />
              <polygon points={`${-t * 0.9},0 ${-t * 1.6},${-t * 0.5} ${-t * 1.6},${t * 0.5}`} fill={col} transform={`rotate(${Math.sin(f / 4 + i) * 12} ${-t * 0.9} 0)`} />
              <circle cx={t * 0.5} cy={-t * 0.12} r={t * 0.12} fill="#1b1b2f" />
            </g>
          );
        })}
        {Array.from({ length: 8 }).map((_, i) => {
          const ciclo = 150 + (i % 4) * 40, t = (f + i * 37) % ciclo, x = W * (0.05 + ((i * 0.137) % 0.9)) + Math.sin((f + i * 11) / 9) * 8 * k;
          const y = H * 0.88 - (t / ciclo) * (H * 0.12);
          return <circle key={`burb${i}`} cx={x} cy={y} r={(5 + (i % 3) * 3) * k} fill="none" stroke="#d6f0ff" strokeWidth={2 * k} opacity={0.5} />;
        })}
        {charcas && [0.18, 0.5, 0.82].map((cxf, i) => {
          // rocas en primer plano con charcas que se van secando (el mar ya no sube a llenarlas)
          const cx = W * cxf, cy = H * (0.64 + (i % 2) * 0.04), seca = interpolate(f, [0, duracionFrames], [1, 0.15], { extrapolateRight: 'clamp' });
          return (
            <g key={`ch${i}`}>
              <ellipse cx={cx} cy={cy} rx={230 * k} ry={90 * k} fill="#3d3a46" />
              <ellipse cx={cx} cy={cy - 18 * k} rx={170 * k} ry={52 * k} fill="#2a2833" />
              <ellipse cx={cx} cy={cy - 18 * k} rx={150 * k * seca} ry={40 * k * seca} fill="#7fb2ff" opacity={0.95} />
              {i === 1 && (
                <g transform={`translate(${cx + 60 * k} ${cy - 30 * k}) scale(1.6)`}>
                  <ellipse cx={0} cy={0} rx={24 * k} ry={15 * k} fill="#e0533a" />
                  {[-1, 1].map((l) => <circle key={l} cx={l * 30 * k} cy={-12 * k} r={9 * k} fill="#e0533a" />)}
                  {[-1, 1].map((l) => <circle key={`o${l}`} cx={l * 8 * k} cy={-16 * k} r={4 * k} fill="#fff" />)}
                </g>
              )}
              {i === 0 && seca > 0.4 && <ellipse cx={cx - 20 * k + Math.sin(f / 6) * 30 * k} cy={cy - 18 * k} rx={26 * k} ry={9 * k} fill="#ffd27a" />}
            </g>
          );
        })}
      </svg>
      {/* placa de latón en el poste con el nivel (dentro del objeto) */}
      <div style={{ position: 'absolute', left: posteX, top: reglaTop - 70 * k, transform: 'translateX(-50%)', padding: `${6 * k}px ${22 * k}px`,
        borderRadius: 14 * k, background: 'linear-gradient(180deg,#f6d58a,#a97a2c)', border: `${4 * k}px solid #6b4a14`,
        fontFamily: 'Inter, system-ui, sans-serif', fontWeight: 900, color: '#3a2406', fontSize: 52 * k, whiteSpace: 'nowrap' }}>
        {etiqueta ?? `marea: ${rango}`}
      </div>
    </AbsoluteFill>
  );
};
