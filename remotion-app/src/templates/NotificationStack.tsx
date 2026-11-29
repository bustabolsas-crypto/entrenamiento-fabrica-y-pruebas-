/* NotificationStack — Notificaciones iOS lock-screen con glassmorphism y stagger.
 * Props: notificaciones ([{nombre, mensaje, hora}]), duracionFrames (number), cuenta? (string)
 */
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { getTema } from '../temas';
import { VideoBackground } from '../components/VideoBackground';

interface Notificacion {
  nombre: string;
  mensaje: string;
  hora: string;
}

interface NotificationStackProps {
  notificaciones: Notificacion[];
  duracionFrames: number;
  cuenta?: string;
}

const NOTIF_STAGGER = 18;

const WaIcon = () => (
  <div style={{ width: 52, height: 52, borderRadius: '50%', backgroundColor: '#25D366', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
    <svg width="28" height="28" viewBox="0 0 28 28" fill="none">
      <path d="M14 2C7.4 2 2 7.4 2 14C2 16.4 2.7 18.6 3.8 20.4L2 26L7.9 24.3C9.6 25.3 11.7 26 14 26C20.6 26 26 20.6 26 14C26 7.4 20.6 2 14 2Z" fill="white"/>
      <path d="M10.3 9.5C10 8.8 9.4 8.8 9.1 8.8C8.8 8.8 8.5 8.8 8.2 9.1C7.9 9.4 7 10.3 7 12C7 13.7 8.2 15.3 8.4 15.6C8.6 15.9 10.9 19.5 14.5 21C15.4 21.4 16.1 21.6 16.6 21.8C17.4 22 18.1 22 18.6 21.8C19.2 21.5 20.2 20.7 20.4 19.6C20.6 18.5 20.6 17.7 20.4 17.6C20.2 17.5 19.9 17.3 19.3 17C18.7 16.7 17 15.9 16.7 15.8C16.4 15.6 16.2 15.6 15.9 16L15 17.2C14.7 17.6 14.5 17.6 14.1 17.4C12.8 16.8 11.8 16.3 11 15.3C10.4 14.6 10 13.8 9.7 13.3C9.5 13 9.6 12.8 9.8 12.6L10.5 11.8C10.7 11.6 10.7 11.4 10.6 11.2C10.5 10.9 10.3 9.5 10.3 9.5Z" fill="#25D366"/>
    </svg>
  </div>
);

export const NotificationStack = ({ notificaciones, duracionFrames, cuenta }: NotificationStackProps) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const tema = getTema(cuenta);

  const fadeOut = 1 /* sin oscurecer al final: el corte a la siguiente escena lo hace Escena */;
  const labelProgress = interpolate(frame, [0, 12], [0, 1], {
    extrapolateLeft: 'clamp', extrapolateRight: 'clamp',
  });

  const count = Math.min(notificaciones.length, 6);
  const availableHeight = 1920 - 300 - 120;
  const cardHeight = Math.floor(availableHeight / count) - 16;

  return (
    <AbsoluteFill
      style={{
        background: tema.gradiente,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        padding: '0 40px',
        opacity: fadeOut,
        overflow: 'hidden',
      }}
    >
      <VideoBackground cuenta={cuenta} />
      <div style={{ position: 'absolute', inset: 0, background: `radial-gradient(ellipse at 50% 30%, ${tema.colorPrimario}12 0%, transparent 60%)`, pointerEvents: 'none' }} />

      <div style={{ marginTop: 160, marginBottom: 40, opacity: labelProgress, textAlign: 'center' }}>
        <span style={{ color: 'rgba(255,255,255,0.4)', fontSize: 32, fontFamily: 'Inter, sans-serif', fontWeight: 600, letterSpacing: 3, textTransform: 'uppercase' }}>
          Mensajes entrantes
        </span>
      </div>

      <div style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: 16, flex: 1 }}>
        {notificaciones.slice(0, 6).map((notif, i) => {
          const startFrame = 10 + i * NOTIF_STAGGER;
          const dropSpring = spring({ frame: frame - startFrame, fps, config: { damping: 12, stiffness: 240, mass: 0.75 } });
          const translateY = interpolate(dropSpring, [0, 1], [-200, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
          const opacity = interpolate(dropSpring, [0, 0.25], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });

          return (
            <div
              key={i}
              style={{
                width: '100%',
                height: cardHeight,
                background: 'rgba(255,255,255,0.06)',
                backdropFilter: 'blur(20px)',
                border: '1px solid rgba(255,255,255,0.10)',
                borderRadius: 20,
                padding: '0 20px',
                transform: `translateY(${translateY}px)`,
                opacity,
                display: 'flex',
                alignItems: 'center',
                gap: 18,
              }}
            >
              <WaIcon />
              <div style={{ flex: 1, overflow: 'hidden' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                  <span style={{ color: '#ffffff', fontSize: 28, fontWeight: 700, fontFamily: 'Inter, sans-serif' }}>{notif.nombre}</span>
                  <span style={{ color: 'rgba(255,255,255,0.45)', fontSize: 22, fontFamily: 'Inter, sans-serif' }}>{notif.hora}</span>
                </div>
                <span style={{ color: 'rgba(255,255,255,0.75)', fontSize: 24, fontFamily: 'Inter, sans-serif', lineHeight: 1.3, display: 'block', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {notif.mensaje}
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};
