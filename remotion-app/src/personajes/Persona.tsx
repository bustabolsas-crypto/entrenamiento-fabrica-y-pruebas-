/* Persona — Personaje humano por partes, dibujado con código (SVG). Se combina como Lego:
 *   piel, cabello (corto | largo | calvo | chino | coleta | picos), colorCabello, ropa, pantalon, cuerpo (delgado | normal | grueso),
 *   lentes, gorra, casco, careta, mandil, bigote, corbata,
 *   pose (normal | saludar | senalar | celebrar | pensar | sorpresa | cruzados | sostener | levantar),
 *   sostiene: { icono } — cualquier ícono de la biblioteca en la mano (una regla, un acordeón, un termómetro...).
 *   accion: soldar (chispas) | martillar | medir | tocar | escribir | comer | barrer | empujar | aplaudir | llamar | leer | arreglar
 *   cuerpo: delgado | normal | grueso | palito (cabezón con brazos y piernas de línea, estilo caricatura de historias)
 *   expresion (feliz | neutral | triste | enojado | sorprendido | asustado), hablando, mirando (izq | der), caminando.
 * trazo (lo pone el look): 'vectorial' | 'cartoon' | 'kurzgesagt' | 'comic'.
 */
import { interpolate, useCurrentFrame } from 'remotion';
import { useT } from '../idioma';

// Contorno negro para los íconos que trae en la mano (los emoji vienen sin línea y se veían de otro estilo)
const CONTORNO = 'drop-shadow(3px 0 0 #1b1b1b) drop-shadow(-3px 0 0 #1b1b1b) drop-shadow(0 3px 0 #1b1b1b) drop-shadow(0 -3px 0 #1b1b1b)';

export type PosePersona = 'normal' | 'saludar' | 'senalar' | 'celebrar' | 'pensar' | 'sorpresa' | 'cruzados' | 'sostener' | 'levantar';
export type ExpresionPersona = 'feliz' | 'neutral' | 'triste' | 'enojado' | 'sorprendido' | 'asustado' | 'dormido' | 'riendo' | 'confundido';
export type Trazo = 'vectorial' | 'cartoon' | 'kurzgesagt' | 'comic';

export interface PersonaProps {
  piel?: string;
  cabello?: 'corto' | 'largo' | 'calvo' | 'chino' | 'coleta' | 'picos';
  colorCabello?: string;
  ropa?: string;
  pantalon?: string;
  cuerpo?: 'delgado' | 'normal' | 'grueso' | 'palito';
  accion?: 'soldar' | 'martillar' | 'medir' | 'tocar' | 'escribir' | 'comer' | 'barrer' | 'empujar' | 'aplaudir' | 'llamar' | 'leer' | 'arreglar';
  lentes?: boolean;
  gorra?: string | false;
  casco?: string | false; // casco de obra (color)
  careta?: string | boolean; // careta de soldar (tapa la cara)
  mandil?: string | false;
  bigote?: string | boolean;
  corbata?: string | false;
  sostiene?: { icono?: string; iconoSvg?: string; tamano?: number; color?: string; estado?: 'nuevo' | 'viejo' };
  zetas?: boolean; // dormido: zetas que suben (se apagan cuando otra pieza las dibuja)
  pose?: PosePersona;
  expresion?: ExpresionPersona;
  hablando?: boolean;
  mirando?: 'izq' | 'der';
  caminando?: boolean;
  trazo?: Trazo;
  alto?: number;
  semilla?: number;
}

export const PIELES: Record<string, string> = { clara: '#f6d2b8', media: '#e0a878', morena: '#b9794d', oscura: '#7a4a2c' };
const oscurecer = (hex: string, f = 0.8) => {
  const n = parseInt(hex.replace('#', ''), 16);
  const c = (v: number) => Math.round(Math.max(0, Math.min(255, v * f)));
  return `rgb(${c((n >> 16) & 255)},${c((n >> 8) & 255)},${c(n & 255)})`;
};

