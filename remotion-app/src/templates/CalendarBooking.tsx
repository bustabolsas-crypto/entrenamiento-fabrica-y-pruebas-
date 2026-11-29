/* CalendarBooking — Barras verticales animadas Lun-Sáb con citas y título grande.
 * Props: citasPorDia ([{dia, citas}]), totalCitas (number), duracionFrames (number), cuenta? (string)
 */
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { getTema } from '../temas';
import { VideoBackground } from '../components/VideoBackground';
import { useT } from '../idioma';

interface CitaDia {
  dia: number;
  citas: number;
}

interface CalendarBookingProps {
  citasPorDia: CitaDia[];
  totalCitas: number;
  duracionFrames: number;
  cuenta?: string;
}


const BAR_STAGGER = 4;

export const CalendarBooking = ({ citasPorDia, totalCitas, duracionFrames, cuenta }: CalendarBookingProps) => {
  const WEEK_LABELS = useT().diasSemana;
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const tema = getTema(cuenta);

  const fadeOut = 1 /* sin oscurecer al final: el corte a la siguiente escena lo hace Escena */;

  const headerProgress = interpolate(frame, [0, 16], [0, 1], {
    extrapolateLeft: 'clamp', extrapolateRight: 'clamp',
  });
  const headerY = interpolate(headerProgress, [0, 1], [-40, 0]);

  // Tomar los primeros 6 valores en orden, ignorando el número de dia
  // (el número dia es del mes y no corresponde a día de semana)
  const slots = WEEK_LABELS.map((_, i) => citasPorDia[i]?.citas ?? 0);
  const maxCitas = Math.max(...slots, 1);

  const MAX_BAR_HEIGHT = 1000;
  const MIN_BAR_HEIGHT = 80;

  return (
    <AbsoluteFill
      style={{
        background: tema.gradiente,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        opacity: fadeOut,
        overflow: 'hidden',
      }}
    >
      <VideoBackground cuenta={cuenta} />
      {/* Glow radial */}
      <div style={{ position: 'absolute', inset: 0, background: `radial-gradient(ellipse at 50% 25%, ${tema.colorPrimario}14 0%, transparent 55%)`, pointerEvents: 'none' }} />

      {/* Título */}
      <div
        style={{
          marginTop: 140,
          marginBottom: 60,
          opacity: headerProgress,
          transform: `translateY(${headerY}px)`,
          textAlign: 'center',
          padding: '0 48px',
        }}
      >
        <div style={{ color: tema.colorPrimario, fontSize: 30, fontWeight: 600, fontFamily: 'Inter, sans-serif', textTransform: 'uppercase', letterSpacing: 4, marginBottom: 16 }}>
          Esta semana
        </div>
        <div style={{ color: tema.colorTexto, fontSize: 64, fontWeight: 900, fontFamily: 'Inter, sans-serif', lineHeight: 1.1 }}>
          {totalCitas} CITAS ESTA SEMANA
        </div>
      </div>

      {/* Gráfico de barras — llena el resto de la pantalla */}
      <div
        style={{
          flex: 1,
          width: '100%',
          display: 'flex',
          alignItems: 'flex-end',
          justifyContent: 'center',
          gap: 20,
          padding: '0 40px 100px',
        }}
      >
        {WEEK_LABELS.map((day, i) => {
          const citas = slots[i];
          const barStart = 20 + i * BAR_STAGGER;

          const barSpring = spring({
            frame: frame - barStart,
            fps,
            config: { damping: 11, stiffness: 130, mass: 1.0 },
            durationInFrames: 35,
          });

          const targetHeight = citas > 0
            ? Math.max((citas / maxCitas) * MAX_BAR_HEIGHT, MIN_BAR_HEIGHT)
            : MIN_BAR_HEIGHT * 0.3;

          const barHeight = interpolate(barSpring, [0, 1], [0, targetHeight], {
            extrapolateLeft: 'clamp', extrapolateRight: 'clamp',
          });

          const barOpacity = interpolate(barSpring, [0, 0.25], [0, 1], {
            extrapolateLeft: 'clamp', extrapolateRight: 'clamp',
          });

          // Counter 0 → citas
          const counterSpring = spring({
            frame: frame - (barStart + 10),
            fps,
            config: { damping: 14, stiffness: 80, mass: 1.2 },
            durationInFrames: 40,
          });
          const countVisible = Math.round(interpolate(counterSpring, [0, 1], [0, citas], {
            extrapolateLeft: 'clamp', extrapolateRight: 'clamp',
          }));

          const numOpacity = interpolate(frame, [barStart + 12, barStart + 24], [0, 1], {
            extrapolateLeft: 'clamp', extrapolateRight: 'clamp',
          });

          return (
            <div
              key={i}
              style={{
                width: 110,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: 14,
              }}
            >
              {/* Número encima */}
              <div style={{ opacity: citas > 0 ? numOpacity : 0, minHeight: 44, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <span style={{ color: tema.colorTexto, fontSize: 34, fontWeight: 700, fontFamily: 'Inter, sans-serif' }}>
                  {citas > 0 ? countVisible : ''}
                </span>
              </div>

              {/* Barra */}
              <div
                style={{
                  width: 110,
                  height: barHeight,
                  background: citas > 0
                    ? `linear-gradient(180deg, ${tema.colorAcento === '#ffffff' ? '#93c5fd' : tema.colorAcento} 0%, ${tema.colorPrimario} 100%)`
                    : 'rgba(255,255,255,0.06)',
                  borderRadius: citas > 0 ? '16px 16px 8px 8px' : 8,
                  opacity: barOpacity,
                  boxShadow: citas > 0 ? `0 0 28px ${tema.colorPrimario}59` : 'none',
                  minHeight: 4,
                }}
              />

              {/* Día */}
              <span style={{ color: 'rgba(255,255,255,0.5)', fontSize: 22, fontWeight: 700, fontFamily: 'Inter, sans-serif', letterSpacing: 3, textTransform: 'uppercase' }}>
                {day}
              </span>
            </div>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};
