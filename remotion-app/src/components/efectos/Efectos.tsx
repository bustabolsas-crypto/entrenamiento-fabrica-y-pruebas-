/* Efectos visuales que se ponen ENCIMA de cualquier escena para darle vida.
 * Se piden por nombre en el estilo ("efectos": [...]) o en cada escena del guion ("efectos": [...]).
 *
 *   polvo      partículas finas flotando (cálido)          brasas    chispas naranjas que suben
 *   nieve      copos cayendo con vaivén                     lluvia    gotas rápidas en diagonal
 *   burbujas   círculos que suben                            estrellas puntos que titilan
 *   grano      grano de película (textura que se mueve)     vineta    bordes oscuros
 *   niebla     capas de niebla que se desplazan             rayos     rayos de luz desde arriba
 *   glitch     cortes de color al inicio de la escena       parpadeo  la luz baja y sube como foco viejo
 *   destello   brillo diagonal que cruza la pantalla
 *
 * Todo es determinista (mismo resultado en cada render).
 */
import { AbsoluteFill, interpolate, useCurrentFrame } from 'remotion';

const azar = (i: number) => Math.abs(Math.sin(i * 12.9898 + 78.233) * 43758.5453) % 1;
const W = 1080;
const H = 1920;

type Tipo = 'polvo' | 'brasas' | 'nieve' | 'lluvia' | 'burbujas' | 'estrellas';

const Particulas = ({ tipo, cantidad }: { tipo: Tipo; cantidad?: number }) => {
  const frame = useCurrentFrame();
  const n = cantidad ?? { polvo: 60, brasas: 40, nieve: 80, lluvia: 120, burbujas: 26, estrellas: 70 }[tipo];
  return (
    <AbsoluteFill style={{ pointerEvents: 'none' }}>
      {Array.from({ length: n }).map((_, i) => {
        const r1 = azar(i); const r2 = azar(i + 101); const r3 = azar(i + 202);
        if (tipo === 'lluvia') {
          const v = 38 + r3 * 20;
          const y = ((r2 * H + frame * v) % (H + 200)) - 100;
          const x = ((r1 * (W + 300) - frame * v * 0.25) % (W + 300) + W + 300) % (W + 300) - 150;
          return <div key={i} style={{ position: 'absolute', left: x, top: y, width: 2.5, height: 46 + r3 * 30, background: 'linear-gradient(180deg, transparent, #cfe8ffcc)', transform: 'rotate(14deg)', opacity: 0.55 }} />;
        }
        if (tipo === 'nieve') {
          const y = ((r2 * H + frame * (1.6 + r3 * 2.4)) % (H + 60)) - 30;
          const x = r1 * W + Math.sin(frame / 30 + i) * 30;
          const s = 4 + r3 * 9;
          return <div key={i} style={{ position: 'absolute', left: x, top: y, width: s, height: s, borderRadius: s, background: '#fff', opacity: 0.85, filter: s > 10 ? 'blur(1.5px)' : 'none' }} />;
        }
        if (tipo === 'burbujas') {
          const y = H - ((r2 * H + frame * (2 + r3 * 3)) % (H + 120)) + 60;
          const x = r1 * W + Math.sin(frame / 20 + i) * 18;
          const s = 14 + r3 * 40;
          return <div key={i} style={{ position: 'absolute', left: x, top: y, width: s, height: s, borderRadius: s, border: '3px solid #ffffff99', background: 'radial-gradient(circle at 30% 30%, #ffffff66, transparent 60%)' }} />;
        }
        if (tipo === 'estrellas') {
          const s = 2 + r3 * 4;
          return <div key={i} style={{ position: 'absolute', left: r1 * W, top: r2 * H * 0.75, width: s, height: s, borderRadius: s, background: '#fff', opacity: 0.2 + 0.8 * Math.max(0, Math.sin(frame / (8 + r3 * 10) + i * 3)), boxShadow: '0 0 6px #fff' }} />;
        }
        if (tipo === 'brasas') {
          const y = H - ((r2 * H + frame * (3 + r3 * 4)) % (H + 80)) + 40;
          const x = r1 * W + Math.sin(frame / 14 + i) * 26;
          const s = 3 + r3 * 6;
          return <div key={i} style={{ position: 'absolute', left: x, top: y, width: s, height: s, borderRadius: s, background: '#ffb347', boxShadow: '0 0 12px #ff7a1a, 0 0 4px #fff3', opacity: 0.4 + 0.6 * Math.abs(Math.sin(frame / 6 + i)) }} />;
        }
        // polvo
        const y = ((r2 * H - frame * (0.3 + r3 * 0.6)) % H + H) % H;
        const x = r1 * W + Math.sin(frame / 40 + i * 2) * 40;
        const s = 2 + r3 * 4;
        return <div key={i} style={{ position: 'absolute', left: x, top: y, width: s, height: s, borderRadius: s, background: '#fff6dd', opacity: 0.15 + 0.45 * Math.abs(Math.sin(frame / 25 + i)), filter: s > 4.5 ? 'blur(1px)' : 'none' }} />;
      })}
    </AbsoluteFill>
  );
};

