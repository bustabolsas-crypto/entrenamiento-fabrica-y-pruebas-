/* ListaTareas — Ventana "plan.md" con tareas numeradas; cada una llena su barra y muestra su tiempo. */
import { useCurrentFrame, interpolate, Easing } from 'remotion';
import { EscenarioTech, Vidrio, Icono, TU, MONO, color, useAparece } from './base';

interface Tarea { texto: string; tiempo?: string }
interface Props { archivo?: string; tareas: Tarea[]; acento?: string; rotulo?: string; duracionFrames: number }

export const ListaTareas = ({ archivo = 'plan.md', tareas, acento, rotulo, duracionFrames }: Props) => {
  const frame = useCurrentFrame();
  const c = color(acento, TU.ambar);
  const entra = useAparece(0, 120, 16);
  const lista = (tareas ?? []).slice(0, 6);
  const tramo = Math.max(10, (duracionFrames - 30) / Math.max(1, lista.length));

  return (
    <EscenarioTech acento={c} rotulo={rotulo} duracionFrames={duracionFrames}>
      <Vidrio style={{ width: 880, padding: '0 0 22px', overflow: 'hidden', opacity: entra, transform: `translateY(${(1 - entra) * 60}px)` }}>
        <div style={{ padding: '18px 26px', borderBottom: `1px solid ${TU.borde}`, fontFamily: MONO, fontSize: 24, color: TU.tenue, display: 'flex', alignItems: 'center', gap: 12 }}><Icono nombre="carpeta" tam={26} colorIcono={TU.ambar} /> {archivo}</div>
        {lista.map((t, i) => {
          const ini = 10 + i * tramo;
          const a = interpolate(frame, [ini - 6, ini], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
          const p = interpolate(frame, [ini, ini + tramo * 0.9], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.out(Easing.quad) });
          return (
            <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 20, padding: '20px 26px 0', opacity: 0.35 + a * 0.65 }}>
              <span style={{ width: 46, height: 46, borderRadius: 10, border: `1.5px solid ${p >= 1 ? c : TU.borde}`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: MONO, fontSize: 22, color: p >= 1 ? c : TU.tenue }}>{p >= 1 ? '✓' : i + 1}</span>
              <span style={{ width: 300, fontSize: 36, color: TU.texto, fontWeight: 600 }}>{t.texto}</span>
              <div style={{ flex: 1, height: 14, borderRadius: 7, background: 'rgba(255,255,255,0.07)' }}>
                <div style={{ width: `${p * 100}%`, height: '100%', borderRadius: 7, background: c, boxShadow: `0 0 12px ${c}` }} />
              </div>
              <span style={{ width: 90, textAlign: 'right', fontFamily: MONO, fontSize: 22, color: c, opacity: p > 0.05 ? 1 : 0.3 }}>{t.tiempo ?? ''}</span>
            </div>
          );
        })}
      </Vidrio>
    </EscenarioTech>
  );
};
