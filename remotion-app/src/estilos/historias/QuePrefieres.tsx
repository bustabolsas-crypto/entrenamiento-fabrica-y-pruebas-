/* QuePrefieres: el tablero de "¿Qué prefieres...?" a pantalla completa. Entra el tablero, aparecen las
 * dos opciones, una se elige (se ilumina y la otra se apaga) y opcionalmente salen los porcentajes.
 */
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { SANS } from '../../fuentes';
import { Icono } from '../../recursos/Icono';
import { useT } from '../../idioma';

const COLORES = { verde: ['#22e05a', '#0f9f3a', '#063d17'], rojo: ['#e8262e', '#a5141a', '#3d0507'], azul: ['#2f7cf6', '#1745a8', '#071a40'], morado: ['#a33cf2', '#6417a8', '#22073b'] } as const;

interface Opcion { texto: string; icono?: string; iconoSvg?: string; porcentaje?: number }
interface Props { titulo?: string; opcion1: Opcion | string; opcion2: Opcion | string; color?: keyof typeof COLORES; elegida?: 1 | 2; elegidaEn?: number; duracionFrames: number }

const norm = (o: Opcion | string): Opcion => (typeof o === 'string' ? { texto: o } : o);

export const QuePrefieres = ({ titulo: tituloDado, opcion1, opcion2, color = 'verde', elegida, elegidaEn, duracionFrames }: Props) => {
  const T = useT();
  const titulo = tituloDado ?? T.quePrefieres;
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const [claro, oscuro, fondo] = COLORES[color] ?? COLORES.verde;
  const entra = spring({ frame, fps, config: { damping: 14 } });
  const tElige = (elegidaEn ?? (duracionFrames / fps) * 0.6) * fps;
  const elegir = elegida ? spring({ frame: frame - tElige, fps, config: { damping: 10 } }) : 0;
  const ops = [norm(opcion1), norm(opcion2)];

  const Caja = ({ o, n, y }: { o: Opcion; n: 1 | 2; y: number }) => {
    const s = spring({ frame: frame - 8 - (n - 1) * 8, fps, config: { damping: 11, stiffness: 160 } });
    const esElegida = elegida === n;
    const apagada = elegida && !esElegida ? elegir : 0;
    const brillo = esElegida ? elegir : 0;
    const pulso = esElegida && elegir > 0.9 ? 1 + Math.sin((frame - tElige) / 4) * 0.015 : 1;
    const pct = o.porcentaje !== undefined ? Math.round(interpolate(frame - tElige, [6, 30], [0, o.porcentaje], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })) : null;
    return (
      <div style={{ position: 'absolute', left: 70, right: 70, top: y, height: 300, borderRadius: 34, border: '9px solid #fff',
        background: esElegida && brillo > 0.5 ? '#ffffff' : oscuro, opacity: 1 - apagada * 0.55, transform: `scale(${s * pulso * (1 + brillo * 0.04)})`,
        boxShadow: brillo ? `0 0 ${60 * brillo}px ${claro}` : '0 10px 0 rgba(0,0,0,0.25)', display: 'flex', alignItems: 'center', padding: '0 40px', gap: 30 }}>
        <div style={{ fontFamily: SANS, fontWeight: 900, fontSize: 130, color: esElegida && brillo > 0.5 ? oscuro : '#fff', width: 90 }}>{n}</div>
        {o.iconoSvg ? <Icono svg={o.iconoSvg} tamano={170} /> : null}
        <div style={{ flex: 1, fontFamily: SANS, fontWeight: 900, fontSize: o.texto.length > 22 ? 64 : 78, lineHeight: 1.02, color: esElegida && brillo > 0.5 ? oscuro : '#fff', textTransform: 'uppercase', textAlign: 'center' }}>{o.texto}</div>
        {pct !== null ? <div style={{ position: 'absolute', right: 30, bottom: -36, background: '#111', color: '#fff', fontFamily: SANS, fontWeight: 900, fontSize: 52, padding: '4px 22px', borderRadius: 999 }}>{pct}%</div> : null}
        {esElegida && brillo > 0.5 ? <div style={{ position: 'absolute', right: -24, top: -34, width: 90, height: 90, borderRadius: '50%', background: claro, border: '7px solid #fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 56, color: '#fff', fontWeight: 900, transform: `scale(${brillo})` }}>✓</div> : null}
      </div>
    );
  };

  return (
    <AbsoluteFill style={{ background: `radial-gradient(circle at 50% 40%, ${oscuro} 0%, ${fondo} 75%)` }}>
      <div style={{ position: 'absolute', left: 40, right: 40, top: 170, bottom: 420, background: claro, borderRadius: 40, transform: `translateY(${(1 - entra) * -900}px)`, boxShadow: '0 30px 60px rgba(0,0,0,0.45)' }}>
        <div style={{ position: 'absolute', top: 40, left: 60, right: 60, fontFamily: SANS, fontWeight: 900, fontSize: 76, color: '#fff', textShadow: '0 5px 0 rgba(0,0,0,0.2)' }}>{titulo}</div>
        <Caja o={ops[0]} n={1} y={190} />
        <div style={{ position: 'absolute', top: 525, left: 0, right: 0, textAlign: 'center', fontFamily: SANS, fontWeight: 900, fontSize: 72, color: '#fff', opacity: spring({ frame: frame - 12, fps }) }}>{T.o}</div>
        <Caja o={ops[1]} n={2} y={640} />
      </div>
    </AbsoluteFill>
  );
};