const Grano = () => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{ pointerEvents: 'none', mixBlendMode: 'overlay', opacity: 0.22 }}>
      <svg width={W} height={H}>
        <filter id="grano-fabrica"><feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" seed={frame % 12} stitchTiles="stitch" /><feColorMatrix type="saturate" values="0" /></filter>
        <rect width={W} height={H} filter="url(#grano-fabrica)" />
      </svg>
    </AbsoluteFill>
  );
};

const Vineta = () => <AbsoluteFill style={{ pointerEvents: 'none', background: 'radial-gradient(ellipse at center, transparent 50%, rgba(0,0,0,0.55) 100%)' }} />;

const Niebla = () => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{ pointerEvents: 'none' }}>
      {[0, 1, 2].map((i) => (
        <div key={i} style={{
          position: 'absolute', left: ((frame * (0.6 + i * 0.3) + i * 500) % 2400) - 900, top: 500 + i * 420, width: 1400, height: 520, borderRadius: '50%',
          background: 'radial-gradient(ellipse at center, #ffffff30 0%, #ffffff12 45%, transparent 70%)', filter: 'blur(20px)',
        }} />
      ))}
    </AbsoluteFill>
  );
};

const Rayos = () => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{ pointerEvents: 'none', mixBlendMode: 'screen' }}>
      <div style={{
        position: 'absolute', left: -300, top: -500, width: 1700, height: 2400, transformOrigin: '30% 0%', transform: `rotate(${Math.sin(frame / 60) * 4}deg)`,
        background: 'repeating-conic-gradient(from 160deg at 30% 0%, #fff6d520 0deg 3deg, transparent 3deg 9deg)',
        WebkitMaskImage: 'linear-gradient(180deg, black 0%, transparent 75%)', opacity: 0.7 + 0.3 * Math.sin(frame / 20),
      }} />
    </AbsoluteFill>
  );
};

const Glitch = () => {
  const frame = useCurrentFrame();
  const activo = frame < 8 || (frame % 70 > 64);
  if (!activo) return null;
  return (
    <AbsoluteFill style={{ pointerEvents: 'none', mixBlendMode: 'screen' }}>
      {Array.from({ length: 6 }).map((_, i) => {
        const r = azar(frame * 7 + i);
        return <div key={i} style={{ position: 'absolute', left: (r - 0.5) * 80, top: azar(frame + i * 3) * H, width: W, height: 10 + r * 50, background: i % 2 ? '#ff004c55' : '#00e5ff55' }} />;
      })}
    </AbsoluteFill>
  );
};

const Parpadeo = () => {
  const frame = useCurrentFrame();
  const baja = (frame % 47 < 3) || (frame % 113 > 108);
  return <AbsoluteFill style={{ pointerEvents: 'none', background: '#000', opacity: baja ? 0.35 : 0 }} />;
};

const Destello = ({ duracion }: { duracion: number }) => {
  const frame = useCurrentFrame();
  const x = interpolate(frame, [4, Math.min(duracion, 34)], [-900, 1500], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  return (
    <AbsoluteFill style={{ pointerEvents: 'none', mixBlendMode: 'screen' }}>
      <div style={{ position: 'absolute', left: x, top: -400, width: 260, height: 2800, transform: 'rotate(20deg)', background: 'linear-gradient(90deg, transparent, #ffffff55, transparent)' }} />
    </AbsoluteFill>
  );
};

export const EFECTOS_DISPONIBLES = ['polvo', 'brasas', 'nieve', 'lluvia', 'burbujas', 'estrellas', 'grano', 'vineta', 'niebla', 'rayos', 'glitch', 'parpadeo', 'destello'];

export const Efectos = ({ lista = [], duracion = 90 }: { lista?: string[]; duracion?: number }) => (
  <>
    {lista.map((e) => {
      if (['polvo', 'brasas', 'nieve', 'lluvia', 'burbujas', 'estrellas'].includes(e)) return <Particulas key={e} tipo={e as Tipo} />;
      if (e === 'grano') return <Grano key={e} />;
      if (e === 'vineta') return <Vineta key={e} />;
      if (e === 'niebla') return <Niebla key={e} />;
      if (e === 'rayos') return <Rayos key={e} />;
      if (e === 'glitch') return <Glitch key={e} />;
      if (e === 'parpadeo') return <Parpadeo key={e} />;
      if (e === 'destello') return <Destello key={e} duracion={duracion} />;
      return null;
    })}
  </>
);
