/* Testimonio — 5 estrellas + avatar + cita + pill nombre/negocio con glassmorphism.
 * Props: nombre (string), negocio (string), testimonio (string), avatarUrl? (string), duracionFrames (number), cuenta? (string)
 */
import { AbsoluteFill, Img, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { getTema } from '../temas';
import { VideoBackground } from '../components/VideoBackground';

interface TestimonioProps {
  nombre: string;
  negocio: string;
  testimonio: string;
  avatarUrl?: string;
  duracionFrames: number;
  cuenta?: string;
}

const StarIcon = ({ filled, delay, frame }: { filled: boolean; delay: number; frame: number }) => {
  const starProgress = interpolate(frame, [delay, delay + 10], [0, 1], {
    extrapolateLeft: 'clamp', extrapolateRight: 'clamp',
  });
  const starScale = interpolate(starProgress, [0, 0.6, 1], [0, 1.3, 1]);

  return (
    <div style={{ transform: `scale(${starScale})`, opacity: starProgress }}>
      <svg width="52" height="52" viewBox="0 0 52 52" fill="none">
        <path
          d="M26 4L31.8 18.6H47.5L35.1 27.4L39.9 42L26 33.2L12.1 42L16.9 27.4L4.5 18.6H20.2L26 4Z"
          fill={filled ? '#facc15' : 'rgba(255,255,255,0.15)'}
          stroke={filled ? '#f59e0b' : 'rgba(255,255,255,0.2)'}
          strokeWidth="1.5"
        />
      </svg>
    </div>
  );
};

export const Testimonio = ({ nombre, negocio, testimonio, avatarUrl, duracionFrames, cuenta }: TestimonioProps) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const tema = getTema(cuenta);

  const fadeOut = 1 /* sin oscurecer al final: el corte a la siguiente escena lo hace Escena */;

  // Estrellas: stagger de 5 frames
  const starsProgress = interpolate(frame, [0, 12], [0, 1], {
    extrapolateLeft: 'clamp', extrapolateRight: 'clamp',
  });

  // Avatar
  const avatarSpring = spring({ frame: frame - 20, fps, config: { damping: 9, stiffness: 200, mass: 0.9 }, durationInFrames: 22 });
  const avatarScale = interpolate(avatarSpring, [0, 1], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });

  // Comillas + texto
  const quoteProgress = interpolate(frame, [28, 44], [0, 1], {
    extrapolateLeft: 'clamp', extrapolateRight: 'clamp',
  });
  const quoteY = interpolate(quoteProgress, [0, 1], [32, 0]);

  // Pill nombre/negocio
  const nameProgress = interpolate(frame, [48, 62], [0, 1], {
    extrapolateLeft: 'clamp', extrapolateRight: 'clamp',
  });
  const nameY = interpolate(nameProgress, [0, 1], [24, 0]);

  return (
    <AbsoluteFill
      style={{
        background: `radial-gradient(ellipse at 50% 35%, ${tema.colorPrimario}12 0%, ${tema.colorFondo} 60%), ${tema.gradiente}`,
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
      {/* 5 estrellas con stagger */}
      <div style={{ display: 'flex', gap: 10, marginBottom: 48, opacity: starsProgress }}>
        {[0, 1, 2, 3, 4].map((i) => (
          <StarIcon key={i} filled={true} delay={i * 5} frame={frame} />
        ))}
      </div>

      {/* Avatar */}
      <div
        style={{
          transform: `scale(${avatarScale})`,
          marginBottom: 40,
          position: 'relative',
          zIndex: 1,
        }}
      >
        {avatarUrl ? (
          <Img
            src={avatarUrl}
            style={{
              width: 160,
              height: 160,
              borderRadius: '50%',
              objectFit: 'cover',
              border: `4px solid ${tema.colorPrimario}99`,
              boxShadow: `0 0 40px ${tema.colorPrimario}40`,
            }}
          />
        ) : (
          <div
            style={{
              width: 160,
              height: 160,
              borderRadius: '50%',
              background: `linear-gradient(135deg, ${tema.colorPrimario} 0%, ${tema.colorPrimario}aa 100%)`,
              border: `4px solid ${tema.colorPrimario}99`,
              boxShadow: `0 0 40px ${tema.colorPrimario}40`,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <span style={{ color: '#ffffff', fontSize: 72, fontWeight: 700, fontFamily: 'Inter, sans-serif' }}>
              {nombre.charAt(0).toUpperCase()}
            </span>
          </div>
        )}
      </div>

      {/* Comillas + testimonio */}
      <div style={{ opacity: quoteProgress, transform: `translateY(${quoteY}px)`, alignSelf: 'flex-start', marginBottom: -12, position: 'relative', zIndex: 1 }}>
        <svg width="80" height="60" viewBox="0 0 64 48" fill="none">
          <path d="M0 48V30C0 13.4 10.7 4.7 32 0L35.2 6.4C26.1 9.1 21 14.5 20 22.4H28V48H0ZM36 48V30C36 13.4 46.7 4.7 68 0L71.2 6.4C62.1 9.1 57 14.5 56 22.4H64V48H36Z" fill={tema.colorPrimario}/>
        </svg>
      </div>

      <div
        style={{
          opacity: quoteProgress,
          transform: `translateY(${quoteY}px)`,
          textAlign: 'center',
          marginBottom: 48,
          position: 'relative',
          zIndex: 1,
        }}
      >
        <span
          style={{
            color: tema.colorTexto,
            fontSize: 44,
            fontWeight: 500,
            fontFamily: 'Georgia, serif',
            fontStyle: 'italic',
            lineHeight: 1.4,
          }}
        >
          {testimonio}
        </span>
      </div>

      {/* Pill glassmorphism con nombre y negocio */}
      <div
        style={{
          opacity: nameProgress,
          transform: `translateY(${nameY}px)`,
          position: 'relative',
          zIndex: 1,
        }}
      >
        <div
          style={{
            background: 'rgba(255,255,255,0.06)',
            backdropFilter: 'blur(20px)',
            border: '1px solid rgba(255,255,255,0.10)',
            borderRadius: 100,
            padding: '20px 48px',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 6,
          }}
        >
          <span style={{ color: tema.colorTexto, fontSize: 34, fontWeight: 700, fontFamily: 'Inter, sans-serif' }}>
            {nombre}
          </span>
          <span style={{ color: tema.colorPrimario, fontSize: 28, fontFamily: 'Inter, sans-serif', fontWeight: 400 }}>
            {negocio}
          </span>
        </div>
      </div>
    </AbsoluteFill>
  );
};
