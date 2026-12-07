/* Marcador — vive ENCIMA de todo el video y lleva el estado de la historia (base 10: "probabilidad de sobrevivir",
 * oferta más alta, días, dinero). Cambia de valor cuando la voz dice una palabra, contando; sube con ▲ y cae con ▼.
 * Con unidad '%' trae barra y color por rango (rojo < 30, naranja < 50, verde ≥ 50). En una caída fuerte (≥ 20)
 * la pantalla se tiñe de rojo un instante (el golpe de sonido lo pone fabrica/lib/estilo.js).
 * Los frames de `puntos` son globales (del video completo).
 */
import { interpolate, useCurrentFrame, useVideoConfig } from 'remotion';
import { SANS } from '../fuentes';

export interface MarcadorProps {
  titulo?: string;
  unidad?: string;
  prefijo?: string;            // ej. "$"
  puntos: { frame: number; valor: number }[];
  posicion?: 'arriba-der' | 'arriba-izq';
  colores?: 'rango' | 'fijo';
  color?: string;              // si colores = 'fijo'
  decimales?: number;
  hasta?: number;              // frame global en que se va (opcional)
}

const fmt = (n: number, dec = 0) => n.toLocaleString('es-MX', { minimumFractionDigits: dec, maximumFractionDigits: dec });
const colorDe = (v: number) => (v < 30 ? '#ef4444' : v < 50 ? '#f59e0b' : '#22c55e');

export const Marcador = ({ titulo = '', unidad = '', prefijo = '', puntos = [], posicion = 'arriba-der', colores, color = '#facc15', decimales = 0, hasta }: MarcadorProps) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  if (!puntos.length || frame < puntos[0].frame || (hasta != null && frame >= hasta)) return null;
  const i = puntos.reduce((k, p, j) => (frame >= p.frame ? j : k), 0);
  const actual = puntos[i];
  const previo = i > 0 ? puntos[i - 1].valor : actual.valor;
  const t = frame - actual.frame;
  const dur = Math.round(fps * 0.6);
  const k = interpolate(t, [0, dur], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: (v) => 1 - (1 - v) ** 3 });
  const valor = previo + (actual.valor - previo) * k;
  const porRango = colores === 'rango' || (colores !== 'fijo' && unidad === '%');
  const c = porRango ? colorDe(valor) : color;
  const sube = actual.valor > previo, baja = actual.valor < previo;
  const flecha = t < fps * 1.2 && (sube || baja) ? (sube ? '▲' : '▼') : '';
  const entra = interpolate(frame - puntos[0].frame, [0, 8], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const golpe = t < 10 && (sube || baja) ? 1 + 0.12 * Math.exp(-t / 3) : 1;
  const caida = baja && previo - actual.valor >= 20 ? interpolate(t, [0, 3, 22], [0, 0.32, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }) : 0;
  const lado = posicion === 'arriba-izq' ? { left: 40 } : { right: 40 };
  return (
    <>
      {caida > 0 ? <div style={{ position: 'absolute', inset: 0, background: '#dc2626', opacity: caida, mixBlendMode: 'multiply', zIndex: 55 }} /> : null}
      <div style={{
        position: 'absolute', top: 150, ...lado, zIndex: 60, minWidth: 250, padding: '16px 26px 18px', borderRadius: 26,
        background: '#0f172aee', border: `5px solid ${c}`, boxShadow: '0 10px 28px #0009', fontFamily: SANS,
        transform: `scale(${entra * golpe})`, transformOrigin: posicion === 'arriba-izq' ? 'top left' : 'top right',
      }}>
        {titulo ? <div style={{ color: '#cbd5e1', fontSize: 26, fontWeight: 800, letterSpacing: 3 }}>{titulo}</div> : null}
        <div style={{ display: 'flex', alignItems: 'baseline', gap: 10, color: c, fontWeight: 900, fontSize: 84, lineHeight: 1.05, fontVariantNumeric: 'tabular-nums' }}>
          <span>{prefijo}{fmt(valor, decimales)}{unidad === '%' ? '%' : ''}</span>
          {unidad && unidad !== '%' ? <span style={{ fontSize: 34, color: '#e2e8f0' }}>{unidad}</span> : null}
          {flecha ? <span style={{ fontSize: 44 }}>{flecha}</span> : null}
        </div>
        {unidad === '%' ? (
          <div style={{ marginTop: 8, height: 14, borderRadius: 7, background: '#334155', overflow: 'hidden' }}>
            <div style={{ width: `${Math.max(0, Math.min(100, valor))}%`, height: '100%', background: c }} />
          </div>
        ) : null}
      </div>
    </>
  );
};
