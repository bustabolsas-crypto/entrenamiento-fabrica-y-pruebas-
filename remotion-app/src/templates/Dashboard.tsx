/* Dashboard — Métricas en cards glassmorphism con iconos SVG y contador spring.
 * Props: titulo (string), metricas ([{label, valor, sufijo, color}]), duracionFrames (number), cuenta? (string)
 */
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { getTema } from '../temas';
import { VideoBackground } from '../components/VideoBackground';

interface Metrica {
  label: string;
  valor: number;
  sufijo: string;
  color: string;
}

interface DashboardProps {
  titulo: string;
  metricas: Metrica[];
  duracionFrames: number;
  cuenta?: string;
}

const MetricIcon = ({ label, color }: { label: string; color: string }) => {
  const lower = label.toLowerCase();
  const size = 40;
  if (lower.includes('venta') || lower.includes('ingreso') || lower.includes('ganancia')) {
    return (
      <svg width={size} height={size} viewBox="0 0 40 40" fill="none">
        <path d="M6 28L14 18L20 24L28 12L34 18" stroke={color} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"/>
        <path d="M28 12H34V18" stroke={color} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"/>
      </svg>
    );
  }
  if (lower.includes('client') || lower.includes('usuario') || lower.includes('persona')) {
    return (
      <svg width={size} height={size} viewBox="0 0 40 40" fill="none">
        <circle cx="16" cy="14" r="6" stroke={color} strokeWidth="2.5"/>
        <path d="M4 34C4 27.4 9.4 22 16 22" stroke={color} strokeWidth="2.5" strokeLinecap="round"/>
        <circle cx="28" cy="16" r="5" stroke={color} strokeWidth="2.5"/>
        <path d="M20 34C20 28.2 24 23.5 28 22.5C32 23.5 36 28.2 36 34" stroke={color} strokeWidth="2.5" strokeLinecap="round"/>
      </svg>
    );
  }
  if (lower.includes('tiempo') || lower.includes('respuesta') || lower.includes('hora') || lower.includes('seg')) {
    return (
      <svg width={size} height={size} viewBox="0 0 40 40" fill="none">
        <circle cx="20" cy="22" r="14" stroke={color} strokeWidth="2.5"/>
        <path d="M20 14V22L26 26" stroke={color} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/>
        <path d="M16 6H24" stroke={color} strokeWidth="2.5" strokeLinecap="round"/>
      </svg>
    );
  }
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" fill="none">
      <rect x="6" y="22" width="7" height="12" rx="2" stroke={color} strokeWidth="2.5"/>
      <rect x="16" y="14" width="7" height="20" rx="2" stroke={color} strokeWidth="2.5"/>
      <rect x="26" y="8" width="7" height="26" rx="2" stroke={color} strokeWidth="2.5"/>
    </svg>
  );
};

export const Dashboard = ({ titulo, metricas, duracionFrames, cuenta }: DashboardProps) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const tema = getTema(cuenta);
  const items = metricas.slice(0, 3);

  const fadeOut = 1 /* sin oscurecer al final: el corte a la siguiente escena lo hace Escena */;
  const tituloProgress = interpolate(frame, [0, 15], [0, 1], {
    extrapolateLeft: 'clamp', extrapolateRight: 'clamp',
  });
  const tituloY = interpolate(tituloProgress, [0, 1], [-60, 0]);

  return (
    <AbsoluteFill
      style={{
        background: tema.gradiente,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        opacity: fadeOut,
      }}
    >
      <VideoBackground cuenta={cuenta} />
      <div
        style={{
          position: 'absolute',
          top: 0, left: 0, right: 0, bottom: 0,
          background: `radial-gradient(ellipse at 50% 20%, ${tema.colorPrimario}1a 0%, transparent 60%)`,
          pointerEvents: 'none',
        }}
      />

      <div
        style={{
          marginTop: 180,
          marginBottom: 56,
          opacity: tituloProgress,
          transform: `translateY(${tituloY}px)`,
          width: '84%',
          textAlign: 'center',
        }}
      >
        <span style={{ color: tema.colorTexto, fontSize: 68, fontWeight: 900, fontFamily: 'Inter, sans-serif', lineHeight: 1.2 }}>
          {titulo}
        </span>
      </div>

      {items.map((metrica, i) => {
        const cardStart = 20 + i * 22;
        const cardSpring = spring({ frame: frame - cardStart, fps, config: { damping: 8, stiffness: 220, mass: 0.8 }, durationInFrames: 20 });
        const cardY = interpolate(cardSpring, [0, 1], [50, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
        const cardOpacity = interpolate(cardSpring, [0, 0.3], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });

        const counterSpring = spring({ frame: frame - (cardStart + 5), fps, config: { damping: 12, stiffness: 80, mass: 1.2 }, durationInFrames: 50 });
        const valorVisible = Math.round(interpolate(counterSpring, [0, 1], [0, metrica.valor], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }));
        const iconBg = metrica.color + '1a';

        return (
          <div
            key={i}
            style={{
              width: '84%',
              background: 'rgba(255,255,255,0.06)',
              backdropFilter: 'blur(20px)',
              border: '1px solid rgba(255,255,255,0.10)',
              borderRadius: 28,
              padding: '44px 50px',
              marginBottom: i < items.length - 1 ? 48 : 0,
              boxShadow: `0 0 40px ${tema.colorPrimario}4d`,
              opacity: cardOpacity,
              transform: `translateY(${cardY}px)`,
              display: 'flex',
              flexDirection: 'column',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 18, marginBottom: 16 }}>
              <div style={{ width: 72, height: 72, borderRadius: 18, backgroundColor: iconBg, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                <MetricIcon label={metrica.label} color={metrica.color} />
              </div>
              <span style={{ color: 'rgba(255,255,255,0.6)', fontSize: 34, fontFamily: 'Inter, sans-serif', fontWeight: 600, lineHeight: 1.2 }}>
                {metrica.label}
              </span>
            </div>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: 8 }}>
              <span style={{ color: metrica.color, fontSize: 130, fontWeight: 900, fontFamily: 'Inter, sans-serif', lineHeight: 1, textShadow: `0 0 40px ${metrica.color}66` }}>
                {valorVisible}
              </span>
              {metrica.sufijo ? (
                <span style={{ color: metrica.color, opacity: 0.7, fontSize: 70, fontWeight: 700, fontFamily: 'Inter, sans-serif', lineHeight: 1 }}>
                  {metrica.sufijo}
                </span>
              ) : null}
            </div>
          </div>
        );
      })}
    </AbsoluteFill>
  );
};
