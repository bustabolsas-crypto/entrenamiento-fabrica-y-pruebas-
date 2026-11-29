/* BarrasDuelo — Panel de vidrio con 2 a 4 barras horizontales que crecen y cuentan su valor. */
import { interpolate, useCurrentFrame, Easing } from 'remotion';
import { EscenarioTech, Vidrio, Icono, TU, MONO, color, useAparece } from './base';

interface Barra { nombre: string; valor: number; color?: string; icono?: string }
interface Props { titulo?: string; barras: Barra[]; sufijo?: string; acento?: string; rotulo?: string; duracionFrames: number }

const PALETA = [TU.ambar, TU.coral, TU.violeta, TU.azul];

export const BarrasDuelo = ({ titulo, barras, sufijo = '', acento, rotulo, duracionFrames }: Props) => {
  const frame = useCurrentFrame();
  const entra = useAparece(0, 120, 16);
  const lista = (barras ?? []).slice(0, 4);
  const max = Math.max(1, ...lista.map((b) => b.valor));

  return (
    <EscenarioTech acento={color(acento, TU.ambar)} rotulo={rotulo} duracionFrames={duracionFrames}>
      <Vidrio style={{ width: 900, padding: '40px 44px', opacity: entra, transform: `translateY(${(1 - entra) * 60}px)` }}>
        {titulo ? <div style={{ fontSize: 40, fontWeight: 800, color: TU.texto, marginBottom: 30 }}>{titulo}</div> : null}
        {lista.map((b, i) => {
          const c = color(b.color, PALETA[i % PALETA.length]);
          const p = interpolate(frame, [10 + i * 8, 50 + i * 8], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic) });
          return (
            <div key={i} style={{ marginBottom: i === lista.length - 1 ? 0 : 30 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                <span style={{ display: 'flex', alignItems: 'center', gap: 12, fontSize: 32, fontWeight: 700, color: TU.texto }}>
                  <Icono nombre={b.icono ?? 'chispa'} tam={30} colorIcono={c} /> {b.nombre}
                </span>
                <span style={{ fontFamily: MONO, fontSize: 30, color: c, fontVariantNumeric: 'tabular-nums' }}>
                  {Math.round(b.valor * p).toLocaleString('es-MX')}{sufijo}
                </span>
              </div>
              <div style={{ height: 30, borderRadius: 15, background: 'rgba(255,255,255,0.06)', overflow: 'hidden' }}>
                <div style={{ height: '100%', width: `${(b.valor / max) * 100 * p}%`, borderRadius: 15, background: `linear-gradient(90deg, ${c}aa, ${c})`, boxShadow: `0 0 24px ${c}88` }} />
              </div>
            </div>
          );
        })}
      </Vidrio>
    </EscenarioTech>
  );
};
