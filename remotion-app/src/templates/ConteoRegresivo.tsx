/* ConteoRegresivo — 3→2→1 dramático con números enormes y glow pulsante.
 * Props: textoFinal (string), duracionFrames (number), cuenta? (string)
 */
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { getTema } from '../temas';
import { VideoBackground } from '../components/VideoBackground';

interface ConteoRegresivoProps {
  textoFinal: string;
  duracionFrames: number;
  cuenta?: string;
}

export const ConteoRegresivo = ({ textoFinal, duracionFrames, cuenta }: ConteoRegresivoProps) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const tema = getTema(cuenta);

  const sectionLength = Math.floor(duracionFrames / 4);
  const fadeOut = 1 /* sin oscurecer al final: el corte a la siguiente escena lo hace Escena */;

  const numbers = [3, 2, 1];
  const currentSection = Math.min(Math.floor(frame / sectionLength), 3);
  const sectionFrame = frame % sectionLength;

  const countSpring = spring({ frame: sectionFrame, fps, config: { damping: 7, stiffness: 280, mass: 0.6 }, durationInFrames: 16 });
  const countScale = interpolate(countSpring, [0, 1], [1.5, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const countFadeOut = interpolate(sectionFrame, [sectionLength - 12, sectionLength], [1, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const countFadeIn = interpolate(sectionFrame, [0, 8], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const glowPulse = interpolate(sectionFrame, [0, sectionLength * 0.6], [1, 0.2], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });

  const finalStart = sectionLength * 3;
  const finalProgress = interpolate(frame, [finalStart, finalStart + 20], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const finalY = interpolate(finalProgress, [0, 1], [60, 0]);

  const countColors = [tema.colorTexto, tema.colorAcento, tema.colorPrimario];

  return (
    <AbsoluteFill
      style={{
        background: tema.gradiente,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        opacity: fadeOut,
        overflow: 'hidden',
      }}
    >
      <VideoBackground cuenta={cuenta} />
      {currentSection < 3 && (
        <div style={{ position: 'absolute', inset: 0, background: `radial-gradient(circle at 50% 50%, ${tema.colorPrimario}${Math.round(glowPulse * 40).toString(16).padStart(2, '0')} 0%, transparent 55%)`, pointerEvents: 'none' }} />
      )}

      {currentSection < 3 && (
        <>
          <div style={{ position: 'absolute', width: interpolate(sectionFrame, [0, sectionLength], [100, 900]), height: interpolate(sectionFrame, [0, sectionLength], [100, 900]), borderRadius: '50%', border: `2px solid ${countColors[currentSection]}22`, opacity: interpolate(sectionFrame, [0, sectionLength], [0.7, 0]) }} />
          <span style={{ color: countColors[currentSection], fontSize: 300, fontWeight: 900, fontFamily: 'Inter, sans-serif', lineHeight: 1, letterSpacing: -12, transform: `scale(${countScale})`, opacity: Math.min(countFadeIn, countFadeOut), position: 'absolute', textShadow: `0 0 120px ${countColors[currentSection]}88` }}>
            {numbers[currentSection]}
          </span>
        </>
      )}

      {currentSection >= 3 && (
        <div style={{ opacity: finalProgress, transform: `translateY(${finalY}px)`, textAlign: 'center', padding: '0 80px', position: 'relative', zIndex: 1 }}>
          <span style={{ color: tema.colorTexto, fontSize: 72, fontWeight: 900, fontFamily: 'Inter, sans-serif', lineHeight: 1.2, textShadow: `0 0 60px ${tema.colorPrimario}72` }}>
            {textoFinal}
          </span>
        </div>
      )}
    </AbsoluteFill>
  );
};
