/* QuoteEditorial — Cita en serif italic con comillas SVG elegantes y autor.
 * Props: cita (string), autor? (string), duracionFrames (number), cuenta? (string)
 */
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { getTema } from '../temas';
import { VideoBackground } from '../components/VideoBackground';

interface QuoteEditorialProps {
  cita: string;
  autor?: string;
  duracionFrames: number;
  cuenta?: string;
}

const QuoteSVG = ({ color, size = 48, opacity = 1 }: { color: string; size?: number; opacity?: number }) => (
  <svg width={size} height={size * 0.75} viewBox="0 0 64 48" fill="none" style={{ opacity }}>
    <path d="M0 48V30C0 13.4 10.7 4.7 32 0L35.2 6.4C26.1 9.1 21 14.5 20 22.4H28V48H0ZM36 48V30C36 13.4 46.7 4.7 68 0L71.2 6.4C62.1 9.1 57 14.5 56 22.4H64V48H36Z" fill={color}/>
  </svg>
);

export const QuoteEditorial = ({ cita, autor, duracionFrames, cuenta }: QuoteEditorialProps) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const tema = getTema(cuenta);

  const fadeOut = 1 /* sin oscurecer al final: el corte a la siguiente escena lo hace Escena */;
  const openQuoteSpring = spring({ frame, fps, config: { damping: 11, stiffness: 210, mass: 0.7 }, durationInFrames: 18 });
  const openQuoteX = interpolate(openQuoteSpring, [0, 1], [-60, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const textProgress = interpolate(frame, [12, 30], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const textY = interpolate(textProgress, [0, 1], [50, 0]);
  const authorProgress = interpolate(frame, [34, 50], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const lineWidth = interpolate(authorProgress, [0, 1], [0, 60]);

  const fontSize = cita.length > 120 ? 38 : 48;

  return (
    <AbsoluteFill
      style={{
        background: tema.gradiente,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '0 64px',
        opacity: fadeOut,
        overflow: 'hidden',
      }}
    >
      <VideoBackground cuenta={cuenta} />
      <div style={{ position: 'absolute', inset: 0, background: `radial-gradient(ellipse at 75% 75%, ${tema.colorPrimario}0d 0%, transparent 50%)`, pointerEvents: 'none' }} />

      <div style={{ alignSelf: 'flex-start', opacity: openQuoteSpring, transform: `translateX(${openQuoteX}px)`, marginBottom: 20, position: 'relative', zIndex: 1 }}>
        <QuoteSVG color={tema.colorPrimario} size={48} />
      </div>

      <div style={{ opacity: textProgress, transform: `translateY(${textY}px)`, marginBottom: 50, textAlign: 'center', position: 'relative', zIndex: 1 }}>
        <span style={{ color: tema.colorTexto, fontSize, fontWeight: 500, fontFamily: 'Georgia, serif', fontStyle: 'italic', lineHeight: 1.55 }}>
          {cita}
        </span>
      </div>

      <div style={{ alignSelf: 'flex-end', opacity: interpolate(textProgress, [0.5, 1], [0, 0.3], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }), transform: 'rotate(180deg)', marginTop: -30, position: 'relative', zIndex: 1 }}>
        <QuoteSVG color={tema.colorPrimario} size={48} />
      </div>

      {autor ? (
        <>
          <div style={{ width: lineWidth, height: 2, background: `linear-gradient(90deg, transparent, ${tema.colorPrimario}, transparent)`, marginTop: 40, marginBottom: 24, borderRadius: 2, position: 'relative', zIndex: 1 }} />
          <div style={{ opacity: authorProgress, textAlign: 'center', position: 'relative', zIndex: 1 }}>
            <span style={{ color: tema.colorTexto, fontSize: 30, fontFamily: 'Inter, sans-serif', fontWeight: 700, letterSpacing: 1 }}>{autor}</span>
          </div>
        </>
      ) : null}
    </AbsoluteFill>
  );
};
