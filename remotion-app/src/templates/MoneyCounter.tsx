/* MoneyCounter — Contador grande con glow verde, label y 3 mini-cards de contexto.
 * Props: valor (number), etiqueta (string), duracionFrames (number), cuenta? (string)
 */
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { getTema } from '../temas';
import { VideoBackground } from '../components/VideoBackground';

interface MoneyCounterProps {
  valor: number;
  etiqueta: string;
  duracionFrames: number;
  cuenta?: string;
}

export const MoneyCounter = ({ valor, etiqueta, duracionFrames, cuenta }: MoneyCounterProps) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const tema = getTema(cuenta);

  const fadeOut = 1 /* sin oscurecer al final: el corte a la siguiente escena lo hace Escena */;

  // Contador spring-eased
  const counterSpring = spring({
    frame: frame - 8,
    fps,
    config: { damping: 14, stiffness: 55, mass: 1.5 },
    durationInFrames: 70,
  });
  const currentValue = Math.round(
    interpolate(counterSpring, [0, 1], [0, valor], {
      extrapolateLeft: 'clamp', extrapolateRight: 'clamp',
    })
  );
  const formattedValue = currentValue.toLocaleString('es-MX');

  const labelProgress = interpolate(frame, [0, 14], [0, 1], {
    extrapolateLeft: 'clamp', extrapolateRight: 'clamp',
  });

  const scaleSpring = spring({
    frame,
    fps,
    config: { damping: 9, stiffness: 200, mass: 0.8 },
    durationInFrames: 22,
  });

  // Mini-cards con stagger
  const cardsProgress = interpolate(frame, [55, 75], [0, 1], {
    extrapolateLeft: 'clamp', extrapolateRight: 'clamp',
  });
  const cardsY = interpolate(cardsProgress, [0, 1], [30, 0]);

  const MINI_CARDS = [
    { icon: '↑', value: '32%', label: 'vs mes pasado' },
    { icon: '📦', value: '156', label: 'pedidos atendidos' },
    { icon: '★', value: '4.8', label: 'satisfacción' },
  ];

  return (
    <AbsoluteFill
      style={{
        background: `radial-gradient(ellipse at 50% 45%, rgba(16,185,129,0.08) 0%, ${tema.colorFondo} 60%)`,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        opacity: fadeOut,
        padding: '0 48px',
        overflow: 'hidden',
      }}
    >
      <VideoBackground cuenta={cuenta} />
      {/* Glow verde de fondo */}
      <div
        style={{
          position: 'absolute',
          width: 800,
          height: 800,
          borderRadius: '50%',
          background: 'radial-gradient(circle, rgba(16,185,129,0.06) 0%, transparent 70%)',
          pointerEvents: 'none',
        }}
      />

      {/* Label */}
      <div style={{ marginBottom: 24, opacity: labelProgress, position: 'relative', zIndex: 1 }}>
        <span
          style={{
            color: 'rgba(255,255,255,0.55)',
            fontSize: 28,
            fontWeight: 700,
            fontFamily: 'Inter, sans-serif',
            letterSpacing: 4,
            textTransform: 'uppercase',
          }}
        >
          {etiqueta}
        </span>
      </div>

      {/* Número principal */}
      <div
        style={{
          transform: `scale(${scaleSpring})`,
          display: 'flex',
          alignItems: 'baseline',
          position: 'relative',
          zIndex: 1,
          marginBottom: 16,
        }}
      >
        <span
          style={{
            color: '#10b981',
            fontSize: 100,
            fontWeight: 900,
            fontFamily: 'Inter, sans-serif',
            lineHeight: 1,
            marginBottom: 20,
          }}
        >
          $
        </span>
        <span
          style={{
            color: '#ffffff',
            fontSize: 220,
            fontWeight: 900,
            fontFamily: 'Inter, sans-serif',
            lineHeight: 1,
            letterSpacing: -8,
            textShadow: '0 0 80px rgba(16,185,129,0.5)',
          }}
        >
          {formattedValue}
        </span>
      </div>

      {/* Línea separadora */}
      <div
        style={{
          width: interpolate(labelProgress, [0, 1], [0, 200]),
          height: 2,
          background: 'linear-gradient(90deg, transparent, rgba(16,185,129,0.6), transparent)',
          marginBottom: 52,
          borderRadius: 2,
        }}
      />

      {/* 3 mini-cards horizontales */}
      <div
        style={{
          display: 'flex',
          gap: 20,
          opacity: cardsProgress,
          transform: `translateY(${cardsY}px)`,
          position: 'relative',
          zIndex: 1,
          width: '100%',
        }}
      >
        {MINI_CARDS.map((card, i) => {
          const cardDelay = i * 8;
          const cardProgress = interpolate(frame, [60 + cardDelay, 76 + cardDelay], [0, 1], {
            extrapolateLeft: 'clamp', extrapolateRight: 'clamp',
          });
          return (
            <div
              key={i}
              style={{
                flex: 1,
                background: 'rgba(255,255,255,0.06)',
                backdropFilter: 'blur(20px)',
                border: '1px solid rgba(255,255,255,0.10)',
                borderRadius: 28,
                padding: '28px 20px',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: 8,
                opacity: cardProgress,
                transform: `translateY(${interpolate(cardProgress, [0, 1], [20, 0])}px)`,
              }}
            >
              <span style={{ color: '#10b981', fontSize: 36, fontWeight: 900, fontFamily: 'Inter, sans-serif', lineHeight: 1 }}>
                {card.icon === '★' ? '★ ' : card.icon === '📦' ? '' : card.icon}{card.value}
              </span>
              <span style={{ color: 'rgba(255,255,255,0.5)', fontSize: 20, fontFamily: 'Inter, sans-serif', textAlign: 'center', lineHeight: 1.3 }}>
                {card.label}
              </span>
            </div>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};
