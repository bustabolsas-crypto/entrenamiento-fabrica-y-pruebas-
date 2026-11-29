/* Icono: dibuja un ícono de la biblioteca (fluent, noto, tabler o banderas).
 * El SVG ya viene resuelto desde el guion (`iconoSvg`), así que no se carga nada en el render.
 * Los íconos de línea (tabler) toman `color`.
 */
import type { CSSProperties } from 'react';

export const Icono = ({ svg, tamano = 300, color = '#ffffff', style }: { svg?: string; tamano?: number; color?: string; style?: CSSProperties }) => {
  if (!svg) return null;
  const listo = svg.replaceAll('currentColor', color);
  return <img src={`data:image/svg+xml;utf8,${encodeURIComponent(listo)}`} style={{ width: tamano, height: tamano, objectFit: 'contain', display: 'block', ...style }} />;
};
