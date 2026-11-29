/* PhoneTilt — iPhone girando lentamente en eje Y con imagen en pantalla.
 * Props: imagenUrl (string), duracionFrames (number), cuenta? (string)
 */
import { AbsoluteFill, Img, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { getTema } from '../temas';
import { VideoBackground } from '../components/VideoBackground';

interface PhoneTiltProps {
  imagenUrl: string;
  duracionFrames: number;
  cuenta?: string;
}

export const PhoneTilt = ({ imagenUrl, duracionFrames, cuenta }: PhoneTiltProps) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const tema = getTema(cuenta);

  const imgSrc = imagenUrl.startsWith('http') ? imagenUrl : staticFile(imagenUrl);

  const fadeOut = 1 /* sin oscurecer al final: el corte a la siguiente escena lo hace Escena */;
  const tiltAngle = Math.sin(frame / 45 * Math.PI) * 10;
  const phoneSpring = spring({ frame, fps, config: { damping: 12, stiffness: 150, mass: 1.0 }, durationInFrames: 30 });
  const phoneY = interpolate(phoneSpring, [0, 1], [120, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const phoneOpacity = interpolate(phoneSpring, [0, 0.3], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const reflectionOpacity = interpolate(Math.abs(tiltAngle), [0, 10], [0.04, 0.18], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const shadowScaleX = interpolate(Math.abs(tiltAngle), [0, 10], [1, 0.82], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });

  return (
    <AbsoluteFill
      style={{
        background: `radial-gradient(ellipse at 50% 35%, ${tema.colorPrimario}12 0%, transparent 55%), ${tema.gradiente}`,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        opacity: fadeOut,
      }}
    >
      <VideoBackground cuenta={cuenta} />
      <div style={{ position: 'absolute', bottom: 260, width: 380, height: 55, borderRadius: '50%', background: 'rgba(0,0,0,0.55)', filter: 'blur(28px)', transform: `scaleX(${shadowScaleX})`, opacity: phoneOpacity }} />

      <div style={{ transform: `perspective(1200px) rotateY(${tiltAngle}deg) translateY(${phoneY}px)`, opacity: phoneOpacity }}>
        <div style={{ width: 500, height: 1060, backgroundColor: '#1a1a1a', borderRadius: 62, padding: '18px 12px 26px', boxShadow: ['0 50px 140px rgba(0,0,0,0.85)', '0 0 0 1.5px rgba(255,255,255,0.16)', 'inset 0 0 0 1px rgba(255,255,255,0.05)'].join(', '), position: 'relative', display: 'flex', flexDirection: 'column' }}>
          <div style={{ flex: 1, borderRadius: 50, overflow: 'hidden', backgroundColor: '#000', position: 'relative' }}>
            <Img src={imgSrc} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
            <div style={{ position: 'absolute', top: 16, left: '50%', transform: 'translateX(-50%)', width: 120, height: 34, backgroundColor: '#000', borderRadius: 17, zIndex: 2 }} />
            <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: '55%', background: `linear-gradient(150deg, rgba(255,255,255,${reflectionOpacity}) 0%, transparent 55%)`, borderRadius: '50px 50px 0 0', pointerEvents: 'none', zIndex: 1 }} />
          </div>
          <div style={{ marginTop: 8, alignSelf: 'center', width: 130, height: 5, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.35)' }} />
        </div>
      </div>
    </AbsoluteFill>
  );
};
