/* StatBig — Número gigante centrado con glow, línea separadora y contexto.
 * Props: numero (number), prefijo? (string), sufijo? (string), contexto (string), duracionFrames (number), cuenta? (string)
 */
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { getTema } from '../temas';
import { VideoBackground } from '../components/VideoBackground';

interface StatBigProps {
  numero: number;
  prefijo?: string;
  sufijo?: string;
  contexto: string;
  duracionFrames: number;
  cuenta?: string;
}

export const StatBig = ({ numero, prefijo = '', sufijo = '', contexto, duracionFrames, cuenta }: StatBigProps) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const tema = getTema(cuenta);

  const fadeOut = 1 /* sin oscurecer al final: el corte a la siguiente escena lo hace Escena */;

  const scaleSpring = spring({
    frame,
    fps,
    config: { damping: 8, stiffness: 200, mass: 0.8 },
    durationInFrames: 22,
  });

  const counterSpring = spring({
    frame: frame - 5,
    fps,
    config: { damping: 14, stiffness: 60, mass: 1.4 },
    durationInFrames: 60,
  });
  const currentValue = Math.round(
    interpolate(counterSpring, [0, 1], [0, numero], {
      extrapolateLeft: 'clamp', extrapolateRight: 'clamp',
    })
  );

  const contextProgress = interpolate(frame, [40, 55], [0, 1], {
    extrapolateLeft: 'clamp', extrapolateRight: 'clamp',
  });
  const contextY = interpolate(contextProgress, [0, 1], [20, 0]);

  const glowPulse = Math.sin(frame / 30 * Math.PI) * 0.3 + 0.7;

  return (
    <AbsoluteFill
      style={{
        background: tema.gradiente,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        opacity: fadeOut,
        padding: '0 48px',
      }}
    >
      <VideoBackground cuenta={cuenta} />
      <div
        style={{
          position: 'absolute',
          width: 700,
          height: 700,
          borderRadius: '50%',
          background: `radial-gradient(circle, ${tema.colorPrimario}${Math.round(0.12 * glowPulse * 255).toString(16).padStart(2, '0')} 0%, transparent 70%)`,
          pointerEvents: 'none',
        }}
      />

      <div
        style={{
          transform: `scale(${scaleSpring})`,
          display: 'flex',
          alignItems: 'baseline',
          position: 'relative',
          zIndex: 1,
        }}
      >
        {prefijo ? (
          <span style={{ color: tema.colorPrimario, fontSize: 80, fontWeight: 900, fontFamily: 'Inter, sans-serif', lineHeight: 1, marginBottom: 16 }}>
            {prefijo}
          </span>
        ) : null}
        <span
          style={{
            color: tema.colorTexto,
            fontSize: 180,
            fontWeight: 900,
            fontFamily: 'Inter, sans-serif',
            lineHeight: 1,
            letterSpacing: -6,
            textShadow: `0 0 80px ${tema.colorPrimario}88`,
          }}
        >
          {currentValue}
        </span>
        {sufijo ? (
          <span style={{ color: tema.colorPrimario, fontSize: 80, fontWeight: 900, fontFamily: 'Inter, sans-serif', lineHeight: 1, marginBottom: 16 }}>
            {sufijo}
          </span>
        ) : null}
      </div>

      <div
        style={{
          width: interpolate(contextProgress, [0, 1], [0, 80]),
          height: 3,
          background: `linear-gradient(90deg, transparent, ${tema.colorPrimario}, transparent)`,
          marginTop: 28,
          marginBottom: 28,
          borderRadius: 2,
        }}
      />

      <div
        style={{
          opacity: contextProgress,
          transform: `translateY(${contextY}px)`,
          position: 'relative',
          zIndex: 1,
          maxWidth: '80%',
          textAlign: 'center',
        }}
      >
        <span
          style={{
            color: `${tema.colorTexto}b3`,
            fontSize: 36,
            fontWeight: 400,
            fontFamily: 'Inter, sans-serif',
            textAlign: 'center',
            lineHeight: 1.4,
          }}
        >
          {contexto}
        </span>
      </div>
    </AbsoluteFill>
  );
};
