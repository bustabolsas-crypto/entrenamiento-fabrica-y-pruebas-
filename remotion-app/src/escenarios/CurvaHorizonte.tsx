/* CurvaHorizonte: el mar al atardecer con la curva de la Tierra exagerada. Un vigía (en la playa o arriba de un faro)
 * mira hacia el barco; su línea de vista toca el mar en el horizonte. La distancia va en una placa sobre la línea de vista.
 * Arriba, un catalejo muestra LO QUE VE el vigía: el barco se hunde detrás del horizonte, primero el casco y al final las velas.
 * observador: 'playa' (bajito, ve cerca) | 'alto' (faro, ve mucho más lejos).
 * tramo: qué parte del viaje del barco pasa en esta escena (para que dos escenas seguidas no repitan lo mismo). */
import React from 'react';
import { PALETAS } from './MarAtardecer';
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from 'remotion';

type Props = {
  duracionFrames?: number;
  cuenta?: string;
  observador?: 'playa' | 'alto';
  distancia?: string; // placa sobre la línea de vista, ej. "4.7 km"
  alturaTexto?: string; // placa junto al vigía, ej. "1.70 m"
  barco?: boolean;
  tramo?: 'todo' | 'acerca' | 'detras' | 'casco' | 'velas';
  vista?: 'diagrama' | 'catalejo'; // 'catalejo' = primer plano de lo que ve el vigía (otra toma del mismo mundo)
  hora?: 'atardecer' | 'noche' | 'dia';
};

const TRAMOS = { todo: [0, 1], acerca: [0, 0.4], detras: [0.42, 0.68], casco: [0.36, 0.62], velas: [0.6, 1] } as const;

