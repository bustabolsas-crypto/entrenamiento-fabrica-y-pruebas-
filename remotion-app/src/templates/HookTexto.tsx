/* HookTexto — Texto principal con scale spring + subtítulo pill glassmorphism.
 * Props: textoPrincipal (string), textoSecundario? (string), duracionFrames (number), cuenta? (string)
 */
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { getTema } from '../temas';
import { VideoBackground } from '../components/VideoBackground';

interface HookTextoProps {
  textoPrincipal: string;
  textoSecundario?: string;
  duracionFrames: number;
  cuenta?: string;
}

export const HookTexto = ({ textoPrincipal, textoSecundario = '', duracionFrames, cuenta }: HookTextoProps) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const tema = getTema(cuenta);

  const fadeOut = 1 /* sin oscurecer al final: el corte a la siguiente escena lo hace Escena */;

  const scaleSpring = spring({
    frame,
    fps,
    config: { damping: 10, stiffness: 160, mass: 0.9 },
    durationInFrames: 24,
  });
  const scale = interpolate(scaleSpring, [0, 1], [0.85, 1], {
    extrapolateLeft: 'clamp', extrapolateRight: 'clamp',
  });
  const textOpacity = interpolate(scaleSpring, [0, 0.3], [0, 1], {
    extrapolateLeft: 'clamp', extrapolateRight: 'clamp',
  });

  const subtitleProgress = interpolate(frame, [18, 32], [0, 1], {
    extrapolateLeft: 'clamp', extrapolateRight: 'clamp',
  });
  const subtitleY = interpolate(subtitleProgress, [0, 1], [24, 0]);

  return (
    <AbsoluteFill
      style={{
        background: `radial-gradient(ellipse at 50% 50%, ${tema.colorFondo}ee 0%, ${tema.colorFondo} 70%)`,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '0 48px',
        opacity: fadeOut,
        overflow: 'hidden',
      }}
    >
      <VideoBackground cuenta={cuenta} />
      <p
        style={{
          color: tema.colorTexto,
          fontSize: 96,
          fontWeight: 900,
          fontFamily: 'Inter, sans-serif',
          textAlign: 'center',
          lineHeight: 1.0,
          margin: 0,
          marginBottom: textoSecundario ? 52 : 0,
          transform: `scale(${scale})`,
          opacity: textOpacity,
          position: 'relative',
          zIndex: 1,
        }}
      >
        {textoPrincipal}
      </p>

      {textoSecundario ? (
        <div
          style={{
            opacity: subtitleProgress,
            transform: `translateY(${subtitleY}px)`,
            position: 'relative',
            zIndex: 1,
          }}
        >
          <div
            style={{
              background: 'rgba(255,255,255,0.06)',
              border: '1px solid rgba(255,255,255,0.10)',
              backdropFilter: 'blur(20px)',
              borderRadius: 100,
              padding: '16px 32px',
            }}
          >
            <span
              style={{
                color: tema.colorPrimario,
                fontSize: 44,
                fontWeight: 600,
                fontFamily: 'Inter, sans-serif',
                textAlign: 'center',
                lineHeight: 1.3,
              }}
            >
              {textoSecundario}
            </span>
          </div>
        </div>
      ) : null}
    </AbsoluteFill>
  );
};
