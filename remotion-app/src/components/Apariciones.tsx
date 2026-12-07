/* Apariciones — cosas que ENTRAN AL MUNDO cuando la voz dice una palabra (base 10: algo nuevo cada ~1 s).
 * Viven dentro de la cámara de la escena (se mueven con el viaje y el encuadre), así que quedan "pegadas" al mundo.
 * Cada una: un ícono de la biblioteca (56k) y/o una etiqueta en píldora, con una cifra que puede contar,
 * y una línea guía opcional del texto al objeto (los números nunca quedan sueltos).
 * frame / hasta son relativos a la escena (los resuelve fabrica/lib/estilo.js desde las palabras).
 */
import { interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { SANS } from '../fuentes';
import { Icono } from '../recursos/Icono';

export interface Aparicion {
  frame: number;
  hasta?: number;            // frame en que se va (opcional)
  iconoSvg?: string;
  x?: number; y?: number;    // centro en px del video (1080×1920)
  tamano?: number;           // px del ícono
  entra?: 'pop' | 'cae' | 'sube' | 'desliza-izq' | 'desliza-der' | 'crece';
  texto?: string;            // etiqueta (ej. "krill", "6 cm")
  cifra?: { de?: number; a: number; unidad?: string; decimales?: number; dur?: number }; // número que cuenta
  etiqueta?: { dx?: number; dy?: number; linea?: boolean; color?: string };            // dónde va la píldora respecto al ícono
  rotacion?: number;
  vivo?: boolean;            // respira/se mece después de entrar (default true): nada se queda congelado
  color?: string;            // color de íconos de línea
}

const fmt = (n: number, dec = 0) => n.toLocaleString('es-MX', { minimumFractionDigits: dec, maximumFractionDigits: dec });

const Una = ({ a }: { a: Aparicion }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame - a.frame;
  if (t < 0) return null;
  const x = a.x ?? 540, y = a.y ?? 900, tam = Math.round((a.tamano ?? 220) * 1.2); // 7 dic: los íconos se veían chicos junto a los personajes
  const s = spring({ frame: t, fps, config: { damping: 10, stiffness: 220, mass: 0.6 } });
  // salida: se encoge en 8 frames
  const sale = a.hasta != null ? interpolate(frame, [a.hasta, a.hasta + 8], [1, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }) : 1;
  if (sale <= 0) return null;
  let dx = 0, dy = 0, esc = 1, op = 1;
  switch (a.entra ?? 'pop') {
    case 'pop': esc = interpolate(s, [0, 1], [0.2, 1]); op = Math.min(1, t / 3); break;
    case 'crece': esc = interpolate(spring({ frame: t, fps, config: { damping: 20, stiffness: 90 } }), [0, 1], [0, 1]); break;
    case 'cae': dy = interpolate(s, [0, 1], [-520, 0]); break;
    case 'sube': dy = interpolate(s, [0, 1], [420, 0]); op = Math.min(1, t / 4); break;
    case 'desliza-izq': dx = interpolate(s, [0, 1], [-700, 0]); break;
    case 'desliza-der': dx = interpolate(s, [0, 1], [700, 0]); break;
  }
  // vivo: respira y se mece poquito (determinista)
  const vivo = a.vivo !== false;
  const resp = vivo ? 1 + Math.sin((frame + a.frame * 7) / 14) * 0.025 : 1;
  const meneo = vivo ? Math.sin((frame + a.frame * 3) / 19) * 2.5 : 0;
  // cifra que cuenta (ease-out en ~0.8 s)
  let textoCifra = '';
  if (a.cifra) {
    const dur = a.cifra.dur ?? Math.round(fps * 0.8);
    const k = interpolate(t, [0, dur], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: (v) => 1 - (1 - v) ** 3 });
    const v = (a.cifra.de ?? 0) + (a.cifra.a - (a.cifra.de ?? 0)) * k;
    textoCifra = `${fmt(v, a.cifra.decimales ?? 0)}${a.cifra.unidad ? ` ${a.cifra.unidad}` : ''}`;
  }
  const etiquetaTxt = [textoCifra, a.texto].filter(Boolean).join(' ');
  const et = a.etiqueta ?? {};
  const ex = et.dx ?? 0, ey = et.dy ?? (a.iconoSvg ? tam * 0.62 + 40 : 0);
  const colorEt = et.color ?? '#facc15';
  const linea = (et.linea ?? (a.iconoSvg && Math.hypot(ex, ey) > tam * 0.8)) && etiquetaTxt;
  const tEt = spring({ frame: t - 4, fps, config: { damping: 14, stiffness: 200 } });
  return (
    <div style={{ position: 'absolute', left: x + dx, top: y + dy, opacity: op * sale, transform: `scale(${esc * sale})`, zIndex: 20 }}>
      {linea ? (
        <svg style={{ position: 'absolute', left: 0, top: 0, overflow: 'visible' }} width={1} height={1}>
          <line x1={0} y1={0} x2={ex * tEt} y2={ey * tEt} stroke={colorEt} strokeWidth={5} strokeDasharray="2 10" strokeLinecap="round" />
          <circle cx={0} cy={0} r={9} fill={colorEt} />
        </svg>
      ) : null}
      {a.iconoSvg ? (
        <div style={{ position: 'absolute', left: -tam / 2, top: -tam / 2, transform: `rotate(${(a.rotacion ?? 0) + meneo}deg) scale(${resp})`, filter: 'drop-shadow(0 10px 14px #0006)' }}>
          <Icono svg={a.iconoSvg} tamano={tam} color={a.color ?? '#ffffff'} />
        </div>
      ) : null}
      {etiquetaTxt ? (
        <div style={{
          position: 'absolute', left: ex, top: ey, transform: `translate(-50%, -50%) scale(${interpolate(tEt, [0, 1], [0.5, 1])})`, opacity: Math.min(1, tEt * 2),
          background: '#111827ee', border: `4px solid ${colorEt}`, borderRadius: 999, padding: '10px 30px', whiteSpace: 'nowrap',
          fontFamily: SANS, fontWeight: 900, fontSize: 54, color: colorEt, letterSpacing: 1, boxShadow: '0 8px 20px #0007',
          fontVariantNumeric: 'tabular-nums',
        }}>{etiquetaTxt}</div>
      ) : null}
    </div>
  );
};

export const Apariciones = ({ lista = [] }: { lista?: Aparicion[] }) => (
  <>{lista.map((a, i) => <Una key={i} a={a} />)}</>
);