export const CurvaHorizonte: React.FC<Props> = ({ duracionFrames = 120, observador = 'playa', distancia, alturaTexto, barco = true, tramo = 'todo', hora = 'atardecer', vista = 'diagrama' }) => {
  const grande = vista === 'catalejo';
  const P = PALETAS[hora] ?? PALETAS.atardecer;
  const f = useCurrentFrame();
  const { width: W, height: H } = useVideoConfig();
  const k = W / 1080;
  const suelo = H * 0.58;
  // la Tierra: un círculo enorme cuyo tope está en y = suelo
  const R = W * 1.4;
  const cx = W * 0.09, cy = suelo + R;
  const enCurva = (ang: number) => ({ x: cx + R * Math.sin(ang), y: cy - R * Math.cos(ang) });
  const altura = (observador === 'alto' ? 250 : 190) * k;
  const ojo = { x: cx, y: suelo - altura };
  const angT = Math.acos(R / (R + altura));
  const tang = enCurva(angT);

  // avance del barco en todo su viaje (q de 0 a 1), según el tramo de esta escena
  const [q0, q1] = TRAMOS[tramo] ?? TRAMOS.todo;
  // empieza a moverse desde el primer cuadro (error real: la lupa enseñaba el barco entero mientras la voz decía "se esconde")
  const q = interpolate(f, [0, duracionFrames * 0.85], [q0, q1], { extrapolateRight: 'clamp', easing: (t) => t * t * (3 - 2 * t) });
  const angB = interpolate(q, [0, 0.4, 1], [angT * 0.5, angT, angT * 1.15]);
  const b = enCurva(angB);
  const rotB = (angB * 180) / Math.PI * 0.4; // inclinado de verdad se ve como si se hundiera
  // cuánto del barco ya no se ve (0 = completo, 1 = nada); el casco es el primer 20 %
  const oculto = q < 0.4 ? 0 : q < 0.6 ? interpolate(q, [0.4, 0.6], [0, 0.2]) : interpolate(q, [0.6, 1], [0.2, 1.05]);

  const solX = W * 0.8, solY = H * 0.45;
  const dir = { x: tang.x - ojo.x, y: tang.y - ojo.y };
  const mitad = { x: ojo.x + dir.x * 0.55, y: ojo.y + dir.y * 0.55 };

  // catalejo (lo que ve el vigía)
  const tcx = W * 0.5, tcy = grande ? H * 0.36 : H * 0.25, tr = grande ? W * 0.44 : 230 * k;
  const escTel = tr / (230 * k);
  const hz = tcy + 20 * k * escTel; // horizonte dentro del catalejo
  const altoBarcoT = 275 * k * escTel;
  const escalaT = interpolate(q, [0, 0.4, 1], [1, 0.8, 0.7]);
  const baseT = q < 0.4 ? hz + interpolate(q, [0, 0.4], [90 * k, 4 * k]) : hz + oculto * altoBarcoT * escalaT;

  return (
    <AbsoluteFill style={{ overflow: 'hidden', background: `linear-gradient(180deg,${P.cielo[0]} 0%,${P.cielo[1]} 30%,${P.cielo[2]} 52%,${P.cielo[3]} 64%,${P.cielo[4]} 72%)` }}>
      <div style={{ position: 'absolute', left: solX - 110 * k, top: solY - 110 * k, width: 220 * k, height: 220 * k, borderRadius: '50%',
        background: `radial-gradient(circle at 50% 45%,#fff 0%,${P.sol} 50%,${P.halo} 100%)`, boxShadow: `0 0 ${140 * k}px ${P.halo}` }} />
      <svg width={W} height={H} style={{ position: 'absolute', inset: 0 }}>
        <defs>
          <linearGradient id="chMar" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor={P.agua[0]} /><stop offset="0.15" stopColor={P.agua[1]} /><stop offset="1" stopColor={P.agua[2]} /></linearGradient>
          <linearGradient id="chCieloT" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor={P.cielo[1]} /><stop offset="0.6" stopColor={P.cielo[3]} /><stop offset="1" stopColor={P.cielo[4]} /></linearGradient>
          <clipPath id="chVisible"><polygon points={`${ojo.x},${ojo.y} ${tang.x + dir.x * 3},${tang.y + dir.y * 3} ${W * 3},${-H} ${-W},${-H}`} /></clipPath>
          <clipPath id="chLente"><circle cx={tcx} cy={tcy} r={tr} /></clipPath>
          <clipPath id="chSobreMar"><rect x={tcx - tr} y={tcy - tr} width={tr * 2} height={hz - (tcy - tr)} /></clipPath>
        </defs>
        {/* barco en el dibujo grande (se recorta con la línea de vista) */}
        {barco && (
          <g clipPath="url(#chVisible)">
            <g transform={`translate(${b.x} ${b.y}) rotate(${rotB})`}><Barquito k={k * 0.9} /></g>
          </g>
        )}
        {/* la Tierra (mar curvo) */}
        <circle cx={cx} cy={cy} r={R} fill="url(#chMar)" />
        <circle cx={cx} cy={cy} r={R} fill="none" stroke="#ffd27a" strokeWidth={4 * k} opacity={0.6} />
        {/* línea de vista del vigía, tocando el horizonte */}
        <line x1={ojo.x} y1={ojo.y} x2={tang.x + dir.x * 0.5} y2={tang.y + dir.y * 0.5} stroke="#ffffff" strokeWidth={4 * k} strokeDasharray={`${16 * k} ${12 * k}`} opacity={0.9} />
        {/* vigía: faro o persona */}
        {observador === 'alto' ? (
          <g>
            <polygon points={`${cx - 40 * k},${suelo} ${cx + 40 * k},${suelo} ${cx + 24 * k},${ojo.y + 30 * k} ${cx - 24 * k},${ojo.y + 30 * k}`} fill="#f2ead8" />
            {[0.3, 0.65].map((t, i) => <rect key={i} x={cx - 40 * k + 16 * k * t} y={suelo - (suelo - ojo.y - 30 * k) * t - 12 * k} width={80 * k - 32 * k * t} height={24 * k} fill="#c0392b" />)}
            <rect x={cx - 30 * k} y={ojo.y - 10 * k} width={60 * k} height={40 * k} fill="#ffe9a8" />
          </g>
        ) : (
          <g>
            {/* vigía: persona con catalejo (piernas, cuerpo, cabeza, brazo apuntando al mar) */}
            <line x1={cx - 8 * k} y1={suelo} x2={cx - 4 * k} y2={suelo - 50 * k} stroke="#1f2a44" strokeWidth={14 * k} strokeLinecap="round" />
            <line x1={cx + 10 * k} y1={suelo} x2={cx + 6 * k} y2={suelo - 50 * k} stroke="#1f2a44" strokeWidth={14 * k} strokeLinecap="round" />
            <rect x={cx - 18 * k} y={ojo.y + 16 * k} width={36 * k} height={suelo - ojo.y - 62 * k} rx={14 * k} fill="#d9480f" />
            <circle cx={cx} cy={ojo.y} r={20 * k} fill="#f1c27d" />
            <path d={`M${cx - 20 * k} ${ojo.y - 4 * k} Q${cx} ${ojo.y - 34 * k} ${cx + 20 * k} ${ojo.y - 4 * k} Z`} fill="#3b2416" />
            <line x1={cx + 10 * k} y1={ojo.y + 30 * k} x2={cx + 46 * k} y2={ojo.y + 4 * k} stroke="#d9480f" strokeWidth={12 * k} strokeLinecap="round" />
            <rect x={cx + 14 * k} y={ojo.y - 8 * k} width={52 * k} height={14 * k} rx={5 * k} fill="#c9a24e" transform={`rotate(${(Math.atan2(dir.y, dir.x) * 180) / Math.PI} ${cx + 14 * k} ${ojo.y - 1 * k})`} />
          </g>
        )}
        <circle cx={ojo.x} cy={ojo.y} r={7 * k} fill="#ffd27a" />
        {/* el punto donde la vista toca el mar: el horizonte */}
        <circle cx={tang.x} cy={tang.y} r={10 * k} fill="#fff6a0" opacity={Math.sin(f / 5) > 0 ? 1 : 0.5} />

        {/* catalejo: lo que ve el vigía */}
        {barco && (
          <g>
            {grande && <rect x={0} y={0} width={W} height={H} fill="#000" opacity={0.2} />}
            <line x1={ojo.x + 10 * k} y1={ojo.y - 10 * k} x2={tcx - tr * 0.75} y2={tcy + tr * 0.7} stroke="#e8c27a" strokeWidth={3 * k} strokeDasharray={`${10 * k} ${10 * k}`} opacity={0.6} />
            <circle cx={tcx} cy={tcy} r={tr + 22 * k} fill="#6b4a14" />
            <circle cx={tcx} cy={tcy} r={tr + 12 * k} fill="#c9a24e" />
            <g clipPath="url(#chLente)">
              <rect x={tcx - tr} y={tcy - tr} width={tr * 2} height={tr * 2} fill="url(#chCieloT)" />
              <rect x={tcx - tr} y={hz} width={tr * 2} height={tr * 2} fill={P.agua[1]} />
              <line x1={tcx - tr} y1={hz} x2={tcx + tr} y2={hz} stroke="#ffd27a" strokeWidth={3 * k} opacity={0.7} />
              <g clipPath={q >= 0.4 ? 'url(#chSobreMar)' : undefined}>
                <g transform={`translate(${tcx + interpolate(q, [0, 1], [-40 * k, 40 * k])} ${baseT}) scale(${escalaT})`}>
                  <Barquito k={k * 1.3 * escTel} />
                </g>
              </g>
              {/* brillo del vidrio */}
              <ellipse cx={tcx - tr * 0.4} cy={tcy - tr * 0.5} rx={tr * 0.35} ry={tr * 0.15} fill="#ffffff" opacity={0.12} />
            </g>
          </g>
        )}
      </svg>
      {distancia && (
        <Placa x={Math.min(Math.max(mitad.x, W * 0.25), W * 0.7)} y={mitad.y - 200 * k} k={k}>{distancia}</Placa>
      )}
      {alturaTexto && (
        <Placa x={Math.max(cx + 40 * k, W * 0.2)} y={suelo + 60 * k} k={k}>{alturaTexto}</Placa>
      )}
    </AbsoluteFill>
  );
};

