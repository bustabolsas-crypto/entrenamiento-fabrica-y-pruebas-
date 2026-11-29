/* Monito — Personaje de palito para historias largas ("¿qué pasaría si…?"): cabeza negra redonda con halo blanco,
 * cara blanca muy expresiva, sudadera (o traje) de color y brazos y piernas de línea.
 *   ropa (color), vestido: sudadera | traje | camisa, corbata (color), gorra (color), chongo (pelo recogido), lentes
 *   pose: normal | brazos (encogido, "¿y ahora?") | senalar | levantar | celebrar | cruzados | pensar | jarras | telefono
 *   expresion: neutral | feliz | riendo | triste | preocupado | sorprendido | enojado | confundido | nervioso
 *   hablando, mirando (izq | der), caminando, sostiene: { iconoSvg, tamano }
 * Todo sale del frame (respira, parpadea, mece los brazos): nunca se queda congelado.
 */
import { interpolate, useCurrentFrame } from 'remotion';

export type PoseMonito = 'normal' | 'brazos' | 'senalar' | 'levantar' | 'celebrar' | 'cruzados' | 'pensar' | 'jarras' | 'telefono';
export type ExpresionMonito = 'neutral' | 'feliz' | 'riendo' | 'triste' | 'preocupado' | 'sorprendido' | 'enojado' | 'confundido' | 'nervioso';

export interface MonitoProps {
  ropa?: string;
  vestido?: 'sudadera' | 'traje' | 'camisa';
  corbata?: string | false;
  gorra?: string | false;
  chongo?: boolean;
  lentes?: boolean;
  pose?: PoseMonito;
  expresion?: ExpresionMonito;
  hablando?: boolean;
  mirando?: 'izq' | 'der';
  caminando?: boolean;
  sostiene?: { iconoSvg?: string; tamano?: number; color?: string };
  alto?: number;
  semilla?: number;
}

const N = '#121212'; // negro de la cabeza y las líneas
const oscuro = (hex: string, f = 0.78) => {
  const n = parseInt(hex.replace('#', ''), 16);
  const c = (v: number) => Math.round(Math.max(0, Math.min(255, v * f)));
  return `rgb(${c((n >> 16) & 255)},${c((n >> 8) & 255)},${c(n & 255)})`;
};