export const Persona = ({
  piel = 'media', cabello = 'corto', colorCabello = '#2b1b12', ropa = '#3b82f6', pantalon = '#1f2937', cuerpo = 'normal',
  accion, lentes = false, gorra = false, casco = false, careta = false, mandil = false, bigote = false, corbata = false, sostiene, zetas,
  pose: poseDada = 'normal', expresion: expresionDada = 'neutral', hablando = false, mirando = 'der', caminando = false,
  trazo = 'vectorial', alto = 520, semilla = 0,
}: PersonaProps) => {
  // sinónimos que usan los guiones (antes caían en la cara neutral sin avisar)
  const ALIAS: Record<string, ExpresionPersona> = { pensando: 'confundido', emocionado: 'riendo', preocupado: 'triste', serio: 'enojado', contento: 'feliz', alegre: 'feliz', miedo: 'asustado', sorpresa: 'sorprendido' };
  const expresion: ExpresionPersona = ALIAS[expresionDada as string] ?? expresionDada;
  const risa = useT().risa;
  const f0 = useCurrentFrame(); // cuadros desde que empezó la escena (para gestos)
  // si sostiene algo y no se pidió otra pose, lo sostiene enfrente
  const pose: PosePersona = sostiene?.iconoSvg && poseDada === 'normal' && !accion ? 'sostener' : poseDada;
  const palito = cuerpo === 'palito';
  const frame = f0 + semilla * 17;
  const P = PIELES[piel] ?? piel;
  const linea = trazo === 'kurzgesagt' ? 'none' : '#1b1b1b';
  const gl = trazo === 'kurzgesagt' ? 0 : trazo === 'cartoon' ? 4 : 5;
  const cabeza = (trazo === 'cartoon' ? 1.3 : trazo === 'kurzgesagt' ? 1.1 : 1) * (cuerpo === 'palito' ? 1.18 : 1);
  const ancho = cuerpo === 'delgado' || cuerpo === 'palito' ? 0.85 : cuerpo === 'grueso' ? 1.25 : 1;
  const paso = caminando ? Math.sin(frame / 4) : 0;
  const brinco = pose === 'sorpresa' ? -22 * Math.sin(Math.PI * Math.min(1, Math.max(0, f0 / 12))) : 0;
  const tiembla = expresion === 'asustado' ? Math.sin(frame * 1.7) * 1.6 : expresion === 'riendo' ? -Math.abs(Math.sin(frame / 2.2)) * 5 : 0;
  const rebote = (caminando ? Math.abs(Math.cos(frame / 4)) * -6 : Math.sin(frame / 16) * 3.5) + brinco + tiembla;
  const parpadeo = (frame % 110) > 104 ? 0.1 : 1;
  const boca = hablando ? (Math.sin(frame / 2.5) + 1) / 2 : 0;
  const ojoX = 3;

  // ángulos de brazos (0 = abajo; positivo hacia afuera/arriba)
  let bD = 12; let bI = 12; let codoD = 0; let codoI = 0;
  if (caminando) { bD = 10 + paso * 22; bI = 10 - paso * 22; }
  // saludar: el brazo sale hacia afuera del hombro y la mano sube a un lado de la cabeza (antes cruzaba la cara)
  if (pose === 'saludar') { bD = 118; codoD = 48 + Math.sin(frame / 4) * 22; }
  // anticipación: antes de señalar el brazo se echa tantito para atrás, luego estira y se pasa un poco (como en las caricaturas)
  if (pose === 'senalar') { bD = interpolate(f0, [0, 5, 11, 16], [12, -6, 104, 95], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }); }
  if (pose === 'celebrar') { bD = (palito ? 138 : 160) + Math.sin(frame / 5) * 8; bI = (palito ? 138 : 160) - Math.sin(frame / 5) * 8; codoD = palito ? -25 : 10; codoI = palito ? -25 : 10; }
  // pensar: mano en la barbilla con el codo apoyado en el otro brazo (antes la mano subía a un lado y parecía que saludaba)
  if (pose === 'pensar') { bD = 22; codoD = -162; bI = 22; codoI = -112; }
  // sorpresa es un GESTO: brinca y sube los brazos, luego los baja poco a poco (antes se quedaba en T todo el rato)
  if (pose === 'sorpresa') { const g = interpolate(f0, [0, 6, 20, 34], [40, 130, 125, 45], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }); bD = g; bI = g; codoD = -30 * (g / 130); codoI = -30 * (g / 130); }
  if (pose === 'cruzados') { bD = 22; bI = 22; codoD = -118; codoI = -112; }
  if (pose === 'sostener') { bD = 42; codoD = 48; }
  // levantar: el codo va hacia afuera para que el brazo no cruce la cara (la cabeza es grande)
  if (pose === 'levantar') { const g = interpolate(f0, [0, 8], [0, 1], { extrapolateRight: 'clamp' }); bD = 40 + g * 82; codoD = 12 + g * 36; }
  // Acciones con el objeto en la mano (todo sale del frame: se repite en ciclos)
  let golpe = 0; // 1 en el instante del golpe (martillar)
  let inclina = 0; // grados que se inclina el cuerpo (empujar)
  if (accion === 'soldar') { bD = 62 + Math.sin(frame / 3) * 3; codoD = 22; bI = 30; codoI = 40; }
  if (accion === 'martillar') { const c = (frame % 16) / 16; const sube = c < 0.6 ? c / 0.6 : 1 - (c - 0.6) / 0.4; bD = 70 + sube * 80; codoD = 40 - sube * 30; golpe = c > 0.92 || c < 0.04 ? 1 : 0; }
  if (accion === 'medir') { bD = 78; codoD = 12; bI = 78; codoI = 12; }
  if (accion === 'tocar') { const a = Math.sin(frame / 6); bD = 48 + a * 16; bI = 48 - a * 16; codoD = 50; codoI = 50; }
  if (accion === 'escribir') { bD = 40; codoD = 70 + Math.sin(frame * 1.3) * 6; }
  if (accion === 'comer') { const c = (Math.sin(frame / 9) + 1) / 2; bD = 20 + c * 15; codoD = 60 + c * 95; }
  if (accion === 'barrer') { bD = 35 + Math.sin(frame / 7) * 22; bI = 30 + Math.sin(frame / 7) * 22; codoD = 20; codoI = 20; }
  if (accion === 'empujar') { bD = 88; bI = 88; codoD = 0; codoI = 0; inclina = 8; }
  if (accion === 'aplaudir') { const a = Math.abs(Math.sin(frame / 4)); bD = 62; bI = 62; codoD = 30 + a * 20; codoI = 30 + a * 20; }
  if (accion === 'llamar') { bD = 25; codoD = 150; }
  if (accion === 'leer' || accion === 'arreglar') { bD = 45; codoD = 55; bI = 45; codoI = 55; }
  // Nunca totalmente quieto: los brazos se mecen un poco aunque esté parado (error real: personaje congelado 7 s)
  if (!caminando && !accion) { bD += Math.sin(frame / 22) * 6; bI += Math.sin(frame / 26 + 1.3) * 6; codoD += Math.sin(frame / 19) * 4; codoI += Math.sin(frame / 23 + 0.7) * 4; }

  const T = { x: 100 - 34 * ancho, w: 68 * ancho, y: 170, h: 120 };
  const mano = (lado: 1 | -1, ang: number, codo: number) => {
    const sx = 100 + lado * (T.w / 2 - 6);
    const sy = T.y + 14;
    const a1 = (ang * Math.PI) / 180;
    const ex = sx + lado * Math.sin(a1) * 62;
    const ey = sy + Math.cos(a1) * 62;
    const a2 = ((ang + codo) * Math.PI) / 180;
    return { x: ex + lado * Math.sin(a2) * 58, y: ey + Math.cos(a2) * 58 };
  };
  const brazo = (lado: 1 | -1, ang: number, codo: number, frente: boolean) => {
    const sx = 100 + lado * (T.w / 2 - 6);
    const sy = T.y + 14;
    const a1 = (ang * Math.PI) / 180;
    const ex = sx + lado * Math.sin(a1) * 62;
    const ey = sy + Math.cos(a1) * 62;
    const a2 = ((ang + codo) * Math.PI) / 180;
    const hx = ex + lado * Math.sin(a2) * 58;
    const hy = ey + Math.cos(a2) * 58;
    if (palito) {
      return (
        <g>
          <path d={`M ${sx} ${sy} L ${ex} ${ey} L ${hx} ${hy}`} stroke={linea === 'none' ? '#1b1b1b' : linea} strokeWidth={9} fill="none" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx={hx} cy={hy} r={10} fill={P} stroke={linea} strokeWidth={gl * 0.8} />
        </g>
      );
    }
    return (
      <g opacity={frente ? 1 : 0.98}>
        <path d={`M ${sx} ${sy} L ${ex} ${ey} L ${hx} ${hy}`} stroke={linea === 'none' ? oscurecer(ropa, 0.85) : linea} strokeWidth={26 + gl} fill="none" strokeLinecap="round" strokeLinejoin="round" />
        <path d={`M ${sx} ${sy} L ${ex} ${ey} L ${hx} ${hy}`} stroke={frente ? ropa : oscurecer(ropa, 0.85)} strokeWidth={26 - gl} fill="none" strokeLinecap="round" strokeLinejoin="round" />
        <circle cx={hx} cy={hy} r={12} fill={P} stroke={linea} strokeWidth={gl * 0.8} />
        {pose === 'senalar' && lado === 1 ? <path d={`M ${hx} ${hy} l ${16} ${-2}`} stroke={P} strokeWidth={9} strokeLinecap="round" /> : null}
      </g>
    );
  };

  const pierna = (lado: 1 | -1, ang: number) => {
    const x = 100 + lado * 16 * ancho;
    if (palito) {
      return (
        <g transform={`rotate(${ang} ${x} 285)`}>
          <path d={`M ${x} 282 L ${x} 366`} stroke={linea === 'none' ? '#1b1b1b' : linea} strokeWidth={9} strokeLinecap="round" />
          <ellipse cx={x + 8} cy={370} rx={17} ry={8} fill="#151515" />
        </g>
      );
    }
    return (
      <g transform={`rotate(${ang} ${x} 285)`}>
        <rect x={x - 14} y={280} width={28} height={92} rx={12} fill={pantalon} stroke={linea} strokeWidth={gl} />
        <path d={`M ${x - 16} 372 h 34 a 10 10 0 0 1 0 0 v -10 h -34 z`} fill="#111" />
        <ellipse cx={x + 6} cy={374} rx={20} ry={9} fill="#151515" stroke={linea} strokeWidth={gl * 0.6} />
      </g>
    );
  };

  // ── cabeza ──
  const hy = 110;
  const pelo = (atras: boolean) => {
    const c = colorCabello;
    const s = { fill: c, stroke: linea, strokeWidth: gl };
    if (cabello === 'calvo') return null;
    if (atras) {
      if (cabello === 'largo') return <path d="M 52 100 Q 50 190 70 205 L 130 205 Q 150 190 148 100 Z" {...s} />;
      if (cabello === 'coleta') return <path d="M 140 92 q 40 10 30 70 q -6 14 -18 4 q 10 -40 -14 -60 z" {...s} />;
      return null;
    }
    if (cabello === 'chino') return <g {...s}>{[[64, 74], [82, 60], [100, 56], [118, 60], [136, 74], [56, 94], [144, 94]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r={18} />)}</g>;
    // los picos arrancan ARRIBA de la cabeza: antes entre pico y pico se veía la calva
    if (cabello === 'picos') return <path d="M 50 100 L 56 54 L 70 64 L 76 28 L 92 50 L 102 18 L 114 48 L 128 28 L 134 62 L 148 50 L 152 100 Q 100 74 50 100 Z" {...s} />;
    if (cabello === 'largo' || cabello === 'coleta') return <path d="M 52 104 Q 50 52 100 50 Q 152 52 148 104 Q 130 74 100 76 Q 74 74 52 104 Z" {...s} />;
    return <path d="M 54 100 Q 52 54 100 52 Q 150 54 146 100 Q 136 78 104 80 Q 70 78 54 100 Z" {...s} />;
  };
  const cejaY = (expresion === 'sorprendido' || expresion === 'asustado' ? -6 : 0) + (gorra ? 6 : 0); // con gorra las cejas bajan un poco para que la visera no las tape
  const cejaRot = expresion === 'enojado' ? 14 : expresion === 'triste' ? -12 : expresion === 'asustado' ? -18 : 0;
  // confundido: una ceja arriba y la otra abajo (como "¿eh?")
  const cejaExtra = expresion === 'confundido' ? [-10, 4] : [0, 0];
  const bocaD = (() => {
    // asustado: boquita en "o" chica, sin sonrisa
    if (expresion === 'asustado') return { d: 'M 93 144 Q 100 158 107 144 Q 100 134 93 144 Z', fill: '#6b1a1a' };
    if (expresion === 'riendo') return { d: `M 84 134 Q 100 ${160 + Math.abs(Math.sin(frame / 2.2)) * 8} 116 134 Z`, fill: '#6b1a1a' };
    if (expresion === 'dormido') return { d: `M 95 142 Q 100 ${148 + Math.sin(frame / 10) * 2} 105 142 Q 100 138 95 142 Z`, fill: '#6b1a1a' };
    // sorprendido: boca en "O" (antes era una sonrisa abierta y se leía como feliz)
    if (expresion === 'sorprendido' && boca < 0.15) return { d: 'M 92 148 Q 92 132 100 132 Q 108 132 108 148 Q 108 162 100 162 Q 92 162 92 148 Z', fill: '#6b1a1a' };
    const ab = boca;
    if (ab > 0.15) return { d: `M 88 140 Q 100 ${144 + ab * 22} 112 140 Q 100 ${138} 88 140 Z`, fill: '#6b1a1a' };
    if (expresion === 'feliz') return { d: 'M 86 136 Q 100 152 114 136', fill: 'none' };
    if (expresion === 'triste') return { d: 'M 88 146 Q 100 134 112 146', fill: 'none' };
    if (expresion === 'enojado') return { d: 'M 88 144 Q 100 138 112 144', fill: 'none' };
    if (expresion === 'confundido') return { d: 'M 88 146 Q 94 139 100 145 Q 106 151 113 142', fill: 'none' };
    return { d: 'M 90 142 L 110 142', fill: 'none' };
  })();

  return (
    <svg width={alto * 0.5} height={alto} viewBox="0 0 200 400" style={{ overflow: 'visible', transform: mirando === 'izq' ? 'scaleX(-1)' : undefined }}>
      <defs>
        <pattern id={`trama-${semilla}`} width="6" height="6" patternUnits="userSpaceOnUse"><circle cx="3" cy="3" r="1.4" fill="#0006" /></pattern>
      </defs>
      <g transform={`translate(0 ${rebote}) rotate(${inclina} 100 370)`}>
        <ellipse cx={100} cy={384 - rebote} rx={60} ry={9} fill="#0005" />
        {pierna(-1, paso * 22)}
        {pierna(1, -paso * 22)}
        {brazo(-1, bI, codoI, false)}
        {/* torso */}
        {palito
          ? <rect x={100 - 22} y={T.y} width={44} height={T.h - 8} rx={18} fill={ropa} stroke={linea} strokeWidth={gl} />
          : <rect x={T.x} y={T.y} width={T.w} height={T.h} rx={24} fill={ropa} stroke={linea} strokeWidth={gl} />}
        {trazo === 'kurzgesagt' ? <rect x={T.x + T.w * 0.55} y={T.y} width={T.w * 0.45} height={T.h} rx={24} fill={oscurecer(ropa, 0.88)} /> : null}
        {trazo === 'comic' ? <rect x={T.x + T.w * 0.5} y={T.y} width={T.w * 0.5} height={T.h} rx={20} fill={`url(#trama-${semilla})`} /> : null}
        <path d={`M ${100 - 14} ${T.y} L 100 ${T.y + 18} L ${100 + 14} ${T.y}`} fill={P} stroke={linea} strokeWidth={gl * 0.7} />
        {corbata ? <path d={`M 94 ${T.y + 16} L 106 ${T.y + 16} L 110 ${T.y + 70} L 100 ${T.y + 82} L 90 ${T.y + 70} Z`} fill={corbata} stroke={linea} strokeWidth={gl * 0.7} /> : null}
        {mandil ? <g><rect x={T.x + 8} y={T.y + 30} width={T.w - 16} height={T.h + 24} rx={10} fill={mandil} stroke={linea} strokeWidth={gl} /><rect x={T.x + T.w / 2 - 14} y={T.y + 54} width={28} height={20} rx={4} fill={oscurecer(mandil, 0.85)} stroke={linea} strokeWidth={gl * 0.5} /></g> : null}
        {/* cuello y cabeza */}
        <g transform={`translate(100 ${hy}) scale(${cabeza}) translate(-100 -${hy})`}>
          {pelo(true)}
          <rect x={90} y={150} width={20} height={26} fill={P} stroke={linea} strokeWidth={gl * 0.7} />
          <ellipse cx={56} cy={112} rx={9} ry={13} fill={P} stroke={linea} strokeWidth={gl * 0.8} />
          <ellipse cx={144} cy={112} rx={9} ry={13} fill={P} stroke={linea} strokeWidth={gl * 0.8} />
          <ellipse cx={100} cy={108} rx={46} ry={52} fill={P} stroke={linea} strokeWidth={gl} />
          {trazo === 'kurzgesagt' ? <ellipse cx={116} cy={112} rx={30} ry={46} fill={oscurecer(P, 0.93)} /> : null}
          {trazo === 'comic' ? <ellipse cx={122} cy={112} rx={22} ry={44} fill={`url(#trama-${semilla})`} /> : null}
          {pelo(false)}
          {gorra ? <g><path d="M 44 88 Q 44 36 100 34 Q 156 36 156 88 Z" fill={gorra} stroke={linea} strokeWidth={gl} /><path d="M 100 36 L 100 86" stroke={oscurecer(gorra, 0.85)} strokeWidth={4} /><circle cx={100} cy={36} r={6} fill={oscurecer(gorra, 0.85)} stroke={linea} strokeWidth={2} /><ellipse cx={110} cy={86} rx={58} ry={8} fill={oscurecer(gorra, 0.8)} stroke={linea} strokeWidth={gl * 0.8} /></g> : null}
          {casco ? <g><path d="M 50 96 Q 50 46 100 44 Q 150 46 150 96 Z" fill={casco} stroke={linea} strokeWidth={gl} /><path d="M 40 96 L 160 96 L 156 106 L 44 106 Z" fill={oscurecer(casco, 0.85)} stroke={linea} strokeWidth={gl * 0.8} /><path d="M 100 46 L 100 94" stroke={oscurecer(casco, 0.75)} strokeWidth={8} /></g> : null}
          {/* ojos */}
          {[82, 118].map((x) => (
            <g key={x} transform={`translate(${x} 108) scale(1 ${parpadeo})`}>
              {expresion === 'riendo' ? <path d="M -10 4 Q 0 -8 10 4" fill="none" stroke="#141414" strokeWidth={4.5} strokeLinecap="round" /> : expresion === 'dormido' ? <path d="M -10 2 Q 0 10 10 2" fill="none" stroke="#141414" strokeWidth={4.5} strokeLinecap="round" /> : trazo === 'cartoon' || expresion === 'asustado' || expresion === 'sorprendido'
                ? <><ellipse rx={10} ry={12} fill="#fff" stroke={linea} strokeWidth={gl * 0.6} /><circle cx={ojoX} cy={1} r={5} fill="#141414" /></>
                : <circle cx={ojoX * 0.5} cy={0} r={5.5} fill="#141414" />}
            </g>
          ))}
          {lentes ? <g fill="none" stroke="#141414" strokeWidth={4}><circle cx={82} cy={108} r={15} /><circle cx={118} cy={108} r={15} /><path d="M 97 106 L 103 106" /></g> : null}
          {bigote ? <path d="M 80 128 Q 90 120 100 128 Q 110 120 120 128 Q 112 136 100 131 Q 88 136 80 128 Z" fill={typeof bigote === 'string' ? bigote : colorCabello} stroke={linea} strokeWidth={gl * 0.6} /> : null}
          {/* cejas */}
          <line x1={72} y1={90 + cejaY + cejaExtra[0]} x2={92} y2={90 + cejaY + cejaExtra[0] - (expresion === 'confundido' ? 6 : 0)} stroke={colorCabello === '#ffffff' ? '#777' : '#1b1b1b'} strokeWidth={5} strokeLinecap="round" transform={`rotate(${cejaRot} 82 ${90 + cejaY})`} />
          <line x1={108} y1={90 + cejaY + cejaExtra[1]} x2={128} y2={90 + cejaY + cejaExtra[1]} stroke={colorCabello === '#ffffff' ? '#777' : '#1b1b1b'} strokeWidth={5} strokeLinecap="round" transform={`rotate(${-cejaRot} 118 ${90 + cejaY})`} />
          {/* boca */}
          <path d={bocaD.d} fill={bocaD.fill} stroke="#1b1b1b" strokeWidth={4.5} strokeLinecap="round" strokeLinejoin="round" />
          {expresion === 'asustado' ? <path d="M 140 80 q 6 10 0 16 q -6 -6 0 -16" fill="#8fd3ff" /> : null}
          {/* pensar: signos "?" que salen arriba de la cabeza */}
          {pose === 'pensar' ? [0, 1].map((k) => { const v = ((frame + k * 24) % 48) / 48; const tx = k ? 112 + v * 8 : 84 - v * 6; return <text key={`q${k}`} x={tx} y={18 - v * 36} textAnchor="middle" transform={mirando === 'izq' ? `translate(${2 * tx} 0) scale(-1 1)` : undefined} fontSize={k ? 34 : 44} fontWeight={900} fontFamily="sans-serif" fill="#ffffff" stroke="#1b1b1b" strokeWidth={4} paintOrder="stroke" opacity={Math.min(1, (1 - v) * 2)}>?</text>; }) : null}
          {/* riendo: "JA" que salen a los lados */}
          {expresion === 'riendo' ? [0, 1].map((k) => { const v = ((frame + k * 15) % 30) / 30; const tx = k ? 112 + v * 14 : 52 - v * 14; return <text key={k} x={tx} y={-10 - v * 40} textAnchor="middle" transform={mirando === 'izq' ? `translate(${2 * tx} 0) scale(-1 1)` : undefined} fontSize={30} fontWeight={900} fontFamily="sans-serif" fill="#ffd23f" stroke="#1b1b1b" strokeWidth={3} paintOrder="stroke" opacity={1 - v}>{risa}</text>; }) : null}
          {/* dormido: zetas que suben */}
          {expresion === 'dormido' && zetas !== false ? [0, 1, 2].map((k) => { const v = ((frame + k * 20) % 60) / 60; return <text key={k} x={150 + v * 40 + k * 6} y={70 - v * 70} fontSize={18 + v * 16} fontWeight={900} fontFamily="sans-serif" fill="#fff" stroke="#1b1b1b" strokeWidth={3} paintOrder="stroke" opacity={1 - v * 0.8}>z</text>; }) : null}
          {careta ? <g><rect x={50} y={62} width={100} height={98} rx={26} fill={typeof careta === 'string' ? careta : '#3a3f47'} stroke={linea} strokeWidth={gl} /><rect x={64} y={96} width={72} height={22} rx={8} fill="#1d3b2a" stroke={linea} strokeWidth={gl * 0.7} /><rect x={70} y={100} width={30} height={6} rx={3} fill="#3e7a55" /></g> : null}
        </g>
        {brazo(1, bD, codoD, true)}
        {sostiene?.iconoSvg ? (() => {
          const m = mano(1, bD, codoD);
          const t = sostiene.tamano ?? 110;
          const svg = sostiene.iconoSvg.replaceAll('currentColor', sostiene.color ?? '#1b1b1b');
          const arriba = pose === 'levantar' || pose === 'celebrar'; // la cabeza es grande: lo levantado va a un lado de la cabeza, no encima (antes la tapaba)
          const aLado = pose === 'sostener' && !accion; // solo al sostener se pone a un lado; en acciones va en la mano
          // al sostenerlo, la mano queda en la orilla de abajo del objeto (antes la mano quedaba en medio y parecía una mancha)
          const ox = arriba ? Math.max(m.x - t * 0.1, 192) : aLado ? m.x - t * 0.12 : m.x - t / 2 + t * 0.15;
          const oy = arriba ? m.y - t * 0.85 : aLado ? m.y - t * 0.78 : m.y - t * 0.45;
          // estado: "nuevo" brilla y respira; "viejo" sale gris y agrietado (para contrastar dos versiones del mismo objeto)
          const nuevo = sostiene.estado === 'nuevo';
          const viejo = sostiene.estado === 'viejo';
          const late = nuevo ? 1 + Math.sin(frame / 6) * 0.05 : 1;
          return (
            <g>
              <g transform={`translate(${ox + t / 2} ${oy + t / 2}) scale(${late}) translate(${-ox - t / 2} ${-oy - t / 2})`} style={{ filter: `${CONTORNO}${viejo ? ' grayscale(0.85) brightness(0.72) contrast(1.1)' : ''}` }}>
                <image href={`data:image/svg+xml;utf8,${encodeURIComponent(svg)}`} x={ox} y={oy} width={t} height={t} />
              </g>
              {viejo ? <path d={`M ${ox + t * 0.3} ${oy + t * 0.25} l ${t * 0.12} ${t * 0.15} l ${-t * 0.06} ${t * 0.12} l ${t * 0.14} ${t * 0.14} M ${ox + t * 0.62} ${oy + t * 0.3} l ${-t * 0.08} ${t * 0.16} l ${t * 0.1} ${t * 0.1}`} fill="none" stroke="#1b1b1b" strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" /> : null}
              {nuevo ? [0, 1, 2].map((k) => { const v = ((frame + k * 9) % 27) / 27; const a = k * 2.1; return <path key={k} transform={`translate(${ox + t / 2 + Math.cos(a) * t * 0.62} ${oy + t / 2 + Math.sin(a) * t * 0.55}) scale(${Math.sin(v * Math.PI) * 1.2})`} d="M 0 -12 L 3 -3 L 12 0 L 3 3 L 0 12 L -3 3 L -12 0 L -3 -3 Z" fill="#ffd23f" stroke="#1b1b1b" strokeWidth={2.5} />; }) : null}
              {/* la mano va ENCIMA de lo que sostiene: así se ve que lo agarra (antes parecía que flotaba) */}
              {!accion ? <circle cx={m.x} cy={m.y} r={palito ? 11 : 13} fill={P} stroke={linea === 'none' ? '#1b1b1b' : linea} strokeWidth={gl * 0.8 || 3} /> : null}
            </g>
          );
        })() : null}
        {accion === 'soldar' ? (() => {
          const m = mano(1, bD, codoD);
          const px = m.x + 46;
          const py = m.y - 30;
          return (
            <g>
              <circle cx={px} cy={py} r={46 + Math.sin(frame * 1.7) * 8} fill="#ffd23f" opacity={0.3} />
              <circle cx={px} cy={py} r={20 + Math.sin(frame) * 5} fill="#fff6c2" stroke="#ffb703" strokeWidth={4} />
              {Array.from({ length: 9 }).map((_, k) => {
                const vida = (frame * 1.0 + k * 3.7) % 12;
                const a = -1.2 + ((k * 0.73) % 2.4);
                const d = vida * 14;
                return <path key={k} d={`M ${px + Math.cos(a) * d} ${py + Math.sin(a) * d + vida * vida * 0.6} l ${Math.cos(a) * 18} ${Math.sin(a) * 18 + 5}`} stroke={k % 2 ? '#ff8c00' : '#ffd23f'} strokeWidth={7} strokeLinecap="round" opacity={1 - vida / 13} />;
              })}
            </g>
          );
        })() : null}
        {accion === 'martillar' && golpe ? (() => {
          const m = mano(1, bD, codoD);
          return <g stroke="#1b1b1b" strokeWidth={5} strokeLinecap="round">{[-50, -20, 10].map((a) => <path key={a} d={`M ${m.x + 40 + Math.cos((a * Math.PI) / 180) * 30} ${m.y + 20 + Math.sin((a * Math.PI) / 180) * 30} l ${Math.cos((a * Math.PI) / 180) * 22} ${Math.sin((a * Math.PI) / 180) * 22}`} />)}</g>;
        })() : null}
      </g>
    </svg>
  );
};
