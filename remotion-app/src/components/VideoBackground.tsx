/* VideoBackground — Fondo animado con gradientes CSS calculados frame a frame.
 * Usa useCurrentFrame() e interpolate() — sin dependencias externas.
 * Props: cuenta? (string)
 */
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from 'remotion';

interface VideoBackgroundProps {
  cuenta?: string;
}

export const VideoBackground = ({ cuenta = 'somos_digitaliza' }: VideoBackgroundProps) => {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();

  const progress = interpolate(frame, [0, durationInFrames], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  let background = '#080d1a';

  if (cuenta === 'somos_digitaliza') {
    // Radial azul que se desplaza de esquina superior-izquierda a inferior-derecha
    const x = interpolate(progress, [0, 1], [0, 100]);
    const y = interpolate(progress, [0, 1], [0, 100]);
    background = [
      `radial-gradient(ellipse 80% 60% at ${x}% ${y}%, #1e3a6e 0%, transparent 55%)`,
      `radial-gradient(ellipse 55% 45% at ${100 - x}% ${100 - y}%, #2563eb33 0%, transparent 50%)`,
      '#0b1120',
    ].join(', ');

  } else if (cuenta === 'distribuidora_bk') {
    // Cálido que pulsa desde el centro (2 pulsos lentos por duración)
    const pulse = Math.sin(progress * Math.PI * 4) * 0.5 + 0.5;
    const size = interpolate(pulse, [0, 1], [30, 68]);
    background = [
      `radial-gradient(ellipse ${size}% ${size}% at 50% 55%, #431407 0%, transparent 60%)`,
      `radial-gradient(ellipse 40% 30% at 50% 55%, #ea580c22 0%, transparent 50%)`,
      '#1a1410',
    ].join(', ');

  } else if (cuenta === 'datos_que_no_sabias') {
    // Dos radials moviéndose en direcciones opuestas
    const x = interpolate(progress, [0, 1], [20, 80]);
    background = [
      `radial-gradient(ellipse 70% 55% at ${x}% 30%, #4a1d9666 0%, transparent 55%)`,
      `radial-gradient(ellipse 60% 50% at ${100 - x}% 70%, #c026d322 0%, transparent 50%)`,
      `radial-gradient(ellipse 40% 35% at ${x / 2 + 25}% 85%, #06b6d411 0%, transparent 40%)`,
      '#1a0b2e',
    ].join(', ');

  } else if (cuenta === 'miedo_nocturno') {
    // Latido lento: oscila entre negro y rojo muy oscuro
    const beat = Math.sin(frame * 0.055) * 0.5 + 0.5;
    const glowSize = interpolate(beat, [0, 1], [28, 65]);
    const intensity = interpolate(beat, [0, 1], [0.04, 0.22]);
    background = [
      `radial-gradient(ellipse ${glowSize.toFixed(1)}% ${glowSize.toFixed(1)}% at 50% 50%, rgba(153,0,0,${intensity.toFixed(2)}) 0%, transparent 70%)`,
      `radial-gradient(ellipse 100% 55% at 50% 100%, #1f0000 0%, #0a0a0a 65%)`,
      '#0a0a0a',
    ].join(', ');

  } else if (cuenta === 'cosas_que_pasan') {
    // Gradiente que rota entre esquinas
    const angle = progress * Math.PI * 2;
    const x = Math.sin(angle) * 38 + 50;
    const y = Math.cos(angle) * 38 + 50;
    background = [
      `radial-gradient(ellipse 65% 50% at ${x.toFixed(1)}% ${y.toFixed(1)}%, #713f1233 0%, transparent 55%)`,
      `radial-gradient(ellipse 55% 40% at ${(100 - x).toFixed(1)}% ${(100 - y).toFixed(1)}%, #be185d22 0%, transparent 50%)`,
      `radial-gradient(ellipse 40% 35% at 50% 50%, #facc1511 0%, transparent 40%)`,
      '#0f1729',
    ].join(', ');

  } else {
    // Fallback: gradiente estático del fondo genérico
    background = 'linear-gradient(160deg, #0b1120 0%, #0f172a 50%, #1e293b 100%)';
  }

  return (
    <AbsoluteFill
      style={{
        background,
        zIndex: 0,
      }}
    />
  );
};
