/* ListaNumerada — Titulo + 3-5 items numerados con chips circulares.
 * Props: titulo (string), items (string[]), duracionFrames (number), cuenta? (string)
 */
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { getTema } from '../temas';
import { VideoBackground } from '../components/VideoBackground';

interface ListaNumeradaProps {
  titulo: string;
  items: string[];
  duracionFrames: number;
  cuenta?: string;
}

export const ListaNumerada = ({ titulo, items, duracionFrames, cuenta }: ListaNumeradaProps) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const tema = getTema(cuenta);

  const fadeOut = 1 /* sin oscurecer al final: el corte a la siguiente escena lo hace Escena */;
  const tituloProgress = interpolate(frame, [0, 15], [0, 1], {
    extrapolateLeft: 'clamp', extrapolateRight: 'clamp',
  });
  const tituloY = interpolate(tituloProgress, [0, 1], [-40, 0]);

  const ITEM_STAGGER = 18;
  const count = Math.min(items.length, 5);
  const itemFontSize = count >= 5 ? 28 : 34;

  return (
    <AbsoluteFill
      style={{
        background: `radial-gradient(ellipse at 50% 30%, ${tema.colorFondo}ee 0%, ${tema.colorFondo} 65%)`,
        display: 'flex',
        flexDirection: 'column',
        padding: '0 48px',
        opacity: fadeOut,
        overflow: 'hidden',
      }}
    >
      <VideoBackground cuenta={cuenta} />
      <div
        style={{
          marginTop: 180,
          marginBottom: 60,
          opacity: tituloProgress,
          transform: `translateY(${tituloY}px)`,
        }}
      >
        <span style={{ color: tema.colorTexto, fontSize: 64, fontWeight: 900, fontFamily: 'Inter, sans-serif', lineHeight: 1.2 }}>
          {titulo}
        </span>
      </div>

      {items.slice(0, 5).map((item, i) => {
        const itemStart = 15 + i * ITEM_STAGGER;
        const itemSpring = spring({ frame: frame - itemStart, fps, config: { damping: 13, stiffness: 220, mass: 0.8 } });
        const itemX = interpolate(itemSpring, [0, 1], [-80, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
        const opacity = interpolate(itemSpring, [0, 0.3], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });

        return (
          <div
            key={i}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 28,
              marginBottom: count >= 5 ? 38 : 48,
              opacity,
              transform: `translateX(${itemX}px)`,
            }}
          >
            <div
              style={{
                width: 72,
                height: 72,
                borderRadius: '50%',
                background: `linear-gradient(135deg, ${tema.colorPrimario} 0%, ${tema.colorPrimario}cc 100%)`,
                boxShadow: `0 0 20px ${tema.colorPrimario}66`,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}
            >
              <span style={{ color: '#ffffff', fontSize: 32, fontWeight: 900, fontFamily: 'Inter, sans-serif', lineHeight: 1 }}>
                {String(i + 1).padStart(2, '0')}
              </span>
            </div>
            <span style={{ color: tema.colorTexto, fontSize: itemFontSize, fontWeight: 600, fontFamily: 'Inter, sans-serif', lineHeight: 1.3 }}>
              {item}
            </span>
          </div>
        );
      })}
    </AbsoluteFill>
  );
};