export const Monito = ({
  ropa = '#f2b632', vestido = 'sudadera', corbata = false, gorra = false, chongo = false, lentes = false,
  pose = 'normal', expresion = 'neutral', hablando = false, mirando = 'der', caminando = false, sostiene, alto = 600, semilla = 0,
}: MonitoProps) => {
  const f0 = useCurrentFrame();
  const f = f0 + semilla * 23;
  const paso = caminando ? Math.sin(f / 4) : 0;
  const respira = Math.sin(f / 18) * 2.2;
  const brinco = pose === 'celebrar' ? -Math.abs(Math.sin(f / 6)) * 10 : 0;
  const tiembla = expresion === 'nervioso' ? Math.sin(f * 1.9) * 1.2 : 0;
  const rebote = (caminando ? -Math.abs(Math.cos(f / 4)) * 7 : respira) + brinco;
  const parpadeo = f % 97 > 92 ? 0.12 : 1;
  const habla = hablando ? (Math.sin(f / 2.4) + 1) / 2 : 0;
  const traje = vestido === 'traje';

  // ángulos de brazos: 0 = abajo, positivo hacia afuera/arriba. Segundo número: el codo.
  let bD = 14; let bI = 14; let cD = 6; let cI = 6;
  if (caminando) { bD = 10 + paso * 24; bI = 10 - paso * 24; }
  if (pose === 'brazos') { const g = interpolate(f0, [0, 8], [0, 1], { extrapolateRight: 'clamp' }); bD = 14 + g * 38; bI = 14 + g * 38; cD = g * 52; cI = g * 52; }
  if (pose === 'senalar') { bD = interpolate(f0, [0, 5, 11, 16], [14, -4, 100, 92], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }); cD = 0; }
  if (pose === 'levantar') { const g = interpolate(f0, [0, 8], [0, 1], { extrapolateRight: 'clamp' }); bD = 20 + g * 105; cD = 10 + g * 20; }
  if (pose === 'celebrar') { bD = 145 + Math.sin(f / 5) * 8; bI = 145 - Math.sin(f / 5) * 8; cD = -18; cI = -18; }
  if (pose === 'cruzados') { bD = 26; bI = 26; cD = -120; cI = -112; }
  if (pose === 'pensar') { bD = 24; cD = -158; bI = 24; cI = -110; }
  if (pose === 'jarras') { bD = 40; bI = 40; cD = -100; cI = -100; }
  if (pose === 'telefono') { bD = 30; cD = 132; }
  if (!caminando) { bD += Math.sin(f / 21) * 5; bI += Math.sin(f / 25 + 1.3) * 5; cD += Math.sin(f / 17) * 3; cI += Math.sin(f / 23 + 0.7) * 3; }

  const hom = { y: 182, x: 34 };
  const punto = (lado: 1 | -1, a: number, c: number) => {
    const sx = 100 + lado * hom.x; const sy = hom.y;
    const r1 = (a * Math.PI) / 180; const ex = sx + lado * Math.sin(r1) * 60; const ey = sy + Math.cos(r1) * 60;
    const r2 = ((a + c) * Math.PI) / 180; const hx = ex + lado * Math.sin(r2) * 56; const hy = ey + Math.cos(r2) * 56;
    return { sx, sy, ex, ey, hx, hy };
  };
  const brazo = (lado: 1 | -1, a: number, c: number) => {
    const p = punto(lado, a, c);
    // manga de la sudadera/traje en el primer tramo; el antebrazo es línea negra
    const mx = p.sx + (p.ex - p.sx) * 0.62; const my = p.sy + (p.ey - p.sy) * 0.62;
    return (
      <g>
        <path d={`M ${p.sx} ${p.sy} L ${p.ex} ${p.ey} L ${p.hx} ${p.hy}`} stroke={N} strokeWidth={8} fill="none" strokeLinecap="round" strokeLinejoin="round" />
        <path d={`M ${p.sx} ${p.sy} L ${mx} ${my}`} stroke={N} strokeWidth={27} strokeLinecap="round" />
        <path d={`M ${p.sx} ${p.sy} L ${mx} ${my}`} stroke={lado === 1 ? ropa : oscuro(ropa, 0.9)} strokeWidth={21} strokeLinecap="round" />
        <circle cx={p.hx} cy={p.hy} r={9} fill={N} />
        {pose === 'senalar' && lado === 1 ? <path d={`M ${p.hx} ${p.hy} l 15 -2`} stroke={N} strokeWidth={7} strokeLinecap="round" /> : null}
      </g>
    );
  };
  const pierna = (lado: 1 | -1, ang: number) => {
    const x = 100 + lado * 15;
    return (
      <g transform={`rotate(${ang} ${x} 290)`}>
        <path d={`M ${x} 284 L ${x} 372`} stroke={N} strokeWidth={8} strokeLinecap="round" />
        <ellipse cx={x + 7} cy={376} rx={15} ry={7} fill={N} />
      </g>
    );
  };

  // ── cara (blanca sobre la cabeza negra) ──
  const ojosAbiertos = expresion === 'sorprendido' || expresion === 'preocupado' || expresion === 'nervioso' ? 1.2 : 1;
  const miraX = 3;
  const ceja = (() => {
    // [inclinación grados (positivo = enojado), subida]
    if (expresion === 'enojado') return [18, 2];
    if (expresion === 'preocupado' || expresion === 'triste' || expresion === 'nervioso') return [-16, -4];
    if (expresion === 'sorprendido') return [0, -10];
    if (expresion === 'confundido') return [0, 0];
    return [0, 0];
  })();
  const boca = (() => {
    if (habla > 0.2) return <path d={`M 84 128 Q 100 ${132 + habla * 22} 116 128 Q 100 124 84 128 Z`} fill="#fff" />;
    if (expresion === 'feliz') return <path d="M 80 124 Q 100 146 120 124" fill="none" stroke="#fff" strokeWidth={6} strokeLinecap="round" />;
    if (expresion === 'riendo') return <path d={`M 80 122 Q 100 ${152 + Math.abs(Math.sin(f / 2.2)) * 6} 120 122 Z`} fill="#fff" />;
    if (expresion === 'triste') return <path d="M 84 138 Q 100 124 116 138" fill="none" stroke="#fff" strokeWidth={6} strokeLinecap="round" />;
    if (expresion === 'preocupado' || expresion === 'nervioso') return <path d="M 84 134 Q 90 128 96 134 Q 102 140 108 134 Q 112 130 116 133" fill="none" stroke="#fff" strokeWidth={5} strokeLinecap="round" />;
    if (expresion === 'sorprendido') return <ellipse cx={100} cy={136} rx={9} ry={12} fill="#fff" />;
    if (expresion === 'enojado') return <path d="M 86 136 Q 100 128 114 136" fill="none" stroke="#fff" strokeWidth={6} strokeLinecap="round" />;
    if (expresion === 'confundido') return <path d="M 86 136 Q 95 130 102 135 Q 109 140 116 131" fill="none" stroke="#fff" strokeWidth={5} strokeLinecap="round" />;
    return <path d="M 89 133 L 111 133" stroke="#fff" strokeWidth={5.5} strokeLinecap="round" />;
  })();
  const ojo = (x: number, lado: 1 | -1) => (
    <g transform={`translate(${x} 96) scale(1 ${parpadeo})`}>
      {expresion === 'riendo' || (expresion === 'feliz' && f % 200 > 150)
        ? <path d="M -10 4 Q 0 -8 10 4" fill="none" stroke="#fff" strokeWidth={5} strokeLinecap="round" />
        : <>
            <ellipse rx={12 * ojosAbiertos} ry={14 * ojosAbiertos} fill="#fff" />
            <circle cx={miraX + (expresion === 'confundido' && lado === -1 ? -3 : 0)} cy={expresion === 'triste' ? 3 : 1} r={6.5} fill={N} />
          </>}
      {/* ceja blanca encima del ojo */}
      <line x1={-12} y1={-22 + ceja[1]} x2={12} y2={-22 + ceja[1] + (expresion === 'confundido' && lado === 1 ? -6 : 0)} stroke="#fff" strokeWidth={5} strokeLinecap="round"
        transform={`rotate(${-ceja[0] * lado} 0 ${-22 + ceja[1]})`} />
    </g>
  );

  const torsoY = 164; const torsoH = 124;
  return (
    <svg width={alto * 0.5} height={alto} viewBox="0 0 200 400" style={{ overflow: 'visible', transform: mirando === 'izq' ? 'scaleX(-1)' : undefined }}>
      <g transform={`translate(${tiembla} ${rebote})`}>
        <ellipse cx={100} cy={384 - rebote} rx={56} ry={8} fill="#0006" />
        {pierna(-1, paso * 24)}
        {pierna(1, -paso * 24)}
        {brazo(-1, bI, cI)}
        {/* capucha atrás del cuello */}
        {vestido === 'sudadera' ? <path d="M 62 170 Q 100 140 138 170 L 132 186 Q 100 168 68 186 Z" fill={oscuro(ropa, 0.8)} stroke={N} strokeWidth={4} /> : null}
        {/* torso */}
        <path d={`M ${100 - 36} ${torsoY + 10} Q 100 ${torsoY - 6} ${100 + 36} ${torsoY + 10} L ${100 + 40} ${torsoY + torsoH - 10} Q 100 ${torsoY + torsoH + 4} ${100 - 40} ${torsoY + torsoH - 10} Z`}
          fill={traje ? (ropa === '#f2b632' ? '#5b6270' : ropa) : ropa} stroke={N} strokeWidth={5} strokeLinejoin="round" />
        {vestido === 'sudadera' ? (
          <g>
            {/* bolsa canguro y cordones */}
            <path d={`M 76 ${torsoY + 70} L 124 ${torsoY + 70} L 132 ${torsoY + 108} L 68 ${torsoY + 108} Z`} fill={oscuro(ropa, 0.88)} stroke={N} strokeWidth={3.5} strokeLinejoin="round" />
            <path d={`M 92 ${torsoY + 6} L 90 ${torsoY + 40} M 108 ${torsoY + 6} L 110 ${torsoY + 40}`} stroke="#fff" strokeWidth={4} strokeLinecap="round" />
          </g>
        ) : null}
        {traje || vestido === 'camisa' ? (
          <g>
            <path d={`M 86 ${torsoY + 4} L 100 ${torsoY + 30} L 114 ${torsoY + 4} Z`} fill="#fff" stroke={N} strokeWidth={3} />
            {traje ? <path d={`M 84 ${torsoY + 6} L 100 ${torsoY + 60} M 116 ${torsoY + 6} L 100 ${torsoY + 60}`} stroke={N} strokeWidth={3.5} /> : null}
            {corbata || traje ? <path d={`M 96 ${torsoY + 22} L 104 ${torsoY + 22} L 107 ${torsoY + 62} L 100 ${torsoY + 72} L 93 ${torsoY + 62} Z`} fill={corbata || '#f2b632'} stroke={N} strokeWidth={2.5} /> : null}
          </g>
        ) : null}
        {/* cabeza: halo blanco (se despega de cualquier fondo), cabeza negra y cara blanca */}
        <g transform={`translate(0 ${respira * 0.4})`}>
          <circle cx={100} cy={100} r={67} fill="#ffffff" opacity={0.9} />
          {chongo ? <><circle cx={100} cy={30} r={23} fill="#ffffff" opacity={0.9} /><circle cx={100} cy={30} r={19} fill={N} /></> : null}
          <circle cx={100} cy={100} r={62} fill={N} />
          {ojo(80, -1)}
          {ojo(120, 1)}
          {lentes ? <g fill="none" stroke="#fff" strokeWidth={4}><circle cx={80} cy={96} r={18} /><circle cx={120} cy={96} r={18} /><path d="M 98 95 L 102 95" /></g> : null}
          {boca}
          {expresion === 'nervioso' || expresion === 'preocupado' ? <path d={`M 150 ${66 + (f % 40) * 0.5} q 7 11 0 17 q -7 -6 0 -17`} fill="#8fd3ff" opacity={1 - (f % 40) / 50} /> : null}
          {gorra ? (
            <g>
              <path d="M 40 84 Q 40 30 100 30 Q 160 30 160 84 Z" fill={gorra} stroke={N} strokeWidth={4} />
              <path d="M 150 76 Q 196 72 206 84 Q 180 92 150 88 Z" fill={oscuro(gorra, 0.85)} stroke={N} strokeWidth={4} />
            </g>
          ) : null}
        </g>
        {brazo(1, bD, cD)}
        {pose === 'telefono' ? (() => {
          const p = punto(1, bD, cD);
          return <rect x={p.hx - 6} y={p.hy - 44} width={26} height={46} rx={5} fill="#2b7fff" stroke={N} strokeWidth={4} />;
        })() : null}
        {sostiene?.iconoSvg ? (() => {
          const p = punto(1, bD, cD);
          const t = sostiene.tamano ?? 110;
          const svg = sostiene.iconoSvg.replaceAll('currentColor', sostiene.color ?? N);
          const arriba = pose === 'levantar' || pose === 'celebrar';
          const x = arriba ? p.hx - t * 0.2 : p.hx - t * 0.15;
          const y = arriba ? p.hy - t * 0.8 : p.hy - t * 0.72;
          return (
            <g>
              <image href={`data:image/svg+xml;utf8,${encodeURIComponent(svg)}`} x={x} y={y} width={t} height={t} style={{ filter: 'drop-shadow(0 0 0 #fff) drop-shadow(2px 2px 0 #121212) drop-shadow(-2px -2px 0 #121212)' }} />
              <circle cx={p.hx} cy={p.hy} r={9} fill={N} />
            </g>
          );
        })() : null}
      </g>
    </svg>
  );
};
