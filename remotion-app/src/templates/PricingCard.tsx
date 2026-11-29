/* PricingCard — Card glassmorphism con precio, features SVG y CTA gradiente.
 * Props: nombrePaquete (string), precio (string|number), features (string[]), cta (string), duracionFrames (number), cuenta? (string)
 */
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { getTema } from '../temas';
import { VideoBackground } from '../components/VideoBackground';

interface PricingCardProps {
  nombrePaquete: string;
  precio: string | number;
  features: string[];
  cta: string;
  duracionFrames: number;
  cuenta?: string;
}

export const PricingCard = ({ nombrePaquete, precio, features, cta, duracionFrames, cuenta }: PricingCardProps) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const tema = getTema(cuenta);

  const fadeOut = 1 /* sin oscurecer al final: el corte a la siguiente escena lo hace Escena */;
  const cardSpring = spring({ frame, fps, config: { damping: 10, stiffness: 180, mass: 0.9 }, durationInFrames: 26 });
  const FEATURE_STAGGER = 10;
  const ctaStartFrame = 16 + features.length * FEATURE_STAGGER;
  const ctaSpring = spring({ frame: frame - ctaStartFrame, fps, config: { damping: 8, stiffness: 200, mass: 0.8 }, durationInFrames: 20 });

  return (
    <AbsoluteFill
      style={{
        background: `radial-gradient(ellipse at 50% 20%, ${tema.colorPrimario}26 0%, transparent 55%), ${tema.gradiente}`,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        opacity: fadeOut,
        padding: '0 48px',
      }}
    >
      <VideoBackground cuenta={cuenta} />
      <div
        style={{
          width: '100%',
          background: 'rgba(255,255,255,0.06)',
          backdropFilter: 'blur(20px)',
          border: '1px solid rgba(255,255,255,0.10)',
          borderRadius: 36,
          padding: '52px 52px',
          transform: `scale(${cardSpring})`,
          boxShadow: `0 0 80px ${tema.colorPrimario}33, 0 24px 64px rgba(0,0,0,0.55)`,
        }}
      >
        <div style={{ marginBottom: 28 }}>
          <div style={{ display: 'inline-flex', background: `${tema.colorPrimario}26`, border: `1px solid ${tema.colorPrimario}66`, borderRadius: 100, padding: '10px 28px' }}>
            <span style={{ color: tema.colorPrimario, fontSize: 28, fontWeight: 600, fontFamily: 'Inter, sans-serif', letterSpacing: 4, textTransform: 'uppercase' }}>
              {nombrePaquete}
            </span>
          </div>
        </div>

        <div style={{ marginBottom: 36 }}>
          <span style={{ color: tema.colorTexto, fontSize: 100, fontWeight: 900, fontFamily: 'Inter, sans-serif', lineHeight: 1, letterSpacing: -3 }}>
            {String(precio)}
          </span>
        </div>

        <div style={{ height: 1, backgroundColor: 'rgba(255,255,255,0.07)', marginBottom: 36 }} />

        {features.slice(0, 6).map((feature, i) => {
          const featureStart = 16 + i * FEATURE_STAGGER;
          const featureProgress = interpolate(frame, [featureStart, featureStart + 10], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
          const featureX = interpolate(featureProgress, [0, 1], [-24, 0]);
          return (
            <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 18, marginBottom: 22, opacity: featureProgress, transform: `translateX(${featureX}px)` }}>
              <div style={{ width: 34, height: 34, borderRadius: '50%', backgroundColor: 'rgba(16,185,129,0.15)', border: '1.5px solid rgba(16,185,129,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                  <path d="M3 8L6.5 11.5L13 5" stroke="#10b981" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
              </div>
              <span style={{ color: 'rgba(255,255,255,0.82)', fontSize: 32, fontFamily: 'Inter, sans-serif', lineHeight: 1.3 }}>{feature}</span>
            </div>
          );
        })}

        <div style={{ marginTop: 36, background: `linear-gradient(135deg, ${tema.colorPrimario} 0%, ${tema.colorPrimario}cc 100%)`, borderRadius: 999, padding: '26px 0', textAlign: 'center', transform: `scale(${ctaSpring})`, boxShadow: `0 8px 32px ${tema.colorPrimario}72` }}>
          <span style={{ color: '#ffffff', fontSize: 38, fontWeight: 700, fontFamily: 'Inter, sans-serif' }}>{cta}</span>
        </div>
      </div>
    </AbsoluteFill>
  );
};