const Placa: React.FC<{ x: number; y: number; k: number; children: React.ReactNode }> = ({ x, y, k, children }) => (
  <div style={{ position: 'absolute', left: x, top: y, transform: 'translate(-50%,-50%)', padding: `${8 * k}px ${26 * k}px`, borderRadius: 14 * k,
    background: 'linear-gradient(180deg,#f6d58a,#a97a2c)', border: `${4 * k}px solid #6b4a14`, fontFamily: 'Inter, system-ui, sans-serif', fontWeight: 900,
    fontSize: 56 * k, color: '#3a2406', whiteSpace: 'nowrap', boxShadow: `0 ${6 * k}px ${16 * k}px rgba(0,0,0,0.35)` }}>
    {children}
  </div>
);

/* Barco de vela: el origen es la línea de flotación; el casco va arriba de ella y el mástil sale del casco. */
const Barquito: React.FC<{ k: number }> = ({ k }) => (
  <g>
    <path d={`M${-90 * k} ${-40 * k} L${90 * k} ${-40 * k} L${66 * k} 0 L${-66 * k} 0 Z`} fill="#7a2e22" />
    <rect x={-90 * k} y={-46 * k} width={180 * k} height={8 * k} fill="#3a2412" />
    <rect x={-4 * k} y={-210 * k} width={8 * k} height={172 * k} fill="#3a2412" />
    <path d={`M${4 * k} ${-200 * k} Q${80 * k} ${-130 * k} ${4 * k} ${-52 * k} Z`} fill="#f3ead3" />
    <path d={`M${-4 * k} ${-180 * k} Q${-60 * k} ${-120 * k} ${-4 * k} ${-60 * k} Z`} fill="#efe4c8" />
    <path d={`M${4 * k} ${-210 * k} L${30 * k} ${-202 * k} L${4 * k} ${-194 * k} Z`} fill="#c0392b" />
  </g>
);
