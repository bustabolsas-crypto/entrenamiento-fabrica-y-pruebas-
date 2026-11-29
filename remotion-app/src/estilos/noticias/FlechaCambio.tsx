/* FlechaCambio — "Antes → ahora" con una flecha gigante que sube o baja, el número que cuenta hasta el valor nuevo
 * y la etiqueta del cambio en por ciento. Para precios, tasas, votos, temperaturas: cualquier cosa que cambió.
 */
import { Easing, interpolate, useCurrentFrame } from 'remotion';
import { EscenarioNoticias, tono, useAparece, SANS, MONO } from './base';
import { useT, useLocale } from '../../idioma';

interface Lado { valor: number; etiqueta?: string }
interface Props {
  antes: Lado;
  despues: Lado;
  que?: string;
  prefijo?: string;
  sufijo?: string;
  decimales?: number;
  subirEsMalo?: boolean;
  mostrarPorcentaje?: boolean;
  tono?: string;
  duracionFrames: number;
}

const fmt = (v: number, d: number, loc = 'es-MX') => v.toLocaleString(loc, { minimumFractionDigits: d, maximumFractionDigits: d });

export const FlechaCambio = ({ antes, despues, que, prefijo = '', sufijo = '', decimales, subirEsMalo = false, mostrarPorcentaje = true, tono: t, duracionFrames }: Props) => {
  const T = useT();
  const loc = useLocale();
  const frame = useCurrentFrame();
  const a0 = Number(antes?.valor ?? 0);
  const a1 = Number(despues?.valor ?? 0);
  const sube = a1 >= a0;
  const tonoAuto = sube === !subirEsMalo ? 'verde' : 'rojo';
  const c = tono(t ?? tonoAuto);
  const d = decimales ?? (String(a0).includes('.') || String(a1).includes('.') ? 2 : 0);
  const tarjetaA = useAparece(0, 160, 14);
  const flecha = interpolate(frame, [8, 34], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic) });
  const cuenta = interpolate(frame, [14, 44], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic) });
  const tarjetaB = useAparece(14, 160, 12);
  const sello = useAparece(42, 260, 9);
  const pct = a0 !== 0 ? ((a1 - a0) / Math.abs(a0)) * 100 : 0;
  const vibra = frame > 44 ? Math.sin(frame / 3) * 3 : 0;

  const Tarjeta = ({ lado, valor, aparece, fuerte }: { lado: Lado; valor: number; aparece: number; fuerte?: boolean }) => (
    <div style={{
      opacity: aparece, transform: `scale(${interpolate(aparece, [0, 1], [0.7, 1])})`,
      display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6, padding: fuerte ? '22px 50px' : '14px 40px', borderRadius: 22,
      background: fuerte ? `${c.fuerte}30` : 'rgba(255,255,255,0.06)', border: `4px solid ${fuerte ? c.neon : '#ffffff40'}`,
      boxShadow: fuerte ? `0 0 50px ${c.fuerte}88` : 'none', minWidth: 520,
    }}>
      <div style={{ fontFamily: SANS, fontWeight: 800, fontSize: 32, letterSpacing: 4, color: fuerte ? c.neon : '#ffffffaa', textTransform: 'uppercase' }}>{lado?.etiqueta || (fuerte ? T.ahora : T.antes)}</div>
      <div style={{ fontFamily: MONO, fontWeight: 600, fontSize: fuerte ? 150 : 96, lineHeight: 1, color: fuerte ? '#fff' : '#ffffffcc', textShadow: fuerte ? `0 0 30px ${c.neon}` : 'none', whiteSpace: 'nowrap' }}>
        {prefijo}{fmt(valor, d, loc)}{sufijo}
      </div>
    </div>
  );

  // flecha: sube = apunta arriba (el valor nuevo arriba); baja = apunta abajo (el valor nuevo abajo)
  const largo = 340 * flecha;
  return (
    <EscenarioNoticias t={t ?? tonoAuto} titulo={que} duracionFrames={duracionFrames}>
      <div style={{ display: 'flex', flexDirection: sube ? 'column-reverse' : 'column', alignItems: 'center', gap: 10 }}>
        <Tarjeta lado={antes} valor={a0} aparece={tarjetaA} />
        <svg width={260} height={360} viewBox="-130 -180 260 360" style={{ overflow: 'visible', transform: `translateY(${vibra}px) rotate(${sube ? 0 : 180}deg)` }}>
          <defs><filter id="brillo-flecha"><feGaussianBlur stdDeviation="8" result="b" /><feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge></filter></defs>
          <g filter="url(#brillo-flecha)">
            {flecha > 0.05 ? <rect x={-42} y={170 - largo + 100} width={84} height={Math.max(0, largo - 100)} rx={10} fill={c.neon} /> : null}
            {flecha > 0.05 ? <path d={`M 0 ${170 - largo} L 115 ${170 - largo + 110} L -115 ${170 - largo + 110} Z`} fill={c.neon} /> : null}
          </g>
        </svg>
        <div style={{ position: 'relative' }}>
          <Tarjeta lado={despues} valor={a0 + (a1 - a0) * cuenta} aparece={tarjetaB} fuerte />
          {mostrarPorcentaje && a0 !== 0 ? (
            <div style={{
              position: 'absolute', right: -40, top: -46, fontFamily: SANS, fontWeight: 900, fontSize: 54, color: '#04140b', background: c.neon,
              padding: '4px 20px', borderRadius: 14, transform: `rotate(6deg) scale(${interpolate(sello, [0, 1], [2, 1])})`, opacity: Math.min(1, sello * 1.5),
              boxShadow: `0 0 30px ${c.neon}`,
            }}>{pct >= 0 ? '+' : ''}{fmt(pct, Math.abs(pct) < 10 ? 1 : 0, loc)}%</div>
          ) : null}
        </div>
      </div>
    </EscenarioNoticias>
  );
};
