/* Sticker — Etiqueta girada que "se pega" encima de cualquier escena (ej. "¡LO SUPERÓ!", "½ LA MITAD", "REVISIÓN ✓").
 * variante 'relleno': fondo de color con texto oscuro. 'contorno': borde y texto de color sobre fondo oscuro.
 * Posición en píxeles del video (1080×1920). `frame` es relativo a la escena.
 */
import { interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { SANS } from '../fuentes';
import { Icono } from '../recursos/Icono';

export interface StickerProps {
  texto?: string;
  icono?: string;
  iconoSvg?: string;
  frame: number;
  x?: number;
  y?: number;
  rotacion?: number;
  color?: string;
  variante?: 'relleno' | 'contorno' | 'onomatopeya';
  tamano?: number;
}

const COLORES: Record<string, string> = {
  ambar: '#f5b342', coral: '#e8765c', violeta: '#a78bfa', verde: '#34d399', azul: '#60a5fa', rosa: '#f472b6', rojo: '#ef4444', amarillo: '#facc15',
};

export const Sticker = ({ texto = '', iconoSvg, frame: inicio, x = 540, y = 400, rotacion = -7, color = 'ambar', variante = 'relleno', tamano = 54 }: StickerProps) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  if (frame < inicio) return null;
  const c = COLORES[color] ?? color;
  const s = spring({ frame: frame - inicio, fps, config: { damping: 9, stiffness: 260, mass: 0.6 } });
  const meneo = Math.sin((frame - inicio) / 6) * 1.2 * Math.exp(-(frame - inicio) / 30);
  if (variante === 'onomatopeya') {
    // "¡DING!" de cómic: letras gordas con contorno, estrellitas que salen y se va solo en ~1.2 s
    const t = frame - inicio;
    if (t > 40) return null;
    const sale = interpolate(t, [30, 40], [1, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
    return (
      <div style={{ position: 'absolute', left: x, top: y, transform: `translate(-50%, -50%) rotate(${rotacion}deg) scale(${interpolate(s, [0, 1], [0.3, 1]) * (1 + t * 0.004)})`, opacity: sale, zIndex: 50 }}>
        {[0, 1, 2, 3].map((k) => {
          const a = k * 1.7 + 0.6;
          const d = interpolate(t, [0, 14], [20, 120 + k * 20], { extrapolateRight: 'clamp' });
          return (
            <svg key={k} width="56" height="56" viewBox="-10 -10 20 20" style={{ position: 'absolute', left: '50%', top: '50%', transform: `translate(${Math.cos(a) * d * 1.6 - 28}px, ${Math.sin(a) * d - 28}px) rotate(${t * 6}deg)` }}>
              <path d="M0 -9 L2.4 -2.4 L9 0 L2.4 2.4 L0 9 L-2.4 2.4 L-9 0 L-2.4 -2.4 Z" fill={k % 2 ? '#ffffff' : c} stroke="#16110a" strokeWidth="1.4" />
            </svg>
          );
        })}
        <div style={{ position: 'relative', fontFamily: SANS, fontWeight: 900, fontSize: tamano * 1.9, color: c, WebkitTextStroke: `${Math.round(tamano / 5)}px #16110a`, paintOrder: 'stroke fill', textShadow: '0 8px 0 #16110a', whiteSpace: 'nowrap', letterSpacing: 2 }}>{texto}</div>
      </div>
    );
  }
  return (
    <div style={{
      position: 'absolute', left: x, top: y,
      transform: `translate(-50%, -50%) rotate(${rotacion + meneo}deg) scale(${interpolate(s, [0, 1], [1.8, 1])})`, opacity: Math.min(1, s * 1.5),
      fontFamily: SANS, fontWeight: 900, fontSize: tamano, letterSpacing: 1, textTransform: 'uppercase', whiteSpace: 'nowrap',
      padding: '8px 26px', borderRadius: 10,
      background: variante === 'relleno' ? c : 'rgba(12,10,8,0.88)',
      color: variante === 'relleno' ? '#16110a' : c,
      border: `4px solid ${variante === 'relleno' ? '#16110a' : c}`,
      boxShadow: variante === 'relleno' ? `6px 6px 0 #16110a, 0 0 40px ${c}66` : `0 0 30px ${c}55`,
      zIndex: 50, display: 'flex', alignItems: 'center', gap: 14,
    }}>
      {iconoSvg ? <Icono svg={iconoSvg} tamano={tamano * 1.3} color={variante === 'relleno' ? '#16110a' : c} /> : null}
      {texto}
    </div>
  );
};
