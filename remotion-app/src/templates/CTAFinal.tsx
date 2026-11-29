/* CTAFinal — Logo Digitaliza con glow pulsante, botón CTA con partículas y teléfono con slide-up.
 * Props: mensajePrincipal (string), cta (string), telefono (string), duracionFrames (number)
 */
import { AbsoluteFill, Img, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { getTema } from '../temas';
import { VideoBackground } from '../components/VideoBackground';

interface CTAFinalProps {
  mensajePrincipal: string;
  cta: string;
  telefono: string;
  duracionFrames: number;
  cuenta?: string;
}

const PARTICLE_ANGLES = [0, 45, 90, 135, 180, 225, 270, 315].map(d => d * Math.PI / 180);

export const CTAFinal = ({ mensajePrincipal, cta, telefono, duracionFrames, cuenta }: CTAFinalProps) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const tema = getTema(cuenta); // eslint-disable-line @typescript-eslint/no-unused-vars

  const fadeOut = 1 /* sin oscurecer al final: el corte a la siguiente escena lo hace Escena */;

  // Logo: spring scale + rotación
  const logoSpring = spring({
    frame,
    fps,
    config: { damping: 9, stiffness: 180, mass: 0.8 },
    durationInFrames: 25,
  });
  const logoScale = logoSpring;
  const logoRotation = interpolate(logoSpring, [0, 1], [-12, 0], {
    extrapolateLeft: 'clamp', extrapolateRight: 'clamp',
  });

  // Glow pulsante detrás del logo
  const glowPulse = Math.sin(frame / 20 * Math.PI) * 0.35 + 0.65;
  const glowScale = Math.sin(frame / 25 * Math.PI) * 0.08 + 1.0;

  // Mensaje principal: fade + slide desde abajo (20-32)
  const mensajeProgress = interpolate(frame, [20, 32], [0, 1], {
    extrapolateLeft: 'clamp', extrapolateRight: 'clamp',
  });
  const mensajeY = interpolate(mensajeProgress, [0, 1], [40, 0]);

  // Botón CTA: bounce spring (30-50)
  const ctaSpring = spring({
    frame: frame - 30,
    fps,
    config: { damping: 7, stiffness: 220, mass: 0.7 },
    durationInFrames: 22,
  });
  const ctaScale = ctaSpring;

  // Pulse en el botón (frame 75+, ciclo de 36 frames) — scale 1→1.08
  const pulseFrame = Math.max(0, frame - 75);
  const pulseProgress = (pulseFrame % 36) / 36;
  const pulseScale = frame >= 75
    ? interpolate(pulseProgress, [0, 0.5, 1], [1.0, 1.08, 1.0])
    : 1;

  const ctaFinalScale = ctaScale * pulseScale;

  // Partículas explosión cuando aparece el botón (frame 30-70)
  const particleFrame = frame - 30;
  const particleProgress = interpolate(particleFrame, [0, 40], [0, 1], {
    extrapolateLeft: 'clamp', extrapolateRight: 'clamp',
  });
  const particleOpacity = interpolate(particleFrame, [0, 10, 40], [0, 1, 0], {
    extrapolateLeft: 'clamp', extrapolateRight: 'clamp',
  });

  // Teléfono: slide-up con spring (45-60)
  const telSpring = spring({
    frame: frame - 45,
    fps,
    config: { damping: 12, stiffness: 200, mass: 0.8 },
    durationInFrames: 20,
  });
  const telY = interpolate(telSpring, [0, 1], [40, 0], {
    extrapolateLeft: 'clamp', extrapolateRight: 'clamp',
  });
  const telOpacity = interpolate(telSpring, [0, 0.3], [0, 1], {
    extrapolateLeft: 'clamp', extrapolateRight: 'clamp',
  });

  return (
    <AbsoluteFill
      style={{
        backgroundColor: '#0b1120',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        opacity: fadeOut,
        overflow: 'hidden',
      }}
    >
      <VideoBackground cuenta={cuenta} />
      {/* Logo con glow radial pulsante */}
      <div
        style={{
          marginTop: 380,
          position: 'relative',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        {/* Glow rings */}
        <div
          style={{
            position: 'absolute',
            width: 520 * glowScale,
            height: 520 * glowScale,
            borderRadius: '50%',
            background: `radial-gradient(circle, rgba(37,99,235,${0.25 * glowPulse}) 0%, rgba(37,99,235,${0.08 * glowPulse}) 40%, transparent 70%)`,
          }}
        />
        <div
          style={{
            position: 'absolute',
            width: 380,
            height: 380,
            borderRadius: '50%',
            background: `radial-gradient(circle, rgba(96,165,250,${0.15 * glowPulse}) 0%, transparent 60%)`,
          }}
        />

        <div
          style={{
            opacity: logoSpring,
            transform: `scale(${logoScale}) rotate(${logoRotation}deg)`,
            position: 'relative',
            zIndex: 1,
          }}
        >
          <Img
            src={staticFile('digitaliza-logo.jpeg')}
            style={{
              width: 380,
              height: 380,
              objectFit: 'contain',
              borderRadius: 44,
            }}
          />
        </div>
      </div>

      {/* Mensaje principal */}
      <div
        style={{
          marginTop: 90,
          opacity: mensajeProgress,
          transform: `translateY(${mensajeY}px)`,
          padding: '0 80px',
          textAlign: 'center',
        }}
      >
        <span
          style={{
            color: '#ffffff',
            fontSize: 80,
            fontWeight: 800,
            fontFamily: 'Inter, sans-serif',
            lineHeight: 1.2,
          }}
        >
          {mensajePrincipal}
        </span>
      </div>

      {/* Botón CTA + partículas */}
      <div style={{ position: 'relative', marginTop: 90 }}>
        {/* Partículas explosión */}
        {frame >= 30 && PARTICLE_ANGLES.map((angle, i) => {
          const dist = interpolate(particleProgress, [0, 1], [0, 180 + i * 15]);
          const px = Math.cos(angle) * dist;
          const py = Math.sin(angle) * dist;
          const size = 12 + (i % 3) * 4;
          return (
            <div
              key={i}
              style={{
                position: 'absolute',
                width: size,
                height: size,
                borderRadius: '50%',
                backgroundColor: i % 2 === 0 ? '#2563eb' : '#60a5fa',
                left: '50%',
                top: '50%',
                transform: `translate(calc(-50% + ${px}px), calc(-50% + ${py}px))`,
                opacity: particleOpacity,
              }}
            />
          );
        })}

        <div
          style={{
            transform: `scale(${ctaFinalScale})`,
            backgroundColor: '#2563eb',
            borderRadius: 9999,
            padding: '30px 80px',
            boxShadow: '0 12px 48px rgba(37,99,235,0.5)',
          }}
        >
          <span
            style={{
              color: '#ffffff',
              fontSize: 50,
              fontWeight: 700,
              fontFamily: 'Inter, sans-serif',
              whiteSpace: 'nowrap',
            }}
          >
            {cta}
          </span>
        </div>
      </div>

      {/* Teléfono con slide-up */}
      <div
        style={{
          marginTop: 80,
          opacity: telOpacity,
          transform: `translateY(${telY}px)`,
        }}
      >
        <span
          style={{
            color: '#60a5fa',
            fontSize: 60,
            fontFamily: 'Inter, sans-serif',
            fontWeight: 500,
            letterSpacing: 2,
          }}
        >
          {telefono}
        </span>
      </div>
    </AbsoluteFill>
  );
};
