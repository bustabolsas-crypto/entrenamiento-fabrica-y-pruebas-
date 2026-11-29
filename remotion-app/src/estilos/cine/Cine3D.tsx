/* Cine3D: una escena 3D hecha en Blender (luz y sombras reales, físicas, contorno de caricatura).
 * La fábrica la renderiza antes (fabrica/lib/blender.js) y aquí solo se reproduce el clip.
 * Encima pueden ir: un rótulo ("⏩ semana 3"), tarjetas que aparecen (ícono + dato) y una barra de progreso.
 */
import { AbsoluteFill, Img, OffthreadVideo, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { Icono } from '../../recursos/Icono';
import { SANS } from '../../fuentes';
import { useIdioma } from '../../idioma';

interface Tarjeta {
  texto: string;
  sub?: string;
  icono?: string;
  iconoSvg?: string;
  en?: number; // segundo en que aparece
  hasta?: number; // segundo en que se va
  x?: number; // 0 a 1080 (centro)
  y?: number; // 0 a 1920 (centro)
}

interface Props {
  clip?: string;
  cuadros?: { f: number; src: string }[];
  rotulo?: string | { texto: string; adelantar?: boolean; color?: string };
  tarjetas?: Tarjeta[];
  barra?: { texto?: string; desde?: number; hasta?: number; max?: number; etiquetas?: string[]; color?: string };
  duracionFrames: number;
  cuenta?: string;
}

const CONTORNO = '#1d1712';

const Rotulo = ({ r, f, fps }: { r: NonNullable<Props['rotulo']>; f: number; fps: number }) => {
  const d = typeof r === 'string' ? { texto: r, adelantar: true } : r;
  const s = spring({ frame: f - 4, fps, config: { damping: 12, stiffness: 170 } });
  return (
    <div style={{ position: 'absolute', top: 210, left: 70, display: 'flex', alignItems: 'center', gap: 18, transform: `scale(${s}) rotate(${(1 - s) * -8}deg)`, transformOrigin: '0% 50%' }}>
      {d.adelantar !== false ? (
        <svg width="74" height="54" viewBox="0 0 74 54">
          <path d="M4 4 L34 27 L4 50 Z M38 4 L68 27 L38 50 Z" fill={d.color ?? '#ffd23f'} stroke={CONTORNO} strokeWidth="5" strokeLinejoin="round" />
        </svg>
      ) : null}
      <div style={{ fontFamily: SANS, fontWeight: 900, fontSize: 78, color: d.color ?? '#ffd23f', WebkitTextStroke: `12px ${CONTORNO}`, paintOrder: 'stroke fill', letterSpacing: -1 }}>{d.texto}</div>
    </div>
  );
};

const TarjetaPop = ({ t, f, fps }: { t: Tarjeta; f: number; fps: number }) => {
  const f0 = Math.round((t.en ?? 0.4) * fps);
  const f1 = t.hasta !== undefined ? Math.round(t.hasta * fps) : Infinity;
  if (f < f0 || f > f1 + 10) return null;
  const entra = spring({ frame: f - f0, fps, config: { damping: 11, stiffness: 180 } });
  const sale = f > f1 ? interpolate(f - f1, [0, 10], [1, 0], { extrapolateRight: 'clamp' }) : 1;
  const s = entra * sale;
  return (
    <div style={{ position: 'absolute', left: t.x ?? 540, top: t.y ?? 620, transform: `translate(-50%, -50%) scale(${s}) rotate(${(1 - entra) * 10}deg)` }}>
      <div style={{ background: '#fffdf7', border: `7px solid ${CONTORNO}`, borderRadius: 38, padding: '26px 40px 30px', minWidth: 300, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10, boxShadow: `0 14px 0 ${CONTORNO}` }}>
        {t.iconoSvg ? <Icono svg={t.iconoSvg} tamano={190} color={CONTORNO} /> : null}
        <div style={{ fontFamily: SANS, fontWeight: 900, fontSize: 76, color: '#e8323f', WebkitTextStroke: `4px ${CONTORNO}`, paintOrder: 'stroke fill', lineHeight: 1 }}>{t.texto}</div>
        {t.sub ? <div style={{ fontFamily: SANS, fontWeight: 800, fontSize: 46, color: CONTORNO }}>{t.sub}</div> : null}
      </div>
    </div>
  );
};

const Barra = ({ b, f, fps, total }: { b: NonNullable<Props['barra']>; f: number; fps: number; total: number }) => {
  const max = b.max ?? 1;
  const p = interpolate(f, [8, total * 0.8], [b.desde ?? 0, b.hasta ?? max], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }) / max;
  const s = spring({ frame: f, fps, config: { damping: 14 } });
  return (
    <div style={{ position: 'absolute', top: 360, left: 90, right: 90, transform: `scale(${s})` }}>
      {b.texto ? <div style={{ fontFamily: SANS, fontWeight: 900, fontSize: 58, color: '#7bd389', textAlign: 'center', WebkitTextStroke: `10px ${CONTORNO}`, paintOrder: 'stroke fill', marginBottom: 12 }}>{b.texto}</div> : null}
      <div style={{ height: 46, borderRadius: 30, background: '#fffdf7', border: `6px solid ${CONTORNO}`, overflow: 'hidden' }}>
        <div style={{ width: `${p * 100}%`, height: '100%', background: b.color ?? '#7bd389', borderRight: `6px solid ${CONTORNO}` }} />
      </div>
      {b.etiquetas ? (
        <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 8, fontFamily: SANS, fontWeight: 800, fontSize: 36, color: '#fff', WebkitTextStroke: `6px ${CONTORNO}`, paintOrder: 'stroke fill' }}>
          {b.etiquetas.map((e, i) => <span key={i}>{e}</span>)}
        </div>
      ) : null}
    </div>
  );
};

export const Cine3D = ({ clip, cuadros, rotulo, tarjetas = [], barra, duracionFrames }: Props) => {
  const idioma = useIdioma();
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  let fondo = null;
  if (clip) {
    fondo = <OffthreadVideo src={staticFile(clip)} muted style={{ width: '100%', height: '100%', objectFit: 'cover' }} />;
  } else if (cuadros?.length) {
    // hoja de revisión: se muestra el cuadro ya renderizado más cercano
    const c = [...cuadros].sort((a, b) => Math.abs(a.f - f) - Math.abs(b.f - f))[0];
    fondo = <Img src={staticFile(c.src)} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />;
  } else {
    fondo = (
      <AbsoluteFill style={{ background: 'linear-gradient(180deg,#dfe9f3,#c9d8e6)', alignItems: 'center', justifyContent: 'center' }}>
        <div style={{ fontFamily: SANS, fontWeight: 800, fontSize: 54, color: '#5b6b7c' }}>{idioma === 'en' ? '3D cinema (render missing)' : 'Cine 3D (falta render)'}</div>
      </AbsoluteFill>
    );
  }
  return (
    <AbsoluteFill style={{ background: '#dfe9f3' }}>
      {fondo}
      {barra ? <Barra b={barra} f={f} fps={fps} total={duracionFrames} /> : null}
      {rotulo ? <Rotulo r={rotulo} f={f} fps={fps} /> : null}
      {tarjetas.map((t, i) => <TarjetaPop key={i} t={t} f={f} fps={fps} />)}
    </AbsoluteFill>
  );
};
