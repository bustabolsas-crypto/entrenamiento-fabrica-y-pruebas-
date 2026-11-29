/* CifraNeon — Número gigante con brillo ("-14%", "+31%", "2 BILLONES") con detalle abajo y lluvia de billetes opcional. */
import { useCurrentFrame, interpolate, Easing } from 'remotion';
import { EscenarioNoticias, TituloNeon, tono, SANS } from './base';

interface Props { numero: number; prefijo?: string; sufijo?: string; detalle?: string; lluvia?: boolean; decimales?: number; tono?: string; duracionFrames: number }

const azar = (i: number) => Math.abs(Math.sin(i * 12.9898) * 43758.5453) % 1;

export const CifraNeon = ({ numero, prefijo = '', sufijo = '', detalle, lluvia = false, decimales = 0, tono: t, duracionFrames }: Props) => {
  const frame = useCurrentFrame();
  const c = tono(t ?? (numero < 0 ? 'rojo' : 'verde'));
  const p = interpolate(frame, [4, 34], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic) });
  const signo = numero > 0 && !prefijo ? '+' : '';
  const valor = (numero * p).toLocaleString('es-MX', { minimumFractionDigits: decimales, maximumFractionDigits: decimales });
  return (
    <EscenarioNoticias t={t ?? (numero < 0 ? 'rojo' : 'verde')} duracionFrames={duracionFrames}>
      {lluvia ? Array.from({ length: 28 }).map((_, i) => {
        const x = azar(i) * 1080 - 540;
        const y = ((frame * (6 + azar(i + 3) * 6) + azar(i + 9) * 1900) % 2100) - 1150;
        return <div key={i} style={{ position: 'absolute', left: 540 + x, top: 960 + y, width: 90, height: 44, background: '#4ade80', border: '3px solid #166534', borderRadius: 4, transform: `rotate(${frame * (azar(i + 5) * 6 - 3) + i * 20}deg)`, opacity: 0.8 }} />;
      }) : null}
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 20 }}>
        <TituloNeon texto={`${signo}${prefijo}${valor}${sufijo}`} t={t ?? (numero < 0 ? 'rojo' : 'verde')} tamano={String(valor).length > 6 ? 170 : 230} />
        {detalle ? <div style={{ fontFamily: SANS, fontWeight: 800, fontSize: 34, letterSpacing: 3, color: '#fff', textTransform: 'uppercase', textAlign: 'center', padding: '0 80px', textShadow: `0 0 20px ${c.neon}` }}>{detalle}</div> : null}
      </div>
    </EscenarioNoticias>
  );
};
