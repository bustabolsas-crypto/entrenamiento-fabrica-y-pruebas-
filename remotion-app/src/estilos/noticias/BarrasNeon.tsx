/* BarrasNeon — Barras verticales con brillo; cada barra puede ser verde (sube) o roja (baja). Etiqueta y valor abajo y arriba. */
import { useCurrentFrame, interpolate, Easing } from 'remotion';
import { EscenarioNoticias, tono, SANS, MONO } from './base';

interface Barra { etiqueta: string; valor: number; tono?: string; texto?: string }
interface Props { barras: Barra[]; titulo?: string; subtitulo?: string; prefijo?: string; sufijo?: string; tono?: string; duracionFrames: number }

export const BarrasNeon = ({ barras, titulo, subtitulo, prefijo = '', sufijo = '', tono: t, duracionFrames }: Props) => {
  const frame = useCurrentFrame();
  const lista = (barras ?? []).slice(0, 8);
  const max = Math.max(1, ...lista.map((b) => Math.abs(b.valor)));
  const H = 560;
  const ancho = lista.length <= 2 ? 190 : lista.length <= 4 ? 140 : 90;
  return (
    <EscenarioNoticias t={t} titulo={titulo} subtitulo={subtitulo} duracionFrames={duracionFrames}>
      <div style={{ display: 'flex', alignItems: 'flex-end', gap: lista.length <= 2 ? 90 : 26, height: H + 120 }}>
        {lista.map((b, i) => {
          const c = tono(b.tono ?? t);
          const p = interpolate(frame, [8 + i * 5, 40 + i * 5], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic) });
          const h = (Math.abs(b.valor) / max) * H * p;
          return (
            <div key={i} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12 }}>
              <div style={{ fontFamily: MONO, fontWeight: 600, fontSize: ancho > 100 ? 34 : 24, color: '#fff', opacity: p }}>{b.texto ?? `${prefijo}${Math.round(b.valor * p).toLocaleString('es-MX')}${sufijo}`}</div>
              <div style={{ width: ancho, height: Math.max(4, h), background: `linear-gradient(180deg, ${c.neon}, ${c.fuerte})`, boxShadow: `0 0 30px ${c.neon}99`, borderRadius: 6 }} />
              <div style={{ fontFamily: SANS, fontWeight: 800, fontSize: ancho > 100 ? 26 : 20, letterSpacing: 2, color: c.neon, textTransform: 'uppercase' }}>{b.etiqueta}</div>
            </div>
          );
        })}
      </div>
    </EscenarioNoticias>
  );
};
